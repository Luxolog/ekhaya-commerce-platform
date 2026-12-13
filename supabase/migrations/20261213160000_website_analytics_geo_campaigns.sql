-- Enrich consent-based website analytics with coarse Vercel geolocation and campaign attribution.
-- Raw IP addresses are never stored. Location is limited to country/region/city supplied by the hosting edge.
alter table public.website_analytics_events
  add column if not exists country_code text,
  add column if not exists region text,
  add column if not exists city text,
  add column if not exists utm_content text,
  add column if not exists utm_term text;

create index if not exists website_analytics_events_geo_created_idx
  on public.website_analytics_events (country_code, region, city, created_at desc);
create index if not exists website_analytics_events_campaign_created_idx
  on public.website_analytics_events (source, medium, campaign, created_at desc);

create or replace function public.record_property_analytics_event(p_event jsonb)
returns boolean
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_property public.analytics_properties%rowtype;
  v_event_id uuid;
  v_visitor_id uuid;
  v_session_id uuid;
  v_event_type text;
  v_page_path text;
  v_origin text;
  v_expected_origin text;
  v_expected_path text;
  v_rate_count integer;
  v_minute timestamptz;
begin
  if jsonb_typeof(p_event) <> 'object' then raise exception 'invalid event'; end if;
  if coalesce(p_event->>'consent_granted','false') <> 'true' then raise exception 'analytics consent required'; end if;
  begin
    v_event_id := (p_event->>'event_id')::uuid;
    v_visitor_id := (p_event->>'visitor_id')::uuid;
    v_session_id := (p_event->>'session_id')::uuid;
  exception when others then raise exception 'invalid event identifiers'; end;
  select * into v_property from public.analytics_properties
   where public_key = (p_event->>'property_key')::uuid
     and tracking_status in ('pending_consent','active') and consent_required = true;
  if not found then raise exception 'analytics property unavailable'; end if;
  v_origin := lower(left(coalesce(p_event->>'origin',''),512));
  v_expected_origin := lower(substring(v_property.canonical_url from '^[A-Za-z][A-Za-z0-9+.-]*://[^/]+'));
  if v_expected_origin is null or v_origin is distinct from v_expected_origin then raise exception 'analytics origin mismatch'; end if;
  v_event_type := p_event->>'event_type';
  if v_event_type is null or v_event_type not in ('page_view','service_click') then raise exception 'invalid event type'; end if;
  v_page_path := left(regexp_replace(coalesce(p_event->>'page_path',''),'[<>[:cntrl:]]','','g'),240);
  if v_page_path = '' or left(v_page_path,2) = '//' then raise exception 'invalid page path'; end if;
  v_expected_path := substring(v_property.canonical_url from '^https?://[^/]+(/.*)$');
  if v_property.property_kind = 'hub_store' and v_expected_path is not null
     and v_page_path is distinct from v_expected_path
     and left(v_page_path,char_length(v_expected_path)+1) is distinct from v_expected_path||'/'
  then raise exception 'analytics store path mismatch'; end if;
  v_minute := date_trunc('minute',now());
  insert into public.analytics_property_rate_limits(property_id,window_started_at,event_count)
  values(v_property.id,v_minute,1)
  on conflict(property_id) do update set
    window_started_at = case when public.analytics_property_rate_limits.window_started_at < v_minute then v_minute else public.analytics_property_rate_limits.window_started_at end,
    event_count = case when public.analytics_property_rate_limits.window_started_at < v_minute then 1 else public.analytics_property_rate_limits.event_count+1 end
  returning event_count into v_rate_count;
  if v_rate_count > 1200 then raise exception 'analytics property rate limit exceeded'; end if;
  insert into public.website_analytics_events
    (event_id,visitor_id,session_id,event_type,page_path,service_key,source,medium,campaign,referrer_host,
     property_id,device_class,page_title,country_code,region,city,utm_content,utm_term)
  values
    (v_event_id,v_visitor_id,v_session_id,v_event_type,v_page_path,
     case when v_event_type='service_click' then nullif(left(p_event->>'service_key',32),'') else null end,
     nullif(left(p_event->>'source',100),''),nullif(left(p_event->>'medium',100),''),
     nullif(left(p_event->>'campaign',120),''),nullif(left(p_event->>'referrer_host',160),''),v_property.id,
     case when p_event->>'device_class' in('mobile','desktop','tablet') then p_event->>'device_class' else 'unknown' end,
     nullif(left(regexp_replace(coalesce(p_event->>'page_title',''),'[<>[:cntrl:]]','','g'),200),''),
     nullif(left(p_event->>'country_code',2),''),nullif(left(p_event->>'region',100),''),
     nullif(left(p_event->>'city',100),''),nullif(left(p_event->>'utm_content',120),''),nullif(left(p_event->>'utm_term',120),''))
  on conflict(event_id) do nothing;
  return true;
end;
$$;

revoke all on function public.record_property_analytics_event(jsonb) from public;
grant execute on function public.record_property_analytics_event(jsonb) to anon, authenticated, service_role;
