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


## 11. Second-pass repository and live migration evidence

### 11.1 Git branch relationship
GitHub compare for `main` versus `architecture/ekhaya-central-platform` reports:
- Status: `diverged`.
- Architecture branch is 31 commits ahead of `main`.
- Architecture branch is 189 commits behind `main`.
- Merge base: `f7f06ae18559e96d6ddd67f301bd02041f15d9fc`.

This is a substantial branch divergence, not a simple linear feature branch. Do not merge either direction or rebase/reset either branch as part of this audit.

### 11.2 Exact migration-directory comparison
The inspected migration directories contain:
- `main`: 33 SQL migration files.
- `architecture/ekhaya-central-platform`: 14 SQL migration files.
- 10 files have identical names and identical blob SHAs.
- 23 files exist only on `main`.
- 4 files exist only on the architecture branch.
- No same-named migration files with different blob content were found.

Files only on `main`:
- `20261130110000_storefront_orders_and_notification_queue.sql`
- `20261130113000_capture_storefront_delivery_address.sql`
- `20261130114000_remove_legacy_order_rpc_overload.sql`
- `20261130150000_add_order_fulfillment_tracking.sql`
- `20261130151000_preserve_tracking_on_status_update.sql`
- `20261130160000_domain_status_constraints.sql`
- `20261130180000_store_smtp_settings_secure_vault.sql`
- `20261130183000_store_smtp_settings_secure_rpc_access.sql`
- `20261130200000_payment_credentials_vault.sql`
- `20261130210000_payfast_transaction_confirmation.sql`
- `20261130220000_payfast_failed_notifications.sql`
- `20261130230000_resolve_verified_store_domains.sql`
- `20261201072654_restrict_merchant_credential_vault_rpcs.sql`
- `20261201072914_retire_legacy_storefront_order_rpc.sql`
- `20261213080000_demo_store_management.sql`
- `20261213090000_elevate_prospect_conversion_intake.sql`
- `20261213100000_elevate_prospect_secure_provisioning.sql`
- `20261213103000_demo_username_claim_preview.sql`
- `20261213110000_harden_demo_manager_permissions.sql`
- `20261213120000_demo_username_login_rate_limit.sql`
- `20261213130000_revoke_demo_preview_tokens.sql`
- `20261213140000_unified_analytics_properties.sql`
- `20261213150000_owner_portal_revenue_summary.sql`

Files only on `architecture/ekhaya-central-platform`:
- `20261130053000_secure_storefront_order_confirmation.sql`
- `20261130070000_add_invoicing_and_order_events.sql`
- `20261130071000_queue_order_emails_and_issue_invoices.sql`
- `20261130072000_harden_order_event_trigger.sql`

The four architecture-only files are not automatically obsolete: compare their SQL effects with the later `main` migrations and live function/trigger definitions before deciding whether their behavior was superseded, reimplemented or lost.

### 11.3 Live migration ledger mismatch
A read-only query of Hub's `supabase_migrations.schema_migrations` reports **124 applied migration records**, from `20261126192423` through `20261216000000`. The latest recorded migration is `preserve_service_booking_customer_address` (version `20261216000000`). The repository `main` migration directory contains only 33 files at the inspected ref.

This is a major reconciliation gap. The live ledger includes later booking, Premium Touch seed/configuration and other migrations not present in the inspected 33-file directory listing. Some historical migrations may have been applied from a different source, a different repo state, or another migration path; that provenance has not yet been established.

**Do not run Supabase db push, migration repair, reset, replay or schema diff apply.** First recover the complete 124-file migration source history and compare each version/name/content hash against the live ledger and repository refs. A ledger row is not a substitute for its SQL source.

## 12. Central control-plane data readiness

The existing `owner_portal` schema on `itxxnhcjjiynrmivexcb` contains 12 tables and all 12 report RLS enabled. The inspected row counts show:
- `portal_profiles`: 1 row.
- `portal_audit_events`: 1 row.
- `portal_integrations`: 2 rows.
- `business_products`: 5 rows.
- `portal_account_links`: 0 rows.
- `businesses`: 0 rows.
- `business_workspaces`: 0 rows.
- `workspace_members`: 0 rows.
- `workspace_modules`: 0 rows.
- `application_mappings`: 0 rows.

This means the central catalogue and control-plane scaffolding exist, but no central business/workspace/membership/application mapping records were present in the inspected snapshot. Cross-application identity linkage and workspace authorization are therefore **not evidenced as operational** for Hub or POS. Do not infer that Hub merchant accounts are centrally linked, and do not auto-link by matching email.

The inspected `portal_integrations.product_key` and `portal_account_links.product_key` checks currently allow only `ekhaya_hub` and `price_checker`, despite `business_products` containing `ekhaya_pos` and `ekhaya_elevate`. The existing M1 contract correctly identifies this as a compatibility gap to address only after M1 acceptance and approved migration planning.

## 13. Additional Central/Price Checker RLS finding
The live project `itxxnhcjjiynrmivexcb` reports RLS disabled on:
- `private.payment_webhook_events`
- `private.billing_notification_queue`
- `private.partner_support_search_usage`

Catalog inspection confirms `relrowsecurity=false` for all three. The Supabase table-inspection advisory classifies this as critical and warns of exposure through API roles. The `private` schema name alone does not prove that the schema is excluded from the Data API; schema exposure and grants still need direct verification.

The owner_portal tables all report RLS enabled, but `force_rls=false`; policy definitions, schema exposure, grants and server-side access paths remain separate acceptance checks. Do not enable RLS on the three private tables without first inspecting their legitimate service-role consumers and designing policies or a server-only access boundary. No policy changes were made.

## 14. Updated M1 blockers
1. Recover and reconcile the source SQL for all 124 applied Hub migration-ledger entries; explain why only 33 migration files exist on `main`.
2. Produce a complete object-level comparison of live Hub tables, columns, constraints, indexes, views, functions/RPCs, triggers, policies, grants and storage configuration against the recovered canonical source.
3. Resolve the 31-ahead/189-behind branch divergence without merging, rebasing or rewriting either branch until a reviewed integration strategy exists.
4. Determine the fate of the four architecture-only migrations by SQL effect comparison, not filename inference.
5. Verify the three RLS-disabled private tables in the Central/Price Checker project and the three RLS-disabled private tables in Hub (`demo_login_rate_limits`, `demo_preview_tokens`, `demo_username_accounts`). The `private.demo_store_admins` table was reported RLS enabled in the direct catalog query, differing from an earlier tool advisory; use the direct catalog result as the current observation and investigate the advisory discrepancy.
6. Populate no central business/workspace mappings until an approved, authenticated linking/provisioning flow and duplicate-account safeguards are implemented and tested.
7. Resolve the POS single-location scope before any multi-branch integration design is promoted to implementation.

M1 remains NOT accepted. This second-pass update is read-only evidence and design documentation only.


## 15. Corrected migration-ledger name reconciliation
A second pass compared the 124 live ledger rows to migration filenames by the migration **name suffix**, rather than requiring the repository filename timestamp to equal the live ledger version. This is the correct comparison because some repository migration filenames use timestamps that differ from the applied ledger version.

Results across the union of the two inspected repository branches:
- Live migration ledger rows: 124.
- Distinct migration names found in either inspected branch by exact suffix: 32.
- Live ledger names with no exact matching migration filename in either inspected branch: 92.
- Duplicate migration names in the live ledger: none.

This does not prove that the 92 missing migrations are absent from every branch, PR, archived source, or external migration bundle. It proves only that their exact migration names are not present in the two inspected migration directories. The 33-file `main` directory and 14-file architecture directory are insufficient on their own to reconstruct the full live migration history.

The complete 92-name unmatched set is recoverable from the live ledger query and must be retained in the reconciliation workpaper. The key consequence is unchanged: **do not repair, replay, reset or push migrations until the original SQL source for each applied migration has been recovered or its effect has been independently reconstructed and verified.**

Also, the earlier migration-directory comparison remains valid as a filename/blob comparison (10 identical files, 23 main-only, 4 architecture-only). That comparison is separate from the ledger-name comparison and must not be conflated with it.


## 16. Second-pass security catalog evidence

### 16.1 Hub catalog summary
Read-only PostgreSQL catalog queries on the live Hub project returned:
- 51 RLS policies across `public` and `private`.
- 92 SECURITY DEFINER functions across those schemas.
- 8 ordinary views and no materialized views.
- Three private tables with RLS disabled: `demo_login_rate_limits`, `demo_preview_tokens`, `demo_username_accounts`.
- `private.demo_store_admins` reports RLS enabled in the direct `pg_class.relrowsecurity` query, contrary to the earlier table-list advisory. The direct catalog result is the latest observation; reconcile the discrepancy and inspect its policy/grant state.

These aggregate counts do not prove policy correctness or SECURITY DEFINER safety. The 92 functions require per-function review of search_path pinning, caller/actor derivation, EXECUTE grants, ownership and privilege escalation paths. The eight views require invoker/definer and grant review. No function or policy was changed.

### 16.2 Central control-plane catalog summary
On `itxxnhcjjiynrmivexcb`:
- The `owner_portal` schema has 4 RLS policies and 4 SECURITY DEFINER functions.
- All 12 `owner_portal` tables have RLS enabled, but `force_rls=false`.
- The four observed policies deny browser-role access to `portal_account_links`, `portal_audit_events` and `portal_integrations`; `portal_profiles` permits an authenticated user to read only their own profile.
- No policies were returned for `businesses`, `business_workspaces`, `workspace_members`, `workspace_modules` or `application_mappings`. This is consistent with a server-mediated control-plane design, but it makes it essential to verify that all access occurs through trusted server functions with correct actor checks and narrow grants.
- The same project has three private tables with RLS disabled as listed in Section 13.

The four SECURITY DEFINER functions must be reviewed individually for safe `search_path`, minimal EXECUTE grants, verified actor derivation and controlled mutation scope. Existing M1 notes identify service_role-only grants and active owner-profile checks for the inspected functions, but those must be revalidated against current definitions and ACLs before acceptance.

### 16.3 Security acceptance rule
Do not interpret “RLS enabled” as sufficient security evidence. M1 must retain a per-table policy/grant matrix, a per-function SECURITY DEFINER/EXECUTE/search_path review, and a per-view security-invoker/definer review for Hub and Central. For private-schema tables with RLS disabled, first verify whether the schema is exposed and what grants exist; then prepare least-privilege remediation with service-side compatibility tests. No production security remediation was applied during this audit.


## 17. Third-pass Hub function, view, trigger and private-table ACL evidence

Read-only catalog inspection was extended to function configuration, API-role EXECUTE privileges, view options and selected private-table grants.

### 17.1 SECURITY DEFINER function configuration

For application functions in Hub public and private schemas:
- 92 SECURITY DEFINER functions were returned.
- All 92 have an explicit function-level search_path setting; none in these two schemas were found without a pinned path.
- 21 are executable by anon and 41 by authenticated (counts overlap).
- EXECUTE privilege is not itself proof of exposure: schema USAGE, PostgREST exposure, argument validation and function-body authorization must also be evaluated. Internal trigger functions with API-role EXECUTE rights may have unnecessary privileges and should be assessed for revocation.
- Functions using named paths such as public/private or pg_catalog/public/private require object-shadowing and schema-creation privilege review. A pinned path is necessary but not sufficient for SECURITY DEFINER safety.

Classify every executable SECURITY DEFINER function by intended caller (public storefront, authenticated merchant, service-role worker, trigger-only, owner/admin), verify actor identity from trusted context rather than caller-supplied IDs, and compare EXECUTE grants to that classification. No grants were changed.

### 17.2 Hub views

The live Hub has eight ordinary views in public/private:
- Seven have security_invoker=true.
- public.storefront_eft_settings has no explicit security_invoker=true option and requires definer-context review.
- All seven security-invoker views are SELECT-granted to anon and authenticated, except owner_portal_store_product_counts, which has neither role's SELECT privilege.
- storefront_eft_settings is SELECT-granted to both anon and authenticated. Its definition returns bank name, account name, account number, branch code, account type and payment instructions for enabled EFT settings belonging to published stores.

This may be intentional for a public storefront's EFT instructions, but it exposes bank-account details by design. Confirm every field is intended for public display, merchants are clearly warned, and the view's definer context cannot bypass an unintended row boundary. Do not remove or alter the view until the storefront EFT requirement is confirmed. This is an explicit M1 security/privacy acceptance item.

### 17.3 Hub triggers

The live Hub catalog returned 45 non-internal triggers across public/private. Selected critical workflow triggers include order payment/fulfilment event enqueue and notification queueing; order stock reservation and revenue-gate enforcement; PayFast transaction/order-state guard; product plan/image limit enforcement; store owner/status guard and account store-limit enforcement; and store-domain entitlement and analytics-property synchronization.

The catalog confirms trigger presence, not end-to-end correctness. M1 still requires trigger-to-function source review and isolated regression tests for duplicate delivery, transaction rollback, status transitions, stock reservation/release, payment callbacks and tenant boundary enforcement.

### 17.4 Hub private-table RLS and grants

The direct catalog query reports RLS disabled on private.demo_login_rate_limits, private.demo_preview_tokens and private.demo_username_accounts; RLS enabled on private.demo_store_admins and private.storefront_enquiry_rate_limits. The three RLS-disabled demo tables have no direct SELECT or INSERT grants for anon or authenticated in the inspected ACL check. private.demo_store_admins also has no direct SELECT/INSERT grants for those roles.

Therefore RLS-disabled does not currently establish direct browser-role table access. However, schema USAGE for private is granted to both API roles in the inspected database. Review exposed schema configuration, all table privileges (including UPDATE/DELETE/REFERENCES/TRIGGER), function EXECUTE rights and trusted server-side paths before closing this finding. Keep the RLS-disabled tables flagged until that full privilege review is complete.

### 17.5 Central private-table grants

For the three RLS-disabled Central/Price Checker tables (private.payment_webhook_events, private.billing_notification_queue, private.partner_support_search_usage), direct SELECT and INSERT grants to anon and authenticated were false. This reduces evidence of direct browser-role access but does not close the issue: inspect all privileges, schema exposure, SECURITY DEFINER call paths and service-role access before accepting the design.

### 17.6 Updated security acceptance status

The third pass narrows the RLS concern: the inspected private tables do not have direct browser-role SELECT/INSERT grants, while both projects grant API-role USAGE on the private schema. The remaining review must include complete ACLs and function/view-mediated access; do not state that these tables are publicly readable based solely on RLS being disabled.

M1 remains NOT accepted. No live policy, grant, function, view, trigger or table was changed.


## 18. Fourth-pass ACL and migration-history discovery

### 18.1 Schema and relation ACL interpretation
A follow-up check confirmed that Hub grants schema USAGE on public and private to both anon and authenticated, while neither role has schema CREATE. For the five inspected private relations, the explicit relation ACL query returned no entries for anon, authenticated or PUBLIC. Combined with the earlier has_table_privilege checks, the three RLS-disabled demo tables do not currently have direct browser-role SELECT/INSERT access. The full review remains open because other privileges, default privileges, API schema exposure, SECURITY DEFINER functions and indirect access paths still need to be examined.

The explicit ACL query reads stored relation ACL entries; an empty ACL is not proof that the object has no effective privileges in every context. Effective privilege checks are the stronger evidence for the roles tested. Do not infer service-role or owner access from these browser-role checks.

### 18.2 Central SECURITY DEFINER review
The four SECURITY DEFINER functions in owner_portal all have an explicit pinned search_path. None is directly executable by anon or authenticated according to has_function_privilege. This is consistent with a server-mediated control-plane mutation boundary. The function bodies still need to be reviewed for actor derivation, request idempotency, workspace membership checks, and privilege scope; their non-exposure to browser roles is not a substitute for those checks.

### 18.3 Migration-source history search
A GitHub commit-history search in Luxolog/Ekhaya-ecommerce- found migration-related commits, including explicit commits adding, renaming or removing initial migration files. This is useful provenance evidence: at least some apparent gaps may be explained by migration filename alignment, deletion/replacement or historical repository states. The search returned only a small subset of relevant history and does not recover the 92 unmatched SQL sources. No commit was cherry-picked, no branch was changed, and no migration was replayed.

The next recovery pass must inspect the actual commit patches and historical file paths for migration add/rename/delete commits, then map each recovered SQL file to the live ledger by migration name and content hash. A commit message alone is not sufficient evidence of SQL content or applied effect.

### 18.4 Current acceptance position
The security review is narrower than the initial RLS advisory suggested: direct browser-role SELECT/INSERT access to the checked private tables was not observed, and Central owner_portal functions are not browser-executable. The public EFT view remains a privacy review item; Hub has 21 anon-executable and 41 authenticated-executable SECURITY DEFINER functions requiring classification; Central and Hub still need complete grants, view and function-body review. M1 remains NOT accepted.


## 19. Historical migration rename evidence recovered from Git commit diffs

The migration-history search was followed by direct inspection of six historical commit diffs in Luxolog/Ekhaya-ecommerce-. This confirms that at least two migration files were deliberately removed under their original timestamp and re-added under corrected timestamps, with the SQL body preserved in the commit diffs:

| Original removed path | Corrected added path | Evidence |
|---|---|---|
| supabase/migrations/20261126180000_harden_store_creation_and_billing.sql | supabase/migrations/20261126192444_harden_store_creation_and_billing.sql | Removal commit 2490c75a209050ca7ea821fffe8a44b2425ab76a; corrected add commit 894a106b42e5bf1d7f75aee9a542153031ad73bf |
| supabase/migrations/20261126183000_store_asset_storage_bucket.sql | supabase/migrations/20261126192655_store_asset_storage_bucket.sql | Removal commit 0cd981de4f776f96d4717daa6437b5579eefdf99; corrected add commit 6b6d4ecd05323a3a9ad8c911e7f316266a9f8411 |

A third migration was similarly removed and re-added under a corrected timestamp:

| Original removed path | Corrected added path | Evidence |
|---|---|---|
| supabase/migrations/20261126190000_harden_private_security_functions.sql | supabase/migrations/20261126192742_harden_private_security_functions.sql | Removal commit 05692e64a3c65d4433fc8a1fa99c410d122ea03a; corrected add commit 93213c8d3b429817ff64a37fbbad932e0c04f1f7 |

The inspected diffs show that the SQL bodies were carried forward under corrected filenames. This demonstrates why historical Git evidence must be considered when reconstructing provenance and why timestamps alone are not reliable identifiers. These three corrected migration files are present in the repository history and must not be counted as three independently applied schema changes merely because the earlier paths were deleted and corrected paths added. The live ledger's version/name mapping still needs direct matching for each row; this evidence does not resolve the remaining unmatched migration names.

The security migration's SQL moves membership/auth helper functions into private, restricts schema/function privileges, and revises store-creation policy/function permissions. The storage migration creates the store-assets bucket and its public-read plus manager-write/update/delete policies. The hardened store creation migration changes store visibility and creation enforcement, and revokes direct authenticated writes to subscription/payment transaction tables. These are historical source contents, not a recommendation to replay them against the live database.

No SQL was applied, no migration ledger row was repaired, and no repository branch was rewritten.



## 20. Fifth-pass migration history: version collisions, removed duplicate and theme alignment

Further direct inspection of migration-related commit diffs in `Luxolog/Ekhaya-ecommerce-` recovered additional historical path changes:

### 20.1 Demo username/preview migration version collision
- Original path removed: `supabase/migrations/20261213100000_demo_username_claim_preview.sql`
- Corrected path added: `supabase/migrations/20261213103000_demo_username_claim_preview.sql`
- Removal commit: `8824e70e9fcaa8d0539c36069c493a3fd944970d`
- Corrected add commit: `3a708d4d2631a61ef49ccf06ea71179288370222`
- The removal patch contains the 199-line migration body; the corrected add patch reintroduces that body under the new version. It creates private demo username-account and preview-token records and the associated username resolution/claim and preview functionality. This is a filename/version collision correction, not evidence of two distinct applied schema changes.
- The live Hub ledger records `20261213120901_demo_username_claim_preview`. The corrected repository filename timestamp (20261213103000) does not equal the live ledger version. The name suffix matches; the precise reason for the later live version still requires migration provenance inspection.

### 20.2 Removed duplicate free-merchant onboarding migration
- Removed path: `supabase/migrations/20261130170000_free_merchant_onboarding.sql`
- Removal commit: `9b6405860534dfc8cc624c5e519c8d1e149c06a2`
- The removal patch contains SQL that seeded/updated the Free plan and created/updated `handle_new_user()` and free subscription onboarding behavior.
- The commit title states that the duplicate onboarding migration was removed while preserving live plan configuration. The live ledger contains later onboarding-related entries including `free_first_verified_store_onboarding` (20261209180447) and `add_free_plan_tier` (20261211094305), but this evidence alone does not prove which later migration fully superseded each statement in the removed file. Compare the complete SQL bodies and live definitions before classifying the removed file as redundant.

### 20.3 Storefront theme entitlement filename alignment
- Removed path: `supabase/migrations/20261126200000_add_storefront_theme_entitlements.sql`
- Removal commit: `d21b56a26d822a95f7ac9ef0c41a97f1b51cdd41`
- The removal patch contains the theme entitlement SQL (adding `theme_access` and `advanced_theme_customization` to plans and updating plan values).
- The live ledger records `20261126194134_add_storefront_theme_entitlements`. The repository main branch's migration inventory also includes the theme entitlement migration under a different timestamp. This is a clear example where matching the migration name suffix, rather than timestamp alone, is necessary.

### 20.4 Other source-history observations
- Commit `e744b22c065a037589210a83762962a1258b5d6d` updates `20261213110000_harden_demo_manager_permissions.sql` to drop an existing policy name before recreating it, making that policy change replay-safe.
- Commit `385804034c014be01a328c4bb46f053c3aab44ad` updates `20261213080000_demo_store_management.sql` to drop an existing policy before creating it, also making the policy change replay-safe.
- Commit `e09b9139aa64bfb058f2b85fca15506f2882ea0a` adds a payment-credentials vault migration file. The commit patch shown in this fetch is only a one-line comment, so it is not sufficient evidence of the complete vault implementation or its live effect.
- The initial schema migration is present in commit `215a2e757c828e8042f5c044420a450beb561d84` at `supabase/migrations/20261126192423_initial_ecommerce_platform_schema.sql`; the live ledger has the same version and name.

### 20.5 Impact on the unmatched-ledger count
These findings improve the history/provenance record but do not yet close the 92-name unmatched set from Section 15. Some commits explain timestamp changes or removed/replaced files; others confirm source files whose names already match. No complete enumeration of every historical path, SQL blob SHA, and live ledger row has yet been produced. Do not reduce the unmatched count until each row is mapped with exact evidence.

No database SQL was applied, no migration was repaired or replayed, and no branch was merged or rewritten. M1 remains NOT accepted.



## 21. Sixth-pass recovery: additional exact SQL sources and applied ledger matches

Further commit-diff inspection recovered additional migration SQL and matched the source names to rows in the live Hub migration ledger retrieved in this audit. These are source-history matches; the source files were not applied by this audit.

| Live ledger version/name | Repository source path | Evidence commit | Reconciliation note |
|---|---|---|---|
| `20261126192423_initial_ecommerce_platform_schema` | `supabase/migrations/20261126192423_initial_ecommerce_platform_schema.sql` | `215a2e757c828e8042f5c044420a450beb561d84` | Exact version and name match; initial 452-line schema source recovered. |
| `20261126193630_enforce_account_wide_product_quotas` | `supabase/migrations/20261126193630_enforce_account_wide_product_quotas.sql` | `9f5b721d02ac2e2c649af90531022d92e0df24cb` | Exact version/name match; trigger function enforces account-wide product/digital quotas. |
| `20261130103805_capture_storefront_shipping_address` | `supabase/migrations/20261130113000_capture_storefront_delivery_address.sql` | `f5c131c1a54b8d96f2a6928c3c3f38eb36785f66` | Name match; repository timestamp differs from live ledger version. SQL extends checkout with delivery-address capture and explicitly leaves delivery fee confirmation separate. |
| `20261130170000_free_merchant_onboarding` | `supabase/migrations/20261130170000_free_merchant_onboarding.sql` | `084d9183ec22167af67289ae6f0c2eeac41dffed` | Original SQL source recovered. Later removal commit is documented in Section 20.2; subsequent onboarding migrations and live definitions must be compared before deciding whether it is superseded. |
| `20261213120911_demo_username_login_rate_limit` | `supabase/migrations/20261213120000_demo_username_login_rate_limit.sql` | `2d7916f8768e3f3182f2cb4f5146f9dc710a1c8a` | Name match; filename timestamp differs. Source stores a keyed identity digest and applies a 10-minute/10-attempt window. Function ACL and caller validation still require live comparison. |
| `20261213120922_unified_analytics_properties` | `supabase/migrations/20261213140000_unified_analytics_properties.sql` | `22a37c923863a93ea19a2d8077be5e4042f93fc6` | Name match; filename timestamp differs. Source creates property registry and analytics event ingestion/synchronization. |
| `20261213125346_owner_portal_revenue_summary` | `supabase/migrations/20261213150000_owner_portal_revenue_summary.sql` | `b5eb5bca6de1695989e24fbcd1c3da22ad2105a1` | Name match; source defines service-role-only owner revenue summary, with CI acceptance SQL for paid/pending/failed and ZAR-only revenue. |

### 21.1 Important follow-up from the recovered sources
- The free onboarding migration was originally added and later removed. Its SQL seeds/updates the Free plan, creates `handle_new_user()`, and provisions Free subscriptions for existing users without active/trialing subscriptions. The later live ledger includes `free_first_verified_store_onboarding` and `add_free_plan_tier`; their source SQL and current live trigger/function definitions must be compared before asserting semantic equivalence.
- The storefront delivery-address migration source filename is timestamped `20261130113000`, while the live ledger version is `20261130103805`. This reinforces that a migration name match is not enough to prove the exact applied SQL blob. Recover the exact deployed file/blob from the commit that produced the ledger version, then compare SQL hashes.
- The demo username login rate-limit migration source filename is timestamped `20261213120000`, while the live ledger version is `20261213120911`. The source commit establishes the SQL body but not by itself the exact deployed blob/version correspondence.
- The analytics migration was subsequently amended by commit `f3753a7019bebc485ee85560bfa487a24f4c1c18` to revoke anon/authenticated execution of `is_elevate_prospect_domain_verified(uuid,text)` and grant execution to `service_role`. This is a security-relevant source revision that must be reconciled with the live function ACL.
- The owner revenue migration is explicitly tested in CI for repeat application and ZAR-only confirmed revenue. CI source evidence does not substitute for production behavior validation.

### 21.2 Recovery count and limitation
This pass recovers seven further SQL source files and exact or name-based live-ledger matches, in addition to the historical filename corrections in Sections 19–20. Do not mechanically subtract seven from the earlier 92 unmatched count: some of these names were already counted among the 32 found by suffix, and the delivery-address/rate-limit/analytics/revenue source filenames may already have been present in the branch directory inventory. The authoritative unresolved count must be recalculated from a complete per-row register containing live version, live name, source path, commit SHA, blob SHA, and exact SQL content hash.

The repository commit search is not exhaustive evidence of every historical commit or branch. A full 124-row register, including rows already matched, remains outstanding. No production database changes, migration repair/replay, merges or deployments were performed. M1 remains NOT accepted.



## 22. Seventh-pass live function-definition comparison

Read-only live catalog inspection on Hub project `rlylfwvxxdxzmicxjbiy` retrieved the deployed definitions and effective EXECUTE checks for five functions recovered from migration history.

### 22.1 Source-to-live findings

| Function | Live definition / ACL observation | Assessment |
|---|---|---|
| `consume_demo_login_attempt(text)` | SECURITY DEFINER, pinned empty search_path; not executable by anon/authenticated; executable by service_role. Live body includes stale-row cleanup (bounded to 100 rows) in addition to the 10-minute/10-attempt window observed in the recovered source patch. | Intended server-only boundary is evidenced. The cleanup addition indicates the deployed body may be a later revision than the first recovered patch; exact deployed SQL blob remains to be located. |
| `sync_hub_store_analytics_property(uuid)` | SECURITY DEFINER, search_path public/pg_temp; not executable by anon/authenticated; executable by service_role. Live body synchronizes one property per store and selects verified primary custom domain, otherwise the Hub storefront URL. | Server-only execution boundary is evidenced. Review trigger caller and trusted service-side call paths; no direct browser access. |
| `is_elevate_prospect_domain_verified(uuid,text)` | SECURITY DEFINER, search_path public/pg_temp; not executable by anon/authenticated; executable by service_role. | Live ACL agrees with the later source commit that revoked anon/authenticated and granted service_role. This closes the specific EXECUTE-grant discrepancy for this function. |
| `record_property_analytics_event(jsonb)` | SECURITY DEFINER, search_path public/pg_temp; executable by anon and authenticated as well as service_role. Live body requires explicit consent, validates UUIDs/property key, origin and store path, limits event types, applies per-property rate limiting and deduplicates by event_id. | This is a deliberate public event-ingestion RPC rather than an internal server-only function. Retain as a separate public-facing security review item; validate origin parsing, payload bounds, abuse controls and event privacy. |
| `owner_portal_revenue_summary()` | SECURITY DEFINER, search_path public/pg_temp; not executable by anon/authenticated; executable by service_role. Live body returns order counts and confirmed ZAR revenue only. | Live definition and ACL agree with recovered source and its service-role-only intent. |

### 22.2 Security interpretation
This live comparison narrows two important questions:
- The later service-role-only grant for `is_elevate_prospect_domain_verified` is present in the live ACL.
- The owner revenue summary is not directly browser-executable, while the analytics ingestion RPC is intentionally browser-callable and performs its own consent, property, origin, path, event-type and rate-limit checks.

The live demo login rate-limit function includes bounded cleanup not visible in the first retrieved patch excerpt, so the deployed body is not yet proven byte-for-byte identical to the recovered commit version. Continue historical commit/path recovery and hash comparison rather than assuming semantic similarity is exact provenance.

### 22.3 Remaining gap
This is a targeted five-function comparison, not the required full 92-function SECURITY DEFINER review. It does not close the overall Hub RPC, trigger, grants, view or migration reconciliation. No function, grant, table, trigger or policy was changed. M1 remains NOT accepted.



## 23. Eighth-pass live ledger refresh and early checkout source recovery

### 23.1 Live migration ledger refreshed

A fresh read-only query of `supabase_migrations.schema_migrations` on Hub project `rlylfwvxxdxzmicxjbiy` again returned **124 applied migration rows**, ordered from `20261126192423_initial_ecommerce_platform_schema` through `20261216000000_preserve_service_booking_customer_address`. The ledger includes the full December 15 service-booking sequence and the December 16 customer-address preservation migration. This refresh confirms the ledger count and current endpoint at the time of this pass; it does not itself map all 124 rows to source SQL blobs.

### 23.2 Early storefront order/notification SQL recovered

Direct inspection of commit `d2fdfdc26d18a6f263c174ceea42b4587cc6e625` recovered a 188-line migration patch titled **Add reproducible storefront order and notification migration**. Its SQL:
- creates a deduplication index for notification queue entries;
- defines a public `place_storefront_order` SECURITY DEFINER RPC callable by anon and authenticated;
- validates customer email, cart size, duplicate products, product ownership/publication and quantity;
- creates/updates the customer and creates an order with payment status `unpaid`;
- decrements tracked product inventory at order placement when backorders are not allowed;
- queues customer and merchant email notifications through an after-insert trigger.

The commit's recovered SQL explicitly states that payment is not collected by that function and new orders remain unpaid. This is historical source evidence, not a claim that this exact RPC remains deployed. Later live ledger entries include secure checkout/order-placement, payment state guards, stock reservations, fulfilment dispatch and payment confirmation migrations. The current deployed checkout flow must be assessed from the final live RPC definitions and trigger chain, not inferred from this early migration.

### 23.3 Delivery-address source and checkout fee boundary

Commit `f5c131c1a54b8d96f2a6928c3c3f38eb36785f66` recovers the later `place_storefront_order` overload that accepts a shipping-address JSON object and stores it on the order. The SQL validates required address fields but explicitly leaves shipping-fee calculation outside that migration; the comment says the merchant confirms delivery charges separately. The corresponding live ledger row is `20261130103805_capture_storefront_shipping_address`, while the repository source filename is timestamped `20261130113000`. The function body and exact applied SQL hash are not yet proven identical.

### 23.4 Theme entitlement source alignment

The live ledger row `20261126194134_add_storefront_theme_entitlements` has a matching current migration path `supabase/migrations/20261126194134_add_storefront_theme_entitlements.sql` on Hub `main`. The file blob SHA is `e8bc43ef307acbac45300879c6765a222a3e0078`; the same blob SHA is present on the older `architecture/ekhaya-central-platform` branch. A historical earlier-timestamp theme migration was removed, as documented in Section 20.3. This establishes current branch blob identity and name/version alignment, but a production SQL hash comparison against the applied ledger is not available from the migration ledger table alone.

### 23.5 Payment-vault commit limitation

The fetched diff for commit `e09b9139aa64bfb058f2b85fca15506f2882ea0a` contains only a one-line SQL comment about encrypted merchant payment credentials. It does not establish a complete vault schema or implementation. Do not cite this commit as proof that the credential vault was implemented; continue from the current migration file, live catalog and provider vault metadata.

### 23.6 Acceptance status

This pass improves the source-history record and confirms the live ledger remains at 124 rows. It does not close the complete 124-row source register, exact SQL hash comparison, full live/source object diff, or full RPC/trigger/grant review. M1 remains NOT accepted. No production SQL, migration, data, policy, grant, branch merge or deployment was changed.



## 24. Ninth-pass targeted live SECURITY DEFINER RPC and booking/checkout review

### 24.1 Function exposure classification

A fresh live catalog query enumerated SECURITY DEFINER functions in the Hub `public` and `private` schemas that have effective EXECUTE for anon or authenticated. It separated trigger-returning functions from callable RPC/helper functions so trigger invocation grants are not automatically described as public RPC exposure.

Callable functions in this result include public booking submission/availability/origin, storefront checkout/order confirmation, free-plan enquiry, analytics ingestion, domain resolution, merchant payment/SMTP settings and payment confirmation functions. Five trigger-returning functions also had browser-role EXECUTE in the catalog. Trigger-returning functions are not ordinary client-callable RPCs; their trigger attachment and execution context must be reviewed separately. This pass is targeted and should not be used as a replacement for the full function inventory and ACL register.

### 24.2 Booking RPC findings

Live `public.create_public_service_booking` has two overloads:
- The older 8-argument version is not executable by anon or authenticated.
- The current 11-argument version is executable by anon and authenticated, uses `search_path = pg_catalog, public, private`, validates customer fields, published store/service, service duration and booking brand, requires an address and positive travel estimate when travel is enabled, adds a 15-minute travel buffer, snapshots the origin/address/estimate and rechecks the slot under an advisory transaction lock.

The current booking submission function also rejects overlaps against existing bookings' travel windows. However, `get_public_service_booking_slots` currently filters candidate slots only against the booked service interval and blackout windows; it does not include the stored travel window in its availability query. As a result, a slot can be shown as available by the public slots RPC and then rejected by booking submission because of travel-window overlap. This is a confirmed read-only code-path inconsistency and a booking UX correctness defect to resolve in a later approved change.

The public `get_public_service_booking_origin` RPC returns the configured `origin_address` for any published store slug when travel booking is configured. This may be required by the current client-side route-estimation flow, but it exposes the business's exact configured origin address to anonymous callers. Confirm that public disclosure is intentional; consider a privacy-preserving server-side distance estimate or a less precise public origin if it is not. No change was made.

### 24.3 Checkout/payment RPC findings

The current `public.place_storefront_order_v2` RPC is executable by anon and authenticated and:
- validates delivery versus collection, delivery address, store fulfilment settings and selected payment method;
- for delivery-quote orders, refuses payment selection until the merchant confirms the fee;
- checks the configured payment secret row for the selected provider and currently accepts connection states `verified` **or** `not_tested`;
- creates the order unpaid, snapshots fulfilment details and inserts order items;
- decrements tracked product inventory and relies on the reservation trigger to create reservation records.

The acceptance of `not_tested` provider credentials is a payment-readiness policy question: it permits checkout/order creation even when a merchant credential has not been tested. It does not prove that a payment will succeed or that the provider is correctly connected. The intended policy should be made explicit before changing it.

`record_storefront_eft_order` is publicly executable but requires a matching published store, enabled EFT, an unpaid order with EFT selected, and then creates a pending manual transaction and extends reservation expiry. The authenticated payment-confirmation functions reviewed derive the actor from `auth.uid()`, verify store owner/manager membership, check transaction/order state, commit reservations and write audit/payment records. The older offline-payment RPC also blocks its use where the store's EFT proof workflow is enabled and rejects orders with online payment attempts.

### 24.4 Credential retrieval boundary

`get_store_payment_secret` and `get_store_smtp_settings` are authenticated-only SECURITY DEFINER functions. Both call `private.is_store_manager(p_store_id)` before returning credential material; the returned values are encrypted ciphertext/IV/authentication tag rather than plaintext secrets. This is a meaningful tenant authorization boundary, but the application-side encryption-key custody, decrypting service path and audit/rotation controls still need review. No credential values were queried.

### 24.5 Public order confirmation

`get_storefront_order_confirmation` is anon/authenticated executable and returns only order number, grand total, currency, payment status and status after matching order ID to the published store slug. It does not return customer details or line items in the inspected definition. The use of an unguessable order UUID is still important; the RPC does not itself require a customer verification token.

### 24.6 Remediation queue — no changes applied

Record these as review/remediation candidates for an approved implementation phase:
1. Align public booking slot availability with travel-window conflict logic so displayed availability matches submission acceptance.
2. Decide whether the configured booking origin address is intentionally public.
3. Decide whether `not_tested` payment credentials should permit order creation or require verified provider readiness.
4. Review public order-confirmation access and whether an additional customer possession/verification token is required.
5. Complete the remaining SECURITY DEFINER body, caller, ACL, trigger and view review.

No live function, grant, trigger, policy, table or data was changed. M1 remains NOT accepted.



## 25. Tenth-pass live object inventory and POS branch confirmation

### 25.1 Hub live relation inventory

Read-only catalog inspection on Hub project `rlylfwvxxdxzmicxjbiy` returned:
- **48 public base tables**, all with RLS enabled; none has FORCE ROW LEVEL SECURITY.
- **5 private base tables**, of which 2 have RLS enabled and 3 do not; none has FORCE ROW LEVEL SECURITY.
- **8 public views** and no additional public/private materialized views or foreign tables in the inspected relation-kind count.
- **51 public RLS policies**: 8 include the anon role, all 51 include authenticated, and 24 are write policies. No private-schema policies were returned in the policy inventory.

The three private tables without RLS are `demo_login_rate_limits`, `demo_preview_tokens` and `demo_username_accounts`. Earlier direct privilege checks found no direct anon/authenticated SELECT or INSERT on these objects, but that does not replace a full ACL/default-privilege and SECURITY DEFINER call-path review.

### 25.2 View security review reconfirmed

Seven of eight public views are configured with `security_invoker=true`. `public.storefront_eft_settings` remains the exception:
- `security_invoker=false`;
- SELECT is granted to anon and authenticated;
- its definition returns bank name, account name, account number, branch code, account type and payment instructions for enabled EFT settings on published stores.

This is confirmed public exposure by the current view definition and effective table privilege. It may be intended to display merchant bank details to customers choosing EFT, but it is a deliberate data disclosure and requires explicit product/privacy acceptance. Do not change the view until that intended storefront behaviour is confirmed.

### 25.3 Hub policy and table-security interpretation

The inventory confirms RLS is enabled on every public base table, but RLS alone does not establish that policies are correct. The 51 policies still need a table-by-table tenant isolation review, including permissive/restrictive composition, role coverage, USING/WITH CHECK symmetry, membership-role correctness, and whether any SECURITY DEFINER helper creates an unintended bypass. FORCE RLS is not enabled on these tables, so owner/service-role execution contexts must be considered separately.

### 25.4 POS Neon branch re-inspected

Read-only Neon branch inspection confirms:
- project `patient-fire-76916232`, database `ekhaya_pos`;
- default branch `main`, branch ID `br-gentle-bar-bhcb7974`, PostgreSQL 17, state `ready`;
- the business/operational schema includes `businesses`, `business_memberships`, `products`, `sales`, `sale_items`, `inventory_movements`, `invoice_counters`, `subscriptions`, `subscription_events` and `webhook_events`, alongside Neon Auth and migration tables;
- existing uniqueness index `business_memberships_one_business_per_user_idx` enforces the current one-business-per-user membership model;
- `sales_business_id_idempotency_key_key` and `inventory_movements_business_idempotency_unique` provide existing idempotency constraints in the POS operational domain.

This confirms the current POS schema is business-scoped and has no evidenced multi-branch/location model in this catalog snapshot. A platform-wide business workspace model cannot simply assume POS already supports multiple branches or staff roles. The intended POS membership/branch scope remains a product decision before integration implementation.

### 25.5 Central Supabase inspection access limitation

A read-only attempt to inspect the Central/Price Checker Supabase project `itxxnhcjjiynrmivexcb` through the linked account returned a permission-denied response. No schema result was obtained in this pass. This is an access limitation, not evidence that the project is empty or missing objects. The prior verified Central findings remain limited to the already inspected `owner_portal` inventory and mappings documented earlier. The Central project inspection must be repeated once the connected account has read access.

### 25.6 Current reconciliation boundary

This pass provides a live Hub relation/security inventory and reconfirms the POS Neon structure. It still does not provide:
- the complete 124-row migration-to-source/blob/hash register;
- a complete source-vs-live table/column/default/constraint/index comparison;
- the full per-policy tenant-isolation assessment;
- complete trigger definitions and invocation graph;
- full ACL/default-privilege and all SECURITY DEFINER body/caller review;
- Central project schema reinspection and provenance resolution for the second Hub-shaped Supabase project.

M1 remains NOT accepted. No production SQL, migration, data, policy, grant, branch merge or deployment was changed.
