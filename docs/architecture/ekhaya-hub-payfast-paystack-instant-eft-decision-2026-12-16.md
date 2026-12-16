# Hub Payment Gateway Decision — PayFast + Paystack Instant EFT
Date: 2026-12-16
Status: Product decision recorded; implementation and provider activation remain gated.

## 1. Confirmed product direction
Ekhaya Hub will support **PayFast and Paystack as payment gateway providers**, with **Instant EFT / Pay-by-Bank** as a customer payment method where the merchant account and provider have been approved and the channel is enabled.

The checkout must not present a gateway/channel as available merely because its code exists. Availability is determined by the merchant's verified provider configuration, environment and provider-side activation status.

This decision supersedes any assumption that the primary customer EFT journey must be a merchant's manually published bank account followed by proof-of-payment and manual confirmation. Existing manual EFT records, RPCs and merchant orders must nevertheless be preserved and reconciled; do not disable, drop or migrate them without an approved compatibility plan.

## 2. Provider-specific facts verified from current official documentation

### PayFast
- PayFast offers Instant EFT, which provides instant verification; its product page says Instant EFT is available on Aggregator only. Supported banks are listed by PayFast and may change.
- PayFast has a sandbox that is isolated from live transactions and can send ITNs. Its documentation states the sandbox uses a dummy wallet payment method rather than the full live payment-method selection experience. Therefore sandbox success proves the PayFast redirect/notification integration path, not a real Instant EFT bank-selection journey.
- Keep sandbox merchant ID/key/passphrase and URLs separate from live credentials and endpoints.

Sources: [PayFast Instant EFT](https://payfast.io/features/payment-methods/instant-eft/), [PayFast developer sandbox documentation](https://developers.payfast.co.za/).

### Paystack
- Paystack's South African Instant EFT channel is delivered through Ozow. The server initiates an EFT charge in ZAR using provider code `ozow`; the customer is redirected to Ozow and final payment confirmation is asynchronous via webhook.
- Paystack states Instant EFT / Capitec Pay require additional KYC review and are only available after provider approval/activation. A Paystack account being in Test Mode does not mean the live EFT method is approved.
- Paystack has test mode and test payment details for simulating outcomes. Test and live webhook configurations are separate; test credentials must never be used for live transactions.

Sources: [Paystack South Africa Instant EFT](https://paystack.com/docs/v2/za/payments/channels/instant-eft), [Paystack Pay with Bank](https://support.paystack.com/en/articles/2132482), [Paystack test payments](https://paystack.com/docs/v2/za/developer-tools/integration/test-payments), [Paystack Test and Live Mode](https://support.paystack.com/en/articles/2129922).

## 3. Checkout design contract
1. Create the order and immutable payment-attempt record server-side before redirecting.
2. Store provider, channel, environment, merchant/store binding, amount, currency, internal order ID and unique provider reference.
3. For PayFast, generate the signed request server-side and use sandbox or live endpoint strictly from environment configuration.
4. For Paystack Instant EFT, initiate the server-side charge using ZAR and `eft.provider=ozow`; redirect only to the returned provider URL.
5. Customer return/redirect is not proof of payment.
6. Verify asynchronous ITN/webhook server-side: signature/authenticity, provider reference, merchant binding, amount, currency, order/store binding, environment and idempotency.
7. Only a verified provider notification or authoritative provider verification may transition payment to succeeded and commit stock.
8. Duplicate, late, out-of-order and concurrent notifications must be idempotent. A failed callback must never downgrade a succeeded payment.
9. Keep separate provider adapters and credentials; never share or cross-use PayFast and Paystack secrets, references, webhook signatures or validation logic.
10. Record a clear pending/processing/paid/failed/expired state for the customer and merchant.

## 4. Merchant configuration and activation
- Merchant chooses PayFast, Paystack, or both only where the merchant's account has the corresponding approved channel.
- Store credentials encrypted server-side; expose only masked status/last-four or connection status in dashboard.
- Keep test and live credentials separate and label environment clearly.
- Paystack Instant EFT must remain unavailable until Paystack's additional EFT KYC review is approved and the channel appears enabled for that merchant.
- PayFast Instant EFT must remain unavailable unless the merchant's PayFast account is eligible for the Instant EFT product (PayFast currently describes it as Aggregator-only).
- Do not imply that PayFast sandbox simulates the real Instant EFT experience.

## 5. Sandbox-first acceptance plan
### PayFast sandbox
- Create test order, redirect to sandbox, complete dummy-wallet payment.
- Receive ITN, validate signature and server-side notification validation.
- Test duplicate ITN, invalid signature, wrong merchant, wrong amount, wrong reference, wrong store/order, failed-after-success and success-after-failure.
- Verify exactly-once payment state and stock commit.
- Explicitly record that live Instant EFT UI/bank selection is not covered by sandbox.

### Paystack test mode
- Initiate test EFT/Ozow charge where the test account exposes the EFT channel.
- Verify returned redirect URL, pending state, asynchronous webhook and authoritative transaction verification.
- Test successful, failed, delayed, duplicate and replayed webhook scenarios; mismatched reference/amount/currency/store/order; webhook secret/signature failures.
- Verify test and live webhook URLs/keys are isolated.
- If the test account cannot expose the EFT channel pending KYC, test the generic provider adapter and webhook state machine with provider-supported fixtures/mocks, and mark the real EFT redirect test blocked—not passed.

### Combined checkout
- Verify merchant can enable one or both approved providers without duplicate order creation.
- Customer sees only methods currently enabled for that merchant and environment.
- Customer cannot select an unapproved EFT method by editing request payload.
- Test provider outage, abandoned redirect, expired attempt, retry, duplicate checkout submission and concurrent callbacks.
- Never run live-money tests without explicit merchant approval and a planned low-value transaction.

## 6. Existing manual EFT compatibility
Live Hub inspection found:
- Public `storefront_eft_settings` currently exposes full account numbers through an anonymous-readable SECURITY DEFINER view.
- Two merchant confirmation paths exist with different configuration sources and proof requirements.
- The inspected checkout source starts PayFast directly and does not call the public EFT recording RPC.
- Live schema and checked-in migration history are not fully reconciled.

Required sequence:
1. Keep the public EFT data exposure as a security blocker; do not leave full account numbers broadly enumerable.
2. Inventory every deployed caller and existing unpaid/pending EFT order/proof/transaction.
3. Design migration to gateway-based Instant EFT attempts without losing historical manual EFT orders or merchant evidence.
4. Remove or deprecate legacy manual confirmation only after compatibility, data-preservation and regression tests pass and owner approves the migration.
5. Do not conflate provider Instant EFT with a merchant's static bank-account details or proof-of-payment workflow.

## 7. Release gates
- No provider is marked live until merchant credentials, channel approval, webhook configuration and provider verification are confirmed.
- Sandbox CI does not equal live payment acceptance.
- No production credentials, merchant settings, database schema, webhook URLs or checkout deployment are changed by this decision.
- No live transaction, merge or deployment is authorised by this document.
