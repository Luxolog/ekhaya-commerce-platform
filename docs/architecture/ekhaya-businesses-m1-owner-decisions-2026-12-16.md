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

## 2. Required technical follow-through

### M1 contract
- Record POS owner-only pilot as the first-release access boundary.
- Keep the central identity model multi-business and multi-member capable, while native POS access remains owner-only for the pilot.
- Keep branch/location as a future extension, not a current implementation requirement.
- Keep loyalty app-scoped.
- Require privacy-preserving booking-origin and EFT disclosure.
- Treat provider status `not_tested` as ineligible for online payment checkout.
- Keep notification provider reuse conditional on verified existing configuration and delivery.

### M0/M1 verification tasks
1. Restore authorized read-only access to the canonical Central Supabase project and verify the live `owner_portal` schema, RLS policies, grants, constraints and application registry. The last attempted read was denied; no workaround or account change is authorised.
2. Inspect Hub's anonymous EFT and booking-origin RPC/view paths and produce a precise remediation specification, including order/customer authentication and travel-slot calculation parity.
3. Verify Hub checkout provider status handling and define a fail-closed test matrix for `verified`, `not_tested`, `failed`, `revoked` and missing connections.
4. Confirm POS owner-only access is enforced in the current production code/schema; do not rely on UI hiding.
5. Verify current SMTP/WhatsApp configuration and delivery evidence without printing or exposing secrets. If provider status cannot be verified, report the gap.
6. Capture current exact repository heads and CI status for the canonical repositories and active PRs before any integration implementation is proposed.

## 3. M1 acceptance gate

M1 can be proposed for acceptance only when:
- canonical identity, app mapping and entitlement constraints are verified against the live Central project;
- native tenant boundaries are documented and tested;
- POS owner-only pilot access is evidenced;
- Hub booking travel availability matches booking submission validation;
- public EFT and booking-origin disclosures are privacy-safe;
- checkout blocks untested online payment providers;
- event signing, replay prevention, inbox/outbox dedupe and tenant validation have executable tests or an approved implementation plan with explicit residual risks;
- provider delivery claims are backed by evidence;
- exact source commit and CI snapshots are recorded.

Documentation acceptance does not equal production readiness. M2 implementation remains gated by the required owner approval for code/schema changes. No database migration, deployment, merge, provider/secret/DNS change, or data movement is authorised by this record.
