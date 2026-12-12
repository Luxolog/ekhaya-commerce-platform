# Live Supabase Security Audit — 12 December 2026

**Scope of this snapshot:** Two connected Supabase projects found in the Ekhaya workspace. This is a read-only configuration review, not a penetration test, full code audit, or POPIA certification.

## Projects inspected

| Project | Supabase project ref | Status |
|---|---|---|
| Ekhaya Commerce Platform / Price Checker | `itxxnhcjjiynrmivexcb` | ACTIVE_HEALTHY |
| Ekhaya Ecommerce / Hub | `rlylfwvxxdxzmicxjbiy` | ACTIVE_HEALTHY |

The available connected projects do not establish that POS and Elevate use the same databases. Their repositories and infrastructure still need to be mapped before those services can be certified as reviewed.

## Findings requiring action

### 1. Leaked-password protection disabled in both projects
Supabase security checks report that leaked-password protection is disabled on both projects. Enable it after reviewing the current Auth password policy and testing the user registration/password-reset journeys in a non-production environment. Do not silently change live authentication settings during this audit.

Reference: [Supabase password security](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)

### 2. Exposed SECURITY DEFINER RPC functions need function-by-function review

The Supabase security checks report:
- Price Checker project: one public function, `get_active_referral_partners()`, executable by `anon` and `authenticated`.
- Hub project: eight functions executable by `anon` and eighteen executable by `authenticated`.

Some functions appear intentionally public because storefronts or anonymous analytics need them. Others are privileged operations and must be assessed individually. The read-only definition review found that sensitive functions such as payment-secret and SMTP-setting RPCs contain a store-manager check, while several other functions contain explicit user/role checks. This is useful evidence, but does not replace adversarial tests of every path.

**Do not bulk-revoke EXECUTE or change SECURITY DEFINER to SECURITY INVOKER.** That could break public storefronts, triggers or protected operations. Instead, classify each function as intentionally public, authenticated-user scoped, service-only or internal; then set explicit grants and verify the body enforces the intended identity, tenant and role.

References:
- [Supabase database linter — anonymous SECURITY DEFINER functions](https://supabase.com/docs/guides/database/database-linter?lint=0028_anon_security_definer_function_executable)
- [Supabase database linter — authenticated SECURITY DEFINER functions](https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable)

### 3. Price Checker RLS tables without policies

The Price Checker security check reports 22 public tables with RLS enabled but no policies. A read-only privileges review is needed to confirm that anon/authenticated have no direct grants on those tables. RLS enabled with no policies is commonly a deny-by-default posture, but the table grants, service-role access paths, views, functions and storage paths still need review. Do not add permissive policies merely to silence the scanner.

### 4. Hub database access controls

The Hub database inspection found RLS enabled on the inspected public tables. A read-only privilege/policy snapshot found no anonymous SELECT or INSERT on most merchant tables; public SELECT is present for the plans catalogue and payment-provider connection table. Confirm that the latter exposes only non-sensitive public configuration and never provider credentials or private merchant details.

Several operational tables have RLS enabled and no policies; authenticated and anonymous direct SELECT privileges were not present in the inspected snapshot for examples including payment secrets, SMTP settings, checkout tokens and EFT proof tokens. Preserve this deny-by-default design unless a specific server-side access path is required.

### 5. Role and tenant isolation

The Hub schema contains store membership and role checks. The initial migration in the commerce platform also uses a broad membership policy for several data tables. The newer Hub database uses separate `store_members` roles and privileged RPC functions. These models must be reviewed together with every route and RPC; an authenticated session alone must never imply permission to read another merchant's data.

## Work completed in this audit

- Listed connected Supabase projects and confirmed both are active.
- Ran Supabase security issue checks for both projects.
- Inspected table RLS status, selected grants and policy counts.
- Inspected definitions and ACLs for flagged SECURITY DEFINER functions.
- Confirmed the review did not modify production database schemas, grants, policies or Auth settings.

## Remediation order

1. Map all four products to repositories, Supabase projects, schemas, storage buckets, edge functions and deployment environments.
2. Classify every SECURITY DEFINER function and create a reviewed explicit-grant matrix.
3. Verify all no-policy tables have no unintended anon/authenticated grants; review service-role code and views.
4. Add automated negative tests proving Merchant A cannot read/change Merchant B's records, including IDs, APIs, RPCs, exports, file paths and background jobs.
5. Review owner/admin/staff permissions and enforce least privilege.
6. Enable leaked-password protection after test-environment validation.
7. Verify encryption, backup restore, log redaction, retention, operator contracts and incident notification procedures.
8. Repeat security checks and record before/after results against the exact release candidate.

## Release status

**BLOCKED — security remediation and verification remain outstanding.**

This snapshot is not evidence that all four services are secure or POPIA-compliant. It is a record of findings from the two connected Supabase projects available for inspection on 12 December 2026.


## Follow-up verification: RLS grants and policy review

A second read-only SQL pass checked the actual table privileges, not just the linter warnings.

### Price Checker project — no-policy tables

The 22 public tables flagged as RLS-enabled with no policies have **no direct SELECT, INSERT, UPDATE or DELETE grants to either `anon` or `authenticated`** in the inspected privilege snapshot. This is a positive deny-by-default result; the original warning should not be treated as evidence of public table exposure. Continue to verify any server-side/service-role code paths and RPC functions that access these tables.

The inspected RLS policies also show:
- Billing plans are readable by anonymous and authenticated users only where `is_active` is true.
- Marketplace connections, payment transactions, subscriptions, usage, profiles and notifications have user-scoped policies.
- Partner programme and commission records use partner ownership or owner-access checks.
- Privileged partner records have an additional restrictive `private.email_otp_gate_passed()` policy.
- Service desk records have organisation-role and conversation/ticket-scoped policies. Authenticated table grants are present, but row access is constrained by these RLS policies; role and tenant-boundary tests remain required.

### Hub project — public storefront policy boundaries

The inspected policies explicitly limit anonymous reads to published storefront content: published stores, published products, published collections, their collection-product links, product images belonging to published products, and active plans. Merchant customers, orders, enquiries, payment transactions, SMTP settings and payment secrets do not have anonymous SELECT policies in the inspected public schema.

### SECURITY DEFINER function review

The Price Checker project has one SECURITY DEFINER function executable by anonymous/authenticated users: `get_active_referral_partners()`. It returns partner names, slugs and referral codes for active partners. Confirm that referral codes are deliberately public and safe to publish; otherwise remove anonymous execution in a reviewed migration.

For the Hub project, the function body review confirmed several sensitive operations explicitly call `private.is_store_manager(...)` or validate `auth.uid()` and membership roles. Examples include retrieving/saving payment credentials, retrieving/saving SMTP settings, creating a store and updating order fulfilment. This is a positive code-level check, not a substitute for negative authorization tests.

Public storefront functions that expose limited public data still need specific abuse/privacy review:
- `get_storefront_order_confirmation(slug, order_id)` returns an order number, total, currency, payment status and order status to callers who know the published store slug and order UUID. Confirm the order UUID is sufficiently unguessable, avoid returning unnecessary personal data, and test enumeration/rate-limiting.
- `record_website_analytics_event(event)` is publicly executable and accepts caller-supplied visitor/session identifiers. Its current per-visitor rate limit is useful but can be bypassed by generating new visitor identifiers. Add server-side abuse controls and validate event provenance before using these events for business-critical metrics.
- `submit_storefront_enquiry(...)` is intentionally public for published free-plan stores and validates the customer, product ownership and quantities. Its five-per-email rolling window can be bypassed with new email addresses; add layered IP/device/store-level throttling or edge protection without exposing customer data.

These are review items and design risks, not findings that an exploit has been demonstrated.

## Corrected assessment

The earlier "22 tables" note is now clarified: these tables are RLS-enabled and no-policy, but the inspected direct anon/authenticated table grants are absent. The primary remaining database risks are function-level exposure, abuse controls on public RPCs, and uncompleted tenant-isolation tests — not evidence of anonymous direct table access in those 22 tables.
