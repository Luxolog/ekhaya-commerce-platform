-- Ekhaya Elevate modular subscriptions.
-- Dedicated ELEVATE_DATABASE_URL (Neon) only. Do not apply to Hub or Price Checker databases.
-- Prices are the proposed public catalogue; legacy R99 subscriptions remain unchanged.

CREATE TABLE IF NOT EXISTS elevate_module_catalog (
  module_code varchar(60) PRIMARY KEY,
  display_name varchar(120) NOT NULL,
  short_description text NOT NULL,
  monthly_price_zar numeric(10,2) NOT NULL DEFAULT 0 CHECK (monthly_price_zar >= 0),
  included_in_complete boolean NOT NULL DEFAULT true,
  is_available boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO elevate_module_catalog
  (module_code, display_name, short_description, monthly_price_zar, included_in_complete, is_available, sort_order)
VALUES
  ('ai_marketing', 'AI Marketing Studio', 'Create social posts, captions and promotional content for your business.', 79, true, true, 1),
  ('products_services', 'Products & Services', 'Keep the business and product details Elevate uses in your marketing.', 29, true, true, 2),
  ('campaign_manager', 'Campaign Manager', 'Plan promotions, audiences, budgets and campaign dates.', 49, true, true, 3),
  ('content_calendar', 'Content Calendar', 'Organise and review upcoming marketing content.', 39, true, true, 4),
  ('customer_manager', 'Customer Manager', 'Keep customer and enquiry details organised with consent controls.', 39, true, true, 5),
  ('market_intelligence', 'Market Intelligence', 'Research your market and explore competitor information.', 79, true, true, 6),
  ('marketing_automations', 'Marketing Automations', 'Set up approved reminders and repeatable marketing tasks.', 69, true, true, 7),
  ('business_analytics', 'Business Analytics', 'Understand recorded website and marketing activity.', 49, true, true, 8),
  ('google_integrations', 'Google Integrations', 'Connect supported Google business and website services.', 49, true, true, 9)
ON CONFLICT (module_code) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  short_description = EXCLUDED.short_description,
  monthly_price_zar = EXCLUDED.monthly_price_zar,
  included_in_complete = EXCLUDED.included_in_complete,
  is_available = EXCLUDED.is_available,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();

CREATE TABLE IF NOT EXISTS elevate_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL UNIQUE,
  package_type varchar(20) NOT NULL CHECK (package_type IN ('individual','custom','complete','legacy')),
  status varchar(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','past_due','cancelled','expired')),
  monthly_amount_zar numeric(10,2) NOT NULL DEFAULT 0 CHECK (monthly_amount_zar >= 0),
  currency char(3) NOT NULL DEFAULT 'ZAR' CHECK (currency = 'ZAR'),
  billing_provider varchar(40),
  provider_reference varchar(180),
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean NOT NULL DEFAULT false,
  legacy_plan_code varchar(60),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS elevate_subscription_modules (
  subscription_id uuid NOT NULL REFERENCES elevate_subscriptions(id) ON DELETE CASCADE,
  module_code varchar(60) NOT NULL REFERENCES elevate_module_catalog(module_code),
  monthly_price_zar numeric(10,2) NOT NULL CHECK (monthly_price_zar >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (subscription_id, module_code)
);

CREATE TABLE IF NOT EXISTS elevate_subscription_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id uuid REFERENCES elevate_subscriptions(id) ON DELETE SET NULL,
  owner_user_id text NOT NULL,
  event_type varchar(60) NOT NULL,
  amount_zar numeric(10,2),
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS elevate_subscription_events_owner_time_idx
  ON elevate_subscription_events (owner_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS elevate_subscription_modules_module_idx
  ON elevate_subscription_modules (module_code, subscription_id);

COMMENT ON TABLE elevate_module_catalog IS 'Public Ekhaya Elevate module catalogue and proposed monthly pricing.';
COMMENT ON TABLE elevate_subscriptions IS 'One independent Elevate subscription per customer; does not include Hub or Price Checker subscriptions.';
COMMENT ON TABLE elevate_subscription_modules IS 'The individual modules enabled by an Elevate subscription.';
COMMENT ON TABLE elevate_subscription_events IS 'Audit trail for Elevate subscription and module changes.';
