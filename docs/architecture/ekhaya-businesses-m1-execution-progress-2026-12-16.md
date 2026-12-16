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
