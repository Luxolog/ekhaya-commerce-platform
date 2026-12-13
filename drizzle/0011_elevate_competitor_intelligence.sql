-- Owner-scoped competitor comparison snapshots and atomic daily usage limit.
CREATE TABLE IF NOT EXISTS elevate_competitor_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 prospect_id uuid NOT NULL REFERENCES elevate_prospects(id) ON DELETE CASCADE,
 owner_user_id text NOT NULL,
 snapshot jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_competitor_reports_owner_created_idx ON elevate_competitor_reports(owner_user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS elevate_competitor_reports_prospect_created_idx ON elevate_competitor_reports(prospect_id,created_at DESC);
CREATE TABLE IF NOT EXISTS elevate_competitor_limits (
 owner_user_id text NOT NULL,
 window_start timestamptz NOT NULL,
 request_count integer NOT NULL DEFAULT 0 CHECK(request_count >= 0),
 PRIMARY KEY(owner_user_id,window_start)
);
