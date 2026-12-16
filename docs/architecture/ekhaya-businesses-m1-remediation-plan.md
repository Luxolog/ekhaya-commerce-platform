# Ekhaya Businesses — M0/M1 Security and Blocker Remediation Plan

**Date:** 16 December 2026  
**Status:** Read-only findings recorded; remediation design only  
**Branch:** `architecture/ekhaya-businesses-m1-contracts-20261216`  
**Scope:** Central Owner Portal / Price Checker and configured Hub project. POS and Elevate remediation remains subject to their own source/database audits.

> This plan records findings from read-only inspection. It does not authorise or perform SQL/DDL, policy changes, function grants, view replacement, application-secret changes, merges, or deployments.

## 1. Confirmed access and project references

The connected Supabase accounts can access both required projects:

- Central Owner Portal + Price Checker: `itxxnhcjjiynrmivexcb`.
- Configured Hub: `rlylfwvxxdxzmicxjbiy`.

Both projects reported `ACTIVE_HEALTHY`. The Hub reference is recorded exactly as returned by the Supabase project listing; do not use shortened or mistyped variants.

Neon project inventory reconfirmed:
- POS: `patient-fire-76916232`.
- POS isolated preview: `bold-violet-98046572`.
- Elevate: `polished-sky-43270479`.

## 2. Central control-plane / Price Checker findings

### 2.1 Schema boundary — positive evidence

Read-only privilege inspection on `owner_portal` found:

- `anon`: no schema USAGE and no table SELECT/INSERT/UPDATE/DELETE on the 12 registry tables.
- `authenticated`: schema USAGE; no table writes or general registry reads. The one explicit table-level SELECT observed was `portal_profiles`.
- `service_role`: schema USAGE and table privileges on the registry tables.
- All 12 `owner_portal` tables have RLS enabled.
- Supabase security advisor reports RLS-enabled/no-policy informational findings for central tables. Given the absence of ordinary table grants, this is consistent with a server-mediated registry boundary and is not by itself evidence of exposure.

**Disposition:** Retain the no-direct-client-access model. Do not add broad RLS policies simply to clear the advisor notice. Verify the API schema exposure setting and application server routes before M2; schema USAGE for authenticated does not itself confer table access.

### 2.2 SECURITY DEFINER registry functions

The four inspected registry functions are executable by `service_role` and postgres, not anon/authenticated. They use an empty search_path and qualify schema references. This is a sound starting boundary.

However, functions accept `p_actor_user_id`. The application server must derive that value from a verified session and must never forward a client-supplied actor ID. Add negative tests proving that a browser caller cannot invoke the registry functions and that a server request cannot impersonate another actor.

### 2.3 Product-key constraint gap

Existing `portal_account_links_product_key_check` and `portal_integrations_product_key_check` exclude `ekhaya_pos` and `ekhaya_elevate`, although both keys exist in `business_products`.

**Proposed remediation (not executed):** prepare a narrowly scoped forward/rollback migration to extend the two allow-lists to the four operational app keys. Before execution, confirm dependent application validation, migration history and existing row values; run against a disposable/isolated database first.

### 2.4 Price Checker entitlement bridge

Existing Price Checker subscriptions, plan allowances, daily/monthly usage and credit ledgers remain authoritative for native Price Checker consumption. No central entitlement ledger was evidenced in `owner_portal`.

**Proposed remediation (not executed):** central workspace entitlements grant/deny access to the Price Checker product; the Price Checker server continues to charge/debit its existing native ledger. Resolve central workspace membership to the already-authenticated Price Checker auth user through an explicit verified account link. Never match accounts by email alone and never replace or reset usage/credit records.

## 3. Hub security findings

### 3.1 Security-definer view — high priority

The Hub security advisor reports `public.storefront_eft_settings` as a SECURITY DEFINER view. Its definition selects store ID, bank name, account name, account number, branch code, account type and payment instructions from enabled EFT settings for published stores.

This may be an intentional public storefront feature, but the SECURITY DEFINER execution context bypasses the caller's normal underlying-table RLS boundary. Treat this as a real review item because it exposes merchant bank-account details.

**Proposed remediation options (not executed):**
1. Prefer replacing the view with a narrowly scoped, explicitly public read interface that returns only the EFT fields deliberately intended for public checkout, for a published store with EFT enabled.
2. Alternatively, convert to a security-invoker view only after confirming the underlying RLS policy permits the intended public read and denies every other store/secret row.
3. Revoke broad view access if the storefront does not actually need the view; route the public checkout to the scoped server-side function instead.

Before choosing, inspect every consumer and verify whether the storefront requires the full bank account number or a masked representation. Do not break EFT checkout and do not assume the data is safe to expose merely because the store is published.

Required tests: anonymous visitor can read only the EFT details intentionally displayed for the requested published store; cannot enumerate unpublished stores, other stores' bank details, SMTP/payment credentials or private merchant settings; disabled EFT returns no details.

### 3.2 SECURITY DEFINER RPCs — classify, do not blanket-revoke

The Hub advisor identifies public and authenticated SECURITY DEFINER functions. The initial definition review confirms some public functions have a legitimate storefront purpose, including booking slot/origin lookup, public booking creation, storefront order placement and domain resolution. Other functions are authenticated and perform manager checks (for example, payment-secret and SMTP-settings retrieval).

**Proposed remediation (not executed):**
- Keep only deliberately public RPCs callable by `anon`, with strict input validation, store-publication checks, tenant scoping, rate limits and minimal return payloads.
- Keep merchant/admin operations authenticated and enforce `auth.uid()`-based membership/role checks inside the function or a trusted server layer.
- Ensure secret-returning functions return ciphertext only to an authorised store manager; never expose plaintext secrets or service credentials.
- Remove EXECUTE from roles that do not need it, based on each function's actual caller and consumer. Do not bulk revoke all SECURITY DEFINER functions.
- For every function, verify a fixed safe search_path and schema-qualified object references; review dynamic SQL and row locks.

Specific tests:
- Public booking cannot create a booking for an unpublished store, foreign product, invalid slot or another store.
- Public checkout cannot read/modify another store's customer, order, product, stock or payment settings.
- Authenticated merchant A cannot retrieve merchant B's SMTP/payment ciphertext or update B's orders.
- Unauthenticated and ordinary authenticated users cannot call owner-only maintenance/admin functions.
- Rate limiting and replay/idempotency work under repeated public requests.

### 3.3 RLS-enabled/no-policy notices

The Hub advisor reports 20 RLS-enabled tables without policies, including private rate-limit/demo-admin tables and internal operational tables. This is not automatically a vulnerability: tables with no policies are default-deny for roles subject to RLS. It is also not sufficient evidence of safety if a SECURITY DEFINER function or view can reach them.

**Disposition:** retain default-deny for internal tables; inspect table grants and every privileged function/view that reads or writes them. Do not add permissive policies merely to silence the linter.

## 4. Recovery and backup evidence

The current project-detail and SQL inspection did not establish the configured backup/PITR retention or a successful restore rehearsal for either Supabase project. Treat recovery as **unverified**, not absent.

Before any migration:
1. Inspect Supabase dashboard/API settings for backup schedule and PITR availability/retention for each project.
2. Record the applicable retention, recovery point and restore method.
3. Verify whether restoring creates a separate project or overwrites an existing one; do not execute a restore as a test against production.
4. For Neon, inspect branch history/snapshots and retention for POS and Elevate; use a disposable restore branch for rehearsal.
5. Capture a pre-change schema/migration snapshot and prepare rollback SQL plus post-restore verification queries.

No backup settings were changed and no restore was performed.

## 5. Identity and application remediation sequence

### Elevate
- Canonical repo remains `Luxolog/ekhaya-elevate`; Neon remains `polished-sky-43270479`.
- Reconcile legacy `elevate_users` and newer `users/auth_sessions/business_memberships` branches through an explicit immutable ID mapping.
- Preserve existing users, password/auth state, businesses, profiles and Hub store references.
- Do not infer identity by email and do not backfill until duplicate/multi-account cases are classified.
- Keep the commerce-platform repo limited to Owner Portal oversight/reporting/compatibility.

### Hub
- Configured project remains `rlylfwvxxdxzmicxjbiy`; preserve duplicate project `bbhuplohlpxhyqvoiwel` untouched.
- Reuse existing `stores`, bookings, orders and subscriptions. The booking model already stores service duration metadata and travel distance/drive/buffer snapshots.
- A reusable per-staff assignment/availability model is not evidenced in the configured database. Specify it as a later Hub/M3 feature; do not copy the duplicate project's schema.
- Review public booking and checkout RPCs as above before pilot sign-off.

### POS
- Keep operational data on Neon `patient-fire-76916232`.
- Review PR #23 candidate changes only in isolated preview `bold-violet-98046572`.
- Require customer redemption, refund/void reversal, discount, receipt and tenant-boundary tests before accepting the candidate.
- Exclude staff incentive points unless separately approved.

### Price Checker
- Preserve existing user-level plans, usage and credits.
- Implement a server-side verified mapping from central workspace to Price Checker auth user.
- Central entitlements control product access; Price Checker native ledger controls search consumption.
- No cross-database synchronous transaction should be required for a search request.

## 6. Acceptance test matrix

| Test group | Required pass condition |
|---|---|
| Central registry | anon/authenticated cannot read or mutate registry tables directly; service server derives actor from verified session |
| Central app mapping | Hub, POS, Elevate and Price Checker map once per workspace/product; no duplicate native tenant mapping |
| Tenant isolation | Tenant A cannot read/write Tenant B resources in any application |
| Role lifecycle | disabled member, suspended business/workspace and revoked entitlement are denied on next request |
| Price Checker credits | retries/idempotent requests cannot double-charge; central entitlement denial does not corrupt native credit ledger |
| Hub public booking | only valid public slots for published store; overlap/blackout checks enforced under concurrency |
| Hub EFT exposure | only deliberately public EFT fields for the requested published store are visible |
| Hub secrets | only authorised store managers can retrieve encrypted payment/SMTP settings |
| Hub checkout | no cross-store product/customer/order access; stock and fulfilment are consistent |
| POS | sale, receipt, loyalty earn/redeem, refund/void reversal and discount snapshots are idempotent and tenant scoped |
| Elevate | legacy and current identities map without account collision or loss of Hub store references |
| Events | signed event, timestamp/nonce, replay rejection, idempotent receiver, bounded retry and dead-letter visibility |

## 7. Execution gates and non-actions

**May proceed without database writes:** source audits, route/permission inventory, SQL proposal drafting, test design, isolated branch code and test changes, documentation and read-only provider inspection.

**Requires separate explicit approval:** applying SQL/DDL, changing grants/policies/function EXECUTE, replacing views/RPCs in a database, data backfills, production secrets/configuration, merging PRs/branches, DNS changes and all preview/production deployments.

No operational database writes, migrations, data backfills, secret/config changes, merges or deployments were performed while preparing this plan.

## 8. Immediate next actions

1. Finish the Hub EFT view consumer audit and public RPC caller inventory.
2. Produce exact, function-by-function permission recommendations and regression tests; do not bulk revoke.
3. Verify Supabase backup/PITR settings and Neon recovery options with provider evidence.
4. Inspect the Elevate canonical repo branches and identity schemas; prepare a preservation-first mapping plan.
5. Inspect Price Checker entitlement enforcement paths and Hub server routes against this contract.
6. Update the M0 evidence register with findings and evidence references before M1 sign-off.


## 9. Additional recovery inspection — 16 December 2026

Read-only Neon inspection returned:
- POS project `patient-fire-76916232`: no project snapshots listed; default `main` branch `br-gentle-bar-bhcb7974` has an empty automatic snapshot schedule.
- Elevate project `polished-sky-43270479`: no project snapshots listed; default `main` branch `br-ancient-mouse-bhvpmdlq` has an empty automatic snapshot schedule. Multiple development/acceptance branches exist, but these are not a substitute for a verified backup/restore policy.

This is evidence that no Neon snapshots or automatic schedules were returned by the inspected APIs at this time. It does not establish whether provider-level point-in-time recovery or another backup mechanism is available. Do not enable/change schedules or create/restore snapshots without a separately approved recovery plan and cost/retention review.

**Updated recovery status:** Neon project snapshots and default-branch automatic schedules are not evidenced; provider PITR/restore capability remains to be checked. Supabase backup/PITR remains unverified.
