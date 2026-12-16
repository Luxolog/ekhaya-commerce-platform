# Ekhaya Elevate — Production vs Isolated Branch Identity Reconciliation
**Date:** 16 December 2026  
**Status:** Read-only evidence; no migration or branch promotion.  
**Canonical project:** Neon `polished-sky-43270479`, database `ekhaya_elevate`  
**Production branch:** `br-ancient-mouse-bhvpmdlq` (`main`)

## Executive finding

Elevate's production `main` database and isolated development branches do not currently share one consistent identity/membership schema. This is a material M1 integration blocker. The central Ekhaya identity contract must not be wired to Elevate until the legacy production identity and the newer isolated membership model are reconciled through an explicit, reviewed migration and application cutover plan.

## Production main evidence

Read-only inspection of the production branch returned these relevant tables:
- `businesses`
- `business_profiles`
- `elevate_business_profiles`
- `elevate_users`
- `elevate_auth_sessions`
- `elevate_email_tokens`
- `subscriptions`
- `billing_events`
- `external_connections`
- `activity_logs`, `elevate_audit_log`

Production identity shape:
- `elevate_users.id` is UUID; normalized email is unique.
- `elevate_users` stores its own password hash and status (`pending_verification`, `active`, `suspended`).
- `elevate_auth_sessions` references `elevate_users.id` and stores a unique token hash and expiry.
- The production `businesses` table has business profile fields and a unique slug, but the inspected production table inventory has no `business_memberships` table.
- No shared user/business membership table is present in the inspected production table inventory.

This means Elevate production currently has a distinct native account/session model. It must not be silently mapped to central users by matching email.

## Isolated development evidence

Two isolated Neon branches were inspected:
- `br-soft-wind-bhdckhmu` (`milestone-1-dev`)
- `br-noisy-smoke-bhn9gmci` (`elevate-three-milestones-test-20261213`)

Both contain:
- `users` with UUID ID, normalized email, password hash, verification/status fields.
- `business_memberships` with a unique `(business_id,user_id)` constraint.
- Membership roles constrained to `owner`, `admin`, `merchant`, `viewer`.
- A user index on memberships, allowing one user to be associated with multiple businesses.
- `businesses` table; the inspected milestone test branch additionally has a `logo_url` column not present on the production main snapshot.
- `auth_sessions`, `auth_rate_limits`, `email_verification_tokens` and `password_reset_tokens`.

The isolated schema therefore represents a different identity model from production main. The newer branch's presence is not evidence that production has been migrated or that the auth cutover is complete.

## Consequences for M1

1. Do not link Elevate `elevate_users.id` to central user IDs without an explicit immutable identity mapping and account-claim process.
2. Do not merge or apply the isolated auth/membership migrations to production as a blanket operation.
3. Define how existing Elevate users claim/link a central identity: authenticated proof of control of the existing Elevate account, verified email as an additional signal only, collision handling, session invalidation/rotation and audit record.
4. Define whether existing Elevate business ownership is represented by a backfilled owner membership. Backfill must be deterministic, previewed and reversible; do not infer ownership solely from email.
5. Reconcile table naming and auth session/token semantics between production and the isolated branches.
6. Compare the exact migration files, order, checksums and application code dependencies before proposing a migration.
7. Test existing-user login, verification, password reset, session revocation, business ownership, multi-business membership, suspended user, duplicate-email and rollback scenarios on an isolated branch.
8. Preserve Elevate's Neon project and data ownership. No migration to Supabase is proposed.

## Required M1 status

**Blocker:** Elevate identity and membership model mismatch between production main and isolated development branches.

**Not performed:** no SQL writes, schema changes, migration application, data backfill, branch reset, merge, deployment, provider/secret changes or account linking.

**Next action:** source-level migration and auth flow comparison, then a migration preflight/rollback design. This remains a separate approval gate before any production database action.
