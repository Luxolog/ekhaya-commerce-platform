# Ekhaya Price Checker — central portal integration checklist

Status: discovery checklist. No authentication or production API changes have been made.

## Confirmed product facts

- Product: Ekhaya Price Checker, a separate Ekhaya Technologies product.
- Application: Next.js 15 / React 19, with Supabase Edge Functions.
- Current documented marketplace selection: Takealot only. Amazon South Africa is marked as testing; Makro, Bobshop and Leroy Merlin are not available integrations.
- Documented user workflows include product-name search, barcode identification and photo-based identification.
- The README states that key flows still require authorised end-to-end acceptance testing before they can be called production-verified.
- The checked-in `docs/core-data-model.md` is explicitly a starting schema, not confirmation of the live application database.

## Portal integration boundary

The Price Checker remains authoritative for its own users, search activity, credits/quotas, marketplace data, pricing estimates and product subscription entitlements. The portal must not read its tables directly or expose its Supabase service-role key / provider credentials.

## Work required before API implementation

- Verify the actual production Supabase project and deployed migration list.
- Inspect the deployed Auth/profile/role schema.
- Identify the actual plan, subscription, search-credit and usage tables/functions.
- Confirm whether there is an existing platform-admin role and how it is enforced.
- Confirm production URL, auth callback allowlist, email verification and account recovery.
- Define a read-only summary response using only fields verified to exist.
- Add tests proving a linked Hub user cannot access another Price Checker user's account or search history.

## First proposed endpoint (not yet implemented)

`GET /api/platform/summary` should return only the authenticated linked user's safe account state, current plan/status (if verified), remaining quota/usage (if verified), and aggregate service status. It must not return raw searches, provider responses, other users' records, secrets or payment payloads.

## Rollout rule

Keep the existing Price Checker sign-in unchanged until account linking, token verification, recovery and unlinking have been implemented and tested. A matching email address alone is not proof that two accounts belong to the same person.
