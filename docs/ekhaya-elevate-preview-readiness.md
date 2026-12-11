# Ekhaya Elevate Preview Readiness

## Target
- Vercel project: `ekhaya-commerce-platform`
- Git repository: `Luxolog/ekhaya-commerce-platform`
- Preview branch: `feature/ekhaya-elevate-ai-marketing`
- Application route: `/elevate`
- Neon project: `ekhaya-elevate`
- Neon branch: `elevate-integration-test` (`br-autumn-leaf-bh9p9uot`)

## Preview-only environment configuration

The following values must be configured for the Preview environment before an approved Preview deployment:

| Variable | Preview value / handling |
| --- | --- |
| `SUPABASE_URL` | Existing seller-auth Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_URL` | Same seller-auth Supabase URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Existing public seller-auth key |
| `ELEVATE_DATABASE_URL` | Pooled connection string for the `elevate-integration-test` Neon branch only |
| `ELEVATE_DATABASE_URL_UNPOOLED` | Direct test-branch connection string; migration use only, not required at runtime |
| `OPENAI_API_KEY` | Dedicated non-production provider key only; do not use a production key |
| `OPENAI_MARKETING_MODEL` | `gpt-4.1-mini` unless separately approved |
| `ELEVATE_AI_GENERATION_ENABLED` | Keep `false` until the non-production key and end-to-end quota tests are completed |
| `ELEVATE_AI_MONTHLY_REQUEST_LIMIT` | Test allowance; default `30` |
| `ELEVATE_AI_PER_MINUTE_LIMIT` | Test rate limit; default `5` |

Never copy a production Neon connection string into Preview. Do not add service-role credentials to browser-visible variables. Do not commit secrets.

## Current Vercel inspection

- The Vercel project is linked to this GitHub repository.
- Preview branch-specific environment variables for `feature/ekhaya-elevate-ai-marketing` were not present at inspection.
- No Elevate Neon database URL or non-production OpenAI key was present in the project's environment-variable listing.
- Vercel SSO protection is enabled for deployment URLs, excluding custom domains.
- No Preview deployment was created for this branch.

## Approval gate

This document is preparation only. It does not authorize a deployment, merge, production environment change, DNS change or domain change. Wait for separate explicit approval before creating a Vercel Preview deployment.
