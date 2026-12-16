# POS Loyalty, Discounts, Refunds and Receipt Acceptance Addendum
Date: 2026-12-16
Status: Acceptance specification only. No PR merge or database migration authorised.

## Baseline boundary
POS operational data and Neon Auth remain in the existing POS Neon project. PR #23 is a draft feature branch with isolated preview schema; preview-only tables and migrations are not production/default-branch capabilities. A green CI result is not proof of complete business workflows.

## A. Staff and cashier controls
- Owner/admin can configure staff and roles; manager permissions are explicit and least-privilege.
- Cashier can open/close only their own permitted shift; cannot alter another cashier's shift or grant privileges.
- Shift opening float, cash movements, closing count, variance and close/reopen audit are recorded.
- Sales record cashier, business and idempotency key from verified session context, not client-supplied actor IDs.
- Cross-business product, shift, customer or sale identifiers are rejected.

## B. Loyalty ledger
- Define earn basis (eligible net paid amount), rounding, excluded items, reversals, expiry, redemption cap and whether points are currency-like. Do not infer policy from schema.
- Earn only after sale reaches the approved paid/completed state.
- Duplicate sale event/replay creates no duplicate points.
- Refund, void and partial refund reverse the correct proportional points exactly once.
- Redemption validates customer identity, available balance, business ownership, minimum spend, cap and concurrent balance changes atomically.
- A customer cannot spend points from another business.
- Ledger adjustments require an authorised role, reason, actor and immutable audit entry.
- Test zero/negative/overflow values, concurrent redemptions, replayed requests and stale balances.

## C. Discounts and promotions
- Support explicit fixed amount and percentage types only if approved by product rules.
- Validate active window, business scope, eligible products/categories, minimum spend, usage limits, per-customer limits and stacking rules server-side.
- Calculate discount on server; never trust a client-submitted discounted total.
- Define order of operations for tax, discount, loyalty redemption and refunds.
- Reject expired, disabled, exhausted, cross-business and malformed promotions.
- Refund/void restores usage capacity only according to explicit policy and exactly once.

## D. Refunds, voids and stock
- Distinguish void-before-completion, refund-after-completion and partial refund.
- Require role permission, reason and idempotency key.
- Reverse revenue, tax, discount allocation, loyalty points and stock movements consistently.
- Prevent refund amount above captured/paid amount and prevent duplicate reversal.
- Test concurrent refund/void, provider failure and partial completion.
- Preserve immutable sale history; do not delete completed sales to simulate refunds.

## E. Receipts and messaging
- PDF receipt includes business identity, transaction number/date, line items, quantities, tax/discount breakdown, payment method and totals; no secret payment data.
- Verify PDF rendering and download in authenticated browser journey, including long names and multi-page receipts.
- `POS_RECEIPTS_ENABLED` feature flag must fail safely when disabled or PDF configuration is missing.
- Email/WhatsApp delivery requires consent and opt-out, queued delivery state, retries, deduplication and delivery failure visibility. No messaging claim until provider and end-to-end tests pass.

## F. Required cross-role / tenancy tests
Owner, admin, manager, cashier and viewer; two businesses with overlapping IDs in fixtures; unauthenticated requests; revoked membership; disabled user; duplicate request keys; tampered business/user IDs.

## G. Evidence and release gates
Record exact Neon project/branch, migration revision, test command, CI run, browser journey, role, expected/actual output and evidence. Run only against isolated preview branch until reviewed. Do not merge PR #23 until redemption, refunds/voids, discounts, staff shift integrity, receipt rendering and full authenticated sales journey meet acceptance. No production migration or deployment without separate explicit approval.
