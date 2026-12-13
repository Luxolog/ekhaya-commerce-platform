-- Ekhaya Elevate prospect pipeline foundation.
-- Uses the existing Elevate owner_user_id identity (Supabase auth user ID).
-- No standalone users/auth tables or deployment OTP are introduced.
CREATE TABLE IF NOT EXISTS elevate_prospects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  name varchar(180) NOT NULL,
  website_url text,
  normalized_domain varchar(253),
  email varchar(254),
  phone varchar(40),
  industry varchar(120),
  location varchar(180),
  stage varchar(32) NOT NULL DEFAULT 'new_lead'
    CHECK (stage IN ('new_lead','researching','audit_completed','report_sent','contacted','meeting_scheduled','proposal_sent','negotiation','converted','not_interested','lost')),
  lead_source varchar(80),
  estimated_value numeric(12,2) CHECK (estimated_value IS NULL OR estimated_value >= 0),
  notes text,
  next_follow_up_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_prospects_owner_stage_idx ON elevate_prospects(owner_user_id,stage,updated_at DESC);
CREATE INDEX IF NOT EXISTS elevate_prospects_owner_domain_idx ON elevate_prospects(owner_user_id,normalized_domain);
CREATE INDEX IF NOT EXISTS elevate_prospects_followup_idx ON elevate_prospects(owner_user_id,next_follow_up_at) WHERE next_follow_up_at IS NOT NULL;
COMMENT ON TABLE elevate_prospects IS 'Tenant-scoped prospect pipeline records for Ekhaya Elevate; identity is the authenticated platform user.';
