-- Ekhaya Elevate tracking, aligned to shared Supabase identities and commerce stores.
CREATE TABLE IF NOT EXISTS elevate_tracking_sites (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 owner_user_id text NOT NULL,
 store_id uuid,
 name varchar(180) NOT NULL,
 domain varchar(253) NOT NULL,
 public_key varchar(64) NOT NULL UNIQUE,
 verification_token varchar(64) NOT NULL,
 status varchar(24) NOT NULL DEFAULT 'pending_verification'
   CHECK (status IN ('pending_verification','active','paused')),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_tracking_sites_owner_idx ON elevate_tracking_sites(owner_user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS elevate_tracking_sites_store_idx ON elevate_tracking_sites(store_id);
CREATE TABLE IF NOT EXISTS elevate_tracking_events (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 site_id uuid NOT NULL REFERENCES elevate_tracking_sites(id) ON DELETE CASCADE,
 page_path varchar(2048) NOT NULL,
 page_title varchar(250),
 referrer_host varchar(253),
 utm_source varchar(120),
 utm_medium varchar(120),
 utm_campaign varchar(120),
 visitor_hash varchar(64) NOT NULL,
 session_hash varchar(64) NOT NULL,
 device_type varchar(20) NOT NULL CHECK(device_type IN ('mobile','tablet','desktop')),
 browser_family varchar(40),
 occurred_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_tracking_events_site_time_idx ON elevate_tracking_events(site_id,occurred_at DESC);
CREATE INDEX IF NOT EXISTS elevate_tracking_events_site_visitor_idx ON elevate_tracking_events(site_id,visitor_hash,occurred_at DESC);
CREATE INDEX IF NOT EXISTS elevate_tracking_events_site_session_idx ON elevate_tracking_events(site_id,session_hash,occurred_at DESC);
COMMENT ON TABLE elevate_tracking_events IS 'Consent-based, pseudonymous page-view events; raw IP, user-agent and query strings are not retained.';
