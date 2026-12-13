-- Ekhaya Elevate prospect CRM completion.
-- Uses the existing Supabase auth user ID in owner_user_id; no standalone users/businesses tables.
ALTER TABLE elevate_prospects
  ADD COLUMN IF NOT EXISTS whatsapp varchar(40),
  ADD COLUMN IF NOT EXISTS contact_person varchar(160),
  ADD COLUMN IF NOT EXISTS last_contact_at timestamptz;

CREATE TABLE IF NOT EXISTS elevate_prospect_audits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES elevate_prospects(id) ON DELETE CASCADE,
  audit_id uuid NOT NULL REFERENCES elevate_website_audits(id) ON DELETE CASCADE,
  owner_user_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT elevate_prospect_audits_prospect_audit_uidx UNIQUE(prospect_id,audit_id)
);
CREATE INDEX IF NOT EXISTS elevate_prospect_audits_owner_prospect_idx
  ON elevate_prospect_audits(owner_user_id,prospect_id);

CREATE TABLE IF NOT EXISTS elevate_prospect_activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES elevate_prospects(id) ON DELETE CASCADE,
  owner_user_id text NOT NULL,
  actor_user_id text NOT NULL,
  activity_type varchar(32) NOT NULL CHECK(activity_type IN ('note','call','meeting','email','proposal','follow_up','follow_up_status','service_proposed')),
  title varchar(180) NOT NULL,
  body text,
  due_at timestamptz,
  completed_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_prospect_activities_owner_prospect_idx
  ON elevate_prospect_activities(owner_user_id,prospect_id,created_at DESC);
CREATE INDEX IF NOT EXISTS elevate_prospect_activities_due_idx
  ON elevate_prospect_activities(owner_user_id,due_at,completed_at);

CREATE TABLE IF NOT EXISTS elevate_prospect_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES elevate_prospects(id) ON DELETE CASCADE,
  owner_user_id text NOT NULL,
  service_name varchar(160) NOT NULL,
  description text,
  proposed_price numeric(12,2) CHECK(proposed_price IS NULL OR proposed_price >= 0),
  currency varchar(3) NOT NULL DEFAULT 'ZAR',
  status varchar(24) NOT NULL DEFAULT 'proposed'
    CHECK(status IN ('proposed','accepted','declined','withdrawn')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_prospect_services_owner_prospect_idx
  ON elevate_prospect_services(owner_user_id,prospect_id,created_at DESC);

CREATE TABLE IF NOT EXISTS elevate_prospect_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  prospect_id uuid NOT NULL REFERENCES elevate_prospects(id) ON DELETE CASCADE,
  owner_user_id text NOT NULL,
  audit_id uuid REFERENCES elevate_website_audits(id) ON DELETE SET NULL,
  version integer NOT NULL CHECK(version > 0),
  title varchar(220) NOT NULL,
  snapshot jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT elevate_prospect_reports_owner_prospect_version_uidx UNIQUE(owner_user_id,prospect_id,version)
);
CREATE INDEX IF NOT EXISTS elevate_prospect_reports_owner_prospect_created_idx
  ON elevate_prospect_reports(owner_user_id,prospect_id,created_at DESC);

CREATE OR REPLACE FUNCTION prevent_elevate_prospect_report_snapshot_update()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Prospect report snapshots are immutable; create a new report version instead.';
END;
$$;
DROP TRIGGER IF EXISTS elevate_prospect_reports_immutable_update ON elevate_prospect_reports;
CREATE TRIGGER elevate_prospect_reports_immutable_update
BEFORE UPDATE ON elevate_prospect_reports
FOR EACH ROW EXECUTE FUNCTION prevent_elevate_prospect_report_snapshot_update();

CREATE OR REPLACE FUNCTION create_elevate_prospect_report(
  p_prospect_id uuid,
  p_owner_user_id text,
  p_audit_id uuid,
  p_title varchar,
  p_snapshot jsonb
)
RETURNS TABLE(id uuid,version integer,title varchar,created_at timestamptz,audit_id uuid,snapshot jsonb)
LANGUAGE plpgsql
AS $$
DECLARE next_version integer;
BEGIN
  PERFORM pg_advisory_xact_lock(hashtextextended(p_owner_user_id || ':' || p_prospect_id::text, 0));
  SELECT COALESCE(MAX(r.version),0)+1 INTO next_version
    FROM elevate_prospect_reports r
    WHERE r.prospect_id=p_prospect_id AND r.owner_user_id=p_owner_user_id;
  RETURN QUERY
    INSERT INTO elevate_prospect_reports(prospect_id,owner_user_id,audit_id,version,title,snapshot)
    VALUES(p_prospect_id,p_owner_user_id,p_audit_id,next_version,p_title,p_snapshot)
    RETURNING elevate_prospect_reports.id,elevate_prospect_reports.version,elevate_prospect_reports.title,
      elevate_prospect_reports.created_at,elevate_prospect_reports.audit_id,elevate_prospect_reports.snapshot;
END;
$$;
