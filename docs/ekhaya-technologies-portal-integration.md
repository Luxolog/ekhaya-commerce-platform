# Ekhaya Technologies portal integration

Status: architecture proposal; no production integrations or authentication changes have been made.

Ekhaya Price Checker remains an independent product under Ekhaya Technologies. This document defines how it may connect to a future central Ekhaya Technologies Portal alongside Ekhaya Hub.

## Confirmed application boundary

- Repository: `Luxolog/ekhaya-commerce-platform`.
- Next.js 15 / React 19 application.
- README describes product-name search, barcode identification, photo-based identification, Takealot marketplace search and estimated profitability.
- The application uses Supabase Edge Functions and server-side environment settings. The checked-in `.env.example` includes server-side Supabase URL and service-role settings; these must never be exposed to browser bundles or mobile packages.
- The README explicitly says core flows require authorised end-to-end acceptance testing before being called production-verified.

## Integration target

A future Ekhaya Technologies Portal may provide a common account home, product launcher, account linking and central admin overview. Price Checker continues to own its search engine, search history, credits/quotas, marketplace data, pricing estimates, subscription entitlements and customer-facing product workflow.

## Required safeguards

- Keep the Price Checker Supabase project and tables independent from Ekhaya Hub.
- Do not expose the Price Checker service-role key or provider credentials to the portal browser.
- Do not let the portal query Price Checker tables directly.
- Add narrowly scoped server-side platform endpoints only after the current auth, profile, subscription and usage schema has been inventoried.
- Verify central identity assertions using a signed, short-lived, audience-restricted token. Product-side authorization remains authoritative.
- Link accounts only after proving control of both identities; email equality by itself is not proof.
- Return only aggregate or minimum necessary fields to the portal. Never expose product search payloads, provider raw responses or other customers' search history in admin summaries.
- Audit admin access and any subscriber suspension/reactivation action.
- Preserve current sign-in until identity federation and recovery/unlink paths are implemented and tested.

## Proposed read-only integration API

- `GET /api/platform/summary`: safe counts and aggregate usage for the signed-in product account.
- `GET /api/platform/account`: safe account status.
- `GET /api/platform/subscription`: current plan/status and quota/usage summary where available.
- Separate admin-only endpoints may be added later for subscriber management. Require Price Checker-specific admin authorization; never rely only on a portal role.

## Phased rollout

1. Inventory existing Supabase Auth, profiles, roles, subscription and search-credit schema.
2. Confirm the current production app URL, callback allowlists and auth recovery flows.
3. Implement central account linking and signed session exchange without changing current sign-in prematurely.
4. Add read-only summary APIs and test tenant isolation.
5. Add admin operations and immutable audit events.
6. Integrate the subscriber dashboard into the portal product switcher.

## Boundaries

- Product subscriptions are distinct from merchant payments collected by Ekhaya Hub merchants.
- Do not merge billing tables or change payment provider configuration in this phase.
- Do not claim automated recurring billing unless the renewal lifecycle is actually implemented and tested.
- No production secrets, DNS changes, deployments or merges are part of this architecture document.
