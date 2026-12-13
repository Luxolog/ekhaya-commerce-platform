# Elevate-to-Hub conversion integration boundary

Ekhaya Elevate prospects are held in the commerce-platform Elevate database. Ekhaya Hub owns merchant identities, stores, memberships, plans and subscriptions. The Owner Portal is the administrative authority for initiating conversion.

## Required sequence
1. Elevate API authenticates the caller and verifies that the prospect belongs to that user.
2. The existing Owner Portal authenticates its active owner profile before authorizing the conversion handoff.
3. Owner Portal sends a signed request to Hub; browser-supplied identity, verification, plan or subscription claims are never trusted.
4. Hub records an idempotent intake keyed by `(source_system, source_prospect_id)`.
5. Hub resolves identity using its own auth source. New merchants must complete the existing signup and email-verification flow.
6. Hub provisions only after an eligible active/trialing subscription exists and the plan's `max_stores` entitlement allows another store.
7. Hub creates a draft store, owner membership and conversion audit record in one Hub database transaction.
8. Elevate records the Hub conversion reference and activity. Cross-database recovery uses durable states and retries; do not claim distributed transactionality.

## Non-negotiable invariants
- No duplicate Hub auth users, merchants, stores or memberships.
- No generated passwords and no bypassed email verification.
- No subscription creation, plan upgrade, payment confirmation or quota bypass.
- Lost/not-interested/archived prospects are not eligible.
- Conversion retries are idempotent.
- Owner actions use the existing Owner Portal auth architecture.
- Branch-only work: no production migration, merge, DNS change or deployment without explicit owner approval.

See the Hub repository's `src/app/api/integrations/elevate/prospects/route.ts` and migration `20261213090000_elevate_prospect_conversion_intake.sql` for the intake foundation.
