# Hub live EFT and PayFast reconciliation — 16 December 2026

**Status:** Read-only live database and source inspection; no remediation applied.
**Project:** Hub Supabase `rlylfwvxxdxzmicxjbiy`
**Repository source inspected:** `Luxolog/Ekhaya-ecommerce-`, `main`
**Architecture branch:** `architecture/ekhaya-businesses-m1-contracts-20261216`

> This is evidence and a remediation proposal only. It does not authorise database changes, SQL migrations, grants, view replacement, code merges or deployments.

## 1. Live EFT view — confirmed exposure

The live view `public.storefront_eft_settings` exists. Its live definition is:

```sql
SELECT e.store_id,
       e.bank_name,
       e.account_name,
       e.account_number,
       e.branch_code,
       e.account_type,
       e.payment_instructions
FROM public.store_eft_settings e
JOIN public.stores s ON s.id = e.store_id
WHERE e.enabled = true
  AND s.status = 'published';
```

The view has no `security_invoker=true` reloption, so it is a default SECURITY DEFINER view. Read-only privilege checks confirmed SELECT is granted/effective for `anon`, `authenticated`, and `service_role`; all also have public schema USAGE. Therefore anonymous clients can query the view and obtain the full account number and other listed EFT fields for every enabled EFT setting on a published store. The view itself is the only dependent object returned by the dependency inspection; no downstream database view was identified.

**Severity:** High-priority public data exposure requiring a deliberate product/security decision. A published storefront may reasonably display merchant EFT instructions, but the current interface exposes the complete account number across all published stores through a directly queryable relation, not a store-scoped API.

### Source/migration reconciliation

- The inspected storefront page `src/app/s/[slug]/page.tsx` reads the four scoped views `storefront_stores`, `storefront_products`, `storefront_collections`, and `storefront_product_images`; it does not read `storefront_eft_settings`.
- Checkout page `src/app/s/[slug]/checkout/page.tsx` reads `storefront_shipping_settings`, not the EFT view.
- Checkout client currently invokes `place_storefront_order` and then starts PayFast; the inspected checkout flow does not call `record_storefront_eft_order`.
- The inspected migration `20261126194535_secure_public_storefront_data.sql` deliberately creates the other storefront views with `security_invoker=true`, grants only selected base-table columns to anon, filters published records, and grants SELECT on those scoped views. It does not create `storefront_eft_settings`.
- No matching EFT view creation migration was found in the inspected main-branch migration tree.

**Conclusion:** live database drift or an untracked/later migration is confirmed; the exact origin and any other deployed consumers remain unresolved. Do not drop or revoke the view until the migration history and all deployed clients are reconciled.

### Safe remediation design (not applied)

1. Decide explicitly which EFT fields are intended to be public. Prefer masking account numbers unless the business requirement explicitly needs full account details.
2. Replace the global queryable view with a store-scoped public interface accepting a published store slug/ID and returning only approved public EFT fields; enforce enabled status and published-store scope inside the database function/view.
3. If using a security-invoker view, first prove the underlying RLS and column grants allow only the requested published store and do not expose other settings.
4. Revoke direct broad SELECT on the existing global view only as part of the same tested release that provides the replacement consumer.
5. Add anonymous regression tests: requested published store receives only deliberately public EFT fields; another store/unpublished store cannot be enumerated; disabled EFT returns no row; no SMTP/payment secrets or unrelated merchant settings are reachable.
6. Reconcile migration history with live schema and add a forward migration plus rollback plan only after isolated tests and explicit approval.

## 2. EFT RPC inventory

Live function privilege inspection found:

| Function | anon EXECUTE | authenticated EXECUTE | service_role EXECUTE |
|---|---:|---:|---:|
| `record_storefront_eft_order(uuid,text)` | Yes | Yes | Yes |
| `confirm_manual_eft_payment(uuid)` | No | Yes | Yes |
| `confirm_store_eft_payment(uuid,uuid)` | No | Yes | Yes |

Source inspection of live function definitions:

- `record_storefront_eft_order` is SECURITY DEFINER, checks order ID + store slug, published store, enabled EFT, unpaid EFT order, inserts a pending manual payment transaction idempotently, and extends reserved stock expiry to 24 hours. It is callable by anon by design; keep that only if public EFT checkout remains a supported path.
- `confirm_store_eft_payment` is SECURITY DEFINER and derives `auth.uid()`; checks store owner/manager membership, binds order to supplied store, locks the order and transaction, checks unpaid EFT state and exact amount, commits stock reservation, marks paid, and writes an audit event. This is an authenticated merchant action.
- `confirm_manual_eft_payment` is a SQL wrapper over `private.confirm_manual_eft_payment_impl`; the wrapper uses a fixed search_path. The implementation was not inspected in this pass and remains a required follow-up.

**Important gap:** the inspected current checkout client starts PayFast directly after order placement and contains no EFT selection/recording path. This supports the view being unused by the currently inspected checkout implementation, but does not prove there is no other deployed consumer or legacy client.

## 3. PayFast database confirmation functions — positive controls and remaining tests

Inspected migrations:

- `20261130210000_payfast_transaction_confirmation.sql`
- `20261130220000_payfast_failed_notifications.sql`

`confirm_payfast_payment`:
- Locks the PayFast transaction row with `FOR UPDATE`.
- Locks the associated order using both order ID and store ID.
- Returns idempotently if transaction already succeeded.
- Requires pending transaction and unpaid order.
- Compares transaction amount and order grand total to the validated amount.
- Marks transaction succeeded and order paid.
- Is not executable by anon/authenticated; granted to service_role.

`fail_payfast_payment`:
- Locks the PayFast transaction row.
- Does not downgrade a succeeded transaction.
- Treats an already-failed transaction idempotently.
- Locks associated order by order and store ID before marking unpaid order payment status failed.
- Is not executable by anon/authenticated; granted to service_role.

**Remaining acceptance tests:** duplicate and concurrent ITNs; mismatched transaction reference/provider/store/order; amount mismatch; failed notification arriving after success; positive notification arriving after failure; unique provider transaction reference collision; ensure order status and stock reservation transitions remain consistent. These function definitions do not substitute for an end-to-end sandbox payment test.

## 4. Decision / release gate

- Do not change live grants, view definition, EFT RPCs or checkout code in this audit.
- Do not disable EFT globally.
- First establish the intended public EFT disclosure policy and reconcile live migration history.
- Build the scoped EFT interface and tests on an isolated branch/database.
- Only after tests and owner approval may a forward migration be considered.
- PayFast source validation remains separate: verify trusted proxy handling for `x-real-ip`, sandbox isolation, duplicate ITN and RPC concurrency in an end-to-end test.

## 5. Evidence limits

This pass did not execute anonymous HTTP/API requests, browser journeys, a live EFT order, a live PayFast transaction, or any write operation. The database evidence is a read-only catalog/privilege/function-definition inspection; source evidence is from the named repository branch. Runtime reachability and any deployment-specific consumers still require testing.


## 6. Additional live EFT confirmation-path finding

Read-only inspection of the private implementation behind `confirm_manual_eft_payment(uuid)` found:

- It derives the actor from `auth.uid()` and checks store ownership or owner/admin/manager membership.
- It requires the store's `storefront_appearance.eft_enabled` value to be true **and** a legacy account number at `settings.payment.eft.account_number`.
- It requires a submitted proof-of-payment row, locks the order and proof rows, approves the proof, creates a succeeded manual transaction, commits reserved stock and marks the order paid.
- It uses SECURITY DEFINER with fixed `search_path = public, private, pg_temp`; the public wrapper is executable by authenticated/service_role, not anon.

The separate `confirm_store_eft_payment(uuid,uuid)` path checks a different EFT configuration condition: it requires an enabled row in `public.store_eft_settings`, verifies the owner/manager, locks the order and pending manual EFT transaction, checks amount equality, commits stock and marks the order paid.

**New finding:** the live database contains two merchant EFT confirmation paths with different configuration sources and proof requirements. One depends on legacy JSON settings plus proof-of-payment; the other depends on `store_eft_settings` plus a pending manual transaction. This is a configuration/flow divergence risk. Do not consolidate or remove either path until deployed consumers, existing orders, proof records and intended customer journey are mapped.

**Required follow-up:** inspect RLS/grants for `store_eft_settings`, `eft_payment_proofs` and `payment_transactions`; identify all callers of both confirmation RPCs; choose one canonical EFT order/payment lifecycle; create compatibility and data-preservation tests for existing orders/proofs before proposing a migration.


## 7. Underlying EFT table access and RLS evidence

Live read-only catalog checks confirmed RLS is enabled on `store_eft_settings`, `eft_payment_proofs` and `payment_transactions`; FORCE ROW LEVEL SECURITY is not enabled on these tables.

- `store_eft_settings`: anon has no direct SELECT/INSERT; authenticated has SELECT and INSERT privileges, constrained by policies for store managers (read policy uses `private.is_store_manager(store_id)`; insert policy uses the same manager check). Authenticated UPDATE is policy-scoped to store managers.
- `eft_payment_proofs`: anon and authenticated have no direct SELECT/INSERT table privileges in the inspected grants.
- `payment_transactions`: anon has no direct SELECT/INSERT; authenticated has SELECT privilege with a policy scoped to `private.is_store_member(store_id)`; no authenticated INSERT privilege was observed.
- The earlier public view is a distinct bypass surface: its SELECT is effective for anon/authenticated/service_role even though the underlying EFT settings table itself is not directly readable by anon.

**Disposition:** underlying RLS is a positive control, but it does not neutralise the public SECURITY DEFINER view. Preserve the manager-scoped policies; test the view independently and replace its public surface with a scoped interface before removing the existing view.
