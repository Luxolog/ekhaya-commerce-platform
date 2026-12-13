# Ekhaya Elevate source transfer — integration notes

Source repository: Luxolog/ekhaya-elevate
Source branch: feat/elevate-milestones-3-5
Destination repository: Luxolog/ekhaya-commerce-platform
Destination branch: integration/elevate-unified

This directory preserves selected source files under a non-runtime namespace to avoid overwriting existing platform files during reconciliation. It is not, by itself, a completed runtime integration.

## Confirmed destination architecture

- The destination already has an Elevate dashboard at src/app/elevate/page.tsx and existing module routes/pages.
- Existing platform API authentication is implemented in src/lib/elevate/auth.ts using a Supabase Bearer token validated against /auth/v1/user.
- Existing Elevate API persistence uses src/lib/elevate/db.ts and ELEVATE_DATABASE_URL with Neon SQL.
- Existing destination migrations 0001–0007 define platform Elevate AI marketing/profile/content/usage/integrations tables.

## Confirmed standalone architecture

- Standalone authentication in src/lib/auth.ts uses its own ekhaya_elevate_session cookie, auth_sessions and users tables.
- Standalone database access in src/db/index.ts uses DATABASE_URL and Drizzle.
- Standalone migrations 0001–0013 include independent identity/business tables plus website audit, tracking, prospect, reporting and competitor features.

## Integration constraints / decisions required in implementation

1. Do not import standalone login, registration, password reset, session, user or identity tables as a second auth system.
2. Adapt standalone owner-protected routes and services to the platform's existing Supabase authentication contract.
3. Adapt persistence to the destination's chosen database connection and schema. The current destination uses ELEVATE_DATABASE_URL, so the requirement for a single platform database must be verified against the actual environment and existing data before changing it.
4. Reconcile owner_user_id and standalone business_id relationships with the destination's actual tenant/business model; do not assume IDs or ownership semantics match.
5. Review every standalone migration before adoption. Do not apply standalone migration 0012 (deployment OTP); migration 0013 is a removal migration and must not be blindly run without confirming its predecessor state.
6. Existing destination /elevate route already exists. Integrate modules into this route hierarchy rather than creating a second dashboard or separate domain.
7. Standalone acceptance documents explicitly require runtime acceptance; source presence does not prove module workflows have passed.

## Current transfer scope

Selected website intelligence, website performance, competitor intelligence, prospect pipeline, visitor tracking, analytics/reporting pages, related helper source, SQL migrations, and acceptance documentation have been imported under elevate-import/. These files are preserved for deliberate reconciliation and are not yet wired into live routes.

## Not yet complete

- Runtime adapter for platform authentication.
- Shared database/schema migration reconciliation.
- Tenant/business ownership mapping.
- Live /elevate navigation and module route integration.
- End-to-end workflows and regression tests.
- Build/lint/typecheck verification.
