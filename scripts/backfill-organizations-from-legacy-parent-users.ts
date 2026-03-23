#!/usr/bin/env npx tsx
/**
 * Two-DB organization backfill:
 *   OLD_DATABASE_URL (legacy data source, must still have users.parent_user_id)
 *   NEW_DATABASE_URL (target database with organizations schema)
 *
 * Default mode is PREVIEW (dry run). Nothing is written unless APPLY=1.
 *
 * Windows CMD preview:
 *   set "OLD_DATABASE_URL=postgresql://..."
 *   set "NEW_DATABASE_URL=postgresql://..."
 *   npx tsx scripts/backfill-organizations-from-legacy-parent-users.ts
 *
 * Windows CMD apply:
 *   set "APPLY=1"
 *   npx tsx scripts/backfill-organizations-from-legacy-parent-users.ts
 */

import { Client } from 'pg'

type LegacyUser = {
  id: number
  parent_user_id: number | null
  organization_name: string | null
  organization_role: string | null
  company: string | null
  first_name: string | null
  last_name: string | null
  email: string | null
}

type RootPlan = {
  rootUserId: number
  orgName: string
}

type MembershipPlan = {
  userId: number
  rootUserId: number
  role: 'OWNER' | 'ADMIN' | 'MEMBER'
}

type RootTarget = {
  rootUserId: number
  orgId: number
  orgName: string
}

type TargetUser = {
  id: number
  email: string | null
  portal_status: 'active' | 'inactive' | 'suspended' | null
}

const oldUrl = process.env.OLD_DATABASE_URL || ''
const newUrl = process.env.NEW_DATABASE_URL || process.env.DATABASE_URL || ''
const apply = process.env.APPLY === '1' || process.env.APPLY === 'true'
const disableSsl = process.env.PGSSL_DISABLE === '1' || process.env.PGSSL_DISABLE === 'true'
const oldDisableSsl = process.env.OLD_PGSSL_DISABLE === '1' || process.env.OLD_PGSSL_DISABLE === 'true'
const newDisableSsl = process.env.NEW_PGSSL_DISABLE === '1' || process.env.NEW_PGSSL_DISABLE === 'true'

function asRole(raw: string | null | undefined): 'OWNER' | 'ADMIN' | 'MEMBER' {
  const val = (raw || '').toLowerCase().trim()
  if (val === 'owner') return 'OWNER'
  if (val === 'admin') return 'ADMIN'
  return 'MEMBER'
}

function normalizeOrgName(u: LegacyUser): string {
  const name =
    u.organization_name?.trim() ||
    u.company?.trim() ||
    `${u.first_name || ''} ${u.last_name || ''}`.trim() ||
    `Organization ${u.id}`
  return name.slice(0, 255)
}

function maskUrl(url: string): string {
  try {
    const u = new URL(url)
    if (u.password) u.password = '***'
    return u.toString()
  } catch {
    return '(invalid url)'
  }
}

function isLocalHost(url: string): boolean {
  try {
    const u = new URL(url)
    return ['localhost', '127.0.0.1', '::1'].includes(u.hostname)
  } catch {
    return false
  }
}

function normalizeUrlForSsl(url: string, sslDisabled: boolean): string {
  if (!sslDisabled) return url
  try {
    const u = new URL(url)
    u.searchParams.delete('sslmode')
    u.searchParams.delete('channel_binding')
    return u.toString()
  } catch {
    return url
  }
}

async function scalarBool(client: Client, sql: string, params: unknown[] = []): Promise<boolean> {
  const res = await client.query(sql, params)
  return Boolean(res.rows[0] && Object.values(res.rows[0])[0])
}

async function main() {
  if (!oldUrl) {
    throw new Error('OLD_DATABASE_URL is required')
  }
  if (!newUrl) {
    throw new Error('NEW_DATABASE_URL (or DATABASE_URL) is required')
  }

  const effectiveOldDisableSsl = disableSsl || oldDisableSsl || isLocalHost(oldUrl)
  const effectiveNewDisableSsl = disableSsl || newDisableSsl || isLocalHost(newUrl)

  const oldDb = new Client({
    connectionString: normalizeUrlForSsl(oldUrl, effectiveOldDisableSsl),
    ssl: effectiveOldDisableSsl ? false : { rejectUnauthorized: false },
  })
  const newDb = new Client({
    connectionString: normalizeUrlForSsl(newUrl, effectiveNewDisableSsl),
    ssl: effectiveNewDisableSsl ? false : { rejectUnauthorized: false },
  })

  await oldDb.connect()
  await newDb.connect()

  try {
    console.log('=== Organization Backfill (2-DB) ===')
    console.log(`Mode: ${apply ? 'APPLY (writes enabled)' : 'PREVIEW (dry run)'}`)
    console.log(
      `SSL: OLD=${effectiveOldDisableSsl ? 'disabled' : 'enabled (rejectUnauthorized=false)'} | ` +
        `NEW=${effectiveNewDisableSsl ? 'disabled' : 'enabled (rejectUnauthorized=false)'}`
    )
    console.log(`OLD DB: ${maskUrl(oldUrl)}`)
    console.log(`NEW DB: ${maskUrl(newUrl)}`)

    const oldHasParent = await scalarBool(
      oldDb,
      `
      SELECT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema='public'
          AND table_name='users'
          AND column_name='parent_user_id'
      )`,
    )
    if (!oldHasParent) {
      throw new Error('OLD DB is missing users.parent_user_id (cannot reconstruct legacy org hierarchy)')
    }

    const newHasOrganizations = await scalarBool(
      newDb,
      `
      SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema='public'
          AND table_name='organizations'
      )`,
    )
    const newHasMemberships = await scalarBool(
      newDb,
      `
      SELECT EXISTS (
        SELECT 1 FROM information_schema.tables
        WHERE table_schema='public'
          AND table_name='organization_memberships'
      )`,
    )
    if (!newHasOrganizations || !newHasMemberships) {
      throw new Error('NEW DB missing organizations/organization_memberships tables; run schema migration first')
    }

    const oldUsersRes = await oldDb.query<LegacyUser>(
      `
      SELECT id, parent_user_id, organization_name, organization_role::text,
             company, first_name, last_name, email
      FROM users
      WHERE role='customer' AND deleted_at IS NULL
      ORDER BY id ASC
      `,
    )
    const oldUsers = oldUsersRes.rows
    const roots = oldUsers.filter((u) => u.parent_user_id === null)
    const children = oldUsers.filter((u) => u.parent_user_id !== null)

    const rootPlans: RootPlan[] = roots.map((r) => ({
      rootUserId: r.id,
      orgName: normalizeOrgName(r),
    }))

    const membershipPlans: MembershipPlan[] = []
    for (const r of roots) {
      membershipPlans.push({ userId: r.id, rootUserId: r.id, role: 'OWNER' })
    }
    for (const c of children) {
      const parentId = c.parent_user_id as number
      membershipPlans.push({
        userId: c.id,
        rootUserId: parentId,
        role: asRole(c.organization_role) === 'OWNER' ? 'ADMIN' : asRole(c.organization_role),
      })
    }

    const targetUsersRes = await newDb.query<TargetUser>(
      `SELECT id, email, portal_status::text AS portal_status
       FROM users
       WHERE role='customer' AND deleted_at IS NULL`,
    )
    const targetUserIdSet = new Set(targetUsersRes.rows.map((u) => u.id))
    const targetUserPortalStatusById = new Map<number, 'active' | 'inactive' | 'suspended'>(
      targetUsersRes.rows.map((u) => [u.id, (u.portal_status || 'active') as 'active' | 'inactive' | 'suspended']),
    )

    const missingUsers = membershipPlans.filter((m) => !targetUserIdSet.has(m.userId))
    const rootMissingOnTarget = rootPlans.filter((r) => !targetUserIdSet.has(r.rootUserId))

    console.log('\n--- Preview: legacy source ---')
    console.table([
      { metric: 'Legacy customers', value: oldUsers.length },
      { metric: 'Legacy roots (parent_user_id IS NULL)', value: roots.length },
      { metric: 'Legacy children (parent_user_id IS NOT NULL)', value: children.length },
      { metric: 'Planned organizations', value: rootPlans.length },
      { metric: 'Planned memberships', value: membershipPlans.length },
    ])

    console.log('\n--- Preview: cross-db mapping ---')
    console.table([
      { metric: 'Target customers', value: targetUserIdSet.size },
      { metric: 'Missing membership users in NEW DB', value: missingUsers.length },
      { metric: 'Missing root users in NEW DB', value: rootMissingOnTarget.length },
    ])

    const sampleRoots = rootPlans.slice(0, 10).map((r) => ({
      rootUserId: r.rootUserId,
      orgName: r.orgName,
      existsInTarget: targetUserIdSet.has(r.rootUserId),
    }))
    console.log('\n--- Sample organization plans (first 10) ---')
    console.table(sampleRoots)

    const sampleMembers = membershipPlans.slice(0, 15).map((m) => ({
      userId: m.userId,
      rootUserId: m.rootUserId,
      role: m.role,
      existsInTarget: targetUserIdSet.has(m.userId),
    }))
    console.log('\n--- Sample membership plans (first 15) ---')
    console.table(sampleMembers)

    if (!apply) {
      console.log('\nPREVIEW only. To apply changes set APPLY=1 and rerun.')
      return
    }

    await newDb.query('BEGIN')
    try {
      const rootTargets: RootTarget[] = []

      for (const r of rootPlans) {
        if (!targetUserIdSet.has(r.rootUserId)) {
          continue
        }
        const existingOrgRes = await newDb.query<{ organization_id: number }>(
          `SELECT organization_id FROM organization_memberships WHERE user_id = $1 LIMIT 1`,
          [r.rootUserId],
        )
        if (existingOrgRes.rowCount && existingOrgRes.rows[0]?.organization_id) {
          const orgId = existingOrgRes.rows[0].organization_id
          const orgNameRes = await newDb.query<{ name: string }>(
            `SELECT name FROM organizations WHERE id = $1`,
            [orgId],
          )
          rootTargets.push({
            rootUserId: r.rootUserId,
            orgId,
            orgName: orgNameRes.rows[0]?.name || r.orgName,
          })
          continue
        }

        const createOrgRes = await newDb.query<{ id: number }>(
          `INSERT INTO organizations (name, status, primary_user_id, created_at, updated_at)
           VALUES ($1, 'active', $2, NOW(), NOW())
           RETURNING id`,
          [r.orgName, r.rootUserId],
        )
        const orgId = createOrgRes.rows[0].id
        rootTargets.push({ rootUserId: r.rootUserId, orgId, orgName: r.orgName })

        await newDb.query(
          `INSERT INTO organization_memberships (organization_id, user_id, role, portal_status, created_at, updated_at)
           VALUES ($1, $2, 'owner', $3::"PortalStatus", NOW(), NOW())
           ON CONFLICT (organization_id, user_id)
           DO UPDATE SET role = EXCLUDED.role, portal_status = EXCLUDED.portal_status, updated_at = NOW()`,
          [orgId, r.rootUserId, targetUserPortalStatusById.get(r.rootUserId) || 'active'],
        )
      }

      const rootToOrg = new Map<number, number>(rootTargets.map((x) => [x.rootUserId, x.orgId]))

      for (const m of membershipPlans) {
        if (!targetUserIdSet.has(m.userId)) continue
        const orgId = rootToOrg.get(m.rootUserId)
        if (!orgId) continue
        const dbRole = m.role.toLowerCase()
        const dbPortalStatus = targetUserPortalStatusById.get(m.userId) || 'active'
        await newDb.query(
          `INSERT INTO organization_memberships (organization_id, user_id, role, portal_status, created_at, updated_at)
           VALUES ($1, $2, $3::\"OrganizationRole\", $4::\"PortalStatus\", NOW(), NOW())
           ON CONFLICT (organization_id, user_id)
           DO UPDATE SET role = EXCLUDED.role, portal_status = EXCLUDED.portal_status, updated_at = NOW()`,
          [orgId, m.userId, dbRole, dbPortalStatus],
        )
      }

      // Fill organization_id on business tables where null.
      const tables = ['quotes', 'orders', 'invoices', 'draft_invoices']
      for (const table of tables) {
        await newDb.query(
          `UPDATE ${table} t
           SET organization_id = m.organization_id
           FROM organization_memberships m
           WHERE t.user_id = m.user_id
             AND t.organization_id IS NULL`,
        )
      }

      await newDb.query('COMMIT')

      console.log('\nAPPLY complete.')
      console.table([
        { metric: 'Organizations in plan', value: rootPlans.length },
        { metric: 'Memberships in plan', value: membershipPlans.length },
        { metric: 'Missing users skipped', value: missingUsers.length },
      ])
    } catch (err) {
      await newDb.query('ROLLBACK')
      throw err
    }
  } finally {
    await oldDb.end()
    await newDb.end()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})

