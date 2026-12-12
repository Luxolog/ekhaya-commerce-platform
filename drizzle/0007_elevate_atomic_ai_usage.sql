-- Atomic Ekhaya Elevate AI reservations and persistence.
-- Apply to the dedicated Elevate test branch first; never to production without approval.

CREATE OR REPLACE FUNCTION elevate_reserve_ai_usage(
  p_owner_user_id text,
  p_request_id uuid,
  p_per_minute_limit integer,
  p_monthly_limit integer
) RETURNS date
LANGUAGE plpgsql
AS $$
DECLARE
  v_usage_month date := date_trunc('month', now())::date;
  v_rate_count integer;
BEGIN
  IF p_per_minute_limit < 1 OR p_monthly_limit < 1 THEN
    RAISE EXCEPTION 'INVALID_AI_LIMITS';
  END IF;

  INSERT INTO elevate_ai_rate_windows (owner_user_id, window_start, request_count)
  VALUES (p_owner_user_id, date_trunc('minute', now()), 1)
  ON CONFLICT (owner_user_id, window_start)
  DO UPDATE SET request_count = elevate_ai_rate_windows.request_count + 1
  WHERE elevate_ai_rate_windows.request_count < p_per_minute_limit
  RETURNING request_count INTO v_rate_count;

  IF v_rate_count IS NULL THEN
    RAISE EXCEPTION 'AI_RATE_LIMITED';
  END IF;

  INSERT INTO elevate_ai_usage_monthly
    (owner_user_id, usage_month, monthly_limit, reserved_requests, used_requests)
  VALUES (p_owner_user_id, v_usage_month, p_monthly_limit, 1, 0)
  ON CONFLICT (owner_user_id, usage_month)
  DO UPDATE SET
    reserved_requests = elevate_ai_usage_monthly.reserved_requests + 1,
    monthly_limit = EXCLUDED.monthly_limit,
    updated_at = now()
  WHERE elevate_ai_usage_monthly.used_requests + elevate_ai_usage_monthly.reserved_requests
    < EXCLUDED.monthly_limit
  RETURNING usage_month INTO v_usage_month;

  IF v_usage_month IS NULL THEN
    RAISE EXCEPTION 'AI_QUOTA_EXCEEDED';
  END IF;

  RETURN v_usage_month;
END;
$$;

CREATE OR REPLACE FUNCTION elevate_release_ai_usage(
  p_owner_user_id text,
  p_usage_month date,
  p_request_id uuid,
  p_feature_code varchar,
  p_model varchar,
  p_error_code varchar
) RETURNS boolean
LANGUAGE plpgsql
AS $$
DECLARE
  v_inserted integer;
BEGIN
  INSERT INTO elevate_ai_usage_events
    (owner_user_id, feature_code, model, status, request_id, error_code)
  VALUES (p_owner_user_id, p_feature_code, p_model, 'failed', p_request_id, left(p_error_code, 80))
  ON CONFLICT (request_id) WHERE request_id IS NOT NULL DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted = 0 THEN
    RETURN false;
  END IF;

  UPDATE elevate_ai_usage_monthly
  SET reserved_requests = GREATEST(reserved_requests - 1, 0), updated_at = now()
  WHERE owner_user_id = p_owner_user_id AND usage_month = p_usage_month;

  RETURN true;
END;
$$;

CREATE OR REPLACE FUNCTION elevate_save_generated_draft(
  p_owner_user_id text,
  p_usage_month date,
  p_request_id uuid,
  p_feature_code varchar,
  p_model varchar,
  p_input_tokens integer,
  p_output_tokens integer,
  p_channel varchar,
  p_content_type varchar,
  p_title varchar,
  p_body text,
  p_metadata jsonb
) RETURNS SETOF elevate_content_drafts
LANGUAGE plpgsql
AS $$
DECLARE
  v_draft elevate_content_drafts%ROWTYPE;
  v_inserted integer;
BEGIN
  INSERT INTO elevate_ai_usage_events
    (owner_user_id, feature_code, model, input_tokens, output_tokens, status, request_id)
  VALUES (p_owner_user_id, p_feature_code, p_model, p_input_tokens, p_output_tokens, 'completed', p_request_id)
  ON CONFLICT (request_id) WHERE request_id IS NOT NULL DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted = 0 THEN
    RAISE EXCEPTION 'AI_REQUEST_ALREADY_FINALIZED';
  END IF;

  INSERT INTO elevate_content_drafts
    (owner_user_id, channel, content_type, title, body, metadata)
  VALUES (p_owner_user_id, p_channel, p_content_type, p_title, p_body, p_metadata)
  RETURNING * INTO v_draft;

  UPDATE elevate_ai_usage_monthly
  SET reserved_requests = GREATEST(reserved_requests - 1, 0),
      used_requests = used_requests + 1,
      input_tokens = input_tokens + COALESCE(p_input_tokens, 0),
      output_tokens = output_tokens + COALESCE(p_output_tokens, 0),
      updated_at = now()
  WHERE owner_user_id = p_owner_user_id AND usage_month = p_usage_month;

  INSERT INTO elevate_analytics_events (owner_user_id, event_type, source, metadata)
  VALUES (p_owner_user_id, 'content_generated', 'elevate_ai',
    jsonb_build_object('draft_id', v_draft.id, 'channel', p_channel));

  RETURN NEXT v_draft;
END;
$$;

CREATE OR REPLACE FUNCTION elevate_save_weekly_plan(
  p_owner_user_id text,
  p_usage_month date,
  p_request_id uuid,
  p_feature_code varchar,
  p_model varchar,
  p_input_tokens integer,
  p_output_tokens integer,
  p_entries jsonb
) RETURNS TABLE(id uuid, content_draft_id uuid, platform varchar, title varchar, scheduled_for timestamptz, status varchar)
LANGUAGE plpgsql
AS $$
DECLARE
  v_entry jsonb;
  v_draft elevate_content_drafts%ROWTYPE;
  v_calendar elevate_content_calendar_entries%ROWTYPE;
  v_inserted integer;
  v_count integer := 0;
BEGIN
  IF jsonb_typeof(p_entries) <> 'array' OR jsonb_array_length(p_entries) <> 7 THEN
    RAISE EXCEPTION 'INVALID_WEEKLY_PLAN';
  END IF;

  INSERT INTO elevate_ai_usage_events
    (owner_user_id, feature_code, model, input_tokens, output_tokens, status, request_id)
  VALUES (p_owner_user_id, p_feature_code, p_model, p_input_tokens, p_output_tokens, 'completed', p_request_id)
  ON CONFLICT (request_id) WHERE request_id IS NOT NULL DO NOTHING;

  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted = 0 THEN
    RAISE EXCEPTION 'AI_REQUEST_ALREADY_FINALIZED';
  END IF;

  FOR v_entry IN SELECT value FROM jsonb_array_elements(p_entries)
  LOOP
    INSERT INTO elevate_content_drafts (owner_user_id, channel, content_type, title, body, metadata)
    VALUES (
      p_owner_user_id,
      v_entry->>'platform',
      'social_post',
      left(v_entry->>'title', 240),
      v_entry->>'body',
      jsonb_build_object('source','elevate_weekly_plan','scheduled_for',v_entry->>'scheduled_for')
    )
    RETURNING * INTO v_draft;

    INSERT INTO elevate_content_calendar_entries
      (owner_user_id, content_draft_id, platform, title, scheduled_for, status, notes)
    VALUES (
      p_owner_user_id, v_draft.id, v_entry->>'platform', left(v_entry->>'title',240),
      (v_entry->>'scheduled_for')::timestamptz, 'draft',
      'AI-generated weekly plan. Review and approve before use.'
    )
    RETURNING * INTO v_calendar;

    id := v_calendar.id;
    content_draft_id := v_calendar.content_draft_id;
    platform := v_calendar.platform;
    title := v_calendar.title;
    scheduled_for := v_calendar.scheduled_for;
    status := v_calendar.status;
    RETURN NEXT;
    v_count := v_count + 1;
  END LOOP;

  UPDATE elevate_ai_usage_monthly
  SET reserved_requests = GREATEST(reserved_requests - 1, 0),
      used_requests = used_requests + 1,
      input_tokens = input_tokens + COALESCE(p_input_tokens, 0),
      output_tokens = output_tokens + COALESCE(p_output_tokens, 0),
      updated_at = now()
  WHERE owner_user_id = p_owner_user_id AND usage_month = p_usage_month;

  INSERT INTO elevate_analytics_events (owner_user_id, event_type, source, metadata)
  VALUES (p_owner_user_id, 'weekly_plan_generated', 'elevate_ai', jsonb_build_object('count', v_count));
END;
$$;


CREATE OR REPLACE FUNCTION elevate_save_market_report(
  p_owner_user_id text,
  p_usage_month date,
  p_request_id uuid,
  p_feature_code varchar,
  p_model varchar,
  p_input_tokens integer,
  p_output_tokens integer,
  p_query text,
  p_findings jsonb
) RETURNS SETOF elevate_marketing_research_reports
LANGUAGE plpgsql
AS $$
DECLARE
  v_report elevate_marketing_research_reports%ROWTYPE;
  v_inserted integer;
BEGIN
  INSERT INTO elevate_ai_usage_events
    (owner_user_id, feature_code, model, input_tokens, output_tokens, status, request_id)
  VALUES (p_owner_user_id, p_feature_code, p_model, p_input_tokens, p_output_tokens, 'completed', p_request_id)
  ON CONFLICT (request_id) WHERE request_id IS NOT NULL DO NOTHING;
  GET DIAGNOSTICS v_inserted = ROW_COUNT;
  IF v_inserted = 0 THEN RAISE EXCEPTION 'AI_REQUEST_ALREADY_FINALIZED'; END IF;

  INSERT INTO elevate_marketing_research_reports
    (owner_user_id, report_type, query, findings, sources, evidence_type)
  VALUES (p_owner_user_id, 'ai_market_analysis', p_query, p_findings, '[]'::jsonb, 'ai_analysis')
  RETURNING * INTO v_report;

  UPDATE elevate_ai_usage_monthly
  SET reserved_requests = GREATEST(reserved_requests - 1, 0),
      used_requests = used_requests + 1,
      input_tokens = input_tokens + COALESCE(p_input_tokens, 0),
      output_tokens = output_tokens + COALESCE(p_output_tokens, 0),
      updated_at = now()
  WHERE owner_user_id = p_owner_user_id AND usage_month = p_usage_month;

  INSERT INTO elevate_analytics_events (owner_user_id, event_type, source, metadata)
  VALUES (p_owner_user_id, 'market_analysis_generated', 'elevate_ai', jsonb_build_object('report_id', v_report.id));
  RETURN NEXT v_report;
END;
$$;
