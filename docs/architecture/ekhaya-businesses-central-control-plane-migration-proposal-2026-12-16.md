# Central Control-Plane Migration Proposal (NOT EXECUTABLE)
Date: 2026-12-16
Status: Design proposal only — no SQL in this document has been applied.
Target: Existing Supabase project `itxxnhcjjiynrmivexcb`, schema `owner_portal`.
Branch: `architecture/ekhaya-businesses-m1-contracts-20261216`

## 1. Safety boundary

This is a review artifact, not an approved migration. Do not paste or run the SQL against a connected project. No production writes, schema changes, grants, policies, backfills, function deployments, merges or releases are authorised by this proposal.

The existing `owner_portal` business/workspace/membership tables remain canonical. Do not create parallel business, workspace, membership, user or subscription tables in the four app databases. Existing app-native user IDs and tenant IDs remain unchanged.

## 2. Target contract

- Central identity: verified `auth.users.id` (Supabase Auth).
- Canonical tenant keys: `businesses.id` and `business_workspaces.id`.
- Apps: `ekhaya_hub`, `ekhaya_pos`, `ekhaya_elevate`, `price_checker`.
- Central entitlements decide whether a workspace may use an app.
- App-native ledgers continue to own consumption, transactions, inventory, orders, bookings and operational records.
- No email-based account matching or automatic identity linking.
- Native application subject/tenant references are opaque strings and are never treated as central UUIDs.

## 3. Preflight gates (must all pass before migration review)

1. Export and retain the current schema, constraints, grants, policies, functions and dependencies for `owner_portal`.
2. Confirm backup/PITR status and demonstrate a restorable recovery point; record the evidence.
3. Re-read the live definitions of `portal_account_links`, `portal_integrations`, `application_mappings`, `workspace_modules`, and all related functions.
4. Inventory existing rows and duplicate candidates for every proposed unique key. Do not auto-resolve collisions.
5. Confirm the app product-key values against all four deployed codebases.
6. Confirm Data API exposed schemas and service-role secret handling.
7. Run the test suite on an isolated clone/branch with production-like grants and RLS. Never use production as the first test target.
8. Stop if the schema differs from the inspected contract or any preflight is inconclusive.

## 4. Proposed additive entitlement ledger

Proposed table: `owner_portal.workspace_app_entitlements`.

| Column | Proposed type | Contract |
|---|---|---|
| id | uuid | primary key, generated |
| workspace_id | uuid | required FK to existing `business_workspaces.id`, restrictive delete |
| product_key | text | one of the four canonical app keys |
| plan_key | text | app-owned plan identifier, validated by app contract |
| status | text | trial, active, grace, suspended, cancelled, expired |
| starts_at | timestamptz | required |
| ends_at | timestamptz | nullable; exclusive end boundary |
| limits | jsonb | non-authoritative display/config snapshot; app validates supported keys |
| source_subscription_ref | text | nullable opaque billing-provider/app reference |
| source_of_truth | text | controlled source label, no secrets |
| created_at / updated_at | timestamptz | audit timestamps |

Constraints and indexes proposed:
- CHECK product_key in (`ekhaya_hub`, `ekhaya_pos`, `ekhaya_elevate`, `price_checker`).
- CHECK status in the six listed states.
- CHECK `ends_at IS NULL OR ends_at > starts_at`.
- Index `(workspace_id, product_key, starts_at DESC)` and `(product_key, status, ends_at)`.
- Do not assume a single lifetime row per workspace/app. Preserve entitlement history. Enforce at most one currently effective entitlement only after a concurrency-safe policy is agreed; a partial unique index on status alone is insufficient because time windows overlap.
- Record every grant/revoke/renewal in the existing audit stream or a separately reviewed append-only entitlement event ledger. Do not silently overwrite billing history.

Effective access rule (server-side only):
`status IN ('trial','active','grace') AND starts_at <= now() AND (ends_at IS NULL OR ends_at > now())`, plus active workspace and active membership/role where relevant. Grace-period duration and permitted actions must be explicitly defined per app; do not infer them from plan names.

## 5. Existing mapping and account-link changes

### application_mappings
Retain the existing table and its `workspace_id`, `product_key`, `external_tenant_ref`, `external_workspace_ref`, `status` contract. Proposed additive fields:
- `verified_at timestamptz NULL`
- `verified_by uuid NULL REFERENCES auth.users(id)`
- `verification_method text NULL`
- `last_verified_at timestamptz NULL`

Proposed uniqueness is conditional on a preflight duplicate report:
- unique `(product_key, external_tenant_ref)` where external tenant ref is non-null and mapping is not disabled, if the app guarantees one central workspace per native tenant.
- unique `(workspace_id, product_key)` only if product tenancy is one-to-one and there are no valid multi-store/workspace mappings.
Do not add either constraint until all current data and app semantics are verified. No email-based joins.

### portal_account_links
Keep the existing table and proof-verification flow. Extend the product-key CHECK constraint to include POS and Elevate only after deployed callers and valid rows have been inventoried. Require:
- central user authenticated as `portal_user_id`;
- native app identity proven by an app-specific signed challenge or trusted server-to-server assertion;
- server-side verification records `proof_verified_at`, `linked_at`, and actor;
- revocation blocks future token exchange/access promptly;
- no link is created solely because email addresses match.

## 6. Product-key constraint proposal

The inspected CHECK constraints on `portal_account_links.product_key` and `portal_integrations.product_key` currently admit Hub and Price Checker only. The catalogue already lists Hub, POS, Elevate and Price Checker.

A later reviewed migration may replace each CHECK with the four canonical app keys. Before doing so:
- inspect all existing values and dependent functions;
- check all app integrations and UI enumerations;
- ensure no unsupported legacy key is present;
- preserve existing Hub and Price Checker rows unchanged.
Do not change the catalogue or constraints as part of this proposal.

## 7. Access-control proposal

- Revoke broad direct client access to registry tables unless a specific user-facing read path is justified.
- Keep mutations server-mediated through reviewed RPCs/Edge Functions.
- `service_role` is server-only and never shipped to browsers.
- Resolve actor IDs from verified auth/session context; never trust actor IDs supplied in JSON request bodies.
- Any SECURITY DEFINER function must use a fixed safe search_path, explicit schema-qualified objects, strict argument validation and explicit EXECUTE grants.
- Do not add broad RLS policies merely to clear advisor notices. Existing no-policy + no-direct-grant posture can intentionally provide default deny.
- Authenticated users receive only scoped, minimal read models for workspaces and memberships they belong to.
- Audit events must capture actor, workspace, product, action, outcome and correlation/request ID without credentials or payment secrets.

## 8. Migration sequence (future, gated)

A. Preflight-only report: row counts, duplicate candidates, constraints, dependencies, grants, policies, function definitions and backup evidence.
B. Add entitlement table and indexes; do not backfill or enable enforcement yet.
C. Extend product-key constraints after data/dependency validation.
D. Add verification metadata to mappings/links, preserving all existing references.
E. Add server-side read/check functions and service-mediated writes.
F. Populate mappings only through explicit, verified app-native claims; no inferred matching.
G. Shadow-evaluate entitlement decisions and compare with existing app access.
H. Enable enforcement one app at a time behind a reversible feature flag.
I. Run cross-app acceptance and rollback rehearsal.

Each stage requires a separate reviewed migration, isolated test evidence and explicit approval before touching any shared or production database.

## 9. Rollback plan

- Before enforcement: disable new server paths/feature flags; leave additive schema inert.
- After enforcement: turn off central entitlement enforcement per app and return to the app's documented legacy access check while preserving audit history.
- Do not drop entitlement or mapping rows during rollback.
- Do not reverse/drop columns until dependent versions are confirmed rolled back and a separate approval is given.
- If an identity link is wrong, revoke it and audit the correction; never merge or delete native user records as an automatic rollback.

## 10. Isolated acceptance test matrix

| Test | Expected result |
|---|---|
| Anonymous reads registry | denied |
| Authenticated user reads unrelated workspace | denied |
| Active member reads permitted workspace summary | only minimum scoped fields returned |
| User supplies another actor UUID in request | ignored/rejected; actor comes from verified session |
| Same email, different native user IDs | no automatic link |
| Unproven native identity link | rejected; no row activated |
| Valid proof for Hub/POS/Elevate/Price Checker | link can activate only for proven subject |
| Duplicate active mapping for same native tenant | rejected if agreed uniqueness contract applies |
| Expired entitlement | access denied |
| Suspended/cancelled entitlement | access denied |
| Future-start entitlement | access denied until start |
| Active entitlement + inactive workspace | access denied |
| Active entitlement + revoked membership | access denied for that user |
| Entitlement history | prior rows remain auditable after renewal/revocation |
| Disabled mapping or revoked account link | no app token/access |
| Cross-workspace ID substitution | denied; no data leakage |
| Service-role secret in client bundle | release-blocking failure |
| Concurrent entitlement changes | deterministic result; no duplicate effective grant |

## 11. App-specific integration assertions

- Hub: entitlement check does not replace store membership, checkout, order, booking or payment ownership.
- POS: entitlement check does not replace Neon Auth, POS business membership, sales or inventory rules.
- Elevate: entitlement check does not replace native Neon sessions or native business membership.
- Price Checker: entitlement check occurs before provider calls and before native credit reservation; native credit ledger remains the sole consumption authority. Cache hits, provider failures and refunds retain existing idempotent credit behavior.
- All four: central mapping uses explicit native subject/tenant references; no email matching.

## 12. Approval checklist

This proposal is ready for technical review only. It is not M1 acceptance and does not authorise migration execution. Required before implementation:
- [ ] preflight evidence complete;
- [ ] table/constraint/function definitions reviewed against current live schema;
- [ ] one-to-one vs one-to-many mapping semantics confirmed per app;
- [ ] grace-period and plan-key contract approved;
- [ ] security and rollback review passed;
- [ ] isolated tests pass;
- [ ] separate explicit approval for each shared/production write.
