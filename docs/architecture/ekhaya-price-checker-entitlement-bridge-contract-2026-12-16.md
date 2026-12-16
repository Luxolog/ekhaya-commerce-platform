# Price Checker Central Entitlement Bridge — Acceptance Contract
Date: 2026-12-16
Status: Design and acceptance contract only; no application code or database changes in this artifact.

## Authority boundaries
- Central `owner_portal` determines whether a workspace is entitled to use Price Checker.
- Central `portal_account_links` proves the central user to native Price Checker Auth subject mapping.
- Existing Price Checker Supabase Auth remains the app authentication authority.
- Existing Price Checker native credit/search ledger remains the only usage-consumption authority.
- Never infer a central user, business or workspace from email equality.
- Never replace native credit counters with central entitlement limits.

## Request sequence
1. Receive request with native Price Checker bearer token.
2. Validate token with Supabase Auth; derive native subject ID from verified response.
3. Resolve exactly one active, verified central account link for product `price_checker`. If no verified link, return a controlled link-required response; do not guess by email.
4. Resolve mapped central workspace and verify active workspace + active membership for the linked portal user.
5. Check effective `workspace_app_entitlements` record for `price_checker` using server time and explicit status/time rules.
6. Only after steps 1–5 pass, evaluate native seller-pilot eligibility and native credit reservation.
7. Run provider/cache logic. Successful results complete the native reservation; empty/failed provider paths refund according to existing idempotent behavior.
8. Record correlation ID and central decision reference in safe audit/usage metadata; never store bearer tokens.

## Ordering invariants
- Denied entitlement must produce zero provider requests and zero credit reservations.
- No-link users receive a deterministic onboarding/link response and no charge.
- A central access denial must never trigger a native credit refund because no reservation should have occurred.
- Entitlement approval must not itself consume a credit.
- Native reservation is idempotent by existing request key; duplicate requests cannot double-charge.
- Cache hits retain the existing native credit policy. The bridge does not silently make cache reads free.
- Provider failure/empty-result refund behavior remains native and unchanged.
- Owner bypass, if retained, must be explicit, audited and derived from trusted server-side claims; do not trust client metadata.

## Edge cases
- Multiple central account links for one native subject: fail closed and route to manual resolution.
- Multiple workspace mappings: require explicit workspace selection or a server-validated active workspace context; never choose first row.
- Revoked account link, revoked membership, disabled mapping, suspended workspace or expired entitlement: deny before reservation.
- Concurrent entitlement revocation during a search: define and test request-start authorization semantics; do not partially charge due to race.
- Central service unavailable: fail closed for new paid provider requests; preserve already completed native ledger records. Define separate cache-only behavior explicitly before implementation.
- Legacy native users without central links: controlled claim/onboarding flow; no bulk email match or automatic migration.

## Required tests
1. Valid link + active entitlement + native credit: one reservation, one provider request, one completion.
2. Missing link: no reservation/provider call.
3. Expired/suspended entitlement: no reservation/provider call.
4. Revoked membership or link: no reservation/provider call.
5. Wrong product/workspace mapping: no reservation/provider call.
6. Duplicate request key: one native charge.
7. Cache hit: native credit behavior unchanged.
8. Empty cache/provider failure: native refund exactly once.
9. Concurrent searches at credit boundary: no overspend.
10. Multiple links/mappings: deterministic fail-closed behavior.
11. Central API outage: expected fail-closed result and no native charge.
12. Owner override: only trusted server-side owner, audited.
13. No email matching in code path, logs or fallback.
14. Verify denied requests never reach ReefAPI/provider adapter.

## Implementation gate
Do not implement until central entitlement schema, account-link proof protocol, workspace selection semantics, owner override and outage/cache policy are approved and isolated central tests pass.
