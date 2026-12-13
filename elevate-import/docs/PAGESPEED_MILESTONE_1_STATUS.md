# Milestone 1 — PageSpeed & Performance Intelligence: implementation status

Status: **Implementation committed; acceptance not yet met.**

## Implemented in the integration branch

- Server-only Google PageSpeed Insights v5 provider integration for separate mobile and desktop Lighthouse runs.
- Lighthouse performance score, FCP, LCP, CLS, TBT and Speed Index extraction.
- Chrome UX field INP, field LCP and field CLS extraction when Google supplies field data; missing field data remains explicitly unavailable.
- Up to eight Lighthouse opportunities with estimated time or byte savings.
- Authenticated API uses the existing Supabase bearer-token identity through `requireElevateUser`.
- Reports are attached to an existing `elevate_website_audits` record and scoped to the authenticated user ID.
- History retrieval, mobile/desktop comparison and Google PageSpeed report links in Website Intelligence.
- Provider configuration status is returned server-side; the API key is never sent to the browser.
- Three performance runs per user per hour are allowed by an application-level count check.

## Files added or modified

- Added `src/lib/elevate/website-performance.ts`
- Added `src/app/api/elevate/website-performance/route.ts`
- Added `drizzle/0010_elevate_website_performance.sql`
- Modified `src/app/elevate/website-intelligence/page.tsx`
- Added this status report.

## Database migration

`0010_elevate_website_performance.sql` creates `elevate_website_performance`, with a foreign key to `elevate_website_audits(id)`, a text owner ID matching the existing authenticated Supabase user ID, JSONB provider result, and indexes for owner history and audit history. It does not create users/authentication tables. Migration has **not** been applied or replayed against a database.

## Configuration

Set `GOOGLE_PAGESPEED_API_KEY` in the server runtime environment. It is read only in server code. The Website Intelligence screen reports whether the environment variable is present when the history endpoint is loaded. The actual deployment environment has not been inspected.

## Verification record

- GitHub branch update: successful.
- GitHub Actions workflow runs for the latest commit (push): none returned.
- GitHub Actions workflow runs for the latest commit (pull request): none returned.
- TypeScript: not run.
- ESLint: not run.
- Production build: not run.
- API/authentication integration tests: not run.
- Cross-tenant tests: not run.
- DNS rebinding / redirect tests: not run.
- Provider success/failure tests: not run.
- Database migration replay and persistence tests: not run.
- Browser workflow / historical comparison tests: not run.

These checks are not represented as passing.

## Security and acceptance blockers

1. The provider call sends a public URL to Google's PageSpeed service. Local DNS resolution is checked against blocked IP ranges before submission, but this cannot pin the DNS resolution performed independently by Google's remote crawler or control its redirect handling. Therefore full DNS-rebinding and redirect guarantees for the provider's fetch are **not yet demonstrated**.
2. Rate limiting uses a count-then-call check and is not concurrency-atomic.
3. The migration has not been replayed against an isolated test database.
4. No runtime configuration or valid Google API key has been tested.
5. No build, lint, typecheck, automated API, tenant-isolation or end-to-end results are available.

## Acceptance decision

Do not mark Milestone 1 complete and do not start Milestone 2. Complete the security validation, isolated migration replay, runtime provider verification and required automated test suite first. No deployment, preview deployment, DNS change or production database operation was performed.
