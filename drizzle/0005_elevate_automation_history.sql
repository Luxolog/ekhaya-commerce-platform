CREATE TABLE IF NOT EXISTS elevate_automation_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id text NOT NULL,
  automation_rule_id uuid REFERENCES elevate_automation_rules(id) ON DELETE CASCADE,
  status varchar(20) NOT NULL CHECK (status IN ('queued','succeeded','failed','skipped')),
  trigger_summary text NOT NULL DEFAULT '',
  action_summary text NOT NULL DEFAULT '',
  error_message text NOT NULL DEFAULT '',
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS elevate_automation_runs_owner_time_idx
  ON elevate_automation_runs (owner_user_id, created_at DESC);
COMMENT ON TABLE elevate_automation_runs IS 'Audit history for future approved automation execution. No execution worker is enabled by this migration.';
