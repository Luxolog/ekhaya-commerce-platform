-- PayFast sandbox payment ledger for Ekhaya Elevate.
-- Apply only to the dedicated ELEVATE_DATABASE_URL database after review.
CREATE TABLE IF NOT EXISTS elevate_payfast_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  merchant_payment_id varchar(100) NOT NULL UNIQUE,
  payfast_payment_id varchar(100) UNIQUE,
  package_type varchar(20) NOT NULL CHECK (package_type IN ('individual','custom','complete')),
  module_codes jsonb NOT NULL,
  initial_amount_zar numeric(10,2) NOT NULL CHECK (initial_amount_zar >= 5),
  recurring_amount_zar numeric(10,2) NOT NULL CHECK (recurring_amount_zar >= 5),
  status varchar(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','complete','failed','cancelled')),
  subscription_token varchar(80),
  payer_email varchar(254),
  itn_payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_payfast_owner_created_idx
  ON elevate_payfast_transactions(owner_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS elevate_payfast_token_idx
  ON elevate_payfast_transactions(subscription_token);

-- A retried recurring ITN must never extend a paid period twice.
CREATE UNIQUE INDEX IF NOT EXISTS elevate_subscription_events_payfast_payment_once_idx
  ON elevate_subscription_events (event_type, (details->>'pf_payment_id'))
  WHERE details ? 'pf_payment_id' AND details->>'pf_payment_id' <> '';
