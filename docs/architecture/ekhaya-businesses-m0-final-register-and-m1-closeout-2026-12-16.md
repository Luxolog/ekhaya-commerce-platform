# Ekhaya Businesses — M0 Final Evidence Register & M1 Closeout Record
**Date:** 16 December 2026  
**Governing scope:** Ekhaya Businesses Consolidated Master Execution Document v1.2 and the owner's M1 execution instructions.  
**Working branch:** `architecture/ekhaya-businesses-m1-contracts-20261216`  
**Scope:** Ekhaya Hub, Ekhaya POS, Ekhaya Elevate, Ekhaya Price Checker and the central control plane only.

> Read-only evidence and documentation closeout. This record does not authorise migrations, data writes/backfills, secret or environment changes, DNS changes, merges, previews or deployments.

## 1. Governing decisions — accepted, not to be reopened

| Area | Accepted canonical location | Boundary |
|---|---|---|
| Central control plane | `Luxolog/ekhaya-commerce-platform`; Supabase `itxxnhcjjiynrmivexcb`; schema `owner_portal` | Logical control plane. Keep Price Checker operational tables logically separate in the same physical Supabase project. |
| Hub | `Luxolog/Ekhaya-ecommerce-`; Supabase `rlylfwvxxdxzmicxjbiy` | Owns storefronts, stores, catalogue, customers, orders, checkout/payments, bookings, invoices and Hub stock. |
| POS | `Luxolog/Ekhaya-POS`; Neon `patient-fire-76916232` | Neon remains authoritative for POS sales, payments recorded at POS, inventory movements, shifts and POS operations. |
| Elevate | `Luxolog/ekhaya-elevate`; Neon `polished-sky-43270479` | Canonical standalone application and operational data owner. Owner Portal repository retains only integration/oversight/reporting/compatibility responsibilities. |
| Price Checker | `Luxolog/ekhaya-commerce-platform`; Supabase `itxxnhcjjiynrmivexcb`, operational schema `public` | Owns marketplace search, comparison/cache, supplier/fee assumptions and usage accounting. Must remain logically isolated from `owner_portal`. |
| Duplicate Hub-like project | Supabase `bbhuplohlpxhyqvoiwel` | Preserve unchanged. Do not adopt, delete, reset, migrate, merge or overwrite. |

The v1.2 owner-approved decisions supersede provisional wording in earlier drafts. The central project is `itxxnhcjjiynrmivexcb`; no alternative central project is being proposed.

## 2. Application inventory and evidence

### 2.1 Central control plane / Price Checker repository

- Repository: `Luxolog/ekhaya-commerce-platform`; default branch `main`; M1 documentation branch `architecture/ekhaya-businesses-m1-contracts-20261216`.
- Supabase project `itxxnhcjjiynrmivexcb` is reachable read-only in this pass. This corrects the earlier addendum's temporary permission-denied note; current access is available.
- `owner_portal` contains 12 tables, all with RLS enabled. Previously inspected registry state: 5 `business_products` rows, 9 `module_catalog` rows, 5 active industry templates, 2 `portal_integrations` rows, and zero rows in `businesses`, `business_workspaces`, `workspace_members`, `workspace_modules`, `application_mappings` and `portal_account_links`.
- Current product-key constraints on `portal_integrations` and `portal_account_links` admit Hub and Price Checker but exclude POS and Elevate, despite the product catalogue containing those applications. This is a concrete M1 schema compatibility gap; migration specification required, execution prohibited.
- The same project contains Price Checker operational objects in `public`; preserve separation by schema grants, RLS, API/service boundaries and explicit table ownership.
- Price Checker README documents a responsive `/price-checker` flow with keyword, barcode and image identification; Takealot is selectable, Amazon ZA is testing, and Makro/Bobshop/Leroy Merlin are not available integrations. README explicitly says live search, identification, usage accounting, payment callbacks, notifications and restore still require acceptance. Treat these as partial/unverified until tests prove them.
- Open integration work includes PR #102 (Elevate session isolation/Owner Portal integration) and other older Owner Portal/Price Checker PRs. PR #102 remains draft and unmerged; do not merge wholesale or treat PR description as runtime proof.

### 2.2 Hub

- Repository: `Luxolog/Ekhaya-ecommerce-`; default branch `main`; configured operational Supabase project `rlylfwvxxdxzmicxjbiy`.
- The configured Hub database is authoritative. It has a substantial operational schema: 48 public base tables (all RLS enabled), 5 private tables, 8 public views and 51 public RLS policies. RLS being enabled is not equivalent to verified tenant isolation.
- Previously observed baseline: 3 Auth users, 4 stores and 14 products. These are point-in-time counts, not current business KPIs.
- Existing live functionality includes stores, products, subscriptions, orders, payment connections/transactions, reservations, fulfilment, invoices, analytics and a booking/availability foundation.
- Booking audit: current public slot availability does not include all travel-window conflicts that booking submission enforces. This can show a slot as available and then reject submission. Public booking-origin RPC also returns configured origin address; disclosure intent requires decision. Both are High-priority M3 defects/privacy decision, not M0 unknowns.
- Checkout audit: delivery quote confirmation and fulfilment guards exist. Current provider readiness accepts `verified` or `not_tested` connections for order creation; this does not prove a payment works. Confirm payment readiness policy and perform sandbox acceptance before calling checkout pilot-ready.
- `storefront_eft_settings` is a public view returning merchant bank details for published stores with EFT enabled. This may be intentional for EFT checkout, but is an explicit privacy/product disclosure that needs owner acceptance.
- Hub SECURITY DEFINER inventory, trigger graph, all policy semantics, ACL/default privileges and full source-vs-live schema/hash comparison remain incomplete. No false claim of full security sign-off.
- Open Hub PRs include #38 (checkout/fulfilment/domain safeguards, draft), #39 (store provisioning hardening, draft), #37 (merchant dashboard UI/SEO, open), #36 (store profile/checkout, draft), #35 (delivery checkout, open), #34 (preview/EFT, open), and #20 (Owner Portal integration, draft). Review dependencies and CI on the actual latest head before any merge. PR descriptions report tests but are not substitutes for fresh status checks and staging/browser acceptance.
- PR #38 reports passing GitHub Actions run #1326 for its stated commit; its own body still says live staging checkout, PayFast sandbox transaction, email delivery and browser journeys remain unverified. It remains open/draft.

### 2.3 POS

- Repository: `Luxolog/Ekhaya-POS`; default branch `main`; active development branch `development`; existing Neon project `patient-fire-76916232`, database `ekhaya_pos`, default branch ID `br-gentle-bar-bhcb7974`.
- The main-branch README is stale relative to active development: it describes one user per business and says application code, authentication and POS workflows remain to be implemented. Do not use that README alone to describe current development status.
- Live Neon schema includes `businesses`, `business_memberships`, `products`, `sales`, `sale_items`, `inventory_movements`, `invoice_counters`, `subscriptions`, `subscription_events` and `webhook_events`, plus Neon Auth tables.
- Current main schema enforces one business per user through `business_memberships_one_business_per_user_idx`; no branch/location model was evidenced in that catalog snapshot. This is a design compatibility constraint for central multi-business membership and future multi-branch requirements.
- Existing idempotency constraints include sale idempotency and inventory movement idempotency unique keys.
- Isolated POS preview project `bold-violet-98046572` is used by draft PR #23 for migrations 0014–0017. PR #23 adds staff/manager/cashier, shifts, customer/staff loyalty, barcode and photo menu structures. It is not merged; authenticated browser checkout tests remain outstanding. Do not assume those structures exist on production Neon.
- Other open POS PRs: #22 email verification/onboarding CI sink (draft); #13 PayFast sandbox subscription path (open); #2 Paystack subscription foundation (draft). Provider lifecycle, SMTP and authenticated sale/receipt/stock acceptance remain release dependencies.
- POS operational data stays on Neon. Hub online orders are not POS sales; no automatic double-counted revenue or stock deduction.

### 2.4 Elevate

- Canonical repository: `Luxolog/ekhaya-elevate`; default branch `main`; canonical Neon project `polished-sky-43270479`; default branch `br-ancient-mouse-bhvpmdlq`; database `ekhaya_elevate`; PostgreSQL 17.
- Main README calls the foundation scaffold in progress and says no production deployment is configured. Package scripts include Next build/lint/typecheck and Drizzle migration commands.
- Main database contains a substantial existing schema: businesses, business_profiles, visibility audits, recommendations, generated content, subscriptions, billing events, external connections, activity/audit logs, AI usage, campaigns, contacts, content calendar, tracking and related tables. This proves schema foundation, not full user-journey acceptance.
- Several isolated Neon branches exist for milestone/auth/subscription/integration tests. They are non-default branches; do not confuse their schema with main.
- Open PR #7 adds merchant registration/sign-in, email verification, password reset, protected dashboard, onboarding, membership and trial flow. It reports earlier lint/typecheck/build passing but current branch CI and end-to-end email/DB registration remain to be verified. PR #2 is a logo change.
- PR #102 in the Owner Portal repository is a separate integration/oversight stream and must not become a second standalone Elevate application. The canonical standalone app remains `Luxolog/ekhaya-elevate`.
- A read-only Neon catalog showed main contains legacy and current Elevate identity/business/profile structures. Exact row-level identity mapping and migration parity across main versus isolated branches remain an M1/M5 reconciliation item.

## 3. Environment, CI, PR and deployment baseline

- Canonical repositories and default/active branches are identified above. The active working branches are Hub `main` plus feature PRs, POS `development`, Elevate `main` plus PR #7, and Central M1 documentation branch above.
- Open PRs are listed per application in the sections above. They are not merged and must be treated as existing candidate work, not reimplemented blindly.
- Exact latest commit SHA and current CI status for every active branch/PR were not all captured in this pass. This remains a narrow evidence gap; do not invent green CI.
- No Vercel preview/production deployment is authorised. No merge is authorised. Any deployment needs separate explicit `APPROVE` bound to the exact final commit/environment.
- Environment variable names and presence can be inventoried without reading secret values. No secret values were accessed or copied.
- Known dependencies: Hub merchant custom-domain attachment requires a server-only Vercel API token not present at last reported check; SMTP sender/provider acceptance remains outstanding; PayFast sandbox credentials and callback acceptance remain outstanding; Paystack approval is external; Elevate AI generation requires owner-approved server-side provider configuration; WhatsApp requires provider/sender/template approval.
- Cost constraint: do not provision new paid projects or services by default. Existing providers/projects are retained.

## 4. Identity and ownership map

| Shared/domain entity | Authoritative owner | Other applications' permitted role |
|---|---|---|
| `business_id`, `workspace_id`, membership, application access, entitlements, central audit | Central `owner_portal` | Apps map native records; no app invents a competing central ID. |
| Native store, storefront, Hub catalogue, online customer, cart, online order, payment, booking, quote, invoice | Hub Supabase | POS/Elevate read approved projections/events only; no direct mutation of Hub source records. |
| POS business, POS products, physical sale, sale items, payments recorded at POS, inventory movement, shift/cash operation, POS receipt | POS Neon | Hub may submit an explicitly mapped fulfilment reference; it must not create a POS sale or deduct POS stock implicitly. |
| Elevate business growth, content, campaign, contacts, AI usage, goals and operational records | Elevate Neon | Central portal may read authorised reporting/oversight projections; no duplicated Elevate domain model in Owner Portal. |
| Marketplace search, comparison, cache, provider usage, supplier price and fee assumptions, Price Checker credits | Price Checker schema in central Supabase project | Hub/POS may receive user-authorised product handoff as a new native record; source search records remain Price Checker-owned. |
| Loyalty | Transaction-owning app (Hub or POS) | A linked customer identity may be shared, but points balances remain separate per transactional ledger until a safe cross-channel ledger is designed and accepted. |
| Discounts | Transaction-owning app | Validate server-side and snapshot applied rule/amount on source order/sale. |
| Receipts | Source transaction owner | Reprint/resend references immutable transaction; never creates a second sale/order. |
| Notification configuration/delivery records | Shared notification contract, tenant-scoped | Hub/POS emit source events; provider adapters handle delivery; state must distinguish queued/attempted/provider-accepted/delivered/failed. |

## 5. M0 blocker and defect classification

Severity definitions follow v1.2: Blocker = data loss, cross-tenant exposure, unauthorised access, duplicate financial/stock effects or unusable core workflow; High = major workflow or key integration impaired without safe workaround; Medium = workaround exists; Low = cosmetic/minor.

| ID | Severity | Area | Finding | Required disposition / owner |
|---|---|---|---|---|
| M0-01 | Blocker to M2 | Central identity | Central registry/workspace/membership/mapping tables are empty; no live business mapping established. | M1 contract, then M2 implementation; platform owner approval for migrations/backfill. |
| M0-02 | High | Central schema | `portal_integrations` and `portal_account_links` constraints exclude POS and Elevate. | M1 exact migration spec, backward compatibility, validation and rollback; do not apply now. |
| M0-03 | High | Hub/POS | POS main schema one-business-per-user; branch/location support not evidenced. | M1 membership/branch contract decision; preserve Neon. |
| M0-04 | High | Hub booking | Slot availability ignores travel-window conflicts enforced at submission. | Hub owner/engineering: align query and tests in approved implementation phase. |
| M0-05 | High / privacy decision | Hub | Public booking-origin RPC returns configured origin address. | Owner decide whether public disclosure is intended; consider server-side estimate. |
| M0-06 | High / privacy decision | Hub | Public EFT settings view exposes bank/account details on published stores with EFT enabled. | Owner/product accept disclosure as required for EFT or specify a safer alternative. |
| M0-07 | High | Hub checkout | Provider state `not_tested` can permit order creation; payment completion is not proven. | Define readiness policy and complete PayFast sandbox/browser test. |
| M0-08 | High | Hub release | PR #38 checkout changes not yet staging/browser/email/sandbox accepted; PR remains draft. | Review CI head, isolated migration tests, staging customer-to-merchant journey. |
| M0-09 | High | POS release | POS PR #23 isolated migrations not yet authenticated browser accepted; not merged. | Complete isolated auth/sale/receipt/stock and duplicate-event tests. |
| M0-10 | High | POS commercial | PayFast/Paystack subscription provider lifecycle and SMTP acceptance outstanding. | Sandbox tests and provider configuration; do not use live credentials. |
| M0-11 | High | Elevate | Standalone registration/auth PR #7 and email/DB onboarding not end-to-end accepted. | Verify current CI, isolated Neon migration and authenticated browser journeys. |
| M0-12 | High | Elevate integration | Owner Portal PR #102 draft; main production Neon lacks several migrations listed in PR; isolated branch has migration evidence. | Canonical app remains standalone Elevate; reconcile only required integration/auth migration set with exact version checks. |
| M0-13 | High | Price Checker | Search/identification/usage/payment workflows not end-to-end verified; Takealot selectable, Amazon testing, other marketplaces unavailable. | Run authorised workflow tests; clearly label marketplace coverage and estimates. |
| M0-14 | High | Security | Full Hub RLS policy semantics, SECURITY DEFINER callers, triggers, grants/default privileges and view privacy review incomplete. | Finish targeted security review before M7; prioritize tenant boundary and public disclosure. |
| M0-15 | High | Cross-app | No central application mappings exist; no proven business/user links across four products. | M2 mapping implementation after M1 accepted. |
| M0-16 | Medium | Reporting | Elevate metric dictionary/source reconciliation and Price Checker usage entitlements not yet verified against live source records. | M1 contract then M5/M6 tests; no fabricated values. |
| M0-17 | Medium | Messaging | SMTP delivery not confirmed end-to-end; WhatsApp provider/sender/templates not evidenced as ready. | Shared notification contract; provider-backed tests before delivery claims. |
| M0-18 | Medium | Domains | Merchant custom-domain attachment requires server-only Vercel token and merchant DNS/SSL acceptance. | Record as feature dependency; do not change environment/DNS without approval. |
| M0-19 | Medium | Governance | Latest SHA/CI run snapshot not recorded for every active branch/PR. | Capture exact head and latest checks at release review; do not infer status. |
| M0-20 | Medium | Recovery | Backup/restore and rollback evidence for each provider/application not yet consolidated. | Complete provider-specific backup/recovery and migration rollback runbooks before M7. |
| M0-21 | Medium | Duplicate project | `bbhuplohlpxhyqvoiwel` remains a Hub-like duplicate with one store, two profiles, zero products and zero orders at last read. | Preserve unchanged; no adoption or cleanup without separate decision. |

## 6. M0 exit assessment

**M0 status: READY FOR ACCEPTANCE — NOT marked Completed in this record.**

The four canonical repositories, configured operational database owners, core schemas, major identity boundaries, known duplicate project, key open PRs and critical cross-application blockers are now identified. The remaining narrow M0 evidence gap is the exact latest commit/CI snapshot for each relevant branch/PR and full environment inventory; this must be recorded without expanding into another broad migration archaeology cycle.

M0 must not be kept open to finish M1 design or implementation. The owner-approved v1.2 canonical locations are accepted and no further project-selection exercise is required.

## 7. M1 contract closeout — accepted decisions and required finalisations

### 7.1 Canonical identifier contract

- Central `business_id`: UUID generated/owned by `owner_portal.businesses.id`.
- Central `workspace_id`: UUID generated/owned by `owner_portal.business_workspaces.id`.
- `user_id`: stable central identity subject. Native app auth subjects remain separately stored; never equate them by email.
- `membership_id`: central `workspace_members.id`; multiple users per workspace and multiple business memberships per user are supported by contract.
- `application_key`: exactly `hub`, `pos`, `elevate`, `price_checker`.
- `application_mapping_id`: central mapping record; one row per native tenant/workspace association, unique by application key and native reference within its namespace.
- `entitlement_id`: central entitlement record with application, plan/module, status, validity and source subscription reference. Transactional billing/subscription source remains application-owned unless a separate billing contract is approved.
- Native primary keys are never replaced. Linking requires proof of control of both identities (authenticated source session plus verified target challenge or owner-admin approval with audit). Email equality alone is never a link method.

### 7.2 Membership, roles and lifecycle

- A user may belong to multiple businesses; a business workspace may contain multiple users.
- Central roles: owner, admin, manager, staff, cashier, viewer. App-specific role mapping may narrow permissions but may never elevate them.
- Invitation states: pending, accepted, expired, revoked. Membership states: active, suspended, revoked.
- Business/workspace lifecycle: draft, active, suspended, closed. Suspension/revocation is checked server-side on each protected request; cache/session invalidation is required.
- Business owner transfer requires explicit re-authenticated owner action and audit event.
- App entitlements are evaluated server-side by `business_id + workspace_id + application_key + entitlement status/time`; hiding UI is not authorisation.

### 7.3 Mapping contract and current schema gap

- Additive central mappings associate each central business/workspace with the native tenant and native workspace/branch identifier in the named app.
- Product registry and account-link allowlist must support all four canonical keys. Exact migration spec: replace the current restrictive product-key CHECK constraints with a validated allowlist containing `hub`, `pos`, `elevate`, `price_checker`; preserve existing Hub/Price Checker rows; add validation queries for duplicates/orphans/unsupported keys; apply constraint change before mapping writes; rollback restores old constraint only if no POS/Elevate mapping rows have been created. No migration executed.
- No automatic cross-account linking. Invalid, duplicate or unverified mappings fail closed.

### 7.4 Cross-app API and event envelope

Required signed envelope fields:
`event_id`, `event_type`, `schema_version`, `source_application`, `business_id`, `workspace_id`, `source_record_type`, `source_record_id`, `idempotency_key`, `occurred_at`, `correlation_id`, `payload`.
- Server-to-server authentication only: per-app credential, HMAC/signature over canonical request, timestamp and one-time nonce; TLS; rotateable key identifiers. Credentials never reach browser bundles.
- Receiver validates signature, timestamp/replay nonce, app allowlist, mapping, membership/entitlement context, schema version and payload shape.
- Durable outbox/inbox; unique event ID and idempotency key; bounded exponential retry; dead-letter state; operator replay; immutable audit trail.
- Duplicate event delivery returns the original outcome and causes no second financial, loyalty or inventory effect.
- No synchronous cross-database transaction assumption. Use source transaction + outbox and receiver transaction + inbox.
- Tenant context is derived from trusted mapping/session, never trusted from client-supplied IDs alone.

### 7.5 Hub/POS product and inventory contract

- Hub store/product IDs and POS business/product IDs remain native; explicit mapping table relates them. SKU/barcode is a matching attribute, never sole identity.
- Product publish/update from Hub to POS is opt-in and versioned; POS owner can reject/disable import. POS operational product and price remain POS-owned after import unless an explicit field-level ownership policy says otherwise.
- POS is authoritative for physical POS sales and stock movements. Every sale/adjustment creates one immutable stock-movement event with source transaction ID and idempotency key.
- Hub stock is a separate balance unless merchant explicitly configures POS as shared availability source. In that case Hub consumes POS stock projection; no second decrement.
- Hub online order is not a POS sale. Optional fulfilment reference is not a POS transaction and must not double count revenue or subscription quotas.
- Retries, out-of-order versions, stale projections, negative stock and conflicts are surfaced for reconciliation. No live sync until duplicate/retry/reconciliation tests pass.

### 7.6 Domain contracts

- Hub owns stores, websites, products, customers, carts, online orders, checkout/payment state, service bookings, quotations/invoices and online inventory.
- POS owns physical business/branch (branch support is a future schema capability unless explicitly approved), cashier/staff roles, POS products, sales, tender records, returns/refunds, stock movements, shifts and POS receipts.
- Elevate owns business growth profiles, goals, campaigns, content, contacts, AI usage, analytics and subscriptions. Reports consume permitted Hub/POS aggregates read-only with source/timezone/currency/freshness metadata.
- Price Checker owns searches, provider responses, cache/history, supplier prices, fee assumptions, profitability calculations and search credits. Product handoff creates an explicitly confirmed native product in Hub/POS; it never overwrites source records.
- Loyalty is transaction-owner scoped in v1: separate Hub and POS points ledgers, append-only earn/redeem/expire/reverse entries, each tied to immutable source transaction and idempotency key. Cross-channel shared balance is not assumed.
- Discounts are validated server-side in the owning sales app and snapshotted on transaction: percentage/fixed/coupon/promotion/loyalty/manager override, dates, eligibility, min spend, usage caps, stacking, approval and reversal.
- Receipt is an immutable rendering of source order/sale snapshot; PDF, print HTML and digital link; reprint/resend does not create transaction.
- Booking is Hub-owned and reusable: service catalogue, duration, price, staff assignment/availability, business hours, buffers, travel estimate, confirmation, reschedule/cancel and customer notifications. The duplicate project's service schema is not copied wholesale.

### 7.7 Shared notification contract

- Tenant-owned sender/provider config, verified sender, email and WhatsApp adapters, templates/version/variables, consent/opt-out, queue, attempt log, provider message ID, delivery/failure status, bounded retry, idempotency and secure receipt links.
- States distinguish queued, attempted, provider-accepted, delivered (only when provider webhook confirms), failed and suppressed.
- Email/WhatsApp credentials are server-side only. No WhatsApp delivery claim without provider, sender and template approval. No email delivery claim without verified sender and real test.

### 7.8 Security and operations contract

- RLS/policies on tenant tables; server-side membership/role/entitlement check for every API and RPC; service-role bypass isolated to trusted server components.
- Review SECURITY DEFINER functions for pinned search_path, actor derivation, explicit authorization, grants and safe dynamic SQL; review triggers, views, default privileges, Data API exposure and secret custody.
- Signed events include replay protection; outbox/inbox idempotency; no trust in client business/workspace values.
- Audit immutable actor, action, tenant, app, source record, timestamp, correlation and outcome.
- Define monitoring for integration lag, retry count, dead letters, stale projections and provider failures.
- Backups and restore drills remain provider-specific; migrations require pre-change backup, validation, rollback/forward-fix decision and explicit approval.
- M0 Hub security observations (booking origin, EFT view, slot/travel mismatch, checkout not_tested provider status) remain explicit acceptance/remediation items, not silently resolved by the architecture.

### 7.9 Required contract tests (specified; not yet executed)

1. One user in two businesses; multiple users in one workspace.
2. Invitation acceptance, expiry, revocation and suspended business denial.
3. Entitlement allow/deny and expired entitlement denial for all four app keys.
4. Cross-tenant read and write denial with manipulated business/workspace IDs.
5. Invalid/duplicate/unverified application mapping rejection.
6. Invalid signature, expired timestamp, replay nonce and wrong source application rejection.
7. Duplicate event, transient retry, dead-letter and operator replay without duplicate effect.
8. Hub product update mapping; POS stock movement exactly once; delayed/out-of-order event reconciliation.
9. Loyalty double-credit prevention and refund reversal.
10. Discount eligibility, caps, stacking and manager approval.
11. Receipt regeneration/reprint without duplicate transaction.
12. Notification retry, opt-out suppression and provider delivery-state accuracy.
13. Elevate metric reconciliation against Hub/POS source records and freshness labels.
14. Price Checker usage-limit bypass resistance and transparent fee/profit assumptions.

## 8. M1 outstanding decisions and blocker register

| ID | Severity | Decision / dependency | Why M1 cannot be marked complete yet |
|---|---|---|---|
| M1-01 | High | Confirm control-plane `owner_portal` schema grants/RLS/Data API and Price Checker logical isolation on same physical project. | Owner selected the placement, but complete security boundary evidence is not yet recorded. |
| M1-02 | High | POS business membership cardinality and branch/staff scope. | Current main enforces one business per user; draft PR #23 proposes staff roles but is isolated/unmerged. Contract must distinguish multi-business central membership from POS app membership and branches. |
| M1-03 | High | POS operational role model/branch IDs and whether multi-branch is required for pilot. | No evidenced production branch model; cannot invent native branch identifiers. |
| M1-04 | High | Hub/POS fulfilment and inventory semantics. | Must confirm product ownership after import, optional fulfilment reference, stock-source configuration and no duplicate revenue/stock. |
| M1-05 | High | Shared notification provider choice and verified sender/WhatsApp provider. | Contract is defined but provider readiness and delivery proof absent. |
| M1-06 | High | Customer identity across Hub/POS loyalty. | v1 contract uses separate ledgers; cross-channel points pooling requires explicit business rule and reversal design if desired. |
| M1-07 | High | Hub public EFT bank detail and booking-origin disclosure acceptance. | Privacy/product disclosure requires explicit owner decision. |
| M1-08 | High | Hub checkout `not_tested` payment connection policy. | Define whether untested connection permits unpaid order creation; sandbox transaction remains unverified. |
| M1-09 | Medium | Elevate legacy identity transition. | Need exact mapping for `elevate_users`, `businesses`, `business_profiles`, `elevate_business_profiles`, Hub store refs and isolated branch migration parity. |
| M1-10 | Medium | API route/header/nonce format and per-app key custody/rotation. | Envelope rules are specified; exact wire-level schemas and credential operations need final implementation-ready fixtures. |
| M1-11 | Medium | Backup/restore ownership and RPO/RTO. | Provider-specific restore evidence not yet consolidated. |
| M1-12 | Medium | Latest commit/CI snapshot for every PR candidate. | Current open PR descriptions are not current CI proof; no merge permitted. |

## 9. Migration specifications — proposed only

1. Central product-key constraints: expand allowlist to four app keys; validate existing rows; deploy before mapping records; rollback only while no new-key rows exist.
2. Central mapping uniqueness: unique `(application_key, external_tenant_ref)` and explicit workspace/native-workspace cardinality; check existing duplicates before adding constraints.
3. POS membership: preserve existing native user/business IDs; design additive membership model only after confirming pilot branch/staff requirement; no forced migration to a different auth provider.
4. Outbox/inbox: app-local outbox/inbox with unique event IDs/idempotency keys; status, attempts, next retry, last error, processed timestamp; retention and dead-letter policy.
5. Hub/POS product mapping and stock projection: additive mapping and event projection only; no live sync before acceptance tests.
6. Loyalty/discount/receipt: transactional app-local append-only ledgers/snapshots; no cross-database balance.
7. Notifications: tenant-scoped provider config references and delivery queue; encrypted credentials via approved secret manager; no plaintext secrets in database/client.
8. Every future migration requires exact target project, preflight query, backup/restore checkpoint, isolated replay, data validation, rollback/forward-fix plan, and separate `APPROVE`.

No migration has been executed as part of this record.

## 10. M2 readiness

**M2 status: NOT READY FOR IMPLEMENTATION.** M1 remains **IN PROGRESS / READY FOR OWNER ACCEPTANCE OF CONTRACT DECISIONS**, not Completed. The core ownership/identifier/event contracts are drafted, but M1 blockers M1-01 through M1-12 need closure or explicit accepted deferral. M2 must not start until M1 is formally accepted.

## 11. No-action attestation

During this pass:
- No database schema, row, policy, grant, function, trigger or migration was changed.
- No production or preview deployment was created.
- No branch or pull request was merged.
- No secrets, DNS, payment-provider settings or environment variables were changed.
- The duplicate Hub-like project was left untouched.
