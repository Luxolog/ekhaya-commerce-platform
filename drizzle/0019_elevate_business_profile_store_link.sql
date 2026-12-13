-- Link each Elevate business profile to the merchant's existing Ekhaya Hub store.
-- store_id is an external identifier owned by the Hub Supabase database; no cross-database FK is possible.
-- Apply only to the dedicated Elevate Neon database after isolated-branch validation.

ALTER TABLE elevate_business_profiles
  ADD COLUMN IF NOT EXISTS store_id uuid;

CREATE INDEX IF NOT EXISTS elevate_business_profiles_store_id_idx
  ON elevate_business_profiles (store_id)
  WHERE store_id IS NOT NULL;

COMMENT ON COLUMN elevate_business_profiles.store_id IS
  'Canonical Ekhaya Hub public.stores.id. Hub remains the source of truth for business identity and contact details.';
