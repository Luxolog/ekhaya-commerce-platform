# Ekhaya Businesses M1 — Wire Contract & Acceptance Fixtures
**Date:** 16 December 2026  
**Status:** Contract proposal for M1 owner acceptance; not an implementation or deployment instruction.  
**Branch:** `architecture/ekhaya-businesses-m1-contracts-20261216`

This document makes the M1 integration decisions testable at the API boundary. It does not authorise schema changes, credential creation, application code, data movement or deployment.

## 1. Canonical application identifiers

The only valid `application_key` values are:

- `hub`
- `pos`
- `elevate`
- `price_checker`

These keys identify an application, not a database, schema, URL or user role. The application registry maps each key to its canonical repository and native data owner. No application may silently claim another application's native tenant records.

## 2. Identity and tenant resolution

A request must resolve to this context before accessing tenant data:

```json
{
  "actor_user_id": "uuid",
  "business_id": "uuid",
  "workspace_id": "uuid",
  "membership_id": "uuid",
  "application_key": "hub",
  "application_mapping_id": "uuid",
  "roles": ["owner"],
  "entitlements": [
    {
      "entitlement_id": "uuid",
      "module_key": "storefront",
      "status": "active",
      "valid_from": "2026-12-01T00:00:00Z",
      "valid_until": null
    }
  ],
  "resolved_at": "2026-12-16T10:00:00Z"
}
```

Rules:
1. `actor_user_id` comes from the verified application session/token, never request JSON.
2. `business_id`, `workspace_id`, membership and application mapping are resolved server-side from a verified native identity mapping.
3. An email address is a contact attribute, not a linking key.
4. A client-supplied tenant ID is only a requested resource selector. The server must prove the actor's active membership and entitlement for that tenant before use.
5. A missing, suspended, revoked, expired or ambiguous mapping fails closed.
6. Cache keys include actor, business, workspace, app and entitlement version; membership/entitlement changes invalidate relevant sessions/caches.

## 3. Signed event envelope

### 3.1 Required fields

```json
{
  "event_id": "0193d6b2-7d4e-7b8e-a1d2-8a92c4a9f001",
  "event_type": "hub.order.created",
  "schema_version": 1,
  "source_application": "hub",
  "business_id": "uuid",
  "workspace_id": "uuid",
  "source_record_type": "order",
  "source_record_id": "native-hub-order-id",
  "idempotency_key": "hub:order:native-hub-order-id:created:v1",
  "occurred_at": "2026-12-16T10:00:00Z",
  "correlation_id": "0193d6b2-7d4e-7b8e-a1d2-8a92c4a9f002",
  "payload": {}
}
```

The UUID examples are illustrative only. `source_record_id` remains a string because native ID formats differ. Payloads are event-specific and versioned; consumers reject unknown required fields and unsupported major schema versions.

### 3.2 HTTP authentication headers

```http
Content-Type: application/json
X-Ekhaya-Source: hub
X-Ekhaya-Key-Id: hub-key-2026-01
X-Ekhaya-Timestamp: 1797415200
X-Ekhaya-Nonce: <unique-random-value>
X-Ekhaya-Signature: <base64url-hmac-sha256>
X-Ekhaya-Event-Id: 0193d6b2-7d4e-7b8e-a1d2-8a92c4a9f001
```

Signature input is the exact UTF-8 byte sequence:

```text
EKHAYA-HMAC-V1\n
<timestamp>\n
<nonce>\n
<key-id>\n
<lowercase-http-method>\n
<canonical-path-and-query>\n
<hex-sha256-of-raw-body>
```

HMAC-SHA256 uses the secret associated with `source_application + key_id`. Compare signatures in constant time. Enforce TLS, a maximum clock skew of 300 seconds, nonce uniqueness per key for at least 10 minutes, and key status active/revoked. Secrets are generated and stored server-side, never committed or exposed to browser code. Key rotation accepts an overlapping old/new key window, then revokes the old key.

### 3.3 Receiver outcomes

- `202 accepted`: event durably committed to inbox and processing queued.
- `200 duplicate`: same event/idempotency key already processed; return original outcome.
- `400 invalid`: malformed payload or unsupported schema.
- `401 unauthenticated`: missing/invalid signature, timestamp, nonce or key.
- `403 forbidden`: source app not permitted or mapping/tenant validation failed.
- `409 conflict`: same idempotency key with different canonical payload hash.
- `422 invalid transition`: event conflicts with source version/state.
- `429 throttled`: retry later with bounded backoff.
- `5xx`: transient receiver failure; source outbox retries with same event ID and idempotency key.

Never acknowledge `202` before durable inbox commit. A retry must reuse the same event ID and idempotency key.

## 4. Event lifecycle and delivery guarantees

Outbox states: `pending`, `leased`, `delivered`, `retry_wait`, `dead_letter`, `cancelled`.

Inbox states: `received`, `processing`, `processed`, `rejected`, `dead_letter`.

- Source business transaction and outbox insert occur in one local database transaction.
- Dispatcher leases due rows, sends signed request, and records receiver acknowledgement.
- Receiver validates, writes inbox row under unique event ID, and processes in a local transaction.
- Unique constraints cover `event_id` and `(source_application, idempotency_key)`.
- Retries use exponential backoff with jitter, capped at 15 minutes and 12 automatic attempts; then dead-letter and alert.
- Manual replay reuses event ID/idempotency key and records operator, reason and replay count.
- Delivery is at-least-once; business effects are exactly-once through transactional deduplication, not through network assumptions.
- No distributed transaction or synchronous cross-database commit is assumed.

## 5. Domain event catalogue

| Event | Source | Consumer behaviour |
|---|---|---|
| `hub.product.published` / `hub.product.updated` | Hub | Create/update an explicitly linked POS product projection only after POS import is enabled; preserve POS-owned fields. |
| `pos.inventory.movement.recorded` | POS | Update Hub availability projection only when the merchant has explicitly selected POS as stock source; dedupe by movement ID. |
| `hub.order.created` | Hub | Notify permitted fulfilment workflow; does not create a POS sale. |
| `hub.order.fulfilment_requested` | Hub | Create a POS fulfilment task/reference if enabled; never create a sale or decrement POS stock by default. |
| `pos.sale.completed` | POS | Add a POS sale reporting fact; do not classify as a Hub order. |
| `pos.sale.refunded` | POS | Add a reversal fact linked to original POS sale; reverse related loyalty according to POS rules. |
| `hub.booking.created` / `hub.booking.updated` | Hub | Update approved notification/reporting projections; Hub remains booking source of truth. |
| `elevate.campaign.updated` | Elevate | Refresh authorised growth/reporting projection; no Hub/POS transactional writes. |
| `price_checker.product_handoff.confirmed` | Price Checker | Request explicit creation/import into target app; target app creates a native product ID and returns mapping. |

Event payloads contain only fields required by the consumer. Do not broadcast customer addresses, contact data, payment details, credentials or unnecessary personal data.

## 6. Product mapping contract

A product link is an explicit association:

```json
{
  "mapping_id": "uuid",
  "business_id": "uuid",
  "source_application": "hub",
  "source_product_id": "hub-native-id",
  "target_application": "pos",
  "target_product_id": "pos-native-id",
  "mapping_status": "active",
  "source_version": 4,
  "target_version": 2,
  "field_ownership": {
    "name": "hub",
    "description": "hub",
    "images": "hub",
    "barcode": "pos",
    "pos_price": "pos",
    "pos_tax_code": "pos",
    "stock_quantity": "pos"
  },
  "created_at": "2026-12-16T10:00:00Z",
  "updated_at": "2026-12-16T10:00:00Z"
}
```

SKU/barcode can support candidate matching but cannot auto-link records. Import is opt-in and requires preview, conflict resolution and target-side confirmation. A mapping may be paused/revoked without deleting either native product.

## 7. Inventory and fulfilment invariants

1. POS sale commit and POS stock movement are one local transaction.
2. Each movement references source transaction and stable idempotency key.
3. Hub online order is a separate transaction type; it does not create POS revenue or POS stock movement.
4. A POS fulfilment task is operational metadata only until a POS sale is actually completed.
5. If POS is selected as shared availability source, Hub consumes a projection and does not independently decrement that POS balance.
6. Projection records include source movement ID, source version, received time and freshness.
7. Stale, negative or out-of-order states are surfaced; do not silently overwrite newer values.
8. Reconciliation compares source ledger to projection and reports variance; never auto-correct source financial or stock ledgers.

## 8. Membership and branch contract

Central identity supports a user belonging to multiple businesses and a workspace containing multiple members. POS native membership is separately scoped.

For POS, the first release can preserve one POS business per user if the pilot only requires one location, while central identity still supports multiple businesses. If staff/cashier roles are required, the POS membership model must be expanded additively to multiple users per business before production acceptance. Branch/location IDs are not to be fabricated: add branch support only after the owner confirms multi-location is in pilot scope. Every POS sale/product/shift/movement then carries a branch ID and server-side membership check.

A central membership does not itself grant POS access; a native POS membership and app entitlement are both required.

## 9. Notification message contract

```json
{
  "message_id": "uuid",
  "business_id": "uuid",
  "workspace_id": "uuid",
  "application_key": "hub",
  "channel": "email",
  "template_key": "order_confirmation",
  "template_version": 1,
  "recipient_ref": "customer-native-id",
  "consent_basis": "transactional",
  "source_event_id": "uuid",
  "idempotency_key": "hub:order:native-order-id:confirmation",
  "status": "queued",
  "provider_message_id": null,
  "attempt_count": 0,
  "created_at": "2026-12-16T10:00:00Z"
}
```

Delivery states: `queued`, `attempted`, `provider_accepted`, `delivered`, `failed`, `suppressed`. `delivered` requires provider delivery webhook evidence. WhatsApp additionally requires approved provider, sender and template; opt-out suppresses non-essential messages. Secrets and full recipient payloads remain server-side.

## 10. Minimum M1 contract acceptance suite

| Test | Expected result |
|---|---|
| User has membership in two businesses | Both mappings resolve; no cross-tenant bleed. |
| Two users in one workspace | Each resolves own role and scoped permissions. |
| Same email, unrelated native identities | No automatic linking. |
| Suspended business / revoked membership | Protected request denied immediately. |
| Entitlement expired | App action denied server-side. |
| Unknown app key / duplicate native mapping | Mapping rejected by database/API. |
| Invalid HMAC / stale timestamp / replay nonce | Request rejected; no inbox row or side effect. |
| Duplicate event delivery | Original outcome returned; no second effect. |
| Same idempotency key, different body | Conflict raised and audited. |
| Transient receiver outage | Retry; no duplicate effect. |
| Retry limit exceeded | Dead-letter and alert. |
| Manual replay | Original event ID retained; effect still deduped. |
| POS movement delivered twice | Hub projection changes once. |
| Hub order delivered to POS | Fulfilment reference only; no POS sale/stock change. |
| Product mapping revoked | Native records remain; sync stops. |
| Notification opt-out | Non-essential send suppressed. |
| Provider webhook absent | Message never labelled delivered. |

## 11. Remaining owner acceptance points

The following cannot be safely inferred from code or schema and need explicit owner decisions before M1 can be marked accepted:

1. POS pilot: is one POS business/location sufficient, or are multiple branches required in the first release?
2. Staff: are owner/manager/cashier roles required for the first POS pilot, or can pilot access remain owner-only?
3. Hub EFT bank details and booking-origin address: accept the current public disclosure or require a privacy-preserving alternative?
4. Hub checkout: may a `not_tested` payment connection create an unpaid order, or must it be blocked until sandbox verification?
5. Cross-channel loyalty: keep Hub and POS balances separate for v1 (recommended safe default), or define a shared wallet and reversal model?
6. Notification: which existing approved SMTP sender and WhatsApp provider/sender should be used? No new paid provider assumed.

## 12. Release boundary

This wire contract is documentation only. No code, schema, migrations, data, secrets, provider settings, DNS, merges or deployments are changed. M2 starts only after M1 acceptance and the separate implementation approval required by the project governance.
