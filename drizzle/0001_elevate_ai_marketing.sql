-- Ekhaya Elevate unified AI Marketing schema.
-- Apply only to the dedicated Ekhaya Elevate Neon project/branch.
-- Existing Price Checker and Ekhaya commerce databases are not touched.

CREATE TABLE IF NOT EXISTS elevate_business_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL UNIQUE,
  business_name varchar(160) NOT NULL,
  business_description text NOT NULL DEFAULT '',
  industry varchar(120) NOT NULL DEFAULT '',
  website_url varchar(500) NOT NULL DEFAULT '',
  target_customers text NOT NULL DEFAULT '',
  target_markets text[] NOT NULL DEFAULT '{}',
  brand_voice text NOT NULL DEFAULT '',
  preferred_languages text[] NOT NULL DEFAULT '{}',
  business_objectives text NOT NULL DEFAULT '',
  approved_product_facts text NOT NULL DEFAULT '',
  prohibited_claims text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS elevate_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  product_name varchar(180) NOT NULL,
  product_description text NOT NULL DEFAULT '',
  category varchar(120) NOT NULL DEFAULT '',
  selling_price numeric(12,2),
  verified_specifications jsonb NOT NULL DEFAULT '{}'::jsonb,
  approved_benefits text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS elevate_content_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  channel varchar(40) NOT NULL,
  content_type varchar(60) NOT NULL,
  title varchar(240) NOT NULL DEFAULT '',
  body text NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved','archived')),
  scheduled_at timestamptz,
  approved_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS elevate_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  campaign_name varchar(180) NOT NULL,
  objective text NOT NULL DEFAULT '',
  channel varchar(40) NOT NULL DEFAULT '',
  status varchar(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','planned','active','paused','completed')),
  budget_zar numeric(12,2),
  starts_at timestamptz,
  ends_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS elevate_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  full_name varchar(180) NOT NULL DEFAULT '',
  email varchar(320),
  phone varchar(40),
  consent_status varchar(20) NOT NULL DEFAULT 'unknown' CHECK (consent_status IN ('unknown','consented','withdrawn')),
  consent_basis text NOT NULL DEFAULT '',
  consent_recorded_at timestamptz,
  opted_out_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS elevate_automation_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  rule_name varchar(180) NOT NULL,
  trigger_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  action_config jsonb NOT NULL DEFAULT '{}'::jsonb,
  status varchar(20) NOT NULL DEFAULT 'paused' CHECK (status IN ('paused','active','cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS elevate_analytics_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  event_type varchar(80) NOT NULL,
  source varchar(80) NOT NULL,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS elevate_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  actor_user_id text NOT NULL,
  action varchar(100) NOT NULL,
  resource varchar(100) NOT NULL,
  resource_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS elevate_products_owner_updated_idx ON elevate_products (owner_user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS elevate_content_owner_status_idx ON elevate_content_drafts (owner_user_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS elevate_content_owner_schedule_idx ON elevate_content_drafts (owner_user_id, scheduled_at) WHERE scheduled_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS elevate_campaigns_owner_status_idx ON elevate_campaigns (owner_user_id, status, updated_at DESC);
CREATE INDEX IF NOT EXISTS elevate_contacts_owner_email_idx ON elevate_contacts (owner_user_id, lower(email)) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS elevate_automations_owner_status_idx ON elevate_automation_rules (owner_user_id, status);
CREATE INDEX IF NOT EXISTS elevate_analytics_owner_time_idx ON elevate_analytics_events (owner_user_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS elevate_audit_owner_time_idx ON elevate_audit_log (owner_user_id, created_at DESC);

COMMENT ON TABLE elevate_business_profiles IS 'Tenant-owned brand context for all Ekhaya Elevate AI and discoverability features.';
COMMENT ON TABLE elevate_content_drafts IS 'Draft and approval workspace only; approval does not publish to external platforms.';
COMMENT ON TABLE elevate_contacts IS 'Private customer contact data; unknown consent is not permission to market.';
COMMENT ON TABLE elevate_analytics_events IS 'First-party or clearly attributed events; never infer or fabricate external platform metrics.';
