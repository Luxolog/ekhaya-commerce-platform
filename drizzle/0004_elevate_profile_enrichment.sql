ALTER TABLE elevate_business_profiles
  ADD COLUMN IF NOT EXISTS contact_email varchar(320) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS contact_phone varchar(40) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS whatsapp_number varchar(40) NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS brand_positioning text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS brand_guidelines text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS marketing_preferences jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN elevate_business_profiles.social_links IS 'Seller-owned social URLs and profile handles.';
COMMENT ON COLUMN elevate_business_profiles.marketing_preferences IS 'Seller-defined channels, cadence and marketing preferences.';
