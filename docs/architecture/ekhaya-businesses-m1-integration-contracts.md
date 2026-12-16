# Ekhaya Businesses — M1 Integration Contracts (Draft)

**Status:** Draft for architecture acceptance  
**Prepared:** 16 December 2026  
**Governing reference:** Ekhaya Businesses Consolidated Master Execution Document v1.2  
**Scope:** Hub, POS, Elevate and Price Checker only. This document does not include Ekhaya K53 or Coki Driving School.

> This is an architecture and integration-contract draft based on the M0 read-only inspection. It does not authorise database migrations, production configuration changes, branch merges, preview deployments or production deployments.

## 1. M0 baseline — verified inventory

| Product / layer | Repository | Operational database | Verified position |
|---|---|---|---|
| Central control plane | `Luxolog/ekhaya-commerce-platform` (current Owner Portal / Price Checker codebase) | Supabase `itxxnhcjjiynrmivexcb` | Existing `owner_portal` schema contains registry, workspace, membership, module and application-mapping tables. The same project also contains Price Checker operational tables in `public`. |
| Hub | `Luxolog/Ekhaya-ecommerce-` | Supabase `rlylfwvxxdxzmicxjbiy` | This is the project reference in Hub's checked-in `.env.example` and is the configured source of truth. It contains stores, products, subscriptions, orders, notifications, invoices, analytics and a booking/availability foundation. The configured database does not yet contain the separate reusable service catalogue and staff-availability tables found in the duplicate project. |
| POS | `Luxolog/Ekhaya-POS` | Neon `patient-fire-76916232` | The working application is on `development`; the `main` README is an older product-scope snapshot. |
| POS isolated acceptance | Same POS repository | Neon `bold-violet-98046572` | Isolated preview project used by open draft PR #23 for migrations 0014–0017. It contains staff, shift, customer-loyalty and barcode structures. |
| Elevate | `Luxolog/ekhaya-elevate` | Neon `polished-sky-43270479` | Separate app repository and Neon project exist. Its schema has its own user and business records; its business profile includes a Hub store reference. |
| Price Checker | `Luxolog/ekhaya-commerce-platform` | Supabase `itxxnhcjjiynrmivexcb` | Price Checker tables remain in `public`; the central registry is in the separate `owner_portal` schema within this same Supabase project. |

### Duplicate / overlapping systems to preserve pending reconciliation

- Supabase project `bbhuplohlpxhyqvoiwel` is also named `ekhaya-commerce-platform`, but its Hub-like schema differs from the configured Hub project. It has a different service catalogue and booking model. It is **not** selected as Hub's source of truth. Do not delete, pause, migrate or overwrite it during this programme.
- The Price Checker / Owner Portal repository contains Elevate routes, session and reporting work in addition to the separate `ekhaya-elevate` repository. Open PR #102 addresses session isolation and Elevate features in the former; open PR #7 in the standalone Elevate repository addresses its registration and sign-in flow. Canonical code ownership remains an M1 acceptance decision.
- Hub has open draft work including PR #38 (checkout / fulfilment / domain safeguards) and PR #39 (conversion provisioning hardening). POS PR #23 is open and draft. Elevate PR #7 is open. These must be reviewed as existing work, not reimplemented blindly.

## 2. Provisional architecture decision

**Retain all existing operational databases. Do not create a fifth database or migrate application data as part of M1.**

Use the existing Supabase `owner_portal` schema as the logical control-plane namespace for the current implementation, while retaining Price Checker operational tables in `public`. This is a logical separation inside the existing Price Checker Supabase project, not a claim that the control plane and Price Checker currently have separate physical databases.

Before M2, verify and document:
1. schema-level grants, RLS policies and function execution boundaries between `owner_portal` and Price Checker `public`;
2. service-to-service access using restricted credentials and signed requests;
3. backup and recovery boundaries;
4. whether this shared physical placement remains acceptable without creating a new paid Supabase project.

No new Supabase project is proposed in this draft.

## 3. Identity and tenant contract

### 3.1 Canonical control-plane identifiers

- `business_id`: UUID generated and owned by `owner_portal.businesses.id`.
- `workspace_id`: UUID generated and owned by `owner_portal.business_workspaces.id`.
- `workspace_membership_id`: control-plane membership record in `owner_portal.workspace_members`.
- `product_key`: stable application identifier registered in `owner_portal.business_products`.
- `application_mapping_id`: mapping record in `owner_portal.application_mappings`.

These IDs identify the central business and workspace. They do not replace application-native primary keys.

### 3.2 Application-native IDs remain authoritative in their own products

| Product | Native tenant / business record | Mapping requirement |
|---|---|---|
| Hub | `public.stores.id` | Map central `business_id/workspace_id` to the existing store ID through `application_mappings.external_tenant_ref/external_workspace_ref`. |
| POS | `public.businesses.id` in Neon | Map the central business/workspace to the POS business ID. Preserve Neon ownership and transaction records. |
| Elevate | `public.businesses.id` and Elevate user/profile identifiers in Neon | Map central business/workspace and the Elevate native business. Preserve any verified Hub `store_id` relationship. |
| Price Checker | Existing Supabase auth/profile and seller records | Link the central account to the existing Price Checker subject; do not turn marketplace searches or cache records into business-owned Hub/POS catalogue data. |

### 3.3 Authentication is not automatically shared

- A matching email address is not proof that two application accounts belong to the same person.
- Do not infer cross-application access from email equality, an application-local user ID, or a client-supplied business ID.
- Use a verified account-linking flow and the existing `owner_portal.portal_account_links` foundation where appropriate.
- Each product authenticates and authorises requests using its own verified session or an approved server-to-server credential.
- Resolve the central business/workspace on the server and verify the caller's active membership and product entitlement on every protected operation.
- Revocation, suspension and role changes must invalidate or deny subsequent requests; UI hiding is not an access-control boundary.

### 3.4 Role model

The central role catalogue currently includes owner, admin, manager, staff, cashier and viewer. Applications may enforce a narrower subset, but must not silently elevate roles. POS staff/cashier permissions remain POS-owned and must map explicitly to central memberships.

## 4. Source-of-truth ownership

| Data domain | Authoritative owner | Integration rule |
|---|---|---|
| Business registry, workspace, memberships, application entitlements and central audit | Control plane / `owner_portal` | One canonical central business and workspace identity; map native application IDs. |
| Stores, storefronts, Hub products, Hub orders, customer checkout and Hub bookings | Hub | POS and Elevate may consume approved, scoped references or events; neither may rewrite Hub records directly. |
| POS catalogue, sales, sale items, stock movements, cashiers, shifts and POS receipts | POS / Neon | Hub orders must not mutate POS stock until a separately tested, idempotent integration contract is accepted. |
| Elevate goals, campaigns, content, AI usage, reports and Elevate subscriptions | Elevate | Hub store identity may be referenced; Hub remains authoritative for store identity and contact details. |
| Marketplace lookups, price cache/history, search credits, provider usage and supplier comparisons | Price Checker | Price Checker results are advisory intelligence; they do not become Hub or POS product records without an explicit user action. |
| Customer loyalty account and points ledger | Owning transactional application | Hub orders earn/redeem in Hub; POS sales earn/redeem in POS. A shared customer identity may be linked, but do not create a cross-database balance that can be double-spent. |
| Discount rules and applied discount snapshots | Owning sales application | Calculate and validate server-side; persist the applied rule and amount snapshot with the order/sale. |
| Receipt/invoice document | Application that owns the source order/sale | Generate from immutable transaction snapshots; reprint/resend must never create a second transaction. |
| Notification preferences, provider configuration and delivery status | Shared notification contract with tenant-owned configuration | Hub/POS retain source events; a shared adapter handles email/WhatsApp delivery and records queued, sent, failed or provider-confirmed states accurately. |

## 5. Integration API and event contract

The following is the proposed common envelope. Exact endpoint paths, header names and schema versions are to be finalised and tested before M2/M3 implementation.

```json
{
  "event_id": "uuid",
  "event_type": "string",
  "schema_version": 1,
  "source_application": "ekhaya_hub",
  "business_id": "uuid",
  "workspace_id": "uuid",
  "source_record_type": "string",
  "source_record_id": "string",
  "idempotency_key": "string",
  "occurred_at": "ISO-8601 timestamp",
  "payload": {}
}
```

Requirements:
- Authenticate server-to-server requests with a per-application secret or key, signed canonical request, timestamp and replay nonce.
- Never expose service-role keys, Neon credentials, SMTP passwords, WhatsApp tokens or integration secrets to browser code.
- Validate the central business/workspace mapping and the application's native tenant on the receiving server.
- Enforce idempotency at the receiver using the event ID and source record/idempotency key.
- Retry transient failures with bounded backoff; dead-letter permanent failures and expose actionable error status.
- Preserve source record references and event history for reconciliation.
- Do not treat a queued event as delivered or a provider API acceptance as customer receipt.
- Avoid synchronous cross-database writes in a single customer checkout or POS sale unless an explicit transaction design proves safe recovery.

## 6. Loyalty, discounts, receipts and messaging

### Loyalty
- Tenant-specific customer account and configurable earn/redeem rules.
- Append-only points ledger with earned, redeemed, adjusted, expired and reversed entries.
- Every earning/redemption references the source order or sale and is idempotent.
- Refunds, cancellations and voids create compensating ledger entries; do not edit historical ledger rows.
- Businesses configure reward value, thresholds, expiry and redemption rules; no universal points-to-rand conversion.
- Staff rewards are not included in the approved customer-loyalty requirement unless separately authorised.

### Discounts
- Support percentage, fixed amount, promotion/offer, coupon code, loyalty reward and authorised manual/manager discount.
- Rules include dates, eligibility, product/service/category, minimum spend, usage limits, channels, stacking and approval permissions.
- Store immutable applied-discount snapshots with the transaction.
- Display discounts clearly on cart/checkout/POS, receipts and reports. Apply tax only according to the configured business/tax rules; do not hardcode assumptions.

### Receipts
- Canonical receipt/invoice linked to its source order or sale.
- PDF plus print-friendly HTML/digital receipt view.
- Include business identity, transaction reference, date/time, line items, quantities, prices, subtotal, discounts, configured tax, total, payment method/status and relevant staff details.
- Support authorised view, reprint, download and resend without creating a new sale/order.
- Preserve numbering, document snapshots and audit history.

### Email and WhatsApp
- Shared provider-neutral notification interface for Hub and POS.
- Email adapter with verified sender, templates and delivery/failure status.
- WhatsApp Business/provider adapter with approved sender and approved templates where required.
- Per-business configuration, consent/preferences, opt-out handling, retry policy, idempotency and audit log.
- Templates cover order/booking confirmation, reminders, status updates, payment notifications and receipt delivery.
- Live WhatsApp delivery is blocked until provider/account/sender/template approval and credentials are verified. Live email delivery is blocked until the sender/domain and provider are verified.

## 7. Application integration sequence

1. **M2 — Central identity/workspace:** complete central registry and mappings, role/entitlement checks, account linking, audit and tests. No production migration without separate approval.
2. **M3 — Hub:** map each existing store to a central business/workspace; complete reusable industry booking, checkout, customer loyalty, discount, receipt and notification flows.
3. **M4 — POS:** map each POS business to the central identity; complete restaurant/retail workflows, staff permissions, customer loyalty, discounts, receipts and notification flows. Use the isolated POS preview database for acceptance before any production migration.
4. **M5 — Elevate:** confirm canonical repository and user identity, map businesses/workspaces, and reconcile read-only metrics against Hub/POS sources.
5. **M6 — Price Checker:** map access/usage to central business/workspace entitlements without changing marketplace search/cache ownership.
6. **M7 — System acceptance:** tenant isolation, role revocation, cross-app access, duplicate/retry behaviour, stock/loyalty reconciliation, receipts, notifications, observability and rollback.

## 8. Decisions required before M2 implementation

| Decision | Current evidence | Required resolution |
|---|---|---|
| Control-plane physical placement | Existing `owner_portal` schema is inside the Price Checker Supabase project. | Confirm schema-level isolation and retain this placement, or document an approved alternative. No new project by default. |
| Hub database authority | Hub configuration points to `rlylfwvxxdxzmicxjbiy`; `bbhuplohlpxhyqvoiwel` has a divergent Hub-like schema. | Treat configured project as authoritative; keep the other project untouched until its purpose is established. |
| Elevate canonical code owner | Standalone Elevate repository and legacy Elevate implementation in Price Checker/Owner Portal repo both exist. | **ACCEPTED:** `Luxolog/ekhaya-elevate` is the canonical Elevate application repository. The Elevate components in `Luxolog/ekhaya-commerce-platform` are limited to the existing Owner Portal integration, oversight/reporting, and compatibility responsibilities. They must not become a second standalone Elevate product implementation. |
| POS role and loyalty model | Main POS schema is single-owner; draft PR #23 has staff/cashier and customer loyalty structures on isolated preview. | Review PR #23 and its tests as the candidate implementation; exclude unapproved staff-reward scope. |
| Hub booking model | Configured Hub database uses `service_bookings`, `service_booking_hours` and `service_booking_blackouts`, with travel distance/drive/buffer fields and public booking-slot RPCs. The duplicate project separately has `store_services`, `store_service_staff`, `store_service_hours` and `store_service_staff_hours`. | Define the reusable service catalogue, duration, staff assignment/availability and public booking contract against the authoritative Hub database; do not copy the duplicate schema wholesale. |

## 9. Explicit non-actions

This draft does not:
- create or apply any database migration;
- copy, move, delete, pause or rename any database/project;
- merge or close an existing pull request;
- alter main/default branches or branch protections;
- deploy a preview or production release;
- change DNS, domains, environment variables, secrets or payment-provider settings;
- add customer-specific code for Premium Touch Cleaners or Black Race Sneaker Wash;
- add Coki Driving School or Ekhaya K53 to this four-application programme.

## 10. M1 acceptance checklist

- [ ] Confirm the authoritative project/repository/branch for each application.
- [ ] Approve the control-plane placement and schema isolation.
- [ ] Approve canonical Elevate code ownership.
- [ ] Approve central business/workspace/user mapping semantics.
- [ ] Approve source-of-truth ownership and cross-app API/event contracts.
- [ ] Approve idempotency, retries, replay protection and tenant-isolation rules.
- [ ] Approve loyalty, discounts, receipts and notification ownership/contracts.
- [ ] Record unresolved dependencies, test environments and rollback plans.

### Accepted M1 decision — Elevate ownership

On 16 December 2026, the owner confirmed:

- `Luxolog/ekhaya-elevate` is the canonical application repository for Ekhaya Elevate.
- `Luxolog/ekhaya-commerce-platform` retains only the existing Owner Portal integration, oversight/reporting and compatibility responsibilities for Elevate.
- New standalone Elevate product features, business workflows and operational data changes belong in `Luxolog/ekhaya-elevate`, not in the Price Checker / Owner Portal repository.
- Cross-repository integration must use the central business/workspace mapping and explicit server-side contracts; do not duplicate Elevate business logic or operational records.
- This decision does not authorise merges, database migrations, secrets/configuration changes or deployments.

**M1 status: Elevate ownership decision accepted; additional M0 evidence and material architecture/security gaps are now recorded below. Remaining M1 architecture decisions and M0 reconciliation evidence are still outstanding. M2 implementation remains gated on those decisions and the required migration approvals.**


## 11. M0 supplementary evidence — 16 December 2026

This section records additional read-only inspection after the initial draft. It supersedes any broader interpretation of the earlier booking and schema summaries.

### 11.1 Control-plane registry and access boundaries

The existing `owner_portal` schema is inside Price Checker Supabase project `itxxnhcjjiynrmivexcb`; it is not a separate physical database. The schema currently has 12 tables. All 12 have RLS enabled. The schema grants `USAGE` to `authenticated` and `service_role`, but not `anon`.

Observed registry state:
- `business_products`: 5 catalogue rows — Ekhaya Businesses, Hub, POS, Elevate and Price Checker.
- `module_catalog`: 9 module rows.
- `industry_templates`: 5 active templates.
- `portal_integrations`: 2 rows, limited by its current product-key check constraint to Hub and Price Checker.
- `portal_account_links`: 0 rows, also limited by its current product-key check constraint to Hub and Price Checker.
- `businesses`, `business_workspaces`, `workspace_members`, `workspace_modules` and `application_mappings`: 0 rows.

Important contract gaps:
- The current `portal_integrations` and `portal_account_links` constraints do not permit POS or Elevate, despite both being present in `business_products`. These constraints must be addressed in the M1 design before M2; no change has been applied.
- The five active templates are Cleaning services, Driving school, Online store, Restaurant and Retail business. The previously specified six-industry set is Cleaning companies, Driving schools, Restaurants, Retail businesses, Insurance businesses and Service businesses. On that basis, the current catalogue is missing Insurance businesses and Service businesses; `Online store` is a channel/template type, not a substitute for either industry. A generic driving-school template does not authorise rebuilding Coki Driving School or Ekhaya K53, which remain explicitly outside this four-app programme. Record this as a scope gap only: Master v1.2 excludes adding new industries before the four applications are reconciled.
- All core registry tables have RLS enabled but currently have no row policies. Only `portal_profiles` has an owner-profile read policy; account links, audit and integrations have explicit deny-browser policies. Authenticated has table SELECT grants; RLS currently prevents direct row access on the core registry tables. This is consistent with a server-mediated model only if the API uses trusted service-role access and independently verifies the caller and workspace membership on every operation.
- Four `SECURITY DEFINER` registry functions are executable by `service_role` only, use an empty search path, and check for an active portal owner profile. They accept `p_actor_user_id` as an argument; the server must derive that value from a verified session and must never accept it from untrusted request-body input.
- The Price Checker project is shared physically with this control-plane schema. Before M2, confirm Data API exposure, service-role use, grants, function boundaries and operational backup/recovery implications. Do not create another project by default.

### 11.2 Hub — configured project versus duplicate project

The configured Hub project is `rlylfwvxxdxzmicxjbiy` (project name `ekhaya-ecommerce`). The other project `bbhuplohlpxhyqvoiwel` is a distinct, recently created `ekhaya-commerce-platform` project and remains preserved pending its purpose being confirmed.

The configured Hub database has:
- `service_bookings` with `product_id`, service name/brand snapshot, customer details, start/end times, status, customer address and travel origin/distance/drive/buffer fields;
- `service_booking_hours` with weekday opening/closing times and slot intervals;
- `service_booking_blackouts` with date/time ranges;
- public booking-slot/origin and booking-creation RPCs, with the extended public booking-creation overload accepting address and travel values;
- store-level RLS policies for member/manager access, with public booking creation mediated through a `SECURITY DEFINER` RPC.

It does **not** currently have the duplicate project's separate `store_services`, `store_service_staff`, `store_service_hours` or `store_service_staff_hours` tables. The current Hub booking RPC treats published products with `product_type` `service` or `booking` as service offerings and reads `duration_minutes` and `brand_code` from product metadata; this is a usable initial service catalogue pattern, but it is not yet a dedicated service/staff model. The extended public booking RPC records travel estimates and applies a 15-minute travel buffer when travel is enabled. Staff assignment and per-staff availability remain unimplemented in the configured schema and need an agreed reusable design. Do not silently treat the duplicate database's schema as deployed Hub functionality.

Hub also has orders, invoices with transaction snapshots, notification queue, store SMTP settings and order email events. The current schema inventory does not show a customer-loyalty ledger or a configurable discount-rule engine; `orders.discount_total` is a transaction amount field, not proof of a rules engine. Email queue/configuration foundations exist, but live email delivery remains a separate acceptance test. No shared WhatsApp adapter or verified WhatsApp delivery has been evidenced.

### 11.3 POS — default database versus isolated PR #23 preview

The POS production/default Neon project `patient-fire-76916232` main branch currently contains the core business, membership, product, inventory, sales, sale-item, subscription and webhook tables. Its membership role constraint is still owner-only.

The separate isolated preview project `bold-violet-98046572`, branch `preview`, contains the additive PR #23 structures: `staff_profiles`, `cashier_shifts`, `loyalty_customers`, `loyalty_points_ledger`, `loyalty_settings` and `staff_points_ledger`, as well as the other candidate additions. These are not present in the default POS database. PR #23 remains an open draft and has not been merged.

PR #23's integration test patch exercises staff role boundaries, product/barcode/image flows, sales, PDF receipt generation, customer loyalty earning and replay idempotency, and cashier shifts. The inspected patch does not evidence customer-point redemption, refund/void reversal, a complete configurable discount-rule engine, or email/WhatsApp delivery acceptance. The receipt endpoint is guarded by `POS_RECEIPTS_ENABLED=true`, so that setting and the end-to-end PDF flow must be verified in the isolated test environment.

Migration `0015_staff_incentive_points.sql` creates a separate staff-points ledger. Staff incentives are not part of the approved customer-loyalty requirement in Master v1.2; do not accept or carry that feature into the shared scope without a separate decision. Customer loyalty remains transactional-app-owned.

The PR #23 CI workflow run for head `372a962cea2bd7d82ecfa5f63cc54af0b2d0042d` completed successfully (run #486). CI success is not equivalent to full browser, payment, refund, receipt and tenant-isolation acceptance.

### 11.4 Elevate and Price Checker ownership boundary

The standalone Elevate Neon main branch currently contains both the original Elevate tables and a larger set of `elevate_*` operational tables for campaigns, contacts, content, analytics, AI usage, automation, tracking, integrations and audit. This is an existing operational data set and must be preserved.

The Price Checker / Owner Portal PR #102 changes a broad set of `/elevate` pages and APIs in `Luxolog/ekhaya-commerce-platform`, in addition to Owner Portal integration panels and conversion/oversight endpoints. Following the accepted canonical-repository decision, that PR must not be merged wholesale as a second Elevate application. Retain only the clearly scoped Owner Portal integration, oversight/reporting and compatibility work; standalone Elevate product pages, business workflows and operational data remain in `Luxolog/ekhaya-elevate`. Any extraction or PR restructuring requires review and must not merge automatically.



### 11.4 Elevate identity and business-record reconciliation

Further inspection of Elevate's default Neon `main` branch found multiple existing identity/business structures:
- `elevate_users` is a legacy application-local email/password identity table.
- `businesses` and `business_profiles` form one business/profile model, with `business_profiles.business_id` referencing `businesses.id`.
- `elevate_business_profiles` is a second profile model keyed uniquely by `owner_user_id`; it includes a nullable `store_id` whose schema comment explicitly identifies Hub's `public.stores.id` as the canonical Hub store reference.
- The separate Elevate development branch `milestone-1-dev` contains the newer `users`, `auth_sessions`, `email_verification_tokens`, `password_reset_tokens` and `business_memberships` tables introduced by the standalone Elevate M1 work. Those tables are not present on default `main` at the time of inspection.

This means Elevate's authentication and business identity are not yet a single reconciled model across its default and development branches. Before central linking, M1 must specify which identity model is canonical for the standalone app, how existing `elevate_users` and business/profile records are retained or linked, and how the Hub store reference maps to the central business/workspace without duplicating Hub-owned legal/contact data. Do not merge or apply the development-branch identity migrations to default `main` as part of this audit.

### 11.5 Evidence status and remaining gates

- The Owner Portal registry is a real schema foundation, but not yet a provisioned central business/workspace system: the business/workspace/membership/mapping tables are empty.
- POS staff/customer-loyalty work exists only in an isolated preview project and an open draft PR.
- Hub booking is partly implemented in its configured database, but its reusable service/staff model is incomplete.
- The control-plane product constraints currently exclude POS and Elevate account-link/integration records.
- The industry template catalogue currently has five templates and does not satisfy the six-industry scope.
- The loyalty/discount/receipt/notification requirements need feature-by-feature acceptance, not just table presence.
- No migration, merge, database write, DNS/configuration change, preview deployment or production deployment was performed during this supplementary audit.

**M0 remains in progress. M1 remains in progress. M2 must not start until the above gaps and remaining M1 decisions are resolved and explicitly accepted.**


## 12. Accepted M1 architecture decisions — 16 December 2026

The user explicitly accepted the following architecture recommendation. These decisions are authoritative for completing M1 and preparing M2. They do not approve implementation writes, migrations, merges, deployments or configuration changes.

### 12.1 Central control-plane placement

**Accepted:** Retain the existing `owner_portal` schema in the existing Price Checker Supabase project `itxxnhcjjiynrmivexcb` as the logical central Ekhaya control plane. Do not create a new Supabase project or a competing central application by default.

This is a deliberate physical co-location of two logical domains in one existing Supabase project:
- `owner_portal`: central business identity, workspaces, memberships, app registrations/entitlements, mappings, audit and control-plane operations.
- Price Checker operational schema (currently `public`): Price Checker searches, comparisons, usage and marketplace intelligence.

These domains must remain logically separated through schema ownership, least-privilege grants, RLS/server-mediated access, API boundaries, migration ownership and audit. Price Checker application code must not gain implicit authority over central registry data. Before M2, document and verify project backup/recovery, Data API exposure, service-role custody, grants and operational blast-radius implications. If any of these checks fails, stop and present the specific risk; do not create or move databases unilaterally.

### 12.2 Operational databases retained

**Accepted:** Retain all four existing application operational databases:
- Hub: Supabase `rlylfwvxxdzmicxjbiy`.
- POS: Neon project `patient-fire-76916232`.
- Elevate: Neon project `polished-sky-43270479`.
- Price Checker: existing operational schema in Supabase `itxxnhcjjiynrmivexcb`, separate from `owner_portal`.

No operational database consolidation, provider replacement or data migration is authorised by this decision.

### 12.3 Canonical central identity

**Accepted:** Central `business_id` and `workspace_id` are the canonical cross-application identifiers. Central user-to-workspace membership and application role/entitlement checks govern access. Existing native user, business, store, branch and transaction IDs remain intact and are linked through explicit application mappings; do not replace native primary keys or infer identity from matching email addresses.

Each app integration must support the same four application keys: `hub`, `pos`, `elevate`, `price_checker`. Existing database check constraints that currently exclude POS or Elevate must be addressed in the M1 contract and migration specification before M2; do not apply changes during M1.

### 12.4 Duplicate Hub-like project

**Accepted:** Preserve Supabase project `bbhuplohlpxhyqvoiwel` unchanged and treat its purpose as unresolved. It is not the configured Hub database and must not be used as the source of truth, merged, reset, deleted, paused or migrated without a separate evidence-based decision and explicit approval.

### 12.5 M1 completion gate

Before M1 can be marked Completed, the implementation team must:
1. Reconcile and document the complete M0 inventory and remaining evidence gaps.
2. Complete the central identity, membership, role, entitlement, app-mapping and cross-app API/event contracts for all four applications.
3. Complete the tenant isolation, trusted server authentication, audit, idempotency, retries, revocation and error-handling specifications.
4. Complete ownership and integration contracts for Hub/POS product and inventory handoff, Elevate read-only reporting, Price Checker entitlement/usage and shared navigation.
5. Complete customer identity, loyalty ledger, discount rules, receipt and email/WhatsApp adapter contracts required by Master v1.2.
6. Provide migration specifications, backup/rollback plans and a no-write impact assessment for each proposed database change.
7. Provide an M1 acceptance matrix with evidence, unresolved risks, and explicit deferrals. No schema or data mutation is needed to complete these design deliverables.

M2 may be prepared after M1 acceptance but must not begin with database writes or implementation until the M1 acceptance evidence is reviewed and separately authorised where required. The accepted architecture does not override the user's approval gates.

**Decision status: Accepted by user. M1 execution remains In progress until all completion gates above have evidence.**


## 13. M1 execution package — 16 December 2026

The detailed M1 deliverables are maintained in two companion documents on this same branch:

1. `docs/architecture/ekhaya-businesses-m0-evidence-and-m1-acceptance.md` — verified M0 inventory, evidence classifications, deliverable matrix, blockers and M2 gate checklist.
2. `docs/architecture/ekhaya-businesses-m1-detailed-contracts.md` — central identity lifecycle, account linking, application mappings, authorisation, control-plane isolation, API/event envelopes, Hub/POS stock contract, Elevate reporting, Price Checker usage bridge, service bookings, loyalty, discounts, receipts, notifications and migration specifications.

Additional Price Checker inventory confirmed existing user-level `profiles`, `subscriptions`, `billing_plans`, daily/monthly usage, free-search usage, plan allowances, search-credit events/allocations, API usage ledger and rate-limit tables. These are to be preserved as Price Checker-owned operational records; the central workspace entitlement design must bridge to them rather than replace them.

### Execution status

- Accepted architecture decisions: recorded.
- M0 evidence register: created and materially expanded; still has unresolved repository/API/auth, backup/recovery and integration acceptance evidence.
- M1 detailed contracts: drafted in companion specification.
- M1 acceptance matrix and blocker register: created; multiple mandatory gates remain open.
- M2: planning only; implementation and database changes remain gated.

**M0 status: In progress. M1 status: In progress.** The design package is substantially drafted but cannot truthfully be marked Completed while central project isolation/backup evidence, full identity reconciliation, exact migration specifications, and required contract/tenant tests remain outstanding.


## 14. Exact central schema reconciliation — 16 December 2026

A subsequent verbose read-only inventory of the existing `owner_portal` tables confirmed:

- `business_products` already contains `ekhaya_businesses`, `ekhaya_hub`, `ekhaya_pos`, `ekhaya_elevate` and `price_checker`. All four operational app product keys therefore exist in the catalogue; the control-plane product is additional.
- `portal_integrations.product_key` and `portal_account_links.product_key` CHECK constraints currently permit only `ekhaya_hub` and `price_checker`. The exact future change is to expand both constraints to include `ekhaya_pos` and `ekhaya_elevate`, preserving current values.
- `workspace_members` already contains the owner/admin/manager/staff/cashier/viewer role set and invited/active/disabled states. It does not contain invitation token or expiry fields in the inspected schema.
- `businesses` and `business_workspaces` already contain onboarding/active/suspended/closed and provisioning/active/suspended/archived lifecycle states respectively.
- `application_mappings` is keyed by `workspace_id` and `product_key`, with external tenant/workspace references. It does not contain a direct `business_id`; business identity is resolved through the workspace relationship.
- `workspace_modules` is a module enablement/configuration table, not a complete app-level subscription entitlement ledger. No dedicated central entitlement/subscription table was found in the inspected `owner_portal` schema.
- `user_id` in current Owner Portal relationships references Supabase Auth `auth.users.id`. Account linking to app-local user identities remains explicit and must not be based on email matching.

The M1 detailed contract and evidence register have been updated to reflect these actual schema facts. No database change has been applied.


## 15. Current M1 package contents and acceptance state

The current branch contains:
- `docs/architecture/ekhaya-businesses-m0-evidence-and-m1-acceptance.md`
- `docs/architecture/ekhaya-businesses-m1-detailed-contracts.md`

The detailed contract now includes the exact existing Owner Portal product keys, the two current CHECK constraint names and a proposed forward/rollback specification to extend account links/integrations for POS and Elevate. It also records that a dedicated central entitlement table and invitation-token table were not present in the inspected schema and defines target logical specifications for review.

**Outstanding M1 blockers remain:** central/Price Checker logical isolation and Data API exposure evidence; backup/PITR and restore evidence; final verification of repository API/auth implementations and the Hub database reference/access; Elevate identity transition design against full code/migration history; Price Checker native-user-to-workspace entitlement bridge; and non-production tenant, idempotency, invitation, entitlement and event contract tests. These are not represented as passed.

A documentation commit's security-scanning workflow was observed in progress at the time of inspection. It is not counted as passed until a completed workflow result is retrieved.

**Status remains M0 In progress / M1 In progress / M2 implementation not started.**
