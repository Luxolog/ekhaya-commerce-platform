# Ekhaya Elevate + AI Marketing integration

## Product decision

AI Marketing is a core capability inside Ekhaya Elevate, not a separate seller add-on. The unified product route is `/elevate` on the Ekhaya Technologies platform.

Commercial model: 14-day free trial, R199 once-off activation, then R99/month. No payment details are required to start the trial. Recurring billing must be explicitly authorised by the customer.

## Repository and release boundary

- Authoritative repository: `Luxolog/ekhaya-commerce-platform`.
- Integration branch: `feature/ekhaya-elevate-ai-marketing`, created from the inspected `main` head.
- No changes are made to `main`, the production domain, DNS, Vercel deployments, Hub, POS or Price Checker.
- The old AI Marketing branch is not merged wholesale. It is 161 commits ahead and 71 behind main and contains a Supabase-specific implementation.
- The existing AI Marketing pull request #35 remains a historical draft; it is not retargeted or merged by this integration.

## What is being carried forward

The existing AI Marketing feature set remains the functional reference for:
- Brand profiles and verified product context.
- AI social content generation and seven-day content planning.
- Campaign planning and research reports.
- Consent-aware contact management and email drafts.
- Paused-by-default automation rules, run history and internal approval inbox.
- Analytics and CSV export based only on recorded data.

The original Supabase UI and Edge Functions are not copied into the Elevate runtime unchanged. Their database calls, auth assumptions, quotas, billing, and provider endpoints require a deliberate port to the new service layer.

## Data and identity

- Elevate data lives in the dedicated Neon project `ekhaya-elevate`.
- The platform's existing Supabase Auth user identity is the shared identity foundation for Owner, Seller and future merchant workspaces. Server routes validate bearer tokens against the Supabase Auth user endpoint; they do not trust a client-supplied user ID.
- Owner, Seller, Partner and Hub Merchant are workspace roles/access paths, not separate people identities. The current account page verifies Owner via Supabase app metadata and Partner via partner membership. Hub merchant login is still a separate, explicitly unfinished path and must be integrated deliberately; do not silently create duplicate accounts.
- Elevate API authentication currently validates the Supabase user token but does not yet implement the final cross-product role/entitlement policy. That is a required milestone before paid customer onboarding.
- The Elevate API uses server-side Neon access only. The database connection string must never be exposed to the browser.
- Runtime uses the pooled connection string; migrations use the direct, non-pooled connection string.
- Every tenant-owned query must include the authenticated `owner_user_id`. Cross-tenant tests are mandatory.
- Do not migrate, alter, or read Price Checker data as part of Elevate.

## Safety and external integrations

- AI-generated text is a draft until the customer approves it.
- No social post, email or automation is externally sent or published by this foundation.
- Contact consent is unknown by default. Email sends must re-check consent and opt-out at send time.
- Google Business Profile integration must use customer-authorised OAuth; never request Google passwords or invent a business address/profile.
- Analytics must distinguish Ekhaya-measured events from third-party platform metrics.

## Database migration

`drizzle/0001_elevate_ai_marketing.sql` and `drizzle/0002_elevate_ai_usage.sql` defines the initial tenant-owned schema. Apply it only to the dedicated Neon test branch first. Production Neon main remains untouched until the migration and app flows are validated and separately approved.

## AI generation foundation

- AI Marketing remains the central customer-facing purpose of Ekhaya Elevate: business profile and verified facts, AI content studio, 7-day content calendar, campaigns, market intelligence, contacts, consent safeguards, analytics, approval workflows and paused-by-default automations.
- The first content-generation endpoint uses the OpenAI Responses API from a server-side route only.
- Generation is hard-disabled by default with `ELEVATE_AI_GENERATION_ENABLED=false`; `OPENAI_API_KEY` is server-only.
- Each request requires an authenticated seller and a saved business profile. The model receives approved profile context and the campaign brief, and the result is saved as a draft in Neon.
- Provider token usage is recorded in `elevate_ai_usage_events`. This is an audit ledger, not a completed quota/billing system.
- No generation is available until the environment flag and provider key are deliberately configured in a non-production test environment.

## Next implementation milestones

1. Complete database migration on the isolated test branch and verify the resulting tables.
2. Implement product, content, campaign, contact and analytics APIs with authenticated tenant scoping.
3. Port the existing AI generation and weekly planner to server-side provider calls with quota reservation and idempotency.
4. Port automation queue semantics with paused-by-default rules and retry/idempotency tests.
5. Add Google OAuth readiness and SEO/visibility workflows; no automatic publishing.
6. Complete two-tenant isolation, mobile, accessibility, migration, lint and production build tests.
7. Only after explicit approval, create a Vercel Preview deployment. No deployment is authorised by this branch work.
