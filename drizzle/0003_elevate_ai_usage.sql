-- Usage evidence for Elevate AI generation. Billing/quota enforcement is added only
-- after product allowances are finalised; this ledger records provider usage now.
CREATE TABLE IF NOT EXISTS elevate_ai_usage_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  feature_code varchar(80) NOT NULL,
  model varchar(120) NOT NULL,
  input_tokens integer,
  output_tokens integer,
  status varchar(20) NOT NULL DEFAULT 'completed' CHECK (status IN ('completed','failed')),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_ai_usage_owner_time_idx
  ON elevate_ai_usage_events (owner_user_id, created_at DESC);
