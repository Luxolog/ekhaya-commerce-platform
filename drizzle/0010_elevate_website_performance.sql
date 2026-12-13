-- PageSpeed/Lighthouse snapshots linked to a saved owner-scoped website audit.
-- owner_user_id is the authenticated Supabase platform user ID; no local users table.
CREATE TABLE IF NOT EXISTS elevate_website_performance (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 website_audit_id uuid NOT NULL REFERENCES elevate_website_audits(id) ON DELETE CASCADE,
 owner_user_id text NOT NULL,
 website_url text NOT NULL,
 result jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_website_performance_owner_created_idx ON elevate_website_performance(owner_user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS elevate_website_performance_audit_created_idx ON elevate_website_performance(website_audit_id,created_at DESC);
COMMENT ON TABLE elevate_website_performance IS 'Google PageSpeed and Lighthouse snapshots scoped to authenticated Ekhaya users.';
