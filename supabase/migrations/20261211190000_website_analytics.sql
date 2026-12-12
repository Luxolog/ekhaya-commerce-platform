-- First-party website analytics. No direct identifiers, IP addresses, names or email addresses are stored.
create table if not exists public.website_analytics_events (
  id bigint generated always as identity primary key,
  event_id uuid not null unique,
  visitor_id uuid not null,
  session_id uuid not null,
  event_type text not null check (event_type in ('page_view','service_click','registration','merchant_activation','purchase')),
  page_path text not null check (char_length(page_path) between 1 and 240),
  service_key text check (service_key is null or service_key in ('ekhaya_hub','ekhaya_pos','price_checker','digital_solutions','other')),
  source text check (source is null or char_length(source) <= 100),
  medium text check (medium is null or char_length(medium) <= 100),
  campaign text check (campaign is null or char_length(campaign) <= 120),
  referrer_host text check (referrer_host is null or char_length(referrer_host) <= 160),
  created_at timestamptz not null default now()
);

create index if not exists website_analytics_events_created_at_idx on public.website_analytics_events (created_at desc);
create index if not exists website_analytics_events_visitor_created_idx on public.website_analytics_events (visitor_id, created_at desc);
create index if not exists website_analytics_events_type_created_idx on public.website_analytics_events (event_type, created_at desc);
create index if not exists website_analytics_events_service_created_idx on public.website_analytics_events (service_key, created_at desc);

alter table public.website_analytics_events enable row level security;
revoke all on table public.website_analytics_events from anon, authenticated;
grant all on table public.website_analytics_events to service_role;

comment on table public.website_analytics_events is 'Consent-based first-party anonymous website analytics. No IP address, name, email, or user account identifier is stored.';
