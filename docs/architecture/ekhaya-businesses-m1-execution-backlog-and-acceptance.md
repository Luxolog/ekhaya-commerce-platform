# Ekhaya Businesses — M1 Execution Backlog and Acceptance Plan

**Date:** 16 December 2026  
**Status:** Execution specification; M1 not accepted  
**Scope:** Central control plane, Hub, POS, Elevate and Price Checker  
**Governing document:** Consolidated Master Execution Document v1.2

> This is a prioritised implementation and acceptance specification. It does not authorise schema changes, data writes, migrations, secret/configuration changes, merges or deployments. M2 implementation remains gated on formal M1 acceptance.

## 1. Execution order and release gates

| Priority | Workstream | Deliverable | Gate |
|---|---|---|---|
| P0 | Central | Identity, mapping and entitlement contract plus migration proposal | M1 architecture review |
| P0 | Hub | EFT exposure, payment path and booking correctness remediation plan | Isolated SQL acceptance before any production change |
| P0 | POS | PR #23 schema and API acceptance gap closure | Preview test suite and production-diff review |
| P0 | Elevate | Native identity and business mapping contract | App auth and tenant-isolation tests |
| P0 | Price Checker | Central entitlement decision before native usage reservation | Entitlement and usage idempotency tests |
| P1 | Cross-app | Event envelope, notification and reporting contracts | Contract tests in isolated environments |
| P1 | Platform | Backup, restore, API exposure and service credential evidence | Recovery/security sign-off |
| Final | All | Consolidated M1 acceptance evidence | Explicit M1 acceptance before M2 |

No workstream is considered complete because a schema/table or draft PR exists. Completion requires the listed behaviour to pass tests on the correct isolated target.

## 2. Central identity, mapping and entitlement proposal

### 2.1 Existing foundation (verified)

The Supabase `owner_portal` schema already contains:
- `businesses`, `business_workspaces`, `workspace_members`;
- `application_mappings`, `workspace_modules`;
- `portal_account_links`, `portal_integrations`;
- `business_products`, `module_catalog`, `industry_templates`;
- `portal_profiles`, `portal_audit_events`.

The product catalogue already contains the four operational product keys: `ekhaya_hub`, `ekhaya_pos`, `ekhaya_elevate`, `price_checker`. The control-plane product `ekhaya_businesses` is separate.

Two verified CHECK constraints currently allow only Hub and Price Checker:
- `portal_account_links_product_key_check`;
- `portal_integrations_product_key_check`.

The central registry has no dedicated app entitlement/subscription ledger in the inspected schema. `workspace_modules` is module enablement/configuration and must not be treated as a complete paid-plan entitlement.

### 2.2 Additive target model (proposal only)

Keep existing native identifiers and existing tables. Add the minimum missing central contracts after M1 approval:

**A. Workspace application entitlement**

Proposed logical table: `owner_portal.workspace_app_entitlements`.

| Field | Purpose |
|---|---|
| `id` UUID PK | Stable entitlement ID |
| `workspace_id` FK | Tenant receiving access |
| `product_key` | One of the four operational app keys |
| `plan_key` | Product plan identifier, owned by central billing/catalogue contract |
| `status` | trial, active, grace, suspended, cancelled, expired |
| `starts_at`, `ends_at` | Effective access window |
| `limits` JSONB | Explicit product limits/feature caps, validated server-side |
| `source_subscription_ref` | Billing system/native subscription reference; no duplicated payment ledger |
| `source_of_truth` | Identifies which billing system controls paid status during transition |
| `created_at`, `updated_at` | Audit timestamps |

Required constraints: unique current entitlement per workspace/product (history may be kept in an entitlement-events table or append-only revisions); valid status; valid time window; product FK to `business_products`. Never store card/bank secrets here. Do not silently overwrite an application's existing subscription history.

**B. Application-native tenant mapping**

Current `application_mappings` already links a workspace and product to external tenant/workspace refs, but has no verified native user principal mapping and no evidenced uniqueness guarantee for external refs.

Retain it for native tenant/workspace mapping. Add or formally define:
- `native_tenant_type`, `native_workspace_type` where needed;
- a deterministic uniqueness rule for product + native tenant ref (and workspace ref where applicable);
- `verified_at`, `verification_method`, `verified_by`, `audit_event_id`;
- a server-side verifier that checks the native record exists and is owned/controlled by the linking actor.

Do not add duplicate native business tables to the central database.

**C. Explicit account link**

Existing `portal_account_links` is keyed to central `portal_user_id`, `product_key`, `external_subject_ref`, with pending/active/revoked status and proof timestamps. Retain this concept, extend supported app keys, and add deterministic uniqueness to prevent one app-native subject from being silently claimed by multiple central users.

Account linking requires control of both sessions or an app-issued one-time challenge. Email equality is never sufficient.

### 2.3 Four app-specific mapping and entitlement behaviour

| App | Native tenant/principal preserved | Central check | Native usage/operations remain |
|---|---|---|---|
| Hub | Hub store ID and Hub Auth user | workspace membership + Hub entitlement + verified store mapping | stores, products, orders, bookings, payment transactions |
| POS | Neon business ID and Neon Auth user/membership | workspace membership + POS entitlement + verified business mapping | sales, stock, shifts, cashiers, receipts, POS loyalty |
| Elevate | Neon business ID, user, membership, profile | workspace membership + Elevate entitlement + verified business/user mapping | goals, campaigns, content, native subscription history |
| Price Checker | Supabase Auth user/profile/seller account | workspace membership + Price Checker entitlement + verified native account link | search credits, reservations, provider usage, cache/history |

A user's entitlement is evaluated for the selected workspace. If a person belongs to multiple workspaces, the request must specify or resolve one authorised workspace; never pool usage or infer the tenant from email.

### 2.4 Entitlement decision algorithm

For every protected application request:
1. Verify app session and derive native caller subject from the trusted session.
2. Resolve explicit active central account link for that native subject.
3. Resolve requested workspace and confirm active business/workspace.
4. Confirm active workspace membership and role capability.
5. Confirm verified native tenant mapping for the app and workspace.
6. Confirm active app entitlement and effective time window.
7. Apply product-specific limits.
8. Return a minimal allow/deny result with a correlation ID; do not return other tenant IDs or secrets.

Deny by default. Re-check on every sensitive operation; short-lived cached decisions must have a documented revocation bound.

Price Checker must perform this central check before reserving/debiting native search credits. Its current native credit ledger remains the sole authority for consumption. A denied entitlement must not consume credits; an identical retry must not double-charge; failed provider work must settle/refund according to the existing idempotent ledger.

### 2.5 Central migration preflight and rollback requirements

Before any migration is approved:
- confirm current schema migration history and exact live constraint definitions;
- check existing values and dependent app validators;
- test forward and rollback migrations on a disposable branch/project;
- test grants, RLS, API schema exposure and SECURITY DEFINER execution;
- test concurrent entitlement changes and access revocation;
- verify no duplicate mappings or account links;
- document backup/PITR and restore procedure.

Rollback must not discard active POS/Elevate links or entitlement history. If any dependent records exist, rollback must disable/retire them through an explicit plan rather than force-dropping values.

## 3. Hub — payment and booking execution plan

### 3.1 EFT security exposure

Read-only live reconciliation found `public.storefront_eft_settings` is a SECURITY DEFINER view and anonymous users can query the view to retrieve full bank account numbers for all published stores. This is a confirmed exposure, not just an advisor warning.

PR #38 includes migration `20261215140000_harden_public_eft_view_and_indexes.sql`, which intends to convert the view to `security_invoker=true` and add a public policy limited to enabled EFT settings on published stores. The inspected live database still showed the SECURITY DEFINER definition; the draft PR patch is not proof that the live issue has been fixed.

**Acceptance before release:**
- verify live view reloptions and definition after an approved isolated migration;
- anonymous read returns only the requested published store's deliberately public EFT fields;
- cannot enumerate unpublished/other stores or private payment/SMTP settings;
- disabled EFT returns no row;
- test all intended storefront consumers;
- decide explicitly whether full account number is intentionally public or should be masked;
- verify the public policy does not grant access to unrelated rows through the base table.

Do not revoke or replace the view without checking consumers and preserving intended EFT checkout.

### 3.2 EFT flow consistency

The current code/database evidence shows two configuration sources:
- checkout v2 validates EFT from legacy `stores.settings->'eft'`;
- manual EFT recording and one merchant confirmation path use `store_eft_settings`.

Unless synchronised, checkout may offer EFT while the payment recorder rejects it. Select one canonical settings source and make checkout validation, order recording and merchant confirmation use that same source. Preserve existing order/proof/transaction records. Map legacy settings deliberately; no blind overwrite.

Test: EFT disabled/enabled, missing bank fields, order recording idempotency, proof requirement, merchant role, amount mismatch, duplicate confirmation, stock commit exactly once, refunds/reversals and audit event.

### 3.3 PayFast and order safety

Retain current server-side signature, merchant, amount and transaction/order binding validation. Add isolated tests for duplicate/concurrent ITNs, wrong provider/ref/store/order, amount mismatch, fail-after-success, success-after-fail, stock reservation release/commit and replay. Confirm reverse proxy overwrites trusted client IP headers before using IP allowlisting. Sandbox remains isolated from production credentials.

Public order confirmation currently accepts store slug + order UUID. Verify UUID bearer exposure and logs/referrers; require a hashed checkout token if the UUID can be exposed or guessed. Keep response minimal.

### 3.4 Booking availability

Current live booking slot query does not apply the same travel conflict padding as booking creation. The create RPC trusts browser-supplied travel distance and drive minutes. This creates false-available slots and tamperable travel values.

Required fix design:
- one shared server-side availability calculation for both slot listing and booking creation;
- 15-minute buffer applied consistently;
- route estimate recalculated server-side or short-lived signed estimate bound to exact store origin + customer address;
- atomically re-check slot under lock at booking creation;
- test concurrent bookings, travel overlap both directions, blackouts, service duration, stale/tampered estimate, unpublished store/service and future-window boundary.

Staff assignment/per-staff availability is not evidenced in the configured Hub DB. Keep it a separate reusable Hub feature; do not import the duplicate project's schema.

## 4. POS — PR #23 acceptance plan

PR #23 remains draft and its migrations exist only in isolated preview. The preview has staff_profiles, cashier_shifts, loyalty_customers, loyalty_points_ledger, loyalty_settings, staff_points_ledger and quotations. The default POS Neon branch does not have the staff/shift/customer-loyalty structures.

The PR's API acceptance test exercises owner/manager/cashier role boundaries, product barcode/image, inventory permissions, sales visibility and draft-sale ownership. This is useful evidence, but does not establish complete restaurant checkout or all loyalty/refund flows.

Required isolated acceptance:
- owner/manager/cashier permissions on every staff, product, stock, sales, refund, quotation, shift and report endpoint;
- manager cannot perform owner-only subscription/billing actions;
- cashier can create permitted sales but cannot edit another cashier's sale or administer staff;
- one open shift per cashier; close/cash variance audit and role restrictions;
- paid sale earns points exactly once; duplicate request is idempotent;
- customer redemption is atomic, balance cannot go negative, and concurrent redemption cannot overspend;
- partial/full refund and void create compensating points entries, never edit/delete ledger history;
- configurable loyalty rules and expiry behave per tenant;
- discounts validate server-side, enforce usage caps and manager approval, and snapshot the applied calculation;
- receipt PDF reflects immutable sale snapshot; reprint does not create a new sale;
- quotations convert to one sale idempotently and preserve accepted quote history;
- barcode uniqueness scoped to business; image upload validation and tenant isolation;
- migration forward/rollback tested against a copy of production schema;
- verify staff identity references against Neon Auth and membership constraints.

Do not include staff incentive points in v1.2 scope unless separately approved. Do not merge PR #23 or apply its migrations to production as part of this audit.

## 5. Elevate — identity and tenant acceptance

Read-only aggregate inventory on legacy main and current milestone-1-dev found zero users, businesses, memberships, profiles and subscriptions in the inspected branches. No duplicate emails, orphan memberships or multi-business collisions were present in those two branches at query time.

Keep the newer development model as candidate forward app identity architecture; do not merge legacy tables or migrate by email. Central mappings must be additive and point to native Elevate user/business/membership IDs. Preserve legacy Hub store references if data is later discovered.

Required acceptance:
- register, verify, login, logout, password reset and session revocation;
- cookie works behind configured /elevate basePath/reverse proxy;
- user can access only businesses where active membership exists;
- one user may belong to multiple businesses without data crossover;
- one business can have multiple members with role-limited permissions;
- central account link requires proof of both identities;
- central entitlement denial/suspension blocks protected routes even if Elevate session remains valid;
- native Elevate subscription history remains intact and is not overwritten by central entitlement;
- owner routes derive owner from trusted session/app metadata, not request payload;
- email delivery and resend/rate-limit flows are verified in test environment.

Commerce-platform repo Elevate routes remain oversight/reporting/compatibility only; standalone Elevate product work remains in `Luxolog/ekhaya-elevate`.

## 6. Price Checker — entitlement and usage acceptance

Current marketplace-search edge function validates native Supabase bearer token and derives native user ID from verified Auth response. Native usage reservation/credit RPCs are service-role-only and request-key idempotent. Central workspace entitlement/mapping is not implemented in the inspected flow.

Required acceptance:
- authenticated native user with active central account link and active workspace entitlement may search;
- missing/revoked account link, suspended workspace, revoked membership or inactive entitlement denies before provider call and before native credit reservation;
- user belonging to multiple workspaces cannot use one workspace's entitlement in another;
- entitlement deny consumes zero credits;
- one request retry consumes one user credit; provider retry cost is separately recorded;
- cached result charging follows documented product policy;
- empty cache/provider failure releases/refunds reservation once;
- concurrent requests cannot overspend credits;
- provider usage remains auditable;
- no client-supplied business/workspace/native user ID is trusted;
- native legacy users without mapping enter explicit link/claim flow, not silent account matching by email.

## 7. Cross-app and platform acceptance

### Identity and tenancy
- Same person can access only linked workspaces and only entitled apps.
- Cross-tenant access attempts fail on server, not merely UI.
- Membership revocation, business suspension and entitlement expiry take effect within documented revocation bound.
- Native application records remain in their current database and retain IDs.

### Events and notifications
- HMAC signature, timestamp, nonce, replay prevention, idempotency and payload-hash conflict tests.
- Retry transient provider failures; dead-letter permanent failures; never mark queued as delivered.
- Email/WhatsApp opt-in/opt-out, consent, retry, delivery state and audit.
- No secrets in browser bundles or logs.

### Reporting
- Hub/POS transaction source remains authoritative.
- Elevate reporting is read-only and shows source, interval, timezone, freshness and partial-source status.
- Avoid double-counting a Hub order and a related POS fulfilment sale.
- Demo/sample data is explicitly labelled.

### Recovery and release
- Confirm Supabase backup/PITR settings and Neon branch/snapshot retention.
- Rehearse restore on disposable targets; record RPO/RTO and verification queries.
- Confirm Data API schema exposure and least-privilege grants.
- Record exact commit SHA, migration IDs, test output and environment for every accepted change.
- No Vercel deployment, preview deployment, DNS/secret change, production migration or merge without explicit approval.

## 8. M1 acceptance checklist

M1 can be presented for acceptance only when:
- [ ] Four-app product keys and identity/mapping/entitlement contracts are approved.
- [ ] Central schema proposal has forward/rollback SQL and isolated migration evidence (not production applied).
- [ ] Hub EFT exposure remediation is tested in isolation and canonical EFT source is selected.
- [ ] Hub booking slot/create logic shares travel validation and security tests pass.
- [ ] POS PR #23 acceptance gaps are closed or explicitly deferred with impact documented.
- [ ] Elevate auth/session and central-link test evidence exists.
- [ ] Price Checker central entitlement gate and native ledger tests pass.
- [ ] Cross-app tenant, event, notification and reporting contracts have executable test evidence.
- [ ] Backup/restore, Data API exposure and secret-boundary evidence is recorded.
- [ ] No unapproved production change occurred.

**Current disposition:** M1 remains in progress. The above is a build-and-test plan, not a pilot-readiness declaration or approval to start M2.

## 9. Existing CI evidence checked during this execution pass

GitHub Actions was queried for the known inspected PR head commits:

| Workstream | PR head inspected | CI result returned | Interpretation |
|---|---|---|---|
| POS PR #23 | 372a962cea2bd7d82ecfa5f63cc54af0b2d0042d | CI completed successfully | CI is green for this head; does not replace missing workflow acceptance for redemption, refunds/voids, discounts or full browser journeys. |
| Hub PR #38 | 74375f137ca4d85fd9a70fce8d0f21e9a5deee20 | Ekhaya Ecommerce CI completed successfully | CI is green for this head; does not prove live database matches draft migration or that PayFast/email/browser journeys pass. |
| Elevate PR #7 | Previously recorded short SHA 6d1566f did not resolve to a workflow run in this query | Not reconfirmed in this pass | Re-query using the exact current PR head SHA before M1 acceptance. |

CI success is source-commit evidence only. No CI workflows were rerun and no deployment was triggered.
