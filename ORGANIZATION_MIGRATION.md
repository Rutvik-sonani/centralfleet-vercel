# Organization-Based Multi-Tenancy Migration

## Overview

This document outlines the migration from a single-user system to an organization-based multi-tenant model for the Central Fleet application.

### Backfill from legacy `parent_user_id` (recommended after DB has org tables)

If your legacy source database **still has** `users.parent_user_id` (and ideally `organization_name`, `organization_role`), run the new **2-DB** script:

```bash
# Set both URLs (source legacy DB and target new-schema DB)
# OLD_DATABASE_URL=... (has parent_user_id)
# NEW_DATABASE_URL=... (has organizations tables)
    
# Preview (default mode)
npx tsx scripts/backfill-organizations-from-legacy-parent-users.ts

# Apply
APPLY=1 npx tsx scripts/backfill-organizations-from-legacy-parent-users.ts
```

Windows CMD example:

```bat
set "OLD_DATABASE_URL=postgresql://..."
set "NEW_DATABASE_URL=postgresql://..."
npx tsx scripts/backfill-organizations-from-legacy-parent-users.ts
set "APPLY=1" && npx tsx scripts/backfill-organizations-from-legacy-parent-users.ts
```

This creates one `organizations` row per **root** user (`parent_user_id IS NULL`), sets `primary_user_id`, adds `organization_memberships` for root + children, then fills `organization_id` on quotes/orders/invoices/draft_invoices where null.

If those columns were **already dropped**, restore from a backup (e.g. under `../`) into a database, run the script there, or re-import the columns from a dump before running.

**Admin customer list** intentionally shows only **org primary** users or **standalone** users (no membership)—same spirit as the old `parent_user_id IS NULL` filter. Sub-users only appear inside the org’s customer detail, not as separate list rows.

## Current State

- **Single-user model**: Each user operates independently
- **Basic organization structure**: `parentUserId` field exists but not fully implemented
- **JWT authentication**: Role-based access control (CUSTOMER/ADMIN)
- **Data isolation**: Each user sees only their own data

## Target State

- **Organization-based model**: Users belong to organizations
- **Organization users**: Full access to all organization operations
- **Role-based permissions**: OWNER, ADMIN, MEMBER roles within organizations
- **Data sharing**: Organization members see all organization data

## User Structure

### Priyank's Organization
```
Priyank (User ID: 32)
├── Role: OWNER
├── Organization: "Priyank Organization"  
└── Users:
    ├── Demo (MEMBER)
    └── Vinay (MEMBER)
```

## Database Schema Changes

### New Enum: OrganizationRole
```prisma
enum OrganizationRole {
  OWNER    @map("owner")     // Main account holder
  ADMIN    @map("admin")     // Can manage organization users  
  MEMBER   @map("member")    // Standard organization user
}
```

### Enhanced User Model
```prisma
model User {
  // ... existing fields
  
  // Organization fields
  organizationRole     OrganizationRole? @default(OWNER) @map("organization_role")
  organizationName     String?           @map("organization_name") @db.VarChar(255)
  
  // ... existing parentUser relationships
}
```

## Data Access Patterns

### Before (Single User)
```typescript
// Get quotes for specific user
const quotes = await prisma.quote.findMany({
  where: { userId: currentUserId }
})
```

### After (Organization-Scoped)
```typescript
// Get quotes for entire organization
const organizationUserIds = await getOrganizationUserIds(currentUserId)
const quotes = await prisma.quote.findMany({
  where: { userId: { in: organizationUserIds } }
})
```

## Authentication Changes

### Enhanced JWT Payload
```typescript
interface JWTPayload {
  userId: string
  email: string
  role: 'CUSTOMER' | 'ADMIN'
  organizationRole: 'OWNER' | 'ADMIN' | 'MEMBER'
  organizationId: string    // Main account user ID
  organizationName: string
}
```

## Migration Strategy

### Phase 1: Database Migration
1. Add new fields to User model
2. Create organization roles enum
3. Migrate existing users as organization owners
4. Create Demo and Vinay as organization members

### Phase 2: Helper Functions
1. `getOrganizationUserIds()` - Get all user IDs in organization
2. `getOrganizationInfo()` - Get organization details
3. `hasOrganizationPermission()` - Check role-based permissions

### Phase 3: Authentication Updates
1. Update JWT payload structure
2. Modify `getAuth()` function
3. Update middleware for organization context
4. Add organization-aware route protection

### Phase 4: Data Layer Updates
1. Update all query functions in `lib/quotes.ts`
2. Update all query functions in `lib/orders.ts`
3. Update all query functions in `lib/invoices.ts`
4. Add organization-scoped summary functions

### Phase 5: API Updates
1. Update existing API endpoints
2. Create organization management endpoints
3. Add role-based permission checks
4. Update error handling for organization context

### Phase 6: Frontend Updates
1. Update user context with organization data
2. Create organization management UI
3. Add role-based UI visibility
4. Update user profile with organization info

### Phase 7: Testing
1. Unit tests for helper functions
2. Integration tests for data isolation
3. E2E tests with Playwright
4. Permission testing for different roles

## Implementation Plan

### Week 1: Foundation
- [ ] Database schema updates
- [ ] Migration scripts
- [ ] Helper functions
- [ ] Basic unit tests

### Week 2: Authentication
- [ ] JWT updates
- [ ] Auth function updates
- [ ] Middleware updates
- [ ] Authentication tests

### Week 3: Data Access
- [ ] Query function updates
- [ ] Library function updates
- [ ] Data isolation tests
- [ ] Performance validation

### Week 4: API Layer
- [ ] Existing endpoint updates
- [ ] Organization management APIs
- [ ] Permission enforcement
- [ ] API integration tests

### Week 5: Frontend
- [ ] User context updates
- [ ] Organization management UI
- [ ] Role-based UI features
- [ ] E2E testing

### Week 6: Testing & Deployment
- [ ] Comprehensive testing
- [ ] Load testing
- [ ] Security testing
- [ ] Production deployment

## File Changes Required

### Database
- `prisma/schema.prisma` - Add organization fields
- `prisma/migrations/` - Create migration files

### Authentication
- `lib/auth.ts` - Update auth functions
- `middleware.ts` - Add organization context

### Data Access
- `lib/quotes.ts` - Organization-scoped queries
- `lib/orders.ts` - Organization-scoped queries
- `lib/invoices.ts` - Organization-scoped queries
- `lib/organization.ts` - New helper functions

### API Endpoints
- `app/api/quotes/route.ts` - Update existing endpoints
- `app/api/orders/route.ts` - Update existing endpoints
- `app/api/organization/` - New organization management APIs

### Frontend
- Context providers - Update user context
- Settings pages - Add organization management
- Components - Role-based visibility

### Testing
- `tests/organization.spec.ts` - Organization tests
- `tests/permissions.spec.ts` - Permission tests
- Unit tests for all helper functions

## Risk Mitigation

### Data Safety
- Full database backup before migration
- Migration rollback procedures
- Staged deployment process

### Performance
- Query optimization for organization scopes
- Indexing strategy for multi-user queries
- Performance monitoring and alerts

### Security
- Data isolation verification
- Permission boundary testing
- Security audit of all endpoints

### Compatibility
- Backward compatibility maintenance
- Feature flags for gradual rollout
- Fallback mechanisms for edge cases

## Success Criteria

1. **Data Isolation**: Organizations can only access their own data
2. **Permission Control**: Role-based access works correctly
3. **Performance**: No significant performance degradation
4. **User Experience**: Seamless transition for existing users
5. **Scalability**: System can handle multiple organizations

## Rollback Plan

If issues arise during deployment:

1. **Immediate**: Use feature flags to disable organization features
2. **Database**: Rollback to previous schema version
3. **Code**: Revert to previous authentication and query patterns
4. **Verification**: Run full test suite to ensure system stability

## Support Documentation

### For Developers
- Code examples for organization-scoped queries
- Permission checking patterns
- Testing guidelines

### For Users
- Organization management guide
- User role explanations
- FAQ for common organization questions

---

**Status**: 🚧 In Progress  
**Last Updated**: 2025-01-20  
**Next Review**: After Phase 1 completion