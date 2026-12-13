-- Reconcile the Elevate catalogue into three commercial modules.
-- Existing feature-level catalogue rows are retained but retired to preserve any historical foreign-key references.
-- Apply only to the dedicated ELEVATE_DATABASE_URL (Neon) database.

UPDATE elevate_module_catalog
SET is_available = false,
    monthly_price_zar = 0,
    updated_at = now()
WHERE module_code IN (
  'ai_marketing', 'products_services', 'campaign_manager',
  'content_calendar', 'customer_manager', 'market_intelligence',
  'marketing_automations', 'business_analytics', 'google_integrations'
);

INSERT INTO elevate_module_catalog
  (module_code, display_name, short_description, monthly_price_zar, included_in_complete, is_available, sort_order)
VALUES
  ('marketing_content', 'Marketing & Content',
   'AI Marketing Studio, Products & Services, and Content Calendar.', 49, true, true, 1),
  ('campaigns_customers', 'Campaigns & Customers',
   'Campaign Manager, Customer Manager, and Marketing Automations.', 49, true, true, 2),
  ('intelligence_insights', 'Intelligence & Insights',
   'Market Intelligence, Business Analytics, and Google Integrations.', 49, true, true, 3)
ON CONFLICT (module_code) DO UPDATE SET
  display_name = EXCLUDED.display_name,
  short_description = EXCLUDED.short_description,
  monthly_price_zar = EXCLUDED.monthly_price_zar,
  included_in_complete = EXCLUDED.included_in_complete,
  is_available = EXCLUDED.is_available,
  sort_order = EXCLUDED.sort_order,
  updated_at = now();

COMMENT ON TABLE elevate_module_catalog IS
  'Ekhaya Elevate commercial module catalogue. Three selectable modules at R49/month each; Complete is R199/month. R99 once-off setup fee is application-configured.';
