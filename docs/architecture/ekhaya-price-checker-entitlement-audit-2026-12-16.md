# Price Checker entitlement and usage bridge — live audit
**Date:** 16 December 2026  
**Project:** Supabase `itxxnhcjjiynrmivexcb`  
**Repository:** `Luxolog/ekhaya-commerce-platform`, `main`  
**Status:** Read-only source/database inspection; no writes or migrations.

## 1. Existing operational authority must be preserved

The live Price Checker public schema contains user-scoped operational records:
- `profiles`: Auth user UUID, plan code, account status, marketplace access, account ID and seller code.
- `subscriptions`: Auth user UUID, provider, plan, status, billing period, intro/renewal price and cancellation state.
- `plan_search_allowances`: plan code and monthly search credits.
- `user_monthly_search_usage`, `user_daily_usage`, `user_free_search_usage`: user-level usage counters.
- `search_credit_events` and `search_credit_allocations`: request-keyed monthly credits and purchased allocations.
- `api_usage_ledger`: provider/action/marketplace/request and credits charged.
- `price_search_rate_limits`: hashed IP request limits.
- Pilot access and pilot usage/activity tables also exist.

The monthly credit migration makes usage records service-role-only, enables RLS and exposes reserve/refund/complete functions only to service_role. Reservation is keyed by user, request UUID and marketplace, with a unique constraint for idempotency. The native Price Checker ledger is therefore an existing operational subsystem, not something to replace with central workspace counters.

## 2. Actual search enforcement path

Inspected `supabase/functions/marketplace-search/index.ts`:
- Validates the bearer token against Supabase Auth `/auth/v1/user`.
- Derives the native Price Checker Auth user ID from the verified response.
- Reads owner status from trusted `app_metadata`.
- For non-owner users, first attempts seller-pilot reservation; if no active pilot applies, the code proceeds to the monthly search-credit flow.
- Cached results are also charged one credit when the user is not an owner or pilot-covered; empty cache responses trigger a refund; successful cache results complete the reservation.
- Provider usage is separately recorded in `api_usage_ledger`.
- Supported marketplace list is currently Takealot, Amazon and Makro; Bob Shop and Leroy Merlin explicitly return testing/unavailable.

Positive controls: native user ID is derived from a verified token; pilot/credit mutations use service-role RPCs; request idempotency exists in monthly credit events.

## 3. Central integration gap

No verified central `business_id`/`workspace_id` to Price Checker native Auth user mapping or central workspace entitlement check was evidenced in the inspected search edge function. The UI obtains and refreshes a native Supabase session from local storage and calls the existing edge function. `src/lib/tenancy.ts` is only a type/helper contract; it does not resolve or enforce central workspace tenancy.

**Conclusion:** Price Checker currently gates search using its native user profile, subscription/pilot and credit ledgers. It is not yet enforcing the accepted central workspace entitlement contract. Do not mark Price Checker integration complete.

## 4. Required integration design

1. Preserve every Price Checker native profile, subscription, purchased credit allocation, search event, usage counter, rate limit and provider ledger row.
2. Add an explicit verified mapping between central workspace/business and the already-authenticated native Price Checker Auth user. No email matching and no automatic account merge.
3. At the server-side search boundary, resolve the central workspace and check its Price Checker entitlement before provider calls or credit reservation.
4. If central entitlement is denied, return a clear access response without mutating the native ledger.
5. If central entitlement is allowed, continue to use the existing native Price Checker credit reservation/consumption path. Do not double-charge central credits.
6. Support legacy users with no central mapping through a controlled link/claim state and compatibility period; do not silently block or migrate them.
7. Test allow/deny, suspended workspace, revoked membership, multiple businesses per user, one business with multiple members, duplicate request retries, cache hits, failed provider calls/refunds and concurrent reservations.

## 5. M1 disposition

Price Checker native billing/usage is established, central entitlement enforcement is not. M1 must include a mapping table/contract and a server-side entitlement adapter design plus regression test plan. No schema changes or backfills are authorised or performed.
