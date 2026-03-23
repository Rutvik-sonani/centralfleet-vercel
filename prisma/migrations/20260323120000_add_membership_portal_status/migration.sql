-- Add per-organization portal access control to memberships.
-- Data-safe backfill strategy:
-- 1) For users previously ACTIVE, keep exactly ONE membership ACTIVE:
--    - preferred org from notification_preferences.activeOrganizationId when valid
--    - otherwise first membership by organization_id
-- 2) All other memberships become INACTIVE
-- 3) Previously SUSPENDED users -> all memberships SUSPENDED
-- 4) Previously INACTIVE users -> all memberships INACTIVE

ALTER TABLE "organization_memberships"
ADD COLUMN "portal_status" "PortalStatus";

WITH membership_candidates AS (
  SELECT
    om.id AS membership_id,
    u.id AS user_id,
    u.portal_status AS user_portal_status,
    om.organization_id,
    CASE
      WHEN (u.notification_preferences ->> 'activeOrganizationId') ~ '^[0-9]+$'
      THEN (u.notification_preferences ->> 'activeOrganizationId')::int
      ELSE NULL
    END AS preferred_org_id
  FROM "organization_memberships" om
  JOIN "users" u ON u.id = om.user_id
),
ranked AS (
  SELECT
    mc.*,
    ROW_NUMBER() OVER (
      PARTITION BY mc.user_id
      ORDER BY
        CASE WHEN mc.preferred_org_id IS NOT NULL AND mc.organization_id = mc.preferred_org_id THEN 0 ELSE 1 END,
        mc.organization_id ASC
    ) AS org_rank
  FROM membership_candidates mc
)
UPDATE "organization_memberships" om
SET "portal_status" = CASE
  WHEN r.user_portal_status = 'active' AND r.org_rank = 1 THEN 'active'::"PortalStatus"
  WHEN r.user_portal_status = 'suspended' THEN 'suspended'::"PortalStatus"
  ELSE 'inactive'::"PortalStatus"
END
FROM ranked r
WHERE om.id = r.membership_id;

ALTER TABLE "organization_memberships"
ALTER COLUMN "portal_status" SET NOT NULL,
ALTER COLUMN "portal_status" SET DEFAULT 'active';

CREATE INDEX "organization_memberships_portal_status_idx"
ON "organization_memberships" ("portal_status");
