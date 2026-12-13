# Ekhaya Technologies — Single Build & Production Readiness Execution

**Primary repository:** `Luxolog/ekhaya-commerce-platform`  
**Primary integration branch:** `integration/elevate-unified`  
**Primary coordinated release candidate:** PR #75

This document consolidates the two supplied master prompts into one execution programme. The objective is a coherent, tested, working Ekhaya Technologies environment—not disconnected projects or another roadmap.

## 1. Required destinations

1. Main website: https://ekhayatech.co.za/
2. Ekhaya Hub: https://hub.ekhayatech.co.za/
3. Ekhaya POS: https://ekhayatech.co.za/pos/
4. Ekhaya Elevate: https://ekhayatech.co.za/elevate/
5. Ekhaya Price Checker: https://ekhayatech.co.za/price-checker/

Homepage order: Hub, POS, Elevate, Price Checker. The logo must return to the main homepage.

## 2. Repository ownership boundaries

The commerce platform is the primary integration and release-coordination repository; it is not the runtime owner of every service.

- `Luxolog/ekhaya-commerce-platform`: main website, Elevate application/integration, shared navigation, analytics integration and existing commerce-platform surfaces.
- `Luxolog/ekhaya-elevate`: source reference until feature parity is proven. Reconcile and import/adapt missing features; do not create a second deployed Elevate application.
- `Luxolog/Ekhaya-ecommerce-`: authoritative Hub runtime/database for identities, stores, memberships, products, storefronts, plans, subscriptions and Hub workflows.
- `Luxolog/ekhaya-technologies-portal`: existing central Owner Portal and authority for owner actions. Extend it; do not create or replace an owner portal.
- `Luxolog/Ekhaya-POS`: authoritative POS application/database for POS business, sales, inventory and transactions.
- Price Checker: preserve its existing seller, marketplace, quota, billing and owner oversight boundaries.

No duplicate apps, merchant identities, authentication systems, databases, owner dashboards or payment ledgers. Cross-system work must use the existing authenticated, signed integration boundaries. Never invent Hub/POS/Portal-owned tables or APIs in the commerce repository.

## 3. Authorization and safety boundary

Proceed continuously through achievable development, reconciliation, integration, tests and documentation. Do not stop after an audit or roadmap and do not ask for approval between routine engineering milestones.

**Not authorized:** merge production-bound PRs or into production branches; apply production migrations; trigger Vercel previews/deployments; publish releases; alter production DNS, production secrets or environment settings; perform live payments; mutate production customer data.

There is no deployment OTP requirement. The owner's explicit approval is the sole deployment authority. When approval is eventually requested, never reveal or repeat any confidential approval token; show only the generic approval instruction.

Safe working-branch code changes, isolated test fixtures, local tests and documentation can proceed. Never describe an isolated migration test as a production migration or claim an unverified test result.

## 4. Existing candidates to reconcile (never blind-merge)

### Commerce Platform
- PR #75: coordinated release candidate on `integration/elevate-unified`; treat as the integration spine after validating current head and dependencies.
- PR #79: shared property analytics; overlaps #75 and #80.
- PR #80: navigation, existing dashboard, signed POS reporting and auth hardening; overlaps #75 and #79.
- PR #81: Elevate modular subscriptions; overlaps #75 and contains a duplicate migration identifier issue requiring correction.
- PR #76: merged signed Elevate-to-Hub conversion API contribution; verify actual inclusion and Hub compatibility.
- PR #77: homepage order fix; verify whether already included.
- PR #78: closed as superseded by #80; do not revive duplicate work.

### Supporting repositories
- Owner Portal PR #9: Elevate subscription oversight in the existing master Owner Portal. It is currently non-mergeable; reconcile with current main and merged PR #6 safely.
- Hub PR #26: demo accounts, username login and ownership claim; browser E2E remains required. Hub PR #25 conversion foundation is merged; verify migration history before any replay.
- Hub PR #20: Hub entitlements and signed Owner Portal integration; reconcile with merged conversion work and current main.
- POS PR #17: current working-product candidate. Authenticated Better Auth signup currently returns 404 on `/pos/api/auth/sign-up/email`; resolve it and run the full suite before POS acceptance.
- Standalone Elevate: compare actual source commits/branches feature-by-feature with the commerce-platform destination.

PR descriptions and older green workflow runs are not proof. Inspect actual diffs, latest head SHAs, review threads, branch ancestry, migration files/history and the latest checks on the exact accepted commit.

## 5. Master workstreams (run in dependency order; parallelize independent work)

### A. Repository and source reconciliation
- Confirm default branches, working branches, ancestry/divergence, PR states, commits and latest SHAs across all repositories.
- Maintain a source-to-destination ledger with COMPLETE, PARTIALLY COMPLETE, BLOCKED, FAILED or NOT STARTED plus evidence.
- Resolve conflicts by preserving all newer valid work. Never force-push or overwrite concurrent changes.
- Keep one coordinated commerce-platform integration branch/PR. Stack, retarget or rebase only when technically correct and review the resulting diff.
- Record superseded work; do not maintain duplicate implementations.

### B. Elevate complete product
Verify every visible feature works and remove false affordances/placeholders:
- Business profile and canonical Hub store association; use the authenticated merchant's existing Hub store and source-of-truth business/product data.
- AI Marketing Studio; Products & Services; Content Calendar; Campaign Manager; Contacts and Consent; Automations; Market Intelligence; Analytics; Google integrations; Website Intelligence; Competitor Intelligence; consent-based Website Tracking; Prospect Pipeline; shareable reports; AI usage and quotas.
- Prospect lifecycle: create/edit/filter/archive, contacts, activities, follow-ups, proposed services, audits, performance intelligence, competitor snapshots, report history, expiry/revocation and acquisition reporting.
- AI must use known/approved business facts; do not invent prices, credentials, certifications, product claims or customer outcomes.
- Automations start paused. External publishing, spending and customer messaging require explicit authorization.
- Tracking stays disabled until consent and domain ownership checks pass. Provide consent grant/revoke, pause, exact origin/path checks, rate limiting, data minimization and tenant isolation.
- Review remote audits for SSRF, DNS rebinding/provider re-resolution, redirects, IP pinning, URL parsing and streamed request-body limits. Document residual risks.

### C. Elevate pricing, entitlements and customer protection
Reconcile published prices and historical billing before changing existing accounts. PR #81 proposes Marketing & Content R49/month, Campaigns & Customers R49/month, Intelligence & Insights R49/month, Elevate Complete R199/month, one/two/all modules R49/R98/R199, once-off setup R99 and free basic profile/setup. Treat as proposed until source-of-truth pricing and existing commitments are reconciled.
- Identify legacy R99/month and R199 activation customers; preserve grandfathered rights. Never auto-convert legacy accounts.
- Enforce module entitlements server-side on every API route, background job, OAuth callback, tracking and public endpoint.
- Test active/missing/legacy, scheduled cancellation, expiry, past due, grace period, excluded modules, reactivation and owner suspension.
- Cancellation preserves business, Hub store, products, customer/order/history and account. Restrict only Elevate paid features as contractually allowed.
- Elevate suspension/expiry must never suspend Hub, POS or Price Checker.
- Do not claim to unpublish external websites; only suspend websites Ekhaya actually controls.

### D. Payment and billing lifecycle
Finish provider-independent architecture and sandbox tests. Live processing remains disabled until real provider approval/credentials and separate owner approval.
- iKhokha: one-off only unless currently approved capabilities prove otherwise.
- Paystack: recurring only after merchant approval and verified capability.
- PayFast/Yoco/other: integrate only when actual account status permits.
- Implement server-side checkout, immutable price reference, secure references, signature verification, independent provider status verification, authenticated webhooks, idempotency/replay protection, activation, renewals, retries, grace periods, cancel-at-period-end, reactivation, refund/reversal events, receipts, invoices, history and owner oversight.
- Never activate from browser redirect alone. Keep setup fees separate. Preserve independent ledgers per service. Use sandbox mocks if provider approval is pending and label live processing BLOCKED.

### E. Existing Owner Portal
- Extend the existing portal with its current owner authentication, active owner profile authorization, navigation, layout and permission model.
- Add Elevate customers/prospects/subscriptions separately. Keep Hub merchants, POS, Price Checker sellers and partners distinct.
- Show only real source data: registrations, verified/unverified, business/store counts, plan/status, modules/usage/AI quotas, prospects, setup fees, MRR, payment history/renewals/cancellations, POS activity, properties, visits and service clicks.
- Owner actions require server authorization, signed requests, reason where appropriate, audit events, rate limits and least privilege. Elevate suspend/restore affects Elevate only.
- Reconcile Owner Portal PR #9 with current main and merged PR #6, preserving existing Hub/POS/Price Checker oversight.

### F. Hub merchant, business and demo workflows
Use the actual Hub repository/database. Test registration/email verification, store creation/publication/unpublication/suspension, ownership, multiple stores, roles, products/collections/images, themes, cart/orders as supported, custom domains, PDF invoices, quotes, accepted-quote-to-sale, plan-permitted EFT details and subscription quotas.
- Elevate links to canonical Hub store IDs; Hub remains source of truth.
- Demo stores: username login, manager restrictions, private preview links, expiry/revocation, email verification, verified ownership claim and rate-limit boundaries.
- Conversion must not duplicate auth users, bypass email verification, generate passwords, grant subscriptions or bypass store quotas. Invitations stay pending until real user signup/verification.
- Preserve customer data. Label demo vs real analytics clearly.

### G. POS
Use the existing POS app as source of truth. Fix the current `/pos/api/auth/sign-up/email` 404 using correct basePath/router/auth URL alignment, not a mock.
- Test sign up/in, sessions/cookies, business association, products, inventory, sales, payment states, transactions, quotes/invoices/receipts where implemented, quotas/subscriptions, reports, APIs, migration ordering/repeatability, concurrency and signed Owner Portal reporting.
- Verify assets, APIs, Better Auth callback paths and proxy under `https://ekhayatech.co.za/pos/`.
- Owner reporting is read-only, signed server-to-server; secrets never enter browser code.
- Keep POS billing independent and provider limitations explicit.

### H. Price Checker regression
Test seller auth, barcode/image lookup, marketplace search (Takealot first), matching, supplier comparison, costs/fees/profit calculations, quotas/credits, history, iKhokha one-off payment/webhook verification if enabled, owner seller/partner oversight and API failure handling. Preserve seller/product data.

### I. Shared analytics
Test consent-based views, homepage service clicks, Hub stores, POS, Elevate, Price Checker and merchant web properties; deduplication, tenant/origin scoping, sessions, pseudonymous visitors, sources, devices, daily trends and date filters.
- Consent grant/revoke, CORS, exact path/origin checks and rate limits must work.
- Do not store raw IP/UA or expose another tenant's data.
- Verify collection → database → merchant view where authorized → existing Owner Dashboard.
- Empty periods show zero/no activity, never fabricated figures. Add merchant self-service tracking installation.

### J. Databases, migrations and security
- Map each migration ledger to its owning project (commerce, Elevate Neon, Hub Supabase, POS, Price Checker, Owner Portal schema).
- Reconcile version history and ordering. Commerce PR #81 currently has duplicate migration IDs `0019_elevate_business_profile_store_link` and `0019_elevate_owner_access_overrides`; correct numbering/order without losing or replaying already applied changes.
- Inspect Hub conversion migration history already present before replay. Validate idempotency, constraints, FKs, indexes, rollback and recovery.
- Test RLS/privileges, tenant isolation, authZ, session lifecycle, input validation, rate limits, webhook signatures, nonce replay, SSRF controls, file upload authorization, POPIA privacy controls, audit logging, secret handling and dependency vulnerabilities.
- Only disposable/isolated non-production test branches or databases. No production schema/data writes.
- Never commit or expose secrets, tokens, credentials or private customer data.

### K. SMTP and notifications
Use existing Ekhaya Technologies email accounts; do not create a new mailbox unnecessarily.
Verify actual SMTP auth/TLS, sender/domain authentication and non-production delivery for registration, verification, password reset, subscription/payment/renewal/failure and owner notifications. Variables present are not proof of delivery. If credentials unavailable, list exact variable names and target service, never request values in chat.

### L. Acceptance and release preparation
For every changed repository run dependency install, typecheck, lint, unit/integration tests, migration validation, security/secret/dependency scans, build and browser E2E. Test exact latest candidate SHAs, not earlier workflow successes.
Exercise real flows: new Elevate signup, existing Hub business linking, modules/pricing, sandbox payment, entitlement/usage, scheduled cancellation/reactivation, owner action/audit, cross-tenant denial, demo-store journeys, POS signup/sales, Price Checker lookup/quotas and analytics consent/revocation.
Verify route/domain mappings, redirects, cookies, base paths, API rewrites, assets, storage, cron, webhook URLs, SMTP, OAuth, environment-variable names/presence (never values), owner authorization, backup/rollback and post-release smoke procedures. Do not change live settings or deploy.

## 6. Acceptance gate
Only mark READY FOR DEPLOYMENT when source parity is accounted for; candidates are reconciled; latest exact-SHA CI/build/typecheck/lint/security pass in every changed repo; migrations pass isolated validation; legacy commitments/data are protected; Elevate entitlements and billing work; Hub integration reuses existing businesses; Owner Portal shows properly separated data and audits operations; Hub/demo flows pass; POS signup 404 is fixed and acceptance passes; Price Checker regressions pass; analytics and SMTP are verified or accurately blocked; no unresolved critical/high security issues remain; routes are verified; rollback and migration plans are documented.

If an external provider approval, secret or owner-only setting blocks one item, finish all independent work and record the exact blocker. Do not mark the whole platform production-ready.

## 7. Single execution ledger and final report
Maintain one ledger in this repository under `docs/` containing workstream, source/destination repository and branch/PR, status, evidence (commit SHA/workflow/test), blocker/next action and production boundary.

Final report must include evidence-backed completion percentage; workstream results; changed repos/branches/commits; PRs created/updated/stacked/superseded; migration reconciliation and isolated test result; exact-SHA CI/typecheck/lint/build/security results; E2E results/failures; SMTP/provider status; integration state for all services; owner-only variable names/settings (never values); deployment sequence and rollback; remaining blockers; final status COMPLETE / PARTIALLY COMPLETE / BLOCKED / FAILED / READY FOR DEPLOYMENT / AWAITING OWNER APPROVAL.

## 8. Start instruction
Start from the current primary integration PR #75 and its latest `integration/elevate-unified` head. Reconcile all current open PRs, their dependencies and all cross-repository boundaries above. Implement all achievable work, commit only to appropriate working branches, execute acceptance tests and report evidence. Do not ask whether to proceed between milestones. Do not merge production-bound changes, modify production or deploy.
