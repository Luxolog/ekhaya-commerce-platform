-- Ekhaya Elevate independent identity and session boundary.
-- Apply only to ELEVATE_DATABASE_URL. Does not touch Supabase Auth or Price Checker.
CREATE TABLE IF NOT EXISTS elevate_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email varchar(320) NOT NULL,
  email_normalized varchar(320) NOT NULL UNIQUE,
  full_name varchar(160) NOT NULL DEFAULT '',
  password_hash text NOT NULL,
  status varchar(24) NOT NULL DEFAULT 'pending_verification'
    CHECK (status IN ('pending_verification','active','suspended')),
  email_verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS elevate_auth_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES elevate_users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_used_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_auth_sessions_user_idx ON elevate_auth_sessions(user_id);
CREATE INDEX IF NOT EXISTS elevate_auth_sessions_expiry_idx ON elevate_auth_sessions(expires_at);
CREATE TABLE IF NOT EXISTS elevate_email_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES elevate_users(id) ON DELETE CASCADE,
  token_hash text NOT NULL UNIQUE,
  purpose varchar(24) NOT NULL CHECK (purpose IN ('verify_email','password_reset')),
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_email_tokens_user_purpose_idx ON elevate_email_tokens(user_id,purpose,created_at DESC);
-- No foreign keys from Elevate users to Hub, Price Checker, or Supabase auth.users.
