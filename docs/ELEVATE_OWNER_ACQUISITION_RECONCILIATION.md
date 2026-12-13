# Ekhaya Elevate owner acquisition reconciliation

Audit date: 2026-12-13  
Destination application: `Luxolog/ekhaya-commerce-platform`  
Destination branch: `integration/elevate-unified`  
Standalone source: `Luxolog/ekhaya-elevate` / `feat/elevate-milestones-3-5`

## Architecture finding — do not treat the destination as the Hub runtime

The destination repository contains the Ekhaya Elevate application and imported source snapshots under `elevate-import/`. It does **not** contain the live Ekhaya Hub merchant onboarding application. Its `src/app/ekhaya-hub/page.tsx` is a marketing/plan page whose signup links point to `/hub/signup`; the audited destination tree has no corresponding `src/app/hub` routes. Its `src/lib/tenancy.ts` is a type/normalization contract, not a live store persistence service.

The live Hub application is `Luxolog/Ekhaya-ecommerce-` (default branch `main`). Its source-of-truth schema includes:
- `auth.users` and `public.profiles` for account identity/profile;
- `public.stores` with `owner_user_id`, unique slug and draft/published/suspended/archived status;
- `public.store_members` with owner/admin/manager/staff roles;
- `public.plans` and `public.store_subscriptions`;
- `public.create_store_for_current_user(...)`, which requires an authenticated user with an active/trialing subscription and enforces plan store limits.

The central Owner Dashboard is a third application: `Luxolog/ekhaya-technologies-portal`. It already authenticates through `requirePortalOwner`, has a Hub Merchants section, and communicates with Hub through signed HMAC integration endpoints. Its merchant list/profile is read-only apart from existing suspend/reactivate/unpublish/restore actions.

**Integration consequence:** prospect conversion cannot safely be implemented by adding invented Hub tables to this repository. The correct implementation needs a cross-application contract: Elevate prospect workflow in the commerce platform, owner authorization through the established Owner Portal, and store/invitation provisioning inside the actual Hub application. The Hub database remains the source of truth for merchant users, stores, memberships and subscriptions.

## Feature reconciliation

| Source capability | Source / destination evidence | Current status | Remaining action |
|---|---|---|---|
| Prospect pipeline and create/edit | Source owner prospect pages/API; destination `src/app/elevate/prospects` and `src/app/api/elevate/prospects` | Partial integration | Reconcile all source filters, archive semantics, validation and pipeline operations against the live destination UI/API. |
| Prospect contact fields | Source CRM; destination migration `0016` and prospect API | Partially integrated | Verify source parity and persistence with database-backed tests. |
| Activity timeline and follow-ups | Destination `elevate_prospect_activities` and detail page | Partial | Add completion/status transitions, overdue/outstanding follow-up views, and source parity. |
| Proposed services | Destination `elevate_prospect_services` and detail page | Partial | Add edit/status lifecycle and source parity. |
| Website audits | Destination website audit API and prospect audit association API | Partial | Verify complete source workflows and domain matching on real test data. |
| Website performance | Destination `website-performance` API/page | Implemented in branch; runtime not verified | Verify migrations, API key, quota behavior and authenticated browser flow. |
| Competitor intelligence | Destination competitor API/page | Implemented in branch; runtime not verified | Verify source parity, quota, saved snapshots and browser flow. |
| Tracking and analytics | Destination tracking APIs/pages | Implemented in branch; runtime not verified | Complete owner/staff/cross-store tests, DNS/consent/pause tests and analytics correctness checks. |
| Prospect reports | Destination immutable report migration and detail/report pages | Partial | Verify complete source report format, content, history, printing, expiry/share and access behavior. |
| Owner acquisition analytics | Source has owner analytics page; destination has no equivalent live Elevate acquisition analytics page | Missing/partial | Reconcile and integrate into the existing central Owner Portal without duplicating its owner dashboard. |
| Owner dashboard navigation | Destination `src/app/owner` is not the central Hub merchant oversight portal; actual portal is separate repository | Wrong integration boundary | Add Elevate acquisition section to `ekhaya-technologies-portal` using its existing owner auth/navigation. |
| Prospect-to-Hub conversion | Hub source-of-truth schema lives in `Ekhaya-ecommerce-`; no signed prospect-conversion endpoint exists in audited Hub API routes | Missing | Add secure idempotent Hub provisioning/invitation contract and owner-authorized portal orchestration. |

## Verified Hub constraints

1. Hub signup uses Supabase Auth `signUp` and requires email confirmation.
2. Store creation uses the Hub database function `create_store_for_current_user`.
3. That function requires an active/trialing `store_subscriptions` row and checks the plan's `max_stores`.
4. Hub stores default to `draft`; publication is a separate merchant action.
5. Store membership is represented by `store_members`, with a unique `(store_id,user_id)` constraint.
6. The Owner Portal already uses signed HMAC requests to Hub and checks the active owner profile before forwarding owner actions.
7. Hub and Owner Portal environment values are server-side integration configuration; no secret may be exposed in browser code.

## Release blockers / required tests

- No verified, authenticated end-to-end test has yet exercised prospect conversion against an isolated Hub database.
- No Hub-side signed conversion/invitation endpoint currently exists in the audited route tree.
- The owner acquisition UI is not yet integrated into the central Owner Portal.
- The Hub plan and subscription policy must remain authoritative; conversion cannot grant a paid plan or bypass the active subscription/store-limit checks.
- New-user invitation must not mark email verified or create a password. A pending invitation must remain pending until the person completes the Hub's real activation/verification flow.
- Cross-database operations require idempotent two-phase orchestration and reconciliation; do not claim one transaction spans Neon and Hub Supabase.
- All relevant CI workflows must pass on the final commits in all changed repositories.

## Repository boundaries

- Keep the standalone `ekhaya-elevate` repository as the read-only source of truth until feature parity is demonstrated.
- Keep the commerce platform branch as the destination for Elevate pages and APIs.
- Implement Hub provisioning only in the actual Hub repository.
- Integrate acquisition oversight only into the existing Owner Portal repository.
- No production migrations, merge, deployment, DNS changes or production data mutations are authorized by this work item.
