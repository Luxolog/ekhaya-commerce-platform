-- Store bounded, consent-based page duration in seconds.
ALTER TABLE elevate_tracking_events ADD COLUMN IF NOT EXISTS duration_seconds integer NOT NULL DEFAULT 0 CHECK (duration_seconds >= 0 AND duration_seconds <= 14400);
CREATE INDEX IF NOT EXISTS elevate_tracking_events_site_duration_idx ON elevate_tracking_events(site_id,duration_seconds DESC);
