# Ekhaya Elevate — Milestones 3–6 implementation and release status

Updated: 2026-12-13
Branch: `integration/elevate-unified`

## Milestone 3 — consent-based website tracking

Implemented on the integration branch:
- Tracking-site registration for owner prospect sites and merchant sites attached to an existing commerce store.
- Store access is checked against the authenticated Supabase `store_memberships` rows; there is no second merchant identity table.
- Random public tracking key and separate DNS verification token.
- DNS TXT ownership verification at `_ekhaya-verify.<domain>`; new sites remain pending until verified.
- Browser tracker at `/track.js`; it sends page views only after explicit consent using `window.EkhayaAnalyticsConsent.grant()` and supports revocation with `revoke()`.
- Collector checks active/verified status, registered Origin and page URL origin, validates payload fields, strips query strings, and stores only site-scoped SHA-256 visitor/session hashes.
- Raw IP and raw user-agent are not persisted.
- Atomic per-site minute-bucket rate limit (1,200 events/minute).

Still required:
- Stream-bounded request-body reading is implemented: the collector reads incrementally and cancels once the 8 KB limit is exceeded.
- Automated integration tests for DNS verification, consent, origin mismatch, pause/revoke and rate-limit boundaries.
- Live browser validation with an actual domain and consent manager.

## Milestone 4 — merchant and owner analytics

Implemented:
- Authenticated analytics endpoint for page views, unique pseudonymous browsers, sessions, top pages, referral hosts and daily activity.
- Merchant tracking-site listing and analytics access are scoped to store memberships.
- Owner prospect-site access remains scoped to the authenticated owner.
- Dashboard at `/elevate/tracking/` displays site status, setup/verification instructions and measured site analytics.
- Empty periods return zero counts/no activity rather than estimated traffic.

Still required:
- The existing Price Checker Owner Dashboard now has dedicated Hub Merchants, Website Analytics, POS Oversight and Elevate Oversight tabs; the existing Sellers and Partners sections remain in place.
- Website analytics includes owner-wide property selection and selectable Today, 7-day, 30-day and month-to-date ranges.
- Browser-level tests proving cross-store and cross-owner access is denied.
- Merchant-facing navigation entry point in the store workspace.

## Milestone 5 — prospect acquisition and shareable reports

Implemented:
- Tracking-site setup supports prospect sites and optional merchant store attachment.
- Expiring shareable prospect reports can be generated from the owner-scoped prospect pipeline.
- Share tokens are random, stored only as SHA-256 hashes, and expire after 30 days.
- Report separates saved public website assessment, competitor comparison and consent-based visitor analytics.
- Missing analytics are explicitly reported as unavailable; no synthetic visitor figures are generated.
- Report creation is exposed from the prospect pipeline and public report view is noindex/no-store.

Still required:
- Include richer audit findings and recommended actions in the report (current public report uses saved headline audit measurements and availability status).
- Add report revocation and report listing/management.
- Browser tests for token expiry, access and report content.

## Milestone 6 — release acceptance gate

M6 is treated as the final engineering and release-acceptance gate, not an additional unapproved feature scope.

Required before acceptance:
- Latest branch TypeScript, lint, production build and security workflows all pass on the same latest commit.
- Apply migrations only to a dedicated development database after explicit approval; verify all migrations and rollback/recovery approach.
- Authenticated end-to-end tests for owner and merchant flows, cross-tenant denial, DNS verification, consent grant/revoke, pause, analytics and share reports.
- Confirm runtime environment configuration and external PageSpeed API key.
- PageSpeed requires an owner-created tracking-site record with successful DNS TXT ownership verification (`active` or `paused`) for the audited domain; cross-domain redirects are rejected before a URL is submitted to Google's remote crawler. The public website audit remains available without ownership proof and uses the pinned-IP, redirect-checked local fetcher. Google still performs its own DNS resolution at fetch time, so provider-side DNS re-resolution remains a residual risk to monitor. Atomic hourly usage reservation remains in place.
- Performance, privacy, accessibility and production configuration review.
- Owner sign-off before merge/deployment. No production deployment, DNS change, or production migration is authorised by this document.

## Current release status

Not release-ready. The implementation is committed to `integration/elevate-unified`; migrations 0008–0020 were executed in sequence on the isolated Neon `elevate-integration-test` branch; all 66 SQL statements succeeded, and the owner-dashboard prospect/subscription aggregate queries passed against that isolated schema. No production migration has been applied. Final acceptance still requires Drizzle migration-runner/journal verification and a production backup/rollback plan. The latest owner-dashboard integration commit adds read-only Elevate prospect and subscription oversight; CI validation is pending on the final combined commit. No deployment or production data change was performed as part of this work. Final acceptance requires green checks on one identical final commit, authenticated cross-tenant browser tests and verified runtime configuration.

Production configuration inspection found that the platform has the Hub and POS upstream origins configured, and the Hub and POS production projects have ready deployments. The signed POS owner-reporting connection is not configured: `EKHAYA_POS_INTEGRATION_SECRET` is absent from the platform production environment and `EKHAYA_OWNER_PORTAL_API_SECRET` is absent from the POS production environment. These are owner-controlled secrets and must be configured before live POS reporting can work; they were not changed.

The separate `ekhaya-technologies-portal` Vercel project has no production deployment or custom domain. It is not part of this release path; the existing Owner Dashboard in this repository remains the administration surface.


Prospect tracking remains disabled until DNS TXT ownership is verified. After verification, the property is activated only for consent-gated events; the same verified property authorizes PageSpeed remote scans.
