-- Owner-controlled Elevate access overrides. This table affects Elevate only.
CREATE TABLE IF NOT EXISTS elevate_access_overrides (
  owner_user_id text PRIMARY KEY,
  is_suspended boolean NOT NULL DEFAULT false,
  reason text NOT NULL,
  updated_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_access_overrides_suspended_idx
  ON elevate_access_overrides (is_suspended, updated_at DESC);
COMMENT ON TABLE elevate_access_overrides IS 'Owner-authorized Elevate access holds; does not alter Hub, POS or Price Checker entitlements.';

CREATE TABLE IF NOT EXISTS elevate_owner_integration_nonces (
  nonce varchar(36) PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_owner_integration_nonces_created_idx
  ON elevate_owner_integration_nonces (created_at);
