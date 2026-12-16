# Central Control-Plane Isolated Test Plan
Date: 2026-12-16
Status: Test plan only; no SQL executed and no migration applied.

## Test environment requirements
Use a disposable Supabase branch/project cloned from the current `itxxnhcjjiynrmivexcb` schema and representative synthetic fixtures. Match production grants, RLS, function owners, auth roles and Data API exposure. Do not connect this suite to production. Capture the exact schema revision and fixture seed hash.

## Fixture model
Create synthetic identities U1/U2/U3; businesses B1/B2; workspaces W1/W2; memberships:
- U1 owner of W1 and W2 (multi-business case).
- U2 manager of W1 only.
- U3 staff of W2 only.
Create native tenant references for all four app keys, deliberately using unrelated opaque strings and UUIDs. Use identical email values for two different native identities in one negative test to prove no email-based linking.

## Required tests
### Registry and tenant isolation
1. Anonymous cannot enumerate businesses, workspaces, members, mappings, account links, integrations or entitlements.
2. Authenticated U2 cannot read W2 or W2's mappings/entitlements.
3. U3 cannot read W1 by substituting W1 UUID into route/body/query.
4. U1 sees only workspaces for which the verified membership grants access.
5. Disabled/suspended workspace denies all app access even when entitlement is active.
6. Disabled membership denies access immediately; cached session/token cannot preserve access beyond documented revocation SLA.

### Actor trust and SECURITY DEFINER
7. Actor argument spoofed as U1 while authenticated as U2 is rejected or ignored; audit actor is U2.
8. Unauthenticated call to service-role-only registry mutation RPC fails.
9. Authenticated non-owner cannot invoke owner-only registry mutation.
10. Function search_path is fixed; unqualified-object shadowing cannot alter behavior.
11. No client bundle, response, log or browser storage contains service-role credentials.

### Mapping and account-link proof
12. No mapping can point to a nonexistent workspace.
13. No account link activates without proof of control of both central and native accounts.
14. Same email with different user IDs does not create a link.
15. Revoked link cannot exchange tokens or access the mapped app.
16. Re-linking after revocation requires fresh proof and creates an auditable event.
17. Duplicate active mapping is rejected only where approved cardinality rule applies; multi-store POS/Hub cases remain valid where allowed.
18. Native subject and tenant identifiers remain opaque; no UUID/email coercion.

### Entitlement lifecycle
19. Active/trial/grace entitlement inside valid time window permits only the specified product/workspace.
20. Future start, expired end, suspended, cancelled or expired status denies.
21. Revoked membership or suspended workspace denies even if entitlement is active.
22. Entitlement for one workspace/app cannot grant access to another workspace/app.
23. Renewal creates an auditable history record; it does not erase prior entitlement state.
24. Concurrent grant/revoke requests produce one deterministic effective state and complete audit trail.
25. Unknown product key, plan key or status is rejected.
26. All four app keys are accepted only after reviewed constraint migration; unsupported keys fail closed.

### Audit and reporting
27. Every privileged mutation records actor, workspace, app, action, result and correlation ID.
28. Audit payloads contain no access tokens, passwords, payment secrets or unnecessary personal data.
29. Consolidated reporting is read-only and does not expose operational customer/order/sales data beyond the approved aggregate contract.

## Exit evidence
For each test attach SQL/browser request, role/JWT class (never token value), expected and actual result, schema hash, timestamp and trace/correlation ID. All negative tests must demonstrate denial, not merely an empty UI. Run concurrency tests repeatedly. Any leakage, cross-tenant result, actor spoofing or ambiguous entitlement decision is a hard stop.

## Not included
No production data backfill, account linking, entitlement enforcement rollout, application schema migration, merge or deployment.
