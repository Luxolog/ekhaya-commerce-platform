CREATE TABLE IF NOT EXISTS elevate_google_oauth_states (
  state_hash TEXT PRIMARY KEY,
  owner_user_id UUID NOT NULL,
  service TEXT NOT NULL CHECK (service IN ('business_profile', 'analytics')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS elevate_google_oauth_states_expiry_idx
  ON elevate_google_oauth_states (expires_at);

CREATE TABLE IF NOT EXISTS elevate_google_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id UUID NOT NULL,
  service TEXT NOT NULL CHECK (service IN ('business_profile', 'analytics')),
  google_email TEXT,
  encrypted_tokens TEXT NOT NULL,
  granted_scopes TEXT[] NOT NULL DEFAULT '{}',
  connected_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (owner_user_id, service)
);

CREATE INDEX IF NOT EXISTS elevate_google_connections_owner_idx
  ON elevate_google_connections (owner_user_id);
