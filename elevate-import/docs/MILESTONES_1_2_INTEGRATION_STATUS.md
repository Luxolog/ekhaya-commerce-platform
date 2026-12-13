# Milestones 1–2 integration status

Branch: `integration/elevate-unified`

## Milestone 1 — PageSpeed / Performance Intelligence
- Integrated Google PageSpeed Insights v5 for separate mobile and desktop Lighthouse reports.
- Stores owner-scoped snapshots linked to saved website audits.
- Displays lab FCP, LCP, CLS, TBT and Speed Index; CrUX field INP/LCP/CLS only when returned by Google.
- Shows Lighthouse opportunities and report history/comparison.
- Added server-only `GOOGLE_PAGESPEED_API_KEY` configuration to `.env.example`.
- Field-data detection now distinguishes empty page/origin metric objects; FAST/SLOW categories map correctly.
- Existing URL validation resolves hostnames and rejects blocked IPs before provider submission. Important limitation: Google performs its own remote fetch and redirect resolution; this application-side check cannot guarantee the remote crawler's DNS/redirect path is safe. Treat arbitrary-URL scanning as not fully security-accepted until a verified-domain policy or equivalent provider-side control is implemented.
- The existing request-count rate limit is not atomic under concurrent requests.

## Milestone 2 — Competitor Intelligence
- Added authenticated API at `/api/elevate/competitors`.
- Uses existing `requireElevateUser`, `elevateDb`, and `elevate_prospects`; no duplicate users/auth schema.
- Owner-scoped GET history and POST comparison snapshots.
- Compares one prospect website against 1–3 manually entered competitor websites with the existing bounded public website scanner.
- Retains individual competitor failures as unavailable outcomes.
- Adds immutable comparison snapshots and an atomic daily quota counter (maximum two accepted runs per owner/day).
- Adds UI at `/elevate/competitor-intelligence` and Elevate dashboard navigation.
- Explicitly excludes traffic, revenue, conversion, ranking, impressions and clicks; no Search Console claims.

## Verification and release gates
- Code committed to the integration branch only.
- Migration `0011_elevate_competitor_intelligence.sql` is not applied to any database.
- No production or preview deployment, DNS change, production database change, or merge was performed.
- End-to-end provider calls, database migration, TypeScript, lint, build and authenticated browser checks still require an executable development CI/runtime. A green test result has not been claimed.
