# M1 Execution Progress Update — 16 December 2026
Status: Active; M1 is NOT accepted. Documentation and evidence work only in this update.

## New artifacts committed to `architecture/ekhaya-businesses-m1-contracts-20261216`

1. Central control-plane migration proposal (non-executable):
   `docs/architecture/ekhaya-businesses-central-control-plane-migration-proposal-2026-12-16.md`
   Commit: `7d9a6e1270a551dd489820e27cf67d953107ddb7`
2. Hub EFT, checkout and booking security acceptance addendum:
   `docs/architecture/ekhaya-hub-eft-booking-security-acceptance-2026-12-16.md`
   Commit: `152c86b0ba7000cc152a848f4dcaefbb2fb2b2a6`
3. POS loyalty, refunds, discounts and receipt acceptance addendum:
   `docs/architecture/ekhaya-pos-loyalty-refunds-discounts-acceptance-2026-12-16.md`
   Commit: `57be6e9edbc90dfd358d3c345580b4ebc1a00855`

All three commits are on the existing M1 architecture branch. No PR opened, no merge, no migration, no database write, no deployment.

## Updated Elevate CI evidence

Live GitHub PR #7 lookup confirms:
- PR remains open and unmerged; head `6d1566c987056c22158b4078267b930b2b952f63`.
- The exact-head GitHub Actions run `49146883628` ("Milestone 1 quality checks") completed successfully on 2026-12-13.
- PR description itself states database registration and end-to-end email delivery still require configured development Neon and SMTP credentials.
- CI success validates the configured lint/TypeScript/build workflow only. It does not prove live Neon migration, email delivery, browser registration, basePath routing, session expiry/revocation or logout.

PR: https://github.com/Luxolog/ekhaya-elevate/pull/7
Run: https://github.com/Luxolog/ekhaya-elevate/actions/runs/49146883628

## Workstream state after this update

| Workstream | Current evidence | Still blocking M1 |
|---|---|---|
| Central control plane | Existing schema and access posture inspected; additive migration proposal now documented | Backup/restore proof, duplicate/dependency preflight, isolated schema+RLS tests, agreed mapping cardinality and entitlement rules |
| Hub | PR #38 CI passed previously; live EFT exposure and divergent EFT paths documented; test addendum now written | Confirm live fix, isolated SQL tests, canonical EFT source, confirmation-token decision, travel estimate integrity, full checkout/payment/email/booking browser tests |
| POS | PR #23 CI passed previously; preview-only schema/features identified; acceptance addendum now written | Loyalty redemption, refunds/void reversals, discount engine, shift controls, receipt browser journey and isolated acceptance evidence |
| Elevate | PR #7 exact-head CI passed | Neon registration and SMTP tests, verification/reset/resend, basePath cookie and logout/session journeys, native-to-central mapping contract |
| Price Checker | Native credit ledger and edge function flow inspected; entitlement gap documented | Verified central account mapping, entitlement precheck before provider call/credit reservation, no-double-charge tests |

## Non-negotiable sequencing
1. Complete M1 preflight and isolated tests.
2. Resolve Hub critical EFT data exposure and booking/payment safety.
3. Close POS transaction/loyalty acceptance gaps.
4. Verify Elevate auth/email and mapping.
5. Implement Price Checker entitlement bridge only after central contract is accepted.
6. Reconcile cross-app identity, tenant boundaries, audit and entitlement outcomes.
7. Request M1 acceptance only when evidence is complete.

M2 implementation remains blocked until M1 acceptance. No action in this update changes that gate.


## Additional execution update

### New isolated test and integration contracts
- Central control-plane isolated test plan added:
  `docs/architecture/ekhaya-businesses-central-control-plane-isolated-test-plan-2026-12-16.md`
  Commit: `28a26e527336f291630b8d576650770f3622acd1`
- Price Checker entitlement bridge contract added:
  `docs/architecture/ekhaya-price-checker-entitlement-bridge-contract-2026-12-16.md`
  Commit: `e9e43e12a6a3f8ada7428fc789506f11d4df4820`

### Live PR state rechecked
- Hub PR #38 remains open, draft, unmerged; head `74375f137ca4d85fd9a70fce8d0f21e9a5deee20`, base `main`.
- POS PR #23 remains open, draft, unmerged; head `372a962cea2bd7d82ecfa5f63cc54af0b2d0042d`, base `development`.
- No merge or deployment performed.

### Immediate technical stop conditions
- Central: no entitlement enforcement until isolated tenant, actor, account-link and lifecycle tests pass.
- Hub: do not treat PR #38 CI as proof that the anonymous EFT account-number exposure is fixed in live DB; no production confirmation without read-only verification of the actual deployed view.
- POS: do not treat preview-only staff/loyalty tables as production capability; PR #23 remains draft.
- Price Checker: do not add central checks after native credit reservation; entitlement must be checked before any provider request or reservation.


## Payment gateway decision update — 16 December 2026

Owner direction confirmed: Hub checkout will use **PayFast and Paystack**, with Instant EFT/Pay-by-Bank enabled only where the merchant's provider channel is approved. Sandbox testing is acceptable and preferred while approvals are pending.

New decision record:
- `docs/architecture/ekhaya-hub-payfast-paystack-instant-eft-decision-2026-12-16.md`
- Commit: `6b12c8beab45d7572e0a21e119aea279fd27ff60`

Hub acceptance addendum updated:
- `docs/architecture/ekhaya-hub-eft-booking-security-acceptance-2026-12-16.md`
- Commit: `916bfdd328ab1ca4c1372fc561f9189db769d746`

Provider documentation checked:
- PayFast sandbox supports isolated dummy-wallet tests and ITNs, but does not simulate the live payment-method selection / Instant EFT bank-selection experience. PayFast describes its Instant EFT availability as Aggregator-only. (PayFast developer docs and Instant EFT product page.)
- Paystack South African Instant EFT is via Ozow (`eft.provider=ozow`) and confirms asynchronously by webhook. Paystack states Instant EFT needs additional KYC approval; test mode and live mode are separate. (Paystack ZA Instant EFT, Pay with Bank and test-payment docs.)

Implementation consequences:
- PayFast and Paystack require separate provider adapters, credentials, environment settings, reference binding and webhook verification.
- Customer return URL is never proof of payment.
- Only verified provider callbacks/authoritative verification may mark paid and commit stock.
- If Paystack test EFT is not exposed before KYC, test the state machine with documented fixtures/mocks and mark the real EFT redirect blocked—not passed.
- Preserve legacy manual EFT orders and proofs until consumers and outstanding records are reconciled. Do not leave the anonymous full-account-number view exposed; it remains a security blocker.
- No provider credentials, merchant settings, webhook URLs, database objects, checkout code, merges or deployments were changed in this update.
