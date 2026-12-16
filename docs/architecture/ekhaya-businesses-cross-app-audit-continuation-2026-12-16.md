# Ekhaya Businesses — cross-app execution audit continuation
**Date:** 16 December 2026  
**Status:** Read-only audit findings; design and acceptance gates only.  
**Branch:** `architecture/ekhaya-businesses-m1-contracts-20261216`

No database writes, migrations, backfills, secret changes, merges or deployments were performed.

## 1. Hub booking and checkout RPC audit

### Booking RPCs
Live Hub catalog inspection found these public functions executable by `anon` and `authenticated`:

- `get_public_service_booking_origin(text)`
- `get_public_service_booking_slots(text, uuid, date)`
- `create_public_service_booking(...)` (11-argument travel-aware signature)

The 11-argument booking function is SECURITY DEFINER with a fixed search path. It verifies published store, published service/product belonging to that store, service duration bounds, future booking window, slot validity, and store/date advisory transaction lock. It checks existing bookings and applies travel conflict padding using the submitted travel minutes plus 15 minutes.

**Two important gaps:**
1. The public slot-list function filters ordinary appointment overlap and blackouts, but does not include the travel-window calculation used by booking creation. A slot can therefore be shown as available and then rejected at submission because of travel overlap. Slot generation and booking creation need one shared availability calculation.
2. The travel-aware create function accepts `p_travel_distance_km` and `p_travel_drive_minutes` from the caller. It checks that the values are non-null/non-negative but does not independently prove or calculate them. A caller can tamper with these values and understate travel time. The server must recalculate/validate the route estimate or accept a short-lived signed estimate tied to store, address and route; never trust raw browser values for conflict scheduling.

The public origin function returns the configured business origin address for a published store. This is an intentional public booking dependency only if the business explicitly agrees to publish that address; otherwise expose a privacy-safe origin/route calculation endpoint without returning the raw address.

### Booking remediation / tests
- Make slot listing and booking creation use the same travel-aware conflict function and the same 15-minute buffer.
- Treat submitted route values as untrusted; bind estimates to the exact store origin and customer address.
- Test concurrent same-slot requests, travel-window conflicts in both directions, blackout overlap, service-duration changes, invalid/stale route estimates, unpublished stores/services, and 90-day boundary.
- Do not add per-staff availability in this remediation; the live configured Hub schema still does not evidence a complete staff assignment/availability model. That remains a separate feature.

### Checkout RPCs
Live catalog shows multiple generations coexisting:
- `place_storefront_order` — public, legacy delivery/quote/flat-rate calculation; does not implement delivery vs collection/payment selection.
- `place_storefront_order_v2` — public, supports delivery/collection and PayFast/EFT/Paystack selection; reads EFT configuration from legacy `stores.settings->'eft'` JSON.
- `record_storefront_eft_order` — public, but requires a corresponding enabled `store_eft_settings` row.
- `place_storefront_order_with_checkout_token` — service-role only.
- `get_storefront_order_confirmation` — public and returns order number, total, currency, payment status and order status when given published store slug and order UUID.

**Cross-generation mismatch:** v2 validates EFT using legacy JSON settings, while the manual EFT recorder/merchant confirmation path uses `store_eft_settings`. Unless both are synchronised, checkout can accept EFT and the later payment-recording path can fail. This is a likely functional blocker, not merely a schema concern.

**Public confirmation risk:** the confirmation RPC accepts store slug and order UUID, with no customer token or secret in the inspected definition. Its payload is limited, but an order UUID may act as a bearer identifier. Verify the UUID entropy, exposure through URLs/logs/referrers, and whether customer confirmation should require a hashed checkout token. Prefer the existing checkout-token design if that is the intended security model.

**Checkout acceptance tests:** delivery disabled forces collection; collection address/instructions are present; delivery quote orders remain unpaid and do not collect payment before merchant confirmation; flat-rate/free-threshold calculations are server-derived; EFT selection and transaction recording use the same canonical settings source; PayFast/Paystack only start when merchant credentials are enabled; order confirmation requires the intended bearer token; stock cannot be double-decremented on retry; duplicate RPC calls are idempotent.

## 2. Elevate database branch reconciliation

The Neon project `polished-sky-43270479` has a current `main` branch and a separate `milestone-1-dev` branch (`br-soft-wind-bhdckhmu`). The development branch contains:

- `users` with UUID ID, email and normalized email, password hash, email verification timestamp, status and owner flag.
- `auth_sessions` with UUID user ID, hashed session token, expiry, last-seen and revocation timestamp.
- `businesses` with native UUID, business identity/contact/location, industry, onboarding state and metadata.
- `business_memberships` with native business UUID, user UUID and role.
- `business_profiles` keyed to native business UUID.
- `subscriptions` keyed to native business UUID, with native status, trial, activation, fee, gateway and billing fields.

The legacy `main` branch inspected earlier contains a different user/business model and an `elevate_business_profiles` table with a text `owner_user_id` and optional Hub `store_id`. The newer development branch has a more coherent user/session/membership structure, but the inspected schema still has no central `business_id` or `workspace_id` binding fields.

**Decision:** do not merge the legacy and newer identity tables by email. Keep Elevate's native user, business, membership, profile and subscription IDs. Add a separate explicit mapping contract from central business/workspace to native Elevate business/user/membership IDs. Before proposing any backfill, inventory actual rows and classify duplicate emails, multiple businesses per user, multiple users per business, legacy owner references and Hub store links. No row counts or identity collision analysis is claimed in this audit.

## 3. POS database reality check

The production/default Neon POS branch `patient-fire-76916232 / br-gentle-bar-bhcb7974` currently has these base tables:

- `businesses`, `products`, `sales`, `sale_items`
- `inventory_movements`, `invoice_counters`
- `subscriptions`, `subscription_events`, `webhook_events`
- Neon Auth tables `auth_user`, `auth_session`, `auth_account`, `auth_verification`
- `business_memberships`
- `ekhaya_schema_migrations`

The live/default branch does **not** show `staff_profiles`, `cashier_shifts`, `customer_loyalty_accounts` or `loyalty_points_ledger` in its current base-table inventory. Those features remain confined to the previously inspected isolated PR/preview work and are not production capabilities on this branch. Do not describe PR #23 as deployed.

Existing POS sales are business-scoped and include idempotency key, request hash and creator user ID. Products and sale items carry business IDs. This is a useful operational boundary, but cross-app business/workspace mapping is not evidenced by the inspected production schema. POS native membership role constraint was previously found owner-only; the PR candidate's staff roles are not live on default branch.

**Decision:** preserve POS Neon and native business/sales/inventory IDs. Central mapping must map central workspace/business to POS native business and native user/membership. Do not move POS transactions into Supabase or make the central registry the POS transaction store.

## 4. Immediate consolidated M1 work remaining

1. Hub: unify slot-list and create-booking travel conflict logic; validate server-side route estimates; reconcile EFT settings source and secure order confirmation.
2. Elevate: complete read-only row-level identity collision inventory across legacy main and current dev branch; define explicit mapping without email-based merges.
3. POS: inspect PR #23 preview schema and integration tests against the production schema; record exact not-yet-live gaps (staff, shifts, loyalty, discount, refund/void and receipt).
4. Price Checker: identify actual search/credit endpoints, central entitlement decision point and explicit mapping to native Price Checker Auth user; preserve native credits/usage.
5. Central: complete four-app product-key constraint proposal and end-to-end mapping/entitlement test matrix.
6. Only then reassess M1 acceptance. M2 implementation remains gated until M1 accepted.

## 5. Evidence limits
This pass used live read-only Supabase catalog/function inspection, Neon information_schema inspection and source/schema inventory. It did not execute browser journeys, anonymous API calls, test bookings, checkout/payment transactions, POS sales, data backfills or migrations. The findings are not a pilot-readiness sign-off.

## 6. Elevate identity inventory — read-only aggregate result

A follow-up read-only inventory was executed against both existing Elevate Neon branches:

- Legacy main: br-ancient-mouse-bhvpmdlq.
- Current development milestone-1-dev: br-soft-wind-bhdckhmu.

The legacy branch contains the older elevate_users, businesses, elevate_business_profiles, business_profiles and subscriptions structures. The development branch contains users, auth_sessions, businesses, business_memberships, business_profiles and subscriptions.

Aggregate counts returned zero for every inspected data category on both branches:

| Metric | Legacy main | Development |
|---|---:|---:|
| Native users | 0 | 0 |
| Businesses | 0 | 0 |
| Legacy Elevate profiles | 0 | — |
| Legacy profiles with Hub store reference | 0 | — |
| Business memberships | — | 0 |
| Business profiles | — | 0 |
| Subscriptions | 0 | 0 |
| Duplicate normalized emails | 0 | 0 |
| Users with multiple businesses | — | 0 |
| Businesses with multiple members | — | 0 |
| Orphan memberships | — | 0 |
| Businesses without memberships | — | 0 |
| Legacy owner references without matching user | 0 | — |

**Interpretation:** no existing Elevate customer/business rows were present in either inspected branch at the time of this query. This means there are no current row-level identity collisions to classify in these two branches. It does not prove that there are no users in other branches, external systems, auth providers or newer commits. The result is not permission to merge schemas or backfill mappings.

**M1 decision:** retain both native schema histories. The development model is the candidate forward application model, but do not merge or migrate the legacy branch as part of central integration without an explicit, separately reviewed migration plan. Central mapping remains an additive contract. Preserve any Hub store-reference capability if legacy records are later discovered.

## 7. POS PR #23 preview schema inventory — read-only result

The isolated PR preview database bold-violet-98046572 / br-solitary-bird-bgkfdgci was rechecked. Its public base-table inventory includes:

- Core POS: businesses, business_memberships, products, sales, sale_items, inventory_movements, invoice_counters.
- Staff and shifts: staff_profiles, cashier_shifts.
- Customer loyalty: loyalty_customers, loyalty_points_ledger, loyalty_settings.
- Staff points: staff_points_ledger.
- Additional preview structures: quotations, subscription_payments, owner_portal_api_nonces, plus Neon Auth and existing subscription/webhook tables.

The production/default POS project remains a separate Neon project patient-fire-76916232; its inspected default branch does not contain the staff/shift/customer-loyalty tables above.

**Interpretation:** the preview schema is materially ahead of the production schema, but table presence alone does not prove complete workflows or migration compatibility. PR #23 remains isolated and unmerged. The acceptance gaps already recorded remain: customer points redemption, refund/void reversal, complete configurable discount coverage, receipt end-to-end configuration, browser-authenticated checkout and cross-tenant role tests. Do not merge or apply preview migrations to production without the required review and approval.

## 8. Updated M1 disposition

- Elevate identity collision inventory for the two inspected branches: **Completed read-only; zero rows found**.
- POS preview-vs-default schema inventory: **Completed read-only; schema delta confirmed**.
- Hub EFT exposure, dual EFT configuration paths, public confirmation and booking travel mismatch: **Open remediation design and acceptance tests**.
- Central four-product constraints and entitlement/mapping design: **Open proposal; no migration executed**.
- Price Checker central entitlement bridge: **Open implementation contract; native ledger preserved**.

M1 remains **In progress**, not accepted. M2 remains gated. No database writes, migrations, data backfills, merges or deployments were performed in this follow-up.
