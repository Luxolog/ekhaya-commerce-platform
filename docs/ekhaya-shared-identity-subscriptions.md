# Ekhaya shared identity, subscriptions and service entitlements

## Product rule

Ekhaya uses one person/business identity across its products, while each paid product has its own subscription entitlement. Signing in once does not grant free access to every product.

Products in scope:
- Ekhaya Hub
- Ekhaya POS
- Ekhaya Price Checker
- Ekhaya Elevate (including AI Marketing as a core capability, not a separate add-on)

## Identity and access

- Supabase Auth user ID is the canonical identity where the existing platform already uses it.
- A business may have multiple authorised users/members; access to a business workspace is granted through explicit membership and role records.
- Owner is a platform administration role. It can administer the platform but must not be treated as a normal paying merchant.
- Merchant, Seller, Partner and staff are workspace roles/access grants, not separate human identities.
- Hub merchant authentication is currently a separate/incomplete path. Integrate it to the canonical identity carefully; do not auto-create duplicate users or silently merge accounts based on email alone.
- Preserve current account records, store memberships, seller history, orders, payments and audit trails.

## Subscription and entitlement rules

- Every merchant/customer must have an active subscription entitlement for each paid product they use.
- Hub subscription does not automatically include POS, Price Checker or Elevate.
- POS subscription does not automatically include Hub, Price Checker or Elevate.
- Price Checker subscription does not automatically include the other products.
- Elevate subscription includes the full Elevate workspace, with AI Marketing included as a core capability.
- Bundles may be introduced only as explicit catalog products with clearly enumerated entitlements; never infer a bundle.
- Owner administrative access is separate from merchant subscriptions.
- A trial is an explicit time-limited entitlement with start/end timestamps and conversion rules, not a permanent free plan.
- Payment success alone is not sufficient to grant access until a verified provider event or server-side verification confirms the payment.
- Failed renewal, cancellation, refund, chargeback and expiry must update entitlements according to the product's published policy. Never erase historical payment records.

## Central billing domain model (implementation target)

The central billing service should be provider-neutral and contain:
- service catalog: stable codes for hub, pos, price_checker and elevate;
- plan catalog: plan code, price, currency, billing interval, trial terms and active status;
- business accounts and user memberships;
- subscriptions: business, service, plan, status, current period, trial dates, cancellation dates and provider references;
- subscription entitlements: explicit service/features/quotas and effective dates;
- payment transactions: amount, currency, provider, provider reference, status and immutable audit timestamps;
- webhook inbox: provider event ID unique per provider, signature-verification outcome, processing state and idempotency;
- audit log for owner/admin changes.

All payment and entitlement mutations must be server-side. Browser-supplied plan names, payment success flags, user IDs or business IDs are never authoritative.

## Payment provider integration

Use a provider adapter boundary so products do not contain provider-specific billing logic. Preserve the current intended gateway split where applicable: iKhokha for immediate once-off payments and Paystack for recurring subscriptions, subject to each merchant account's approval and live capability. Webhook signatures and payment references must be verified before entitlement changes.

## Ekhaya Elevate commercial rule

- 14-day free trial.
- R199 once-off activation after trial.
- R99/month thereafter.
- No payment details required to start the trial.
- Recurring billing requires explicit customer authorisation.
- AI Marketing is included within Elevate; it is not separately charged as an add-on.

## Migration and rollout safeguards

1. Inventory the current identity, merchant/store membership, plan, payment and subscription records in each product before writing migration SQL.
2. Map existing records to canonical user/business IDs without deleting or rewriting source history.
3. Build the central catalog and entitlement read service first; keep existing product-specific access checks in place until parity tests pass.
4. Add provider event ingestion with signature verification, idempotency and replay protection.
5. Backfill and reconcile entitlements in a non-production database branch.
6. Test active, trial, overdue, cancelled, refunded, chargeback and expired states for every service.
7. Migrate one product at a time behind feature flags. Do not change production database schemas, payment settings, live access rules or domains without separate explicit approval.
8. Preserve Ekhaya Elevate's AI Marketing modules and test them as a primary product journey throughout: profile setup, product facts, AI draft generation, seven-day calendar, campaigns, market intelligence, contacts/consent, approvals, analytics and paused automations.

## Current implementation status

- Existing Supabase Auth token validation is already used by Owner/Seller account paths and Elevate API routes.
- The Owner Dashboard validates the same `ekhaya_session` bearer token against the existing Supabase Auth service.
- Elevate's current API validates the bearer token but does not yet enforce the final shared business membership and subscription entitlement policy.
- Hub merchant login remains a separate/incomplete authentication path.
- This document is an implementation contract, not evidence that the central billing service or payment migration has already been built.
