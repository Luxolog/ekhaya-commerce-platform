-- Atomic per-site collector rate limiting; minute buckets are retained briefly for operations.
CREATE TABLE IF NOT EXISTS elevate_tracking_rate_limits (
 site_id uuid NOT NULL REFERENCES elevate_tracking_sites(id) ON DELETE CASCADE,
 minute_bucket timestamptz NOT NULL,
 request_count integer NOT NULL DEFAULT 0 CHECK(request_count >= 0),
 PRIMARY KEY(site_id,minute_bucket)
);
CREATE INDEX IF NOT EXISTS elevate_tracking_rate_limits_bucket_idx ON elevate_tracking_rate_limits(minute_bucket);
