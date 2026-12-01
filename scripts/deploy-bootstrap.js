/**
 * Runs from `pnpm run build` before `next build`.
 * Creates this app's database when it is missing, syncs schema.prisma, and ensures the admin login.
 * Never bootstraps the other app's database, new_centralfleet.
 */
const { spawnSync } = require('child_process')
const { Client } = require('pg')
const bcrypt = require('bcryptjs')

const PROTECTED_DATABASES = new Set(['new_centralfleet', 'postgres', 'template0', 'template1'])
const ADMIN_EMAIL = 'admin@example.com'
const ADMIN_PASSWORD = 'password123'

function databaseName(connectionString) {
  const url = new URL(connectionString)
  const name = decodeURIComponent(url.pathname.replace(/^\//, '').split('?')[0] || '')
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    throw new Error('DATABASE_URL database name must contain only letters, numbers, and underscores')
  }
  return name
}

function adminConnectionString(connectionString) {
  const url = new URL(connectionString)
  url.pathname = '/postgres'
  return url.toString()
}

async function ensureDatabase(connectionString, dbName) {
  const client = new Client({
    connectionString: adminConnectionString(connectionString),
    ssl: { rejectUnauthorized: false },
  })
  await client.connect()
  try {
    const existing = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName])
    if (existing.rowCount > 0) {
      console.log(`[deploy-bootstrap] Database ${dbName} already exists`)
      return
    }
    await client.query(`CREATE DATABASE "${dbName}"`)
    console.log(`[deploy-bootstrap] Created database ${dbName}`)
  } finally {
    await client.end()
  }
}

function pushSchema() {
  const result = spawnSync('prisma', ['db', 'push', '--skip-generate'], {
    stdio: 'inherit',
    env: process.env,
  })
  if (result.status !== 0) {
    process.exit(result.status ?? 1)
  }
}

async function ensureAdmin() {
  const { PrismaClient } = require('@prisma/client')
  const prisma = new PrismaClient()
  try {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 10)
    const user = await prisma.user.upsert({
      where: { email: ADMIN_EMAIL },
      update: {
        passwordHash,
        role: 'ADMIN',
        portalStatus: 'ACTIVE',
        status: 'ACTIVE',
        isEmailVerified: true,
        deletedAt: null,
      },
      create: {
        email: ADMIN_EMAIL,
        passwordHash,
        firstName: 'Admin',
        lastName: 'User',
        company: 'Central Fleet',
        role: 'ADMIN',
        portalStatus: 'ACTIVE',
        status: 'ACTIVE',
        isEmailVerified: true,
      },
    })
    console.log(`[deploy-bootstrap] Admin login ready: ${user.email}`)
  } finally {
    await prisma.$disconnect()
  }
}

async function main() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set')
  }

  const dbName = databaseName(connectionString)
  if (PROTECTED_DATABASES.has(dbName)) {
    throw new Error(
      `Refusing to bootstrap "${dbName}". Set DATABASE_URL to a new empty database such as centralfleet_vercel.`
    )
  }

  await ensureDatabase(connectionString, dbName)
  pushSchema()
  await ensureAdmin()
}

main().catch((error) => {
  console.error('[deploy-bootstrap]', error.message || error)
  process.exit(1)
})
