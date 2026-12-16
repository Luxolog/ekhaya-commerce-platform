# Ekhaya Businesses — M1 Detailed Integration and Data Contracts

**Status:** Implementation-ready design draft; pending M1 acceptance  
**Date:** 16 December 2026  
**Governing scope:** Consolidated Master Execution Document v1.2  
**Repositories:** Hub, POS, Elevate and Price Checker only

> This document specifies target contracts. It does not claim that the described APIs, event handlers or schema objects already exist. Actual existing state is recorded in the M0 evidence register. No operational database writes, migrations, merges, secret changes or deployments are authorised.

## 1. Accepted architecture decisions

1. Retain the existing `owner_portal` schema in Supabase project `itxxnhcjjiynrmivexcb` as the logical central control plane.
2. Keep Price Checker operational tables in the same physical project but logically separated from `owner_portal`.
3. Retain Hub Supabase project `rlylfwvxxdzmicxjbiy`.
4. Retain POS Neon project `patient-fire-76916232`.
5. Retain Elevate Neon project `polished-sky-43270479`.
6. Canonical Elevate application repository is `Luxolog/ekhaya-elevate`. The commerce-platform repository retains Owner Portal oversight/reporting/compatibility only.
7. Preserve duplicate Hub-like project `bbhuplohlpxhyqvoiwel` unchanged and do not use it as Hub's source of truth.
8. Central business and workspace identifiers are canonical across apps. Native application primary keys remain authoritative within each application.
9. These decisions authorise documentation and design only, not migrations or deployment.

## 2. Canonical identity model

### 2.1 Identifiers

| Identifier | Authority | Meaning |
|---|---|---|
| `business_id` | `owner_portal.businesses.id` | Stable cross-application business identity. |
| `workspace_id` | `owner_portal.business_workspaces.id` | Stable workspace identity and tenant boundary. |
| `user_id` | Supabase Auth `auth.users.id` referenced by `owner_portal.portal_profiles`, `businesses.created_by`, `workspace_members.user_id` and `portal_account_links.portal_user_id` | Current central identity subject. It is not a separately provisioned identity table. Each app-local identity must be linked explicitly to this verified Auth UUID. |
| `membership_id` | `owner_portal.workspace_members.id` | User's membership in a workspace. |
| `application_key` | `owner_portal.business_products.product_key` | Existing canonical catalogue values are `ekhaya_hub`, `ekhaya_pos`, `ekhaya_elevate`, `price_checker`. `ekhaya_businesses` is the control-plane product, not one of the four operational apps. |
| `application_mapping_id` | `owner_portal.application_mappings.id` | Mapping to an application-native business/workspace/store/account. |
| `entitlement_id` | **Not present as a dedicated record in the inspected owner_portal schema** | Proposed future stable identifier for a workspace/application plan grant. Existing `workspace_modules` is module enablement, not a full subscription entitlement ledger. |

**Current schema facts:** `business_products` already contains `ekhaya_hub`, `ekhaya_pos`, `ekhaya_elevate`, `price_checker` and `ekhaya_businesses`. However, `portal_integrations.product_key` and `portal_account_links.product_key` currently allow only `ekhaya_hub` and `price_checker`. The exact compatibility change is therefore to expand those two CHECK constraints to allow `ekhaya_pos` and `ekhaya_elevate` while preserving existing values. No data migration is needed merely to add the permitted values, but any existing rows must be preflight-checked and the rollback must retain the old allowed values only after any POS/Elevate links are removed or retired. Do not change `business_products.product_key` primary keys.

### 2.2 Relationship cardinality

- One person may belong to multiple businesses.
- One business may have multiple workspaces (for example, outlets/branches where the product supports them).
- One workspace may have multiple members.
- One user may have one membership per workspace, with one or more explicitly assigned application roles.
- One workspace may have independent entitlements for each of the four applications.
- One central business/workspace may map to one or more native application records only where that application's domain model explicitly supports it. Mapping cardinality must be configured per application, not assumed globally.
- Native POS branch IDs, Hub store IDs and Elevate business/profile IDs remain native references.

### 2.3 Provisioning sequence

1. Authenticate the person through the approved central identity flow.
2. Verify the session server-side; never accept a user subject from a request body.
3. Create the central business record and initial workspace in one control-plane transaction.
4. Create an owner membership for the verified user.
5. Create an audit event for business/workspace creation.
6. Provision application mappings only when the corresponding native application business/store is created or explicitly linked.
7. Resolve product entitlement from the authoritative subscription/plan state.
8. Return only the workspace and application capabilities the caller is authorised to use.

Provisioning must be idempotent: a retried request with the same provisioning idempotency key must return the original result and must not create a second business/workspace.

### 2.4 Account linking

- Require proof of control of both identities: authenticated central identity plus authenticated app-local account, or a verified one-time linking challenge issued by the app.
- Store provider/app key, native subject ID, central user ID, linked-at, linked-by, status and audit reference.
- Enforce uniqueness for (application_key, native_subject_id) and prevent a native subject from being linked to multiple central users unless a documented account recovery procedure explicitly resolves it.
- Never auto-link by email equality.
- Unlinking requires re-authentication, ownership/administrator policy and audit; it must not orphan the only owner of a business.
- Suspended, revoked or deleted memberships deny future access even if an app-local session remains valid.

### 2.5 Membership lifecycle

States: `invited`, `active`, `suspended`, `revoked`.

- Invitations are workspace-scoped, expire, are single-use and bind to the verified recipient identity after acceptance.
- Owner transfer requires explicit confirmation and audit.
- Revocation immediately blocks new protected requests. Existing app sessions must re-check membership/entitlement on sensitive requests or use short-lived claims with revocation strategy.
- Business suspension blocks new app access without deleting operational records.
- Membership roles are not interchangeable with subscription entitlements.

## 3. Application mapping contract

Every mapping records (the first seven fields are present in the inspected schema; verification metadata and audit linkage below are proposed additions or associated audit records, not current columns):
- `application_mapping_id`
- `business_id`
- `workspace_id`
- `application_key`
- `native_tenant_type`
- `native_tenant_id`
- optional `native_workspace_type` / `native_workspace_id`
- `status` (`pending`, `active`, `suspended`, `retired`)
- `created_at`, `updated_at`, `verified_at`
- `created_by`, `verification_method`, `audit_event_id`

Mapping validation must confirm the native record exists and that the linking actor has permission to link it. Do not accept arbitrary native IDs from a browser without server-side ownership verification.

### Application-specific mapping

| Application | Native mapping target | Source of truth |
|---|---|---|
| Hub | Existing Hub store ID; any separate workspace/outlet ID only if present and verified | Hub owns store, storefront, catalogue, order and booking records. |
| POS | Existing Neon business ID and branch IDs where supported | POS owns sales, stock, cashier/staff and transaction records. |
| Elevate | Existing Elevate business/profile ID; keep its Hub store reference as a native foreign reference | Elevate owns goals, campaigns and growth records. |
| Price Checker | Existing authenticated user/seller/account subject and business context | Price Checker owns searches, comparisons, provider usage and credits. |

Do not force Hub's store, POS's business or Elevate's profile IDs into a single shared native ID column without recording native type and application key.

## 4. Authorisation contract

For every protected request, server-side policy must resolve:

1. Verified caller subject.
2. Active central user mapping.
3. Active business/workspace.
4. Active membership.
5. Required role/capability for the requested operation.
6. Active entitlement for the application/module.
7. Active native application mapping.
8. Native application tenant ownership.

Decision rule: **deny by default**. A valid app-local login alone does not establish access to a central workspace. A valid central membership alone does not bypass application-specific roles or entitlements.

Suggested role capability baseline:
- `owner`: full workspace administration and owner transfer.
- `admin`: workspace/app administration except owner transfer/billing ownership unless explicitly allowed.
- `manager`: delegated operational management.
- `staff`: assigned operational functions.
- `cashier`: POS transaction functions only.
- `viewer`: read-only permitted views.

Each application maps central roles to its own narrower permission set. Do not give cashier or staff owner/admin privileges.

## 5. Control-plane and Price Checker separation

Physical project: `itxxnhcjjiynrmivexcb`.

Logical domains:
- `owner_portal`: registry, workspace, memberships, account links, application mappings, entitlements, audit, integration configuration.
- Price Checker operational schema (currently `public`): search, cache, marketplace comparison, provider usage and product research.

Required safeguards before M2:
- Verify whether `owner_portal` is exposed through the Supabase Data API; explicitly restrict exposure to intended schemas.
- Confirm `anon` has no schema usage or table/function privileges for central registry.
- Confirm authenticated users cannot directly mutate central registry or invoke privileged functions.
- Keep service-role key only in trusted server runtime; rotate only through separately approved process if exposure is found.
- Verify all SECURITY DEFINER functions pin a safe search_path, validate the caller/actor from trusted server context, and have minimal EXECUTE grants.
- Verify Price Checker database roles/functions cannot read or mutate central registry outside approved interfaces.
- Document backup/PITR status, restore procedure, recovery owner and blast-radius implications for both logical domains.
- Do not claim isolation complete until these checks have evidence.

The current audit found all 12 inspected `owner_portal` tables have RLS enabled, but most core registry tables have no row policies; browser access must therefore remain server-mediated. The schema grants USAGE to authenticated and service_role, not anon. Four SECURITY DEFINER functions were observed to be service_role-only and to check active owner profile; their actor arguments must be derived from verified server context, not user input. Project-level Data API exposure, backup and recovery settings remain unverified.

## 6. API contracts

Exact deployed paths are intentionally not prescribed until the actual server routing in each repo is reconciled. The following logical operations are required:

| Operation | Caller | Required checks | Result |
|---|---|---|---|
| Create business/workspace | Authenticated central onboarding service | Verified subject; idempotency; create owner membership | Central IDs and initial owner membership |
| Accept workspace invitation | Invited authenticated user | Single-use token; expiry; recipient proof | Active membership |
| Revoke membership | Owner/admin | Role check; prevent orphaning owner | Revocation and audit |
| Link application tenant | Trusted app server or authorised owner flow | Native tenant exists; actor controls tenant; uniqueness | Active application mapping |
| Resolve application access | App server | Session, membership, role, entitlement, mapping | Allow/deny plus minimal scoped claims |
| Suspend workspace | Owner/platform admin | Explicit privileged role; audit | Workspace suspended |
| Record integration event | Authenticated app server | Signature, timestamp, nonce, mapping, idempotency | Accepted/duplicate/rejected |
| Read reporting aggregate | Elevate server | Workspace mapping; scoped source credentials; metric allowlist | Read-only aggregate with freshness/source |

Use stable error codes: `UNAUTHENTICATED`, `FORBIDDEN`, `WORKSPACE_SUSPENDED`, `MEMBERSHIP_REVOKED`, `ENTITLEMENT_REQUIRED`, `MAPPING_NOT_FOUND`, `MAPPING_CONFLICT`, `IDEMPOTENCY_CONFLICT`, `INVALID_SIGNATURE`, `REPLAY_DETECTED`, `SOURCE_UNAVAILABLE`.

Do not expose internal service errors, secrets or other tenants' identifiers in client responses.

## 7. Event envelope and reliability

Proposed versioned event envelope:

```json
{
  "event_id": "UUID",
  "event_type": "hub.product.updated",
  "schema_version": 1,
  "source_application": "hub",
  "business_id": "UUID",
  "workspace_id": "UUID",
  "native_tenant_id": "string",
  "source_record_type": "product",
  "source_record_id": "string",
  "idempotency_key": "string",
  "occurred_at": "ISO-8601 UTC",
  "correlation_id": "UUID",
  "payload": {}
}
```

Security headers should carry a key identifier, request timestamp, unique nonce and HMAC/signature over the canonical method/path/body digest. Secret rotation must support a short overlap of old/new key IDs and be separately approved.

Receiver algorithm:
1. Validate content type, size and schema version.
2. Resolve key ID and verify signature in constant time.
3. Reject timestamp outside the agreed replay window; store nonce for the window.
4. Resolve source application and central mapping.
5. Validate native tenant matches central business/workspace.
6. Insert event receipt under a unique idempotency constraint.
7. If duplicate with identical payload hash, return prior outcome without side effect.
8. If same idempotency key but different payload hash, reject as conflict and raise an audit/alert.
9. Apply domain operation in a local transaction and write an outbox/result record.
10. Retry only transient failures with bounded exponential backoff and jitter; permanent failures go to a dead-letter queue.
11. Expose event state and reconciliation details to authorised operators.

Recommended event states: `received`, `processing`, `succeeded`, `duplicate`, `retrying`, `dead_letter`, `rejected`. A delivery acknowledgement is not proof that downstream business effect succeeded.

## 8. Hub ↔ POS product and stock contract

### Ownership
- Hub is authoritative for Hub storefront products and online catalogue content.
- POS is authoritative for POS sale records and stock movements.
- Shared product identity uses an explicit mapping key; SKU/barcode alone is not guaranteed globally unique.
- Product availability/stock must not be overwritten by stale catalogue updates.

### Candidate events
- `hub.product.published`
- `hub.product.updated`
- `hub.product.archived`
- `pos.stock_movement.recorded`
- `pos.stock_snapshot.published`

Each event carries central business/workspace IDs, native IDs, product mapping ID, source version/updated_at, event ID and idempotency key.

### Conflict rules
- Product descriptive fields flow Hub→POS only for mapped products and explicitly subscribed fields.
- POS owns physical stock quantity and stock movements.
- Hub must not decrement POS stock independently from an online order unless a reservation/commit protocol has been designed and tested.
- For online order fulfilment that consumes POS-managed stock, use a reservation lifecycle: request → reserved/rejected → commit on paid/confirmed order → release on cancellation/expiry. A repeated request must return the original reservation.
- Reconciliation compares Hub's projected availability with POS's stock ledger/snapshot; do not repair by silently overwriting either source.
- Until acceptance passes, mark cross-app stock sync as deferred and use a documented manual reconciliation fallback.

## 9. Elevate reporting contract

Elevate remains canonical for growth goals, campaigns and its own operational analytics. Hub and POS remain authoritative sources for transactional metrics.

Reporting API must be read-only and return:
- business/workspace IDs,
- metric key and definition version,
- value and currency/unit,
- time interval and timezone,
- source application/source record watermark,
- generated_at and freshness status,
- actual/estimate/target classification,
- missing/partial source indicator.

Initial metric definitions:
- Hub gross order value, paid order count, cancelled/refunded order value, booking count and booking completion rate.
- POS gross sales, net sales, transaction count, refunds/voids, stock movement totals.
- Cross-source totals must explicitly define overlap/deduplication. Do not add a Hub order and the POS sale created to fulfil it as two distinct revenues unless accounting rules intentionally require that.
- Targets and manual inputs remain separate from actuals.
- Dummy/demo values must be labelled as sample data.

Elevate must not query Hub/POS databases directly from the browser. Use scoped server-to-server read endpoints or a documented reporting projection.

## 10. Price Checker entitlement and usage contract

Price Checker owns search requests, provider calls, cached marketplace results, supplier comparisons and search history. The control plane owns the entitlement decision and subscription access state where that is already part of the central registry.

Existing Price Checker schema already includes user-level `profiles`, `subscriptions`, `billing_plans`, `user_daily_usage`, `user_monthly_search_usage`, `user_free_search_usage`, `plan_search_allowances`, `search_credit_events`, `search_credit_allocations`, `api_usage_ledger` and `price_search_rate_limits`, as well as marketplace cache/history and refresh-queue structures. These existing objects remain Price Checker-owned. Do not replace them with a new central usage ledger. M1 must define how a central workspace entitlement is mapped to an existing Price Checker native user/subscription and how a single user's searches are attributed where that user belongs to multiple workspaces.

Every billable search must:
1. authenticate the user and resolve workspace;
2. check active Price Checker entitlement and quota;
3. reserve/debit usage atomically or issue a unique usage reservation;
4. execute provider calls;
5. settle actual usage or release unused reservation on failure;
6. record provider, timestamp, query/result metadata and cost/credit units;
7. reject client attempts to alter quota or workspace ID.

Do not count a retry as a second user search if it is the same idempotent request, but record provider retry cost separately. Price Checker must not modify Hub/POS catalogue records.

## 11. Hub service booking contract

Configured Hub DB is authoritative. Existing booking tables and RPCs provide a partial foundation: service bookings, business opening hours, blackout windows, service product metadata/duration and travel estimate fields. Staff assignment and per-staff availability are not present in the configured schema.

Required logical model (exact table names to be chosen only after migration review):
- Service offering: store/business, linked Hub product or service identifier, title, description, duration, price, active status, buffer rules.
- Staff/service assignment: which staff may deliver which service.
- Staff availability: weekly schedule, exceptions, leave and blackout intervals.
- Booking: customer, service, assigned staff (nullable until assignment if workflow permits), start/end, status, price snapshot, address, travel estimate and consent.
- Booking event/audit: created, confirmed, rescheduled, cancelled, completed, no-show.
- Availability query: compute business hours ∩ staff availability − blackouts − existing bookings − required travel/buffer windows.

Booking invariants:
- Enforce no overlapping active bookings for the same staff/service resource.
- Re-check availability atomically at booking creation; slot display alone is not a reservation.
- Duration and price are snapshotted at booking time.
- Travel time is an estimate; apply configured buffer separately and display assumptions.
- Reschedule/cancel operations preserve history and trigger idempotent notification events.
- Support service variations (cleaning, sneaker care, other services) through data/configuration, not customer-specific code.
- Do not import duplicate project's schema as-is.

## 12. Loyalty contract

Loyalty is owned by the transactional application that owns the transaction: Hub order loyalty in Hub; POS sale loyalty in POS. Do not create a single cross-database points balance that can be spent concurrently in two apps.

Minimum logical records:
- loyalty program/settings per business,
- tenant-scoped customer account,
- earning/redemption rules with effective dates,
- append-only ledger,
- idempotency/source transaction reference,
- optional reward definitions.

Ledger entry types: `earn`, `redeem`, `adjustment`, `expire`, `refund_reversal`, `cancel_reversal`. Corrections are compensating entries, never edits to prior entries.

A redemption must reserve/consume points atomically with the transaction in the owning application. Define policy for pending/failed payment, refunds, partial refunds and chargebacks. Customer lookup and communications must respect consent and approved identifiers.

## 13. Discount contract

Discount engine is transaction-app-owned and evaluates server-side. Rule types:
- percentage,
- fixed amount,
- promotion,
- coupon,
- loyalty reward,
- manual manager discount.

Rule fields: tenant, code/type, amount/value, start/end, enabled state, channel, product/service/category eligibility, minimum spend, customer eligibility, per-customer/global usage cap, stacking group/priority, approval role and audit metadata.

At checkout/sale:
1. load active eligible rules server-side;
2. validate usage limits under transaction lock;
3. calculate discount against eligible lines;
4. apply stacking/priority deterministically;
5. enforce manager approval for manual overrides;
6. store immutable calculation snapshot, rule IDs/versions and applied amounts;
7. reverse/refund discounts according to documented partial-refund rules.

No client-provided discount total is trusted. Rounding and tax treatment must be specified per currency/business configuration.

## 14. Receipt contract

A receipt is a document representation of an existing transaction, not a transaction creator.

Receipt snapshot includes:
- source app, source transaction ID and business/workspace,
- unique receipt/document number,
- issue timestamp and timezone,
- business legal/display identity and contact details,
- line items, quantity, unit price, discount allocations,
- subtotal, configured taxes, total, currency,
- payment method/status/reference,
- cashier/staff where applicable,
- refund/void references where relevant.

Generate canonical data once; render PDF, print HTML and digital view from the same snapshot. Reprint/resend records actor/time/reason and uses the original source transaction. Never create a sale/order during document regeneration. Secure download links must be tenant-scoped, expiring and unguessable.

## 15. Shared notification contract

Logical interface:
- `enqueueNotification(tenant, channel, template, recipient, variables, source_reference, idempotency_key)`
- `getNotificationStatus(notification_id)`
- `retryNotification(notification_id)` (privileged and policy-limited)

Channels: email, WhatsApp. Per-business sender/provider settings are tenant-owned, but provider secrets are encrypted and server-only.

Statuses: `queued`, `attempted`, `provider_accepted`, `delivered` (only when provider supplies delivery receipt), `failed`, `suppressed`, `cancelled`.

Requirements:
- consent and opt-out checked immediately before dispatch;
- template/channel approval checked before send;
- retry transient provider failures only, with bounded backoff;
- idempotency prevents duplicate customer notifications;
- permanent failures surface actionable error codes;
- do not claim delivered on SMTP/API acceptance alone;
- receipt attachments/links are scoped, expiring and access-logged.

## 16. Migration specifications — no execution

Every proposed migration requires a separate change request with:
- current schema and exact objects affected,
- forward SQL and expected lock/downtime,
- preflight integrity queries,
- backup/PITR confirmation,
- rollback SQL or restore plan,
- post-migration validation queries,
- application compatibility sequence,
- owner and explicit approval.

Known candidate migrations:
1. Control-plane app-key constraints: expand account-link/integration key constraints to include canonical POS and Elevate keys; map existing Hub/Price Checker values without renaming IDs.
2. Entitlement model: confirm existing plan/subscription tables and add only missing app/workspace entitlement relationships.
3. Hub service staff model: add service/staff assignment and staff availability only after exact schema and RPC dependency review.
4. POS: do not copy PR #23 preview migrations to default Neon until PR review, isolated acceptance, backup/rollback and explicit approval.
5. Elevate identity: map legacy and newer branch identities; no destructive consolidation.
6. Notification adapter: only add shared abstraction after existing Hub/POS queue ownership and provider configuration are reconciled.

## 17. Open implementation questions (must be resolved by evidence, not guesses)

- Is the `owner_portal` schema exposed through Data API configuration, and which schemas are exposed?
- What are the actual Supabase backup/PITR and restore settings for the central/Price Checker project and Hub project?
- What exact entitlement/subscription objects currently exist in `owner_portal`, and how do existing Price Checker user-level subscriptions/allowances/credit ledgers map to workspace entitlements?
- What is the exact Hub booking RPC overload and its full security/availability semantics in the configured project?
- What are the full POS PR #23 migrations and acceptance test outcomes, including redemption, refunds and discount cases?
- Which Elevate identity model is canonical in the development branch, and what migration/backfill is required to preserve legacy users/businesses?
- Which app owns customer identity linking when the same customer buys online and in person? Business-scoped accounts must remain distinct unless a verified link is created.
- What email/WhatsApp providers, verified senders, credentials and template approvals exist? Delivery remains unverified until tested.
- Which exact industry template set is approved for this programme? Current catalogue evidence is incomplete against the six-industry list recorded in M0.

## 18. M1 completion rule

This design is not, by itself, proof of M1 completion. M1 remains `In progress` until the M0 evidence register is complete, open questions are resolved or explicitly deferred with owner/risk, all required contracts are internally consistent, and the acceptance matrix records actual evidence. M2 may be prepared but no database writes or implementation migrations may start without separate approval.


### 16.1 Exact Owner Portal application-key constraint migration specification (not executed)

Read-only catalog inspection confirmed these exact constraint names and current definitions:
- `portal_account_links_product_key_check` on `owner_portal.portal_account_links`: allows `ekhaya_hub`, `price_checker`.
- `portal_integrations_product_key_check` on `owner_portal.portal_integrations`: allows `ekhaya_hub`, `price_checker`.

The `owner_portal.business_products` catalogue already contains `ekhaya_hub`, `ekhaya_pos`, `ekhaya_elevate`, `price_checker` and `ekhaya_businesses`. The proposed forward change is limited to expanding the two CHECK constraints; do not rename product keys or alter existing rows.

Proposed forward SQL for a separately approved migration:

```sql
ALTER TABLE owner_portal.portal_account_links
  DROP CONSTRAINT portal_account_links_product_key_check;
ALTER TABLE owner_portal.portal_account_links
  ADD CONSTRAINT portal_account_links_product_key_check
  CHECK (product_key = ANY (ARRAY[
    'ekhaya_hub'::text,
    'ekhaya_pos'::text,
    'ekhaya_elevate'::text,
    'price_checker'::text
  ]));

ALTER TABLE owner_portal.portal_integrations
  DROP CONSTRAINT portal_integrations_product_key_check;
ALTER TABLE owner_portal.portal_integrations
  ADD CONSTRAINT portal_integrations_product_key_check
  CHECK (product_key = ANY (ARRAY[
    'ekhaya_hub'::text,
    'ekhaya_pos'::text,
    'ekhaya_elevate'::text,
    'price_checker'::text
  ]));
```

Preflight:
- Confirm both exact constraints still exist with the definitions above.
- Confirm no unexpected product_key values exist in either table.
- Confirm the business_products catalogue contains all four target app keys.
- Confirm there are no pending code paths that still expect only two products.

Post-validation:
- Read `pg_get_constraintdef` for both constraints and confirm all four keys are permitted.
- Attempt inserts for each app key only in a disposable isolated test database, never production.
- Confirm current Hub/Price Checker rows remain unchanged.
- Confirm POS/Elevate link records still require proof verification and active status.

Rollback:
- Only revert the two CHECK constraints to the original two-key set if there are no POS/Elevate rows in either affected table. If such rows exist, rollback must first retire/remove them through an approved, audited workflow; never force a constraint rollback that strands active account links or integrations.
- This change does not create a central entitlement table, invitation tokens or any application mappings.

No migration has been applied.


### 16.2 Missing central entitlement and invitation structures — target specification

The inspected schema does not contain a dedicated app subscription/entitlement table or single-use invitation-token table. `workspace_modules` is not a substitute for either.

Proposed logical entitlement record (exact table name and DDL subject to final M1 acceptance):
- `id` UUID primary key (`entitlement_id`).
- `workspace_id` FK to `business_workspaces.id`.
- `product_key` FK to `business_products.product_key`.
- `plan_key` and optional `source_subscription_ref`.
- `status`: `trialing`, `active`, `past_due`, `suspended`, `cancelled`, `expired`.
- `starts_at`, `ends_at`, `grace_ends_at`.
- `limits` and `features` as validated JSON configuration, not trusted client-supplied claims.
- `created_at`, `updated_at`, `created_by`, and audit reference.
- Unique active entitlement policy per (workspace_id, product_key) unless a documented multi-subscription model is approved.
- Indexes on (workspace_id, product_key, status) and ends_at.
- RLS enabled; no direct browser writes. Server-mediated reads/writes with actor and workspace checks.

Proposed invitation record:
- `id`, `workspace_id`, `invited_email`, `invited_role`, `token_hash` (never plaintext token), `expires_at`, `accepted_by`, `accepted_at`, `revoked_at`, `created_by`, `created_at`.
- Single-use token hash, expiry and email/identity proof enforced server-side.
- Invitation acceptance creates/activates the corresponding `workspace_members` row; invitation token is consumed atomically.
- Avoid duplicate active membership for same user/workspace.

Before adding either structure, inspect whether an equivalent subscription/invitation capability exists in application code or another central table. If found, map/reuse it rather than create a duplicate. No DDL has been executed.
