# Ekhaya Businesses M1 — Owner Decision Record
**Date:** 16 December 2026  
**Status:** Owner-directed defaults accepted for M1 planning; technical verification and implementation approval remain separate gates.  
**Branch:** `architecture/ekhaya-businesses-m1-contracts-20261216`

This record captures the owner's instruction to proceed with the recommendations in the M1 wire contract. It resolves the six open product/architecture decisions for planning. It does not authorise production changes, migrations, deployments, provider configuration or secret handling.

## 1. Accepted decisions

| Decision | Accepted default | Boundary |
|---|---|---|
| POS pilot location model | One POS business/location for the first pilot | Keep schema extensible; do not introduce branch/location migration now. Revisit only when multi-location is a confirmed requirement. |
| POS pilot roles | Owner-only access for the first pilot | Do not advertise or grant manager/cashier workflows as production-ready. Staff roles remain a later additive capability. |
| EFT and booking-origin privacy | Replace public disclosure with privacy-preserving server-side flows | Do not expose bank account details or merchant booking-origin address through anonymous lookup endpoints. |
| Checkout payment readiness | Block online checkout/payment methods whose provider connection is `not_tested` | Require sandbox verification and end-to-end callback/confirmation tests. EFT remains a separately labelled manual-payment path. |
| Loyalty | Keep Hub and POS loyalty ledgers separate for v1 | No shared wallet or cross-channel redemption. |
| Notifications | Reuse existing approved SMTP and WhatsApp provider arrangements only | No new paid provider, sender, account, or subscription; do not change credentials without approval. |

## 2. Execution evidence captured

### POS production Neon — verified read-only
Project `patient-fire-76916232`; database `ekhaya_pos`; branch `br-gentle-bar-bhcb7974` (`main`).
- Production has `businesses`, `business_memberships`, `auth_user`, `auth_session`, `sales`, `products`, `sale_items` and `inventory_movements`.
- A unique index on membership `user_id` enforces one POS business per user.
- Membership role constraint permits only `owner`.
- No branch/location table appeared in the inspected inventory.
- Sales and inventory movement idempotency constraints exist.
This supports the one-location, owner-only pilot schema decision, but API/session guards and negative authorization tests still require source review.

### Elevate production vs isolated branches — verified read-only
Canonical Neon project `polished-sky-43270479`, database `ekhaya_elevate`; production main `br-ancient-mouse-bhvpmdlq`.
- Production main uses `elevate_users` and `elevate_auth_sessions`; sessions reference the native Elevate user UUID. The inspected production inventory has no `business_memberships` table and no Drizzle migration ledger table.
- Production `elevate_users` has unique normalized email, password hash, verification/status state; `elevate_auth_sessions` has unique token hash and expiry.
- Isolated branches `br-soft-wind-bhdckhmu` and `br-noisy-smoke-bhn9gmci` use `users` plus `business_memberships`. Memberships are unique by `(business_id,user_id)), support multiple business associations per user, and allow roles `owner`, `admin`, `merchant`, `viewer`.
- Their Drizzle migration ledgers contain 7 and 13 rows respectively; the first seven migration hashes match, while the test branch includes six additional ledger entries. The production main branch has no corresponding Drizzle ledger table in the inspected inventory.
**Conclusion:** production and isolated identity architectures differ. Do not promote the isolated identity schema or backfill ownership by email. A safe account-claim design, explicit native-to-central identity mapping, session rotation/revocation, deterministic owner membership backfill, exact migration source/hash comparison and rollback plan are required first. No data rows were moved and no schema was changed.

Detailed audit: [Elevate production identity reconciliation](https://github.com/Luxolog/ekhaya-commerce-platform/blob/architecture/ekhaya-businesses-m1-contracts-20261216/docs/architecture/ekhaya-elevate-production-identity-reconciliation-2026-12-16.md).

### Hub — PR descriptions reviewed, implementation not verified
Open PR descriptions report checkout, collection/delivery, PayFast/EFT, stock reservation, fulfilment and SMTP work. These are draft/unmerged claims, not proof of live functionality. Public EFT disclosure, booking-origin disclosure, travel-slot parity and fail-closed `not_tested` provider handling still need exact source/RPC review.

### Central Supabase — blocked
Canonical project `itxxnhcjjiynrmivexcb`. Connected account returned a permission error on read-only SQL. Live `owner_portal` schema, policies, grants, constraints and app registry remain unverified. No permission changes attempted.

### Repository/CI and notifications
Branch discovery succeeded, but prior commit detail and CI calls returned 404 for queried references. No passing CI is claimed. Existing SMTP/WhatsApp configuration and delivery receipts were not inspected; no delivery claim is made.

## 3. Remaining technical follow-through
1. Restore authorised read-only Central Supabase access and verify `owner_portal` schema, RLS, grants, constraints and app registry.
2. Inspect Hub anonymous EFT and booking-origin RPC/view paths; specify privacy-safe replacement and booking travel-slot parity.
3. Verify Hub checkout handling for `verified`, `not_tested`, `failed`, `revoked` and missing providers.
4. Review POS application session-to-membership checks and authenticated negative tests.
5. Verify existing SMTP/WhatsApp configuration and delivery evidence without exposing secrets.
6. Capture exact repository branch heads, PR head SHAs and CI status.
7. Reconcile Elevate native auth with the isolated membership model using an account-claim, mapping, migration preflight, backfill preview and rollback design; do not apply changes yet.

## 4. M1 acceptance gate
M1 can be proposed for acceptance only when central identity/app mapping/entitlements are verified; native tenant boundaries are tested; POS owner-only access is evidenced at DB and app layers; Hub booking travel availability matches submission validation; EFT and booking-origin disclosure is privacy-safe; untested payment providers are blocked; event signing/replay/idempotency/tenant validation are tested or have explicitly accepted residual risks; provider delivery claims are evidenced; and exact source commit/CI snapshots are recorded.

Documentation acceptance does not equal production readiness. M2 implementation remains gated by explicit approval for code/schema changes. No database migration, deployment, merge, provider/secret/DNS change, or data movement is authorised by this record.


## 5. Follow-up source review — 16 December 2026

### Hub PR #38 — exact changed-file patches reviewed
Repository `Luxolog/Ekhaya-ecommerce-`, PR #38, draft/unmerged. Changed-file list was retrieved and exact patches were inspected for PayFast start, PayFast ITN, checkout page/client and the two EFT/checkout hardening migrations.

- PayFast start now requires an order in `unpaid` or `pending` state, requires `payment_method='payfast'`, and accepts a provider connection only when `connection_status='verified'` or the stored environment is `sandbox`. It reuses a pending transaction or recovers a concurrent insert. This is source-level evidence only; sandbox transaction acceptance remains unverified.
- PayFast ITN now checks stored order existence, ZAR currency and transaction/order amount equality before its database confirmation RPC. It validates the callback source by resolving PayFast host IPv4 addresses and comparing against the request's `x-real-ip`; deployment proxy/header trust and real callback behaviour still require verification. It attempts customer email delivery after confirmation; this does not prove SMTP delivery.
- Checkout page reads EFT settings from the public `storefront_eft_settings` view and selects configured payment methods. Checkout RPC source in PR #38's migration checks provider readiness and separately handles manual EFT.
- **EFT privacy remains unresolved:** migration `20261215140000_harden_public_eft_view_and_indexes.sql` sets `security_invoker=true`, but grants `anon` column-level SELECT on the base EFT settings including bank name, account name, account number, branch code and payment instructions, and creates a public policy for enabled EFT settings on published stores. This still exposes merchant bank details to anonymous visitors. It does not satisfy the accepted rule that bank details are revealed only in a validated pending-EFT payment flow. Treat as a release blocker; design a safe order-bound disclosure path before approval.
- Migration `20261215150000_revoke_legacy_checkout_and_trigger_rpc_grants.sql` revokes anon/authenticated access to the legacy checkout function and selected trigger helpers. It does not by itself prove the full RPC ACL set is safe.
- No PR merge, migration application, deployment or live checkout test was performed.

### POS repository boundary wording
The current `development` README in `Luxolog/Ekhaya-POS` describes POS as a standalone application and explicitly says “It is not part of Ekhaya Hub.” It separately confirms Neon is isolated, server-side ownership checks are required, and signed read-only Owner Portal reporting endpoints are intended. Preserve the separate Neon operational database, but reconcile the product documentation and integration contract with the accepted Central Platform model: POS remains its own operational application/database while participating in the connected Ekhaya Businesses ecosystem. Do not collapse its database into Hub or imply that a read-only Owner Portal API provides full Hub/POS operational integration.

### Follow-up status
- Central Supabase read-only access was retried and again returned a permission error; no access changes attempted.
- GitHub code search returned no indexed results for the queried Elevate/POS terms; no source paths or guards are inferred from empty search results.
- Hub PR #38 exact changed-file list and selected patches are now confirmed; PR remains unmerged.
- Elevate identity migration preflight remains blocked on exact source migration and auth-flow comparison, account-claim design, native-ID mapping, session handling, collision plan, backfill preview and rollback evidence.


## 6. Execution checkpoint — 17 December 2026 (master-plan reconciliation)

The user reaffirmed the uploaded Ekhaya Businesses Milestone Execution Master Plan v1.1 as governing delivery sequence and requested continuation of outstanding work only, without duplicate work or new features. The plan defines M0–M7 and says milestones require observable acceptance evidence; it prohibits unapproved writes, merges, preview/production deployments and database consolidation. This checkpoint follows existing M0/M1 work; it does not restart either milestone.

### New evidence recorded
- Latest accessible Hub main commit returned by GitHub: `e71b4654e42dffc165cbb53bbf8b6f57399cff49` (removes a preview checkout client accidentally committed to default branch). Its GitHub Actions run #1471 completed successfully. CI success does not establish live checkout/privacy acceptance.
- Latest accessible POS commit in the repository's recent commit listing: `98f88c85548ba6edac291e198f6494f37ff1123b` (Owner Analytics reporting contract, 11 Dec). No workflow runs were returned for this SHA. The POS README and product specification remain contradictory to the accepted ecosystem scope: both describe POS as standalone and explicitly exclude Hub integrations as a dependency. Keep Neon and its operational ownership; reconcile scope text and signed read-only central API contract, not by creating duplicate POS features.
- Latest accessible Elevate commit in the recent commit listing: `5dbe8d93103ca1835ddb11b9048a16e93634fab5` (consent-based analytics, 13 Dec). No workflow runs were returned for this SHA. The canonical main README still labels the app foundation scaffold in progress/no production deployment, while milestone-1-foundation README documents a separate newer registration/auth/membership flow. Production-vs-isolated schema mismatch remains a migration blocker; exact source code search returned no indexed matches, so no auth guard/migration equivalence is claimed.
- Central repository commit `a83fb71a62dedf365c1019062a88a1dd20a35661` (13 Dec, Elevate registration/access/navigation fixes) has a successful security scan run #2435; latest M1 documentation commit `94bb028944be3a1077c7394563c0f23c7a36dde1` has security scan #2494 success. These are repo-specific scans, not full platform acceptance.
- Central Supabase project `itxxnhcjjiynrmivexcb` read-only queries were retried against the connected Ekhaya Central Platform account and still failed with permission denied. Schema/registry counts and integration key constraints are therefore not freshly revalidated in this checkpoint.
- Hub PR #38 exact patch review remains the current source-level evidence: online payment route gates PayFast order/payment state and verified/sandbox provider; ITN validates amount/currency/order before confirmation. No sandbox round trip, real proxy/header trust check, SMTP delivery or browser journey was executed.
- Hub EFT view still exposes merchant account details to anonymous SELECT in the proposed migration; unresolved release blocker. Public booking-origin disclosure and travel-slot-vs-submission parity still need source acceptance. No exact newer source path was found via repository search; do not guess.
- GitHub code search returned no indexed matches for the queried Elevate identity/membership, POS owner/session guard, Hub booking travel-window or not_tested provider terms. This is an access/indexing limitation, not proof those files or features do not exist.

### Work status against v1.1 milestone sequence
- M0: Evidence register is ready for acceptance but not marked Completed; exact latest head/CI matrix and complete env/deployment inventory remain incomplete.
- M1: Owner defaults and wire/event/acceptance contract docs exist; technical acceptance is blocked by Central access, Hub privacy/readiness gaps, POS app-layer guard evidence, Elevate production identity mismatch, and missing system-level test evidence. Do not reopen canonical project choices.
- M2–M7: Not started for integrated implementation / acceptance; dependent on M1 acceptance. No central identity mapping has been created and no cross-database integration code has been added.

### No duplicate/new feature work
This session only audited existing files, branch/commit/CI records and source patches, and updated this existing M1 decision record. No new product feature, duplicate registry, app rebuild, production database write, migration, data backfill, merge, deployment, DNS, environment or secret change occurred.

### Next outstanding execution queue (same plan, no scope expansion)
1. Complete Hub source-level privacy/readiness corrections in an isolated, reviewable PR: remove anonymous EFT bank-detail access; make booking-origin calculation server-side; align slot availability with submission travel-window validation; reject not_tested online provider connections. No production migration or merge.
2. Complete Hub PR #38 staging acceptance plan/evidence in a non-production test environment already available; verify customer-to-merchant journey, PayFast sandbox callback/proxy trust, email status, collection/delivery and reservation lifecycle. No deployment without approval.
3. Complete POS source-level tenant guard review and CI/browser acceptance against existing development/isolated DB; keep owner-only first pilot and Neon. Reconcile README/Product Spec contradictions to the approved central-platform integration contract; do not add staff/multibranch features.
4. Complete Elevate exact migration/auth source comparison and safe identity-claim/backfill/rollback design using isolated branches only; no production migration or email-based account linking.
5. Restore authorised Central Supabase read-only connector access; then verify existing schema, constraints, RLS/grants and registry state before any M2 proposal.
6. Close M0 exact branch-head/CI/environment evidence matrix and propose M0 acceptance only when those gaps are explicitly recorded.
7. After M1 technical acceptance and separate explicit implementation approval, proceed M2, then M3–M7 in the master plan order. Do not claim pilot-ready until acceptance tests pass.


## 7. Continued source audit — POS and Elevate exact implementation paths

### POS API authorization — development head `c0c67c68c5f009ede497c01dd44c761491ea3972`
Read-only review of:
- `src/app/api/business/route.ts`
- `src/app/api/sales/route.ts`
- `src/app/api/products/[id]/inventory/route.ts`
- `src/lib/auth.ts`

Findings:
- All three business/sales/inventory routes call Better Auth `auth.api.getSession` and return 401 without a session.
- They derive the business ID server-side from `businessMemberships.userId = session.user.id`; sales and inventory queries/updates are scoped to that derived business ID, including product IDs, and do not accept a client business ID as authority.
- Business onboarding checks whether a membership already exists and handles the one-business-per-user unique constraint; production DB schema also enforces one business per user. The source helper takes the first membership row, so the owner-only/single-business invariant is a critical assumption. If multiple memberships ever become allowed, route selection must become explicit and authorized rather than silently taking the first.
- Sale creation hashes normalized payload server-side, checks replay key/hash, locks business/subscription/product rows, validates stock and inserts stock movement within a transaction. Inventory adjustment similarly scopes by membership, locks product and uses idempotency key plus request hash. This is positive source evidence for same-business transaction/stock integrity.
- Auth config enforces a strong secret and production SMTP requirement (with an explicit CI bypass), email verification when SMTP is configured, session expiry and auth rate limiting.
- This is source review only. No authenticated browser/API negative tests, duplicate-event concurrency tests or full cross-tenant acceptance suite ran. No owner-only role check is independently visible in these routes; the DB's owner-only role constraint and single-business model are the current relied-upon controls. Need test and verify schema/role constraints before claiming authorization acceptance.

### Elevate exact isolated identity implementation
The `milestone-1-foundation` branch tree exposes `src/lib/auth.ts` and `drizzle/0002_identity_and_memberships.sql`; the canonical `main` tree does not contain these same paths at the audited commit. Isolated branch code uses `users` and `auth_sessions`, hashes opaque cookie tokens with SHA-256, validates session expiry/revocation and active user status, and migration 0002 adds normalized-email uniqueness, session/token tables and business memberships with owner/admin/merchant/viewer roles. This confirms the isolated implementation is a distinct identity subsystem—not a migration-ready extension of production's `elevate_users`/`elevate_auth_sessions` model. No source-level safe account-claim or mapping flow was found in these inspected files. Do not copy the isolated migration to production or link accounts by email.

### Updated acceptance blockers
- POS: source tenant scoping looks promising and sale/stock idempotency logic exists; still needs role/tenant negative tests, concurrency replay tests, CI evidence on exact head and README/Product Spec contract correction. Do not add staff/multi-business features.
- Elevate: production/isolated identity reconciliation remains blocked; source comparison confirms different auth models and membership tables. Requires explicit existing-user account-claim and native ID mapping design, migration ledger/source hash comparison, collision and rollback tests before any production migration.
- No source/app/database changes made in this pass; this is an audit-only continuation of the existing M0/M1 work.


### CI snapshot after source audit
- POS development head `c0c67c68c5f009ede497c01dd44c761491ea3972`: GitHub Actions push CI run #425 completed successfully (run ID 49144685489). This is build/CI evidence, not cross-tenant, authenticated browser, concurrency, or live acceptance evidence.
- Elevate canonical main head `5dbe8d93103ca1835ddb11b9048a16e93634fab5`: no push or pull-request workflow run was returned for that exact SHA in the connector query. Do not infer CI pass or failure from the empty result.
- No staging or production environment was accessed or changed.


## 8. Next outstanding Hub privacy task opened — 17 December 2026

Continued on the first queued Hub checkout/privacy blocker, without starting a new feature.
- Re-read PR #38 exact patch for `20261215140000_harden_public_eft_view_and_indexes.sql` and checkout/payment page patches. Confirmed the public EFT view remains unsafe: `anon` is explicitly granted underlying bank-detail columns and the policy exposes them for enabled EFT on published stores; `security_invoker=true` does not remedy explicit underlying grants/policy.
- A `REQUEST_CHANGES` review submission was attempted but GitHub rejected it because the connected user authored the PR. No review was posted.
- Created existing-repo issue #40, **Blocker: prevent anonymous EFT bank-detail disclosure in checkout**, with evidence, scoped correction, order-bound server-side disclosure conditions, and acceptance tests. Link: https://github.com/Luxolog/Ekhaya-ecommerce-/issues/40
- Issue scopes only the existing checkout security fix: public checkout gets non-sensitive EFT availability; bank details are shown only after order creation on a matching pending unpaid EFT order. No new feature, production migration, merge or deployment.
- Application code has not yet been changed. Next action is implement this issue in an isolated reviewable branch/PR and run CI + SQL/API acceptance tests, then continue the remaining Hub booking-origin/travel-window/provider-readiness blockers in sequence.


## 9. Next Hub booking correctness/privacy blocker opened — 17 December 2026

- Opened Hub issue #41 after continuing the queued readiness audit: https://github.com/Luxolog/Ekhaya-ecommerce-/issues/41
- Scope is existing booking behavior only: availability must use the same service/travel windows and 15-minute traffic buffer as submission; public callers must not retrieve merchant service-origin address; travel estimate must be calculated server-side; preserve existing validation and advisory-lock race protection.
- Acceptance tests cover slot conflict detection, consistency between advertised and submitted availability, server-side estimate/buffer, no public origin leakage, and regression for blackout/store/service validation and concurrent booking safety.
- No application code, production migration, merge or deployment changed in this step. Implementation remains outstanding in an isolated reviewable patch with CI evidence.
