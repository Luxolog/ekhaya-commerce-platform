# M1 Evidence Addendum — Hub Database Reconciliation and Cross-App Ownership
**Date:** 16 December 2026  
**Branch:** `architecture/ekhaya-businesses-m1-contracts-20261216`  
**Status:** Evidence addendum; M1 remains NOT accepted. Read-only inspection only.

## 1. Scope and evidence sources
This addendum records direct provider and repository observations made during the coordinated Hub/Control-Plane/POS inspection. It supplements, and does not replace, the existing M0 evidence register, M1 detailed contracts, integration contracts, remediation plan or execution backlog.

Repositories inspected:
- `Luxolog/Ekhaya-ecommerce-`
- `Luxolog/ekhaya-commerce-platform`
- `Luxolog/Ekhaya-POS`

Provider projects inspected:
- Hub Supabase: `rlylfwvxxdxzmicxjbiy` (`ekhaya-ecommerce`, account link **Primary**)
- Existing control-plane/Price Checker Supabase: `itxxnhcjjiynrmivexcb` (`ekhaya-commerce-platform`, account link **Primary**)
- Additional Supabase project: `bbhuplohlpxhyqvoiwel` (`ekhaya-commerce-platform`, account link **Ekhaya Central Platform**)
- POS Neon: `patient-fire-76916232` (`ekhaya-pos`)

No production database writes, migrations, data sync, account linking, branch merges, or deployments were performed.

## 2. Hub live-versus-branch findings

### 2.1 Live Hub database
The live Hub project `rlylfwvxxdxzmicxjbiy` is active and reports PostgreSQL 17.12. Its inspected `public` and `private` application schemas contain 53 tables. The live schema includes:
- Merchant/store: `profiles`, `stores`, `store_members`, `store_domains`, `store_subscriptions`, `store_usage_monthly`.
- Commerce: `products`, `product_images`, `collections`, `collection_products`, `customers`, `orders`, `order_items`, `payment_provider_connections`, `payment_transactions`.
- Fulfilment/payment: `order_stock_reservations`, `order_fulfillment_events`, `store_eft_settings`, `eft_payment_proofs`, `eft_proof_tokens`, `invoices`, `order_status_history`.
- Service bookings: `service_booking_hours`, `service_booking_blackouts`, `service_bookings`.
- Platform/owner operations and analytics: `owner_portal_activity_events`, `website_analytics_events`, `analytics_properties`, `platform_billing_transactions`, `platform_subscription_payments`, audit and notification tables.
- Demo account/token tables in the `private` schema.

The live project reports three Auth users, four stores, fourteen products and non-zero owner activity and website analytics records. These are live records and must be preserved.

### 2.2 Hub repository migration divergence
The Hub `main` branch contains a later migration sequence than `architecture/ekhaya-central-platform`.

- `main` includes the November 26 initial commerce schema and later migrations through December 15, including checkout/payment hardening, platform billing, owner reporting, analytics, multi-industry websites, fulfilment/payment choices, plan limits, stock reservations, service bookings and travel-aware booking changes.
- `architecture/ekhaya-central-platform` contains the initial commerce foundation and a shorter migration set that includes the November 30 invoicing/order-event work but does not include the later December 1–15 sequence observed on `main`.
- The live Hub schema contains later objects such as `order_stock_reservations`, `service_booking_hours`, `service_booking_blackouts`, `service_bookings`, `owner_portal_activity_events`, `website_analytics_events` and demo/owner tables.

**Decision:** Treat the live `rlylfwvxxdxzmicxjbiy` schema and the migration history that demonstrably produced it as Hub's operational baseline. Do not promote the older `architecture/ekhaya-central-platform` migration folder as a complete current schema. Reconcile the older branch by forward-porting/reconciling migration history in Git only after a file-by-file SQL dependency and duplicate-object review; do not replay its initial schema over the live database.

### 2.3 What remains unproven
The tool inspection did not establish a complete live-versus-branch column-by-column SQL diff, the exact deployed RPC definitions and overloads, all triggers, all storage policies, or a full per-object RLS policy/grant matrix. The M1 acceptance gate therefore remains open. The migration history and current table inventory are evidence of divergence, not proof that every application dependency is reconciled.

## 3. Distinguish the similarly named Supabase projects
The connected accounts return two projects named `ekhaya-commerce-platform`:
- `itxxnhcjjiynrmivexcb` under **Primary**.
- `bbhuplohlpxhyqvoiwel` under **Ekhaya Central Platform**.

The existing M1 detailed contract records `itxxnhcjjiynrmivexcb` as the retained logical control-plane project (existing `owner_portal` schema) and Price Checker operational database, with logical separation between those domains. The new `bbhuplohlpxhyqvoiwel` project is not the Hub project and must not be silently substituted as the Central Platform authority. Its inspected public schema is strongly Hub-shaped (stores, products, orders, payment and booking objects), with one store and one profile reported. Its project provenance, intended role, data lineage and application connection configuration still require explicit confirmation.

**No migration, copy, merge or deletion is recommended for `bbhuplohlpxhyqvoiwel` in this milestone.** Preserve it unchanged pending provenance and consumer verification.

## 4. Security finding on the additional project
The Supabase table inspection for `bbhuplohlpxhyqvoiwel` returned a critical RLS-disabled advisory for four tables:
- `private.demo_store_admins`
- `private.demo_username_accounts`
- `private.demo_preview_tokens`
- `private.demo_login_rate_limits`

The advisory warns that these tables may be accessible to API roles. The project uses a schema named `private`, so actual Data API exposure and grants must be verified before asserting public reachability. This is a **critical security verification item**, not authorisation to alter the project. Do not simply enable RLS without reviewing intended server-side consumers and designing least-privilege policies. Verify schema exposure, USAGE/table/function grants, policies and application call paths; then prepare a scoped remediation for owner approval.

The live Hub project's inspected application tables report RLS enabled, but this inventory alone does not prove the correctness of each policy or privileged function.

## 5. POS evidence and product-scope conflict
Neon project `patient-fire-76916232` has one branch, `main` (`br-gentle-bar-bhcb7974`), PostgreSQL 17. Its database tree includes:
- `businesses`, `business_memberships`
- `products`, `sales`, `sale_items`
- `inventory_movements`, `invoice_counters`
- `subscriptions`, `subscription_events`, `webhook_events`
- Neon Auth tables and `ekhaya_schema_migrations`.

This confirms Neon remains the POS operational database and the schema foundation is present. It does not establish that every POS workflow is production-ready.

**Important scope conflict:** the current POS `README.md` and `docs/PRODUCT_SPEC.md` describe one user per business, no staff/multi-user roles and explicitly exclude multi-location support. The M1 integration prompt asks for multiple branches. Do not implement multi-branch inventory as if it were already an accepted POS capability. Record multi-branch support as a product-scope decision required before the relevant POS schema/API work. Until then, the integration contract must support the current single-business/single-location boundary or remain future-compatible without inventing branch tables.

The Hub live `products` table has a store-level `inventory_quantity`; the inspected Hub inventory model does not demonstrate a location/branch stock ledger. POS has `inventory_movements` and business-scoped products. Therefore a shared quantity must not be synchronised bidirectionally or decremented in both systems.

## 6. Authoritative ownership decision

| Domain / record | Authoritative owner | Cross-app representation |
|---|---|---|
| Canonical business, workspace, membership, app access/entitlement, central audit and application mappings | Central control plane (`owner_portal` on `itxxnhcjjiynrmivexcb`, subject to existing M1 isolation gates) | Central IDs and verified mapping references only |
| Hub merchant/store, website, theme, domain, product catalogue, online customer, cart/checkout, online order, Hub payment, invoice, booking and Hub store inventory | Hub Supabase `rlylfwvxxdxzmicxjbiy` | Native Hub IDs plus `business_id`/`workspace_id` mapping when verified |
| POS business, POS product copy, physical sale, sale items, offline payment capture, receipt/invoice counter, cash/shift operations where implemented, stock movement and adjustment | POS Neon `patient-fire-76916232` | Native POS IDs plus central business/workspace mapping when verified |
| Marketplace searches, comparisons, cache, provider usage and credit ledger | Price Checker operational domain in `itxxnhcjjiynrmivexcb` | Central entitlement check through approved contract; no duplicate search/credit ledger centrally |
| Unverified/duplicate Hub-shaped project | No assigned operational authority | Preserve; no writes or sync until provenance is resolved |

The central control plane must not store duplicate Hub orders or POS sales. It may store audit/integration metadata and reporting projections with source application, native record ID, event ID and source timestamp.

## 7. Hub–POS integration contract — agreed design boundary, not implemented
1. **Product publication:** Hub remains catalogue owner for Hub-created products. POS creates/maintains its own native product record only after an explicit merchant action. Persist a mapping keyed by application and native IDs (Hub store/product ↔ POS business/product); use SKU/barcode as matching attributes, never as the sole identity key. Conflicting edits require a declared field owner; no blind last-write-wins.
2. **POS stock movement:** POS owns physical stock movements. Emit a signed/authenticated event with immutable event ID, POS business/product IDs, quantity delta, movement type, occurred-at and idempotency key. Hub applies a projection only if the merchant has configured POS stock as the availability source for that channel. Do not subtract the same POS sale again from a POS-derived quantity.
3. **Hub online order:** Hub owns the online order and Hub payment lifecycle. A POS fulfilment/task reference may be created if the merchant enables it, but it is not a POS sale and must not consume the POS paid-sale allowance or create a duplicate POS revenue transaction.
4. **Consolidated reporting:** report Hub online orders and POS sales as separate source streams. A reporting projection is keyed by (source_application, native_record_id); retain source IDs and event IDs. Do not sum payment attempts or duplicate webhook deliveries as sales.
5. **Inventory:** keep separate channel/location balances until a merchant explicitly configures a shared-availability policy. Define reservations, safety stock, stale-event handling and reconciliation before enabling shared availability. Current POS product spec excludes multi-location; multi-branch support is a product decision.
6. **Failure and replay:** transactional outbox in source DB, durable consumer inbox/deduplication in destination, unique event ID/idempotency key, bounded exponential retry, dead-letter state, replay tooling and periodic source-to-projection reconciliation. A failed projection must not roll back a completed source sale or order.
7. **Security:** server-to-server credentials only; signed webhooks or mutually authenticated requests; verify business/workspace mapping server-side; reject client-supplied tenant IDs; least privilege; redact customer/payment secrets; audit actor, event and correlation IDs.

No Hub–POS synchronisation endpoint, event consumer, cross-database mapping table or live stock sync was verified as operational in this inspection. This section is a target contract only.

## 8. Identity and mapping rules
Use central `business_id` and `workspace_id` as cross-app references, while preserving native Hub store IDs, POS business IDs, native user IDs and native product IDs. Keep application key and native ID type in every mapping. Do not merge accounts by email. Link a native identity only after authenticated proof of control of both identities or an approved one-time linking challenge, with audit. Central membership/entitlement checks must not replace native application authorization.

## 9. Outstanding M1 evidence and decisions
- Establish the authoritative provenance and intended role of `bbhuplohlpxhyqvoiwel`; inspect all consumers/config references before any retirement or data disposition.
- Complete a full migration-file diff for Hub `main` versus `architecture/ekhaya-central-platform`, including object-level duplicate/conflict and ordering analysis.
- Compare live Hub migration ledger to both branch migration sets and identify missing/extra versions with exact SQL hashes.
- Inspect live RPC/function definitions, overloads, triggers, views, grants, RLS policies and storage policies against actual application consumers.
- Inspect POS migration files and table columns/constraints against the live Neon schema; verify transaction, idempotency and inventory invariants in isolated tests.
- Resolve POS single-location versus requested multi-branch scope.
- Complete central `owner_portal` backup/restore, schema exposure, grants, account-link cardinality and isolated tenant/RLS tests as required by existing M1 gates.
- Define product field ownership and whether inventory is Hub-owned, POS-owned or separately balanced by channel/location for each merchant configuration.
- Keep M1 acceptance blocked until the above evidence is complete and contracts are accepted.

## 10. Change-control record
This addendum is documentation only. No database changes, data backfills, account merges, sync jobs, schema migrations, PR merges, deployments, paid upgrades or secret changes were performed. M2 implementation remains blocked pending M1 acceptance and explicit owner approval for any operational change.
