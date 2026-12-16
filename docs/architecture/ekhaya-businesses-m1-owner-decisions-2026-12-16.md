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
| EFT and booking-origin privacy | Replace public disclosure with privacy-preserving server-side flows | Do not expose bank account details or merchant booking-origin address through anonymous lookup endpoints. Show bank instructions only in the relevant order/payment flow after the server has validated the published store and pending EFT order. Booking availability must use server-side origin/travel calculations; public clients receive availability and a safe travel/fee result, not the merchant's private origin address. |
| Checkout payment readiness | Block online checkout/payment methods whose provider connection is `not_tested` | A connection must pass provider sandbox verification and an end-to-end payment callback/confirmation test before it is enabled for online payment. An unpaid EFT order remains a separate manual-payment path and must be clearly labelled pending. |
| Loyalty | Keep Hub and POS loyalty ledgers separate for v1 | No shared wallet, cross-channel balance, or implied cross-app redemption. |
| Notifications | Reuse existing approved SMTP and WhatsApp provider arrangements only | No new paid provider, sender, account, or subscription. Do not change credentials or configuration without explicit approval. If existing provider details are unavailable or delivery is not verified, mark notifications as unverified and do not claim delivery. |

## 2. Execution evidence captured

### POS production Neon — verified read-only
Project: `patient-fire-76916232`; database: `ekhaya_pos`; branch: `br-gentle-bar-bhcb7974` (`main`).

- Production table inventory contains `businesses`, `business_memberships`, `auth_user`, `auth_session`, `sales`, `products`, `sale_items` and `inventory_movements`.
- `business_memberships_one_business_per_user_idx` is a unique index on `user_id`: a user cannot currently belong to multiple POS businesses.
- `business_memberships_role_check` enforces `role = 'owner'`; no manager/cashier role is accepted by this production constraint.
- `businesses.owner_user_id` is required. Membership also references a user ID and business ID.
- `sales` has a unique `(business_id, idempotency_key)` constraint, and inventory movements have a business/idempotency uniqueness index.
- No branch/location table appeared in the inspected production table inventory.

**Conclusion:** The accepted one-business, one-location, owner-only POS pilot matches the inspected production schema constraints. This is meaningful database evidence, but not a complete application authorization audit: API route guards, session validation and all write paths still require code review and authenticated negative tests. No POS production writes were made.

### Hub — PR descriptions reviewed, implementation not yet verified
The Hub repository's open PR descriptions report:
- Checkout work for collection/delivery, unpaid delivery quotes, PayFast/EFT selection, reservation handling, payment-confirmed fulfilment and existing SMTP notifications.
- Merchant profile/checkout work that explicitly states its branch is draft, no production migration/deployment was performed, and RLS/grants, payment sandbox and email tests remain required.
- A separate collection/delivery checkout PR says its migration must be applied before end-to-end use and calls for integration tests.

These are PR-authored claims, not proof that the code is merged, deployed or safe in production. The PRs remain unmerged. In particular, the public EFT disclosure, booking-origin disclosure, slot/travel parity and `not_tested` provider behaviour still need exact source-code and live RPC review before a remediation change can be safely prepared.

### Central Supabase — blocked
Canonical project: `itxxnhcjjiynrmivexcb`. The connected Supabase account returned a permission error on the read-only SQL attempt. The live `owner_portal` schema, policies, grants, constraints and application registry therefore remain unverified in this execution. No account or permission changes were attempted.

### Repository and CI evidence
Branch discovery succeeded for the canonical Hub, POS, Elevate and central repositories. Commit detail and CI status calls returned GitHub API 404 responses for the queried commit references. Do not interpret this as passing CI. Fresh exact branch-head and PR-head references plus status checks remain required.

### Notifications
No provider settings or secrets were inspected or changed. Existing SMTP/WhatsApp provider configuration and delivery receipts remain unverified. No delivery claim is made.

## 3. Required technical follow-through

1. Restore authorized read-only access to the canonical Central Supabase project and verify the live `owner_portal` schema, RLS policies, grants, constraints and application registry. No workaround or account change is authorised.
2. Inspect Hub's anonymous EFT and booking-origin RPC/view paths and produce a precise remediation specification, including order/customer authentication and travel-slot calculation parity.
3. Verify Hub checkout provider status handling and define a fail-closed test matrix for `verified`, `not_tested`, `failed`, `revoked` and missing connections.
4. Complete POS application code review of session-to-membership checks and authenticated negative tests; database role constraints alone do not prove route-level enforcement.
5. Verify current SMTP/WhatsApp configuration and delivery evidence without printing or exposing secrets. If provider status cannot be verified, report the gap.
6. Capture exact current branch heads, PR head SHAs and CI status for the canonical repositories before any integration implementation is proposed.

## 4. M1 acceptance gate

M1 can be proposed for acceptance only when:
- canonical identity, app mapping and entitlement constraints are verified against the live Central project;
- native tenant boundaries are documented and tested;
- POS owner-only pilot access is evidenced at both database and application layers;
- Hub booking travel availability matches booking submission validation;
- public EFT and booking-origin disclosures are privacy-safe;
- checkout blocks untested online payment providers;
- event signing, replay prevention, inbox/outbox dedupe and tenant validation have executable tests or an approved implementation plan with explicit residual risks;
- provider delivery claims are backed by evidence;
- exact source commit and CI snapshots are recorded.

Documentation acceptance does not equal production readiness. M2 implementation remains gated by the required owner approval for code/schema changes. No database migration, deployment, merge, provider/secret/DNS change, or data movement is authorised by this record.
