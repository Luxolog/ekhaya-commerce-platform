# Ekhaya Businesses M1 — Owner Decision Record
**Date:** 16 December 2026  
**Status:** Owner-directed defaults accepted for M1 planning; technical verification and implementation approval remain separate gates.  
**Branch:** `architecture/ekhaya-businesses-m1-contracts-20261216`

This record captures the owner's instruction to proceed with the recommendations in the M1 wire contract. It resolves the six open product/architecture decisions for planning. It does not authorise production changes, migrations, deployments, provider configuration or secret handling.

## 1. Accepted decisions

| Decision | Accepted default | Boundary |
|---|---|---|
| POS pilot location model | One POS business/location for the first pilot | Keep schema extensible; do not introduce branch/location migration now. Revisit only when multi-location is a confirmed requirement. |
| POS pilot roles | Owner-only access for the first pilot | Do not advertise or grant manager/cashier workflows as production-ready. Staff roles remain a later additive capability. |
| EFT and booking-origin privacy | Replace public disclosure with privacy-preserving server-side flows | Do not expose bank account details or merchant booking-origin address through anonymous lookup endpoints. |
| Checkout payment readiness | Block online checkout/payment methods whose provider connection is `not_tested` | Require sandbox verification and end-to-end callback/confirmation tests. EFT remains a separately labelled manual-payment path. |
| Loyalty | Keep Hub and POS loyalty ledgers separate for v1 | No shared wallet or cross-channel redemption. |
| Notifications | Reuse existing approved SMTP and WhatsApp provider arrangements only | No new paid provider, sender, account, or subscription; do not change credentials without approval. |

## 2. Execution evidence captured

### POS production Neon — verified read-only
Project `patient-fire-76916232`; database `ekhaya_pos`; branch `br-gentle-bar-bhcb7974` (`main`).
- Production has `businesses`, `business_memberships`, `auth_user`, `auth_session`, `sales`, `products`, `sale_items` and `inventory_movements`.
- A unique index on membership `user_id` enforces one POS business per user.
- Membership role constraint permits only `owner`.
- No branch/location table appeared in the inspected inventory.
- Sales and inventory movement idempotency constraints exist.
This supports the one-location, owner-only pilot schema decision, but API/session guards and negative authorization tests still require source review.

### Elevate production vs isolated branches — verified read-only
Canonical Neon project `polished-sky-43270479`, database `ekhaya_elevate`; production main `br-ancient-mouse-bhvpmdlq`.
- Production main uses `elevate_users` and `elevate_auth_sessions`; sessions reference the native Elevate user UUID. The inspected production inventory has no `business_memberships` table and no Drizzle migration ledger table.
- Production `elevate_users` has unique normalized email, password hash, verification/status state; `elevate_auth_sessions` has unique token hash and expiry.
- Isolated branches `br-soft-wind-bhdckhmu` and `br-noisy-smoke-bhn9gmci` use `users` plus `business_memberships`. Memberships are unique by `(business_id,user_id)), support multiple business associations per user, and allow roles `owner`, `admin`, `merchant`, `viewer`.
- Their Drizzle migration ledgers contain 7 and 13 rows respectively; the first seven migration hashes match, while the test branch includes six additional ledger entries. The production main branch has no corresponding Drizzle ledger table in the inspected inventory.
**Conclusion:** production and isolated identity architectures differ. Do not promote the isolated identity schema or backfill ownership by email. A safe account-claim design, explicit native-to-central identity mapping, session rotation/revocation, deterministic owner membership backfill, exact migration source/hash comparison and rollback plan are required first. No data rows were moved and no schema was changed.

Detailed audit: [Elevate production identity reconciliation](https://github.com/Luxolog/ekhaya-commerce-platform/blob/architecture/ekhaya-businesses-m1-contracts-20261216/docs/architecture/ekhaya-elevate-production-identity-reconciliation-2026-12-16.md).

### Hub — PR descriptions reviewed, implementation not verified
Open PR descriptions report checkout, collection/delivery, PayFast/EFT, stock reservation, fulfilment and SMTP work. These are draft/unmerged claims, not proof of live functionality. Public EFT disclosure, booking-origin disclosure, travel-slot parity and fail-closed `not_tested` provider handling still need exact source/RPC review.

### Central Supabase — blocked
Canonical project `itxxnhcjjiynrmivexcb`. Connected account returned a permission error on read-only SQL. Live `owner_portal` schema, policies, grants, constraints and app registry remain unverified. No permission changes attempted.

### Repository/CI and notifications
Branch discovery succeeded, but prior commit detail and CI calls returned 404 for queried references. No passing CI is claimed. Existing SMTP/WhatsApp configuration and delivery receipts were not inspected; no delivery claim is made.

## 3. Remaining technical follow-through
1. Restore authorised read-only Central Supabase access and verify `owner_portal` schema, RLS, grants, constraints and app registry.
2. Inspect Hub anonymous EFT and booking-origin RPC/view paths; specify privacy-safe replacement and booking travel-slot parity.
3. Verify Hub checkout handling for `verified`, `not_tested`, `failed`, `revoked` and missing providers.
4. Review POS application session-to-membership checks and authenticated negative tests.
5. Verify existing SMTP/WhatsApp configuration and delivery evidence without exposing secrets.
6. Capture exact repository branch heads, PR head SHAs and CI status.
7. Reconcile Elevate native auth with the isolated membership model using an account-claim, mapping, migration preflight, backfill preview and rollback design; do not apply changes yet.

## 4. M1 acceptance gate
M1 can be proposed for acceptance only when central identity/app mapping/entitlements are verified; native tenant boundaries are tested; POS owner-only access is evidenced at DB and app layers; Hub booking travel availability matches submission validation; EFT and booking-origin disclosure is privacy-safe; untested payment providers are blocked; event signing/replay/idempotency/tenant validation are tested or have explicitly accepted residual risks; provider delivery claims are evidenced; and exact source commit/CI snapshots are recorded.

Documentation acceptance does not equal production readiness. M2 implementation remains gated by explicit approval for code/schema changes. No database migration, deployment, merge, provider/secret/DNS change, or data movement is authorised by this record.
