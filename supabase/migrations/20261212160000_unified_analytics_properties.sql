create table if not exists public.analytics_properties (
 id uuid primary key default gen_random_uuid(), public_key uuid not null unique default gen_random_uuid(),
 property_kind text not null check (property_kind in ('ekhaya_site','hub_store','elevate_business','elevate_prospect')),
 display_name text not null check (char_length(display_name) between 1 and 160),
 canonical_url text not null check (char_length(canonical_url) <= 2048),
 merchant_id uuid, store_id uuid, owner_user_id uuid,
 tracking_status text not null default 'not_installed' check (tracking_status in ('not_installed','pending_consent','active','paused','revoked')),
 consent_required boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
 check ((property_kind = 'hub_store' and store_id is not null) or property_kind <> 'hub_store')
);
create index if not exists analytics_properties_store_idx on public.analytics_properties(store_id);
create index if not exists analytics_properties_merchant_idx on public.analytics_properties(merchant_id);
create index if not exists analytics_properties_owner_idx on public.analytics_properties(owner_user_id);
alter table public.analytics_properties enable row level security;
revoke all on public.analytics_properties from anon, authenticated;
grant all on public.analytics_properties to service_role;
alter table public.website_analytics_events
 add column if not exists property_id uuid references public.analytics_properties(id) on delete cascade,
 add column if not exists device_class text check (device_class is null or device_class in ('mobile','desktop','tablet','unknown')),
 add column if not exists page_title text check (page_title is null or char_length(page_title) <= 200);
create index if not exists website_analytics_property_created_idx on public.website_analytics_events(property_id, created_at desc);
create index if not exists website_analytics_property_visitor_idx on public.website_analytics_events(property_id, visitor_id, created_at desc);
create or replace function public.record_property_analytics_event(p_event jsonb) returns boolean
language plpgsql security definer set search_path = public, pg_temp as $$
declare v_property public.analytics_properties%rowtype; v_event_id uuid; v_visitor_id uuid; v_session_id uuid; v_event_type text; v_page_path text; v_origin text; v_expected_origin text;
begin
 if jsonb_typeof(p_event) <> 'object' then raise exception 'invalid event'; end if;
 if coalesce(p_event->>'consent_granted','false') <> 'true' then raise exception 'analytics consent required'; end if;
 begin v_event_id := (p_event->>'event_id')::uuid; v_visitor_id := (p_event->>'visitor_id')::uuid; v_session_id := (p_event->>'session_id')::uuid;
 exception when others then raise exception 'invalid event identifiers'; end;
 select * into v_property from public.analytics_properties where public_key = (p_event->>'property_key')::uuid and tracking_status in ('pending_consent','active') and consent_required = true;
 if not found then raise exception 'analytics property unavailable'; end if;
 v_origin := lower(left(coalesce(p_event->>'origin',''),512));
 v_expected_origin := lower(substring(v_property.canonical_url from '^[A-Za-z][A-Za-z0-9+.-]*://[^/]+'));
 if v_expected_origin is null or v_origin is distinct from v_expected_origin then
   raise exception 'analytics origin mismatch';
 end if;
 v_event_type := p_event->>'event_type';
 if v_event_type is null or v_event_type not in ('page_view','service_click') then raise exception 'invalid event type'; end if;
 v_page_path := left(regexp_replace(coalesce(p_event->>'page_path',''), '[<>[:cntrl:]]', '', 'g'),240);
 if v_page_path = '' or left(v_page_path,2) = '//' then raise exception 'invalid page path'; end if;
 insert into public.website_analytics_events(event_id,visitor_id,session_id,event_type,page_path,service_key,source,medium,campaign,referrer_host,property_id,device_class,page_title)
 values(v_event_id,v_visitor_id,v_session_id,v_event_type,v_page_path,
 case when v_event_type='service_click' then nullif(left(p_event->>'service_key',32),'') else null end,
 nullif(left(p_event->>'source',100),''),nullif(left(p_event->>'medium',100),''),nullif(left(p_event->>'campaign',120),''),
 nullif(left(p_event->>'referrer_host',160),''),v_property.id,
 case when p_event->>'device_class' in ('mobile','desktop','tablet') then p_event->>'device_class' else 'unknown' end,
 nullif(left(regexp_replace(coalesce(p_event->>'page_title',''),'[<>[:cntrl:]]','','g'),200),''))
 on conflict(event_id) do nothing;
 return true;
end $$;
revoke all on function public.record_property_analytics_event(jsonb) from public;
grant execute on function public.record_property_analytics_event(jsonb) to anon, authenticated;
