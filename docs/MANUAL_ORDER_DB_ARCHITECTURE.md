# Manual Order Creation Architecture (Direct DB)

This document explains how to create an order manually by writing directly to the database, based on `prisma/schema.prisma`.

It covers:
- Required entities and dependencies
- Mandatory fields per table
- Safe write sequence (transaction-first)
- Full lifecycle from creation to completion
- Optional but recommended records (notes, documents, invoices, notifications)

## 1) Core Data Model for Order Flow

Primary chain:
1. `users` (customer owner)
2. `organizations` (optional but recommended in B2B flow)
3. `quotes`
4. `quote_vehicles` (if vehicle-level tracking is needed)
5. `orders`
6. `order_notes` / `order_documents` (optional operations trail)
7. `draft_invoices` -> `invoices` -> `invoice_line_items` (billing stage)

Carrier-assignment side path (optional but common):
1. `carrier_quote_requests`
2. `carrier_quotes`
3. `orders.assigned_carrier_quote_id` + `orders.carrier_id`

## 2) Required Status Lifecycles

### Quote status lifecycle
- `requested` -> `sent` -> `accepted`
- For sourcing workflows: `sourcing_rates` -> `ready_for_review` -> `carrier_assigned`
- Terminal: `cancelled`

### Order status lifecycle
- `pending` -> `confirmed` -> `in_transit` -> `delivered`
- Alternate terminal: `cancelled`

### Invoice status lifecycle
- `unpaid` -> `processing` -> `paid`
- Alternate states: `overdue`, `cancelled`

## 3) Minimum Required Records Before Creating Order

## 3.1 `users` (required)
Must exist:
- `id`
- valid customer identity (`email`, `first_name`, `last_name`, `company`)

Used by:
- `quotes.user_id`
- `orders.user_id`
- invoice ownership and audit trail

## 3.2 `organizations` (optional at schema level, recommended in practice)
If your tenant/customer model expects org-level reporting, create/link:
- `organizations.id`
- `organization_memberships` linking customer user to organization

Then propagate `organization_id` into quote/order/invoice rows.

## 3.3 `quotes` (required for order creation)
`orders.quote_id` is required, so a quote row must exist first.

Minimum practical quote columns:
- `quote_id` (business ID, unique)
- `user_id`
- `pickup_address`
- `delivery_address`
- `status` (usually `accepted` before order creation)

Recommended:
- city/state/zip, pickup/delivery contacts
- `price_per_vehicle`, `total_price`
- `organization_id`

## 3.4 `quote_vehicles` (optional but recommended)
If order is vehicle-specific, create one or more vehicle rows and reference one via `orders.vehicle_id`.

## 4) Minimum Required Columns to Insert `orders`

From schema, hard-required columns:
- `order_id` (unique business key)
- `quote_id` (FK -> `quotes.id`)
- `user_id` (FK -> `users.id`)

Other fields are nullable/defaulted, but recommended at creation:
- `organization_id` (if used in quote/account)
- `vehicle_id` (if single-vehicle order tracking)
- `status` (default `pending`)
- pricing: `customer_price`, `price_per_vehicle`, `carrier_cost`, `margin`, `margin_percentage`
- ETA fields: `estimated_pickup_date`, `estimated_delivery_date`
- carrier fields: `carrier_id`, `carrier_name`, contacts

## 5) Safe Creation Sequence (Transaction Blueprint)

Always use one DB transaction for creation stage to avoid partial state.

Recommended sequence:
1. Validate FK prerequisites (`users`, `quotes`, optional `organizations`, `quote_vehicles`)
2. Insert `orders`
3. Insert initial `order_notes` (type `order_creation`)
4. Optionally update quote status to `carrier_assigned` or keep `accepted` depending on workflow
5. Optionally update customer rollups in `users`:
   - `total_orders += 1`
   - `active_orders += 1`
   - `last_order_date = now()`
6. Commit

## 6) SQL Skeleton (Creation Stage)

```sql
BEGIN;

-- 1) Validate quote belongs to user (and organization if required)
-- (Example check, run as SELECT before insert in your script layer)
-- SELECT id FROM quotes WHERE id = :quote_id AND user_id = :user_id;

-- 2) Create order
INSERT INTO orders (
  order_id,
  quote_id,
  user_id,
  organization_id,
  vehicle_id,
  status,
  customer_price,
  price_per_vehicle,
  carrier_cost,
  margin,
  margin_percentage,
  estimated_pickup_date,
  estimated_delivery_date,
  created_at,
  updated_at
) VALUES (
  :order_business_id,
  :quote_pk_id,
  :user_id,
  :organization_id,
  :vehicle_id,
  'pending',
  :customer_price,
  :price_per_vehicle,
  :carrier_cost,
  :margin,
  :margin_percentage,
  :est_pickup_date,
  :est_delivery_date,
  NOW(),
  NOW()
);

-- 3) Add audit note
INSERT INTO order_notes (
  id,
  order_id,
  content,
  type,
  author_id,
  author_name,
  is_internal,
  created_at,
  updated_at
) VALUES (
  gen_random_uuid()::text,
  currval(pg_get_serial_sequence('orders','id')),
  'Order created manually via DB runbook',
  'order_creation',
  :admin_user_id,
  :admin_name,
  true,
  NOW(),
  NOW()
);

COMMIT;
```

Note: `order_notes.id` is `cuid()` at app level, but for direct SQL you can use your own unique string strategy. If your DB does not support `gen_random_uuid()`, generate ID in script layer.

## 7) Carrier Assignment Stage

There are two valid patterns:

### A) Lightweight direct assignment
Set on `orders`:
- `carrier_id` (FK -> `carriers.id`)
- `carrier_name`, `carrier_contact`, `carrier_phone`, `carrier_email`
- optional `tracking_number`
- move status to `confirmed`

### B) Full sourcing traceability (recommended)
1. Create `carrier_quote_requests` (one per carrier asked)
2. Insert `carrier_quotes` responses
3. Select winning carrier quote
4. Update:
   - `orders.assigned_carrier_quote_id`
   - `orders.carrier_id`
   - `orders.status = 'confirmed'`
   - optionally `quotes.status = 'carrier_assigned'`

## 8) Fulfillment Stage (Operations)

Typical updates:
1. Pickup confirmed:
   - `orders.actual_pickup_date = now()`
   - `orders.status = 'in_transit'`
   - add `order_notes` type `pickup_complete`
2. Delivery completed:
   - `orders.actual_delivery_date = now()`
   - `orders.status = 'delivered'`
   - add `order_notes` type `delivery_complete`
3. On cancellation:
   - `orders.status = 'cancelled'`
   - optional `deleted_at` only for soft-delete semantics, not business cancellation

## 9) Billing Stage (Post-Delivery)

Two options:

### A) Draft first
1. Insert into `draft_invoices`
2. Insert `draft_invoice_line_items`
3. Promote to `invoices` + `invoice_line_items` when approved

### B) Direct final invoice
1. Insert into `invoices` (required: `invoice_id`, `order_id`, `user_id`, `issue_date`, `due_date`, `subtotal`, `tax_rate`, `tax_amount`, `total_amount`)
2. Insert one or more `invoice_line_items`
3. Start with `status = 'unpaid'`
4. On payment: set `status = 'paid'`, `paid_date`, and payment metadata

## 10) Documents and Compliance (Optional but Recommended)

- `order_documents`: BOL, delivery receipts, photos, damage reports
- `quote_documents`: pre-dispatch documents, per-vehicle attachments
- `invoice_notes` and `order_notes`: mandatory for auditability in manual flows

## 11) Data Integrity Checklist (Must Validate)

Before insert:
- `quotes.id` exists and is not soft-deleted (`deleted_at IS NULL`)
- `users.id` exists and is active for your business rules
- if `organization_id` provided, it exists
- if `vehicle_id` provided, it belongs to same quote
- unique IDs not reused (`order_id`, later `invoice_id`)

After each lifecycle update:
- status transitions are legal
- timestamps align (`actual_delivery_date >= actual_pickup_date`)
- pricing math is consistent:
  - `margin = customer_price - carrier_cost`
  - `margin_percentage = margin / customer_price * 100` (guard zero)

After billing:
- invoice totals match line items + taxes
- user-level aggregates (`total_orders`, `active_orders`, `total_spent`, `current_balance`) remain consistent with reporting logic

## 12) End-to-End Stage Map (From Create to Last Stage)

1. **Pre-checks**: user, quote, org, vehicle, carrier availability
2. **Order Creation**: insert `orders` + `order_notes(order_creation)`
3. **Carrier Assignment**: assign directly or via request/quote pipeline
4. **Confirmation**: set order `confirmed`; notify customer/carrier if needed
5. **Pickup**: set pickup actual date, note event
6. **Transit**: status `in_transit`, tracking updates
7. **Delivery**: set delivery actual date, status `delivered`, note event
8. **Billing**: create invoice, line items, payment progression
9. **Closure**: reconcile aggregates, archive docs/notes, optional feedback metrics

## 13) Recommended Operating Rules for Manual DB Writes

- Use service account + restricted SQL role for manual operations
- Enforce transaction boundaries for every stage
- Never skip notes when changing status manually
- Keep business IDs (`quote_id`, `order_id`, `invoice_id`) unique and human-traceable
- Prefer idempotent scripts (check by business key before insert)
- Capture who changed what (author IDs/names in notes)

---

If needed, this can be extended into:
1. a fully executable PostgreSQL migration-safe script set, and
2. a “dry-run validator” SQL script that checks all prerequisites before any insert/update.
