# Ekhaya Businesses — M0 Evidence Register and M1 Acceptance Matrix

**Date:** 16 December 2026  
**Status:** M0 in progress; M1 in progress  
**Governing document:** Consolidated Master Execution Document v1.2  
**Scope:** Hub, POS, Elevate, Price Checker and the logical central control plane.

This is an evidence register, not a declaration that the four applications are pilot-ready. Findings are classified as Working, Partial, Broken, Absent or Unverified. "Working" means evidence was directly inspected for the stated scope; it does not imply end-to-end production acceptance.

## 1. Verified repository and database inventory

| System | Repository | Branch / reference inspected | Database | Finding |
|---|---|---|---|---|
| Central Owner Portal + Price Checker | `Luxolog/ekhaya-commerce-platform` | M1 architecture branch; PR #102 also inspected | Supabase `itxxnhcjjiynrmivexcb` | Partial |
| Hub | `Luxolog/Ekhaya-ecommerce-` | PR #38 and PR #39 draft heads inspected | Supabase `rlylfwvxxdzmicxjbiy` | Partial |
| POS | `Luxolog/Ekhaya-POS` | `development`; PR #23 draft head inspected | Neon `patient-fire-76916232`; isolated PR preview `bold-violet-98046572` | Partial |
| Elevate | `Luxolog/ekhaya-elevate` | default `main`, development branch `milestone-1-dev`, PR #7 inspected | Neon `polished-sky-43270479` | Partial |
| Duplicate Hub-like project | no authoritative repository assignment established | preserved only | Supabase `bbhuplohlpxhyqvoiwel` | Unverified purpose; do not touch |

Repository default branch names and complete commit inventories for all repositories must be re-confirmed immediately before M1 sign-off; branch references above identify the inspected work, not a guarantee that no newer commits exist.

## 2. Central Owner Portal and Price Checker

### Verified
- `owner_portal` exists as a schema inside Price Checker Supabase project `itxxnhcjjiynrmivexcb`; it is not a separate physical database.
- 12 tables were inventoried in `owner_portal`; all inspected tables have RLS enabled.
- Schema USAGE was observed for `authenticated` and `service_role`; not for `anon`.
- Core `businesses`, `business_workspaces`, `workspace_members`, `workspace_modules` and `application_mappings` tables were empty at inspection time. `portal_profiles` and `portal_audit_events` each had one row; `portal_integrations` had two rows; `portal_account_links` had zero rows.
- Existing business product catalogue contained five entries: `ekhaya_businesses`, `ekhaya_elevate`, `ekhaya_hub`, `ekhaya_pos`, `price_checker`. The four operational app keys therefore already exist in `business_products`; `ekhaya_businesses` is the control-plane product. Module catalogue has nine entries; active industry templates five entries.
- Account-link and portal-integration product-key constraints currently allow only `ekhaya_hub` and `price_checker`, despite `business_products` already containing `ekhaya_pos` and `ekhaya_elevate`.
- Core registry tables had no direct row policies. The intended access pattern must therefore be server-mediated and must be proven.
- `workspace_members` already has role checks for owner/admin/manager/staff/cashier/viewer and status invited/active/disabled. `businesses` has onboarding/active/suspended/closed; `business_workspaces` has provisioning/active/suspended/archived. Invitation token/expiry fields were not present in the inspected membership table. `application_mappings` is workspace-keyed and stores native tenant/workspace refs, not a direct business_id. `workspace_modules` is module enablement, not a full app subscription entitlement model. No dedicated central entitlements/subscriptions table was found in the inspected schema.
- Four SECURITY DEFINER registry functions were observed as service_role-only, with active owner-profile checks and actor ID arguments. Caller identity must be derived from trusted session context, not caller-controlled input.
- Price Checker operational data remains in `public`, logically separate from `owner_portal`. Further table inventory identified `profiles`, `subscriptions`, `billing_plans`, `user_daily_usage`, `user_monthly_search_usage`, `user_free_search_usage`, `plan_search_allowances`, `search_credit_events`, `search_credit_allocations`, `api_usage_ledger`, `price_search_rate_limits`, marketplace cache/history and provider refresh queue tables. These are existing Price Checker operational/usage foundations; the central entitlement contract must bridge to them rather than replace them.

### Status
- Registry schema foundation: **Partial**.
- Central identity provisioning: **Partial schema foundation; no business/workspace/member rows or provisioning acceptance evidenced**.
- Four-app account-link support: **Partial** — product catalogue includes all four app keys, but the two account-link/integration CHECK constraints exclude POS and Elevate.
- Tenant-isolation acceptance: **Unverified**.
- Project Data API exposure and schema exposure configuration: **Unverified**.
- Backup/PITR/restore evidence: **Unverified**.
- Price Checker has existing user-level subscription, plan, daily/monthly usage and search-credit ledger structures: **Working as schema inventory only**. Cross-workspace entitlement mapping and server-side quota enforcement against central identity: **Unverified**. No dedicated central app entitlement table was found in owner_portal.

## 3. Hub

### Verified
- Configured database reference is Supabase `rlylfwvxxdzmicxjbiy`.
- Existing schema includes stores, products, subscriptions, orders, invoices, notification queue, analytics and service-booking structures.
- Booking structures include `service_bookings`, `service_booking_hours`, `service_booking_blackouts`.
- Booking data includes service/product reference, duration/product metadata, customer details, times, status and travel-related fields.
- Public booking-slot/origin and booking-creation RPCs exist; booking creation uses a SECURITY DEFINER path.
- Store-level policies exist for member/manager operations.
- Hub PR #38 (checkout/fulfilment/domain safeguards) is an open draft; its CI passed for inspected head `74375f137ca4d85fd9a70fce8d0f21e9a5deee20`. Its own acceptance notes still identify live checkout, PayFast sandbox, email delivery and browser journeys as outstanding.
- Hub PR #39 (Elevate prospect store provisioning hardening) is an open draft and needs isolated migration acceptance.
- Duplicate project `bbhuplohlpxhyqvoiwel` contains a different service/staff catalogue schema. It is not the configured Hub DB.

### Gaps
- Configured Hub database does not have the duplicate project's separate `store_services`, `store_service_staff`, `store_service_hours`, `store_service_staff_hours` tables.
- Existing Hub product metadata is a partial service catalogue mechanism; a reusable staff assignment/per-staff availability model is not evidenced in the configured DB.
- No complete customer-loyalty ledger or configurable discount-rule engine was evidenced in the inspected Hub schema inventory.
- Email queue/configuration foundations exist; real delivery is unverified.
- Shared WhatsApp provider adapter and live delivery are unverified.
- Booking RPC full semantic/security review and end-to-end booking acceptance remain outstanding.

### Status
Hub store/order/booking foundations: **Partial**. Live pilot checkout/booking and notification acceptance: **Unverified**.

## 4. POS

### Verified
- Default operational project is Neon `patient-fire-76916232`; keep POS on Neon.
- Main/default database contained core business, membership, product, inventory, sales, sale-item, subscription and webhook tables.
- The main membership role constraint was owner-only at inspection time.
- Open draft PR #23 adds staff profiles, cashier shifts, customer loyalty accounts and points ledger, loyalty settings, staff points ledger and related flows in an isolated preview project `bold-violet-98046572`, branch `preview`.
- Those PR #23 structures were not present in the default POS database at inspection time.
- PR #23 integration test patch exercises role boundaries, product/barcode/image flows, sales, PDF receipt generation, loyalty earning/replay idempotency and cashier shifts.
- PR #23 does not evidence customer points redemption, refund/void reversal, complete configurable discounts or provider-backed messaging acceptance.
- Receipt endpoint is guarded by `POS_RECEIPTS_ENABLED=true`; end-to-end PDF receipt test/config acceptance remains required.
- PR #23 CI run #486 succeeded for head `372a962cea2bd7d82ecfa5f63cc54af0b2d0042d`.

### Scope exclusions
- Staff incentive points are separate from customer loyalty and are not authorised by Master v1.2; do not accept as part of M1/M4 without separate approval.

### Status
Existing POS core: **Partial**. PR #23 candidate staff/customer loyalty work: **Partial, isolated preview only**. End-to-end transaction/receipt/refund/tenant acceptance: **Unverified**.

## 5. Elevate

### Verified
- Canonical application repository decision accepted: `Luxolog/ekhaya-elevate`.
- Existing Neon project: `polished-sky-43270479`.
- Main branch has legacy `elevate_users`, `businesses`, `business_profiles`, `elevate_business_profiles`; business profiles reference businesses, and the Elevate profile model includes a Hub store reference.
- Development branch `milestone-1-dev` has newer `users`, `auth_sessions`, email verification, password reset and `business_memberships` structures not present on main at inspection.
- Open PR #7 addresses standalone registration/sign-in work.
- The Price Checker/Owner Portal repository also has legacy Elevate routes and open PR #102 with Elevate work. By accepted decision, this must not become a second standalone Elevate product.
- CI for standalone Elevate PR #7 was reported successful for inspected head `6d1566f`; this is not proof of identity migration or end-to-end acceptance.

### Gaps
- Canonical identity model across main and development branches is not yet reconciled.
- Legacy account/business/profile mapping and preservation plan not yet accepted.
- Hub store reference mapping to central business/workspace needs explicit contract.
- PR #102 needs scope separation: keep only Owner Portal oversight/reporting/compatibility; do not merge standalone Elevate workflows into this repo.

### Status
Standalone Elevate product and data: **Partial**. Identity reconciliation and central mapping: **Unverified**.

## 6. Industry-template inventory

The inspected Owner Portal catalogue had five active templates: Cleaning services, Driving school, Online store, Restaurant and Retail business.

The six-industry set recorded in the earlier platform scope was Cleaning companies, Driving schools, Restaurants, Retail businesses, Insurance businesses and Service businesses. Against that list, Insurance and general Service businesses are not represented. Online store is a sales channel/template type, not a substitute for an industry.

This is recorded as a scope gap only. Master v1.2 says not to add new industries before the four applications are reconciled. Driving-school template data does not bring Ekhaya K53 or Coki Driving School into this programme.

## 7. Accepted source-of-truth matrix

| Domain | Authoritative system |
|---|---|
| Central business/workspace identity, memberships, roles, entitlements, app mappings, central audit | Owner Portal / `owner_portal` |
| Stores, storefronts, Hub products, orders, bookings, checkout | Hub |
| POS branches, staff, shifts, sales, stock movements, POS receipts | POS / Neon |
| Goals, campaigns, growth plans, Elevate-owned analytics | Standalone Elevate / Neon |
| Marketplace searches, comparisons, provider usage, Price Checker credits | Price Checker operational schema |
| Loyalty and discounts | Transaction-owning app (Hub or POS), not a cross-database shared balance |
| Receipt | App owning source order/sale |
| Email/WhatsApp delivery adapter | Shared contract; tenant configuration and source transaction remain owned by relevant apps |

## 8. M1 deliverable checklist

| # | Deliverable | Evidence status | Remaining action |
|---|---|---|---|
| 1 | M0 verified inventory | Partial | Reconfirm latest branches/commits and inspect missing API/auth/test evidence. |
| 2 | Central identity/workspace contract | Drafted | Confirm exact schema columns, lifecycle and account-link proof model. |
| 3 | Four-app integration contract | Drafted | Validate against actual route/auth implementation in each repo. |
| 4 | Data-ownership matrix | Drafted | Obtain owner sign-off and resolve any overlapping native data. |
| 5 | Application mapping spec | Drafted | Verify cardinality and exact existing mapping columns/constraints. |
| 6 | Hub/POS product and stock event contract | Drafted | Verify native SKU/branch structures and reservation requirements. |
| 7 | Elevate reporting contract | Drafted | Verify actual source API and metric availability. |
| 8 | Price Checker entitlement/usage contract | Drafted | Preserve existing user-level plan/usage/credit ledger; inspect exact RPCs and define central workspace-to-native-user entitlement bridge. |
| 9 | Booking/service contract | Drafted | Inspect full RPC definitions and staff/service requirements. |
| 10 | Loyalty ledger contract | Drafted | Review PR #23 complete migrations; redemption/refund remain unproven. |
| 11 | Discount rules contract | Drafted | No complete rule engine evidenced; define schema/API and calculation tests. |
| 12 | Receipt contract | Drafted | Verify Hub/POS source snapshots, PDF endpoint and reprint permissions. |
| 13 | Email/WhatsApp contract | Drafted | Identify providers/senders/templates; delivery tests remain outstanding. |
| 14 | Security/tenant isolation spec | Drafted | Data API exposure, grants, cross-tenant automated tests and revocation tests required. |
| 15 | API/event envelope | Drafted | Choose canonical signature format, nonce window and exact endpoints in implementation design. |
| 16 | Migration specs | Partial | Prepare exact forward/rollback SQL only after full schema and dependency inspection. |
| 17 | Backup/rollback plans | Unverified | Confirm provider backup/PITR and restore procedures. |
| 18 | M1 acceptance matrix | This document | Acceptance requires all critical rows resolved or explicitly deferred. |
| 19 | Risks/blockers register | This document | Assign owner/severity and resolution evidence. |
| 20 | M2 readiness checklist | Below | Complete only after gates pass. |

## 9. Risk and blocker register

| ID | Severity | Risk / blocker | Required evidence or resolution | M2 gate |
|---|---|---|---|---|
| M1-01 | Blocker | Owner Portal and Price Checker share one physical Supabase project | Confirm Data API schema exposure, grants, service-role boundary, backup and restore implications | Yes |
| M1-02 | High | Registry tables empty; no central provisioning proof | Define and test non-production business/workspace/member provisioning and idempotency | Yes |
| M1-03 | High | Account-link/integration constraints exclude POS/Elevate | Exact constraint migration spec, compatibility and rollback | Yes |
| M1-04 | High | Elevate has legacy and new identity models across branches | Accepted canonical identity and preservation/backfill plan | Yes |
| M1-05 | High | Hub configured booking lacks staff assignment/per-staff availability | Full RPC review and reusable model contract | M3 gate |
| M1-06 | High | POS PR #23 customer loyalty only in isolated preview | Redemption, refunds/reversals, receipt, role and tenant acceptance | M4 gate |
| M1-07 | High | Discount engine not evidenced | Rule schema/engine contract and deterministic calculation tests | M3/M4 gate |
| M1-08 | High | Email/WhatsApp provider delivery unverified | Provider, sender, template approval and actual test results | M3/M4 gate |
| M1-09 | High | No cross-app tenant isolation acceptance evidence | Two-tenant automated tests across control plane and each app | Yes |
| M1-10 | High | Backup/PITR and restore not verified | Provider settings and documented restore rehearsal/evidence | Yes |
| M1-11 | Medium | Industry template catalogue incomplete vs six-industry list | Confirm approved template scope; no new template work before reconciliation | No M2 schema gate; track |
| M1-12 | Medium | PR #102 overlaps standalone Elevate app work | Scope split before any merge; keep only Owner Portal oversight/reporting/compatibility | Yes |
| M1-13 | Medium | Hub duplicate project purpose unknown | Preserve; establish owner/purpose separately | No |
| M1-14 | High | Product/stock event contract has no tested receiver/outbox path | Define and test idempotency, retry, reconciliation in isolated environment | M4 gate |

## 10. M2 readiness checklist

M2 may be prepared but not implemented until all mandatory gates below are satisfied:

- [ ] Latest repository branches/commits and database project references re-confirmed.
- [ ] Owner Portal schema exposure and least-privilege grants verified.
- [ ] Price Checker cannot access central registry except approved server contract.
- [ ] Backup/PITR and restore/rollback procedure confirmed.
- [ ] Canonical central identity/user-linking semantics accepted.
- [ ] POS/Elevate app-key constraint migration specification reviewed.
- [ ] Existing registry functions reviewed for trusted actor derivation and privilege boundary.
- [ ] Central provisioning and membership lifecycle test plan approved.
- [ ] Cross-tenant denial and role/entitlement tests defined.
- [ ] Migration order, preflight checks, rollback and post-validation SQL prepared.
- [ ] Separate explicit approval obtained for any database write/migration before execution.

## 11. M1 outcome

**M0: In progress.** The repository/database baseline is materially reconciled, but latest-commit verification, full API/auth evidence, Price Checker quota inspection, backup/restore evidence and several test results remain outstanding.

**M1: In progress.** The architecture decisions are accepted and the principal contracts are drafted, but the open security, identity, migration, integration and acceptance questions prevent a truthful Completed status.

**M2: Not authorised to start implementation.** M2 may be planned only. Do not execute schema changes, data backfills or application implementation until the M1 acceptance package is reviewed and all required approvals are obtained.

## 12. Actions performed and not performed

- Documentation-only files are created/updated on the M1 architecture branch.
- Previous CI results are recorded with their exact scope; CI is not represented as end-to-end acceptance.
- No operational database writes or migrations were performed.
- No pull request was merged.
- No branch was merged.
- No DNS, secrets or production configuration was changed.
- No preview or production deployment was performed.


## 13. M0 supplementary security/access verification — 16 December 2026

A further read-only pass resolved the previously reported Hub project-reference access issue and inspected actual grants and selected privileged SQL definitions.

### Project access
- Supabase project listing returned configured Hub project reference `rlylfwvxxdxzmicxjbiy` exactly; both Hub and central projects are `ACTIVE_HEALTHY`.
- The connected account can inspect the central project and configured Hub project. Earlier access failure was caused by a mistyped project reference, not a missing project or missing account permission.
- Neon inventory reconfirmed POS `patient-fire-76916232`, POS preview `bold-violet-98046572`, and Elevate `polished-sky-43270479`.

### Central Owner Portal grants
- Read-only privilege queries confirmed anon has no table privileges on the 12 `owner_portal` registry tables.
- Authenticated has no general registry table privileges; `portal_profiles` SELECT is the only explicit authenticated SELECT observed.
- service_role has registry table privileges. Combined with RLS enabled/no-policy on registry tables, this supports a server-mediated, default-deny boundary.
- Four inspected registry SECURITY DEFINER functions are executable by service_role/postgres only and use an empty search_path with schema-qualified references.
- Those functions accept actor user IDs as parameters. Server code must derive actor identity from a verified session; a request-body actor ID is not trusted.

### Hub security review
- Supabase security advisor reports `public.storefront_eft_settings` as a SECURITY DEFINER view. Its definition exposes enabled EFT account fields for published stores. This is a high-priority review item because it bypasses the caller's ordinary underlying-table RLS context; determine whether full account details are intentionally public and replace with a narrowly scoped public read interface or security-invoker design after consumer and policy review.
- Selected Hub SECURITY DEFINER RPCs include intentionally public booking and storefront operations as well as authenticated merchant operations. Do not bulk revoke. Review caller purpose, role grants, search_path, tenant scoping, input validation and returned fields function by function.
- Selected secret retrieval functions check store-manager authority and return encrypted payment/SMTP credential fields; verify no browser/client can obtain plaintext secrets and test cross-tenant denial.
- Hub RLS-enabled/no-policy notices include internal/private tables. No-policy is default-deny for direct RLS-governed access, but privileged functions/views still require review.

### Backup and recovery
- Backup/PITR retention and successful restore rehearsal remain unverified for both Supabase projects. The read-only inspection did not establish that backup protection is absent.
- No restore, migration, grant, policy, view or function change was executed.

### Updated blocker disposition
- Project access/reference issue: **Resolved for read-only inspection**.
- Central schema direct-client isolation: **Positive grant evidence; API exposure and application-server enforcement still require verification**.
- Hub security-definer view and RPC review: **High-priority remediation design documented; no live change applied**.
- Backup/PITR and restore: **Unverified; provider settings/recovery evidence still required**.
- Full M0/M1: **In progress; M2 remains gated**.

See `docs/architecture/ekhaya-businesses-m1-remediation-plan.md` for the detailed remediation sequence and acceptance test matrix.
