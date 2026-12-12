CREATE TABLE IF NOT EXISTS elevate_prospect_share_reports (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 prospect_id uuid NOT NULL REFERENCES elevate_prospects(id) ON DELETE CASCADE,
 owner_user_id text NOT NULL,
 token_hash varchar(64) NOT NULL UNIQUE,
 snapshot jsonb NOT NULL,
 expires_at timestamptz NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_prospect_share_reports_owner_idx ON elevate_prospect_share_reports(owner_user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS elevate_prospect_share_reports_expiry_idx ON elevate_prospect_share_reports(expires_at);
