# Hub EFT, Checkout and Booking Security Acceptance Addendum
Date: 2026-12-16
Status: Test specification only. Do not run against production.

## Scope
This supplements the Hub M1 remediation plan and existing PR #38 SQL acceptance file. It does not assert that the PR patch is deployed or that any test below has passed.

## A. Public EFT settings privacy
1. Create two published test stores with distinct EFT account details and one unpublished store.
2. Anonymous request for public storefront data must return only the intended payment instructions for the requested store, if EFT is enabled.
3. Anonymous direct access to the former broad `storefront_eft_settings` surface must not reveal full account numbers or another store's settings.
4. Unpublished/disabled EFT settings must not be exposed.
5. Authenticated merchant may manage only EFT settings for stores where they hold an authorised owner/manager role.
6. Verify the actual deployed view definition and grants; a migration file or CI pass is not evidence of live remediation.

## B. Canonical EFT configuration
1. Configure legacy JSON EFT settings enabled and new `store_eft_settings` disabled: checkout must not offer EFT as available.
2. Configure new settings enabled and legacy JSON disabled: checkout and order recorder/confirmation must behave consistently according to the approved canonical-source decision.
3. Mismatched account number, enabled flags or instructions must fail closed and emit a safe audit event.
4. EFT order creation, proof upload, merchant confirmation, transaction creation, stock commit and paid status must form one consistent state transition.
5. Duplicate record/confirm requests and concurrent confirmations must be idempotent; no duplicate transaction or stock commit.
6. Test owner/manager success; staff/cashier/viewer and unrelated tenant must be denied.
7. Confirm proof-of-payment is required if the selected journey requires proof; no bypass via the alternate confirmation RPC.

## C. Order confirmation bearer access
1. Test valid order UUID + store slug for the intended order.
2. Test UUID guessing, wrong store slug, cross-store UUID, expired/used checkout token (if implemented), and repeated access.
3. Response must disclose only the minimum order status needed; no customer PII, full payment details or internal notes.
4. Review logs, analytics, browser history and referrer behavior for UUID/token leakage.
5. If UUID remains a bearer credential, document risk acceptance and rate limiting; otherwise use a short-lived, high-entropy confirmation token bound to order and store.

## D. PayFast ITN
Test valid signature/merchant/amount, invalid signature, merchant mismatch, amount mismatch, duplicate ITN, concurrent ITNs, failure after success, success after failure, delayed callback, and provider timeout. Assert exactly-once payment and stock transitions and no false paid status.

## E. Booking travel integrity
1. Slot list and create RPC must use the same duration, blackout, existing-booking and travel-padding rules.
2. Two bookings separated only by required travel time must not both be accepted.
3. Understated/zero/negative/oversized client travel distance and minutes must be rejected or ignored in favour of server-calculated or signed estimates.
4. A travel estimate must be bound to the store origin, customer address, route mode, calculation time and expiry.
5. Concurrent booking attempts for the same conflicting interval must result in at most one accepted booking.
6. Test service duration changes, blackout changes and stale slot selection between display and submission.
7. Public origin endpoint must expose only the business address fields intentionally approved for public display.

## F. Required evidence
For every case record environment/branch, migration revision, SQL/browser test command, actor role, expected/actual result, timestamp and evidence link. Run only on isolated branch/test project first. No production test data or live payment callbacks.

## Exit criteria
All privacy, tenant-isolation, payment idempotency and travel-integrity cases pass in isolation; deployed schema/function definitions match the tested revision; browser checkout and booking journeys pass; rollback is rehearsed. Until then Hub M1 remains open.
