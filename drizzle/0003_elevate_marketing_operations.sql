-- Ekhaya Elevate operational modules and transaction-safe AI usage controls.
-- Apply only to the dedicated elevate-integration-test Neon branch until separately approved.

CREATE TABLE IF NOT EXISTS elevate_ai_usage_monthly (
  owner_user_id text NOT NULL,
  usage_month date NOT NULL,
  monthly_limit integer NOT NULL CHECK (monthly_limit > 0),
  reserved_requests integer NOT NULL DEFAULT 0 CHECK (reserved_requests >= 0),
  used_requests integer NOT NULL DEFAULT 0 CHECK (used_requests >= 0),
  input_tokens bigint NOT NULL DEFAULT 0 CHECK (input_tokens >= 0),
  output_tokens bigint NOT NULL DEFAULT 0 CHECK (output_tokens >= 0),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_user_id, usage_month)
);
CREATE TABLE IF NOT EXISTS elevate_ai_rate_windows (
  owner_user_id text NOT NULL,
  window_start timestamptz NOT NULL,
  request_count integer NOT NULL DEFAULT 0 CHECK (request_count >= 0),
  PRIMARY KEY (owner_user_id, window_start)
);
CREATE INDEX IF NOT EXISTS elevate_ai_rate_windows_time_idx ON elevate_ai_rate_windows (window_start);

ALTER TABLE elevate_ai_usage_events
  ADD COLUMN IF NOT EXISTS request_id uuid,
  ADD COLUMN IF NOT EXISTS error_code varchar(80);
CREATE UNIQUE INDEX IF NOT EXISTS elevate_ai_usage_request_id_uidx
  ON elevate_ai_usage_events (request_id) WHERE request_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS elevate_content_calendar_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  content_draft_id uuid REFERENCES elevate_content_drafts(id) ON DELETE SET NULL,
  campaign_id uuid REFERENCES elevate_campaigns(id) ON DELETE SET NULL,
  product_id uuid REFERENCES elevate_products(id) ON DELETE SET NULL,
  platform varchar(40) NOT NULL,
  title varchar(240) NOT NULL DEFAULT '',
  scheduled_for timestamptz NOT NULL,
  status varchar(24) NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft','pending_approval','approved','cancelled')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_calendar_owner_date_idx
  ON elevate_content_calendar_entries (owner_user_id, scheduled_for);

CREATE TABLE IF NOT EXISTS elevate_marketing_research_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  report_type varchar(60) NOT NULL,
  query text NOT NULL,
  findings jsonb NOT NULL DEFAULT '{}'::jsonb,
  sources jsonb NOT NULL DEFAULT '[]'::jsonb,
  evidence_type varchar(24) NOT NULL DEFAULT 'ai_analysis'
    CHECK (evidence_type IN ('verified_sources','ai_analysis','user_supplied')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_research_owner_time_idx
  ON elevate_marketing_research_reports (owner_user_id, created_at DESC);

ALTER TABLE elevate_campaigns
  ADD COLUMN IF NOT EXISTS target_audience text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES elevate_products(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS content_draft_id uuid REFERENCES elevate_content_drafts(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS asset_urls text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS performance_metrics jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE elevate_contacts
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS notes text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS contact_source varchar(100) NOT NULL DEFAULT '';
ALTER TABLE elevate_automation_rules
  ADD COLUMN IF NOT EXISTS last_run_at timestamptz,
  ADD COLUMN IF NOT EXISTS next_run_at timestamptz,
  ADD COLUMN IF NOT EXISTS execution_count integer NOT NULL DEFAULT 0;

COMMENT ON TABLE elevate_ai_usage_monthly IS 'Atomic per-seller monthly AI request reservations and usage totals.';
COMMENT ON TABLE elevate_ai_rate_windows IS 'Per-seller minute windows for server-side AI rate limiting.';
COMMENT ON TABLE elevate_content_calendar_entries IS 'Planning records only. No automatic publishing or external execution.';
COMMENT ON TABLE elevate_marketing_research_reports IS 'Research records distinguish externally sourced evidence from AI-only analysis.';
