-- Atomic per-owner PageSpeed quota buckets.
CREATE TABLE IF NOT EXISTS elevate_performance_limits (
 owner_user_id text NOT NULL,
 window_start timestamptz NOT NULL,
 request_count integer NOT NULL DEFAULT 0 CHECK(request_count >= 0),
 PRIMARY KEY(owner_user_id,window_start)
);
