-- Shared-platform website audit records; owner IDs are authenticated platform user IDs.
CREATE TABLE IF NOT EXISTS elevate_website_audits (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_user_id text NOT NULL,
 prospect_name varchar(180), website_url text NOT NULL, final_url text,
 score integer NOT NULL CHECK(score BETWEEN 0 AND 100), http_status integer,
 response_time_ms integer, result jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_website_audits_owner_created_idx ON elevate_website_audits(owner_user_id,created_at DESC);
COMMENT ON TABLE elevate_website_audits IS 'Website audit evidence scoped to authenticated Ekhaya platform users.';
