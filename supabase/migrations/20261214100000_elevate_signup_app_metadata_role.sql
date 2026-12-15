-- Grant Elevate access from the signup request only at account creation.
-- User-editable user_metadata is never an authorization source after signup.
-- This migration is for review; do not apply to production without explicit approval.

create or replace function private.grant_elevate_role_on_signup()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_roles jsonb;
begin
  if coalesce(new.raw_user_meta_data ->> 'product', '') = 'elevate' then
    current_roles := case
      when jsonb_typeof(new.raw_app_meta_data -> 'roles') = 'array'
        then new.raw_app_meta_data -> 'roles'
      else '[]'::jsonb
    end;

    if not (current_roles ? 'elevate') then
      current_roles := current_roles || jsonb_build_array('elevate');
    end if;

    new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('roles', current_roles);
  end if;

  return new;
end;
$$;

revoke all on function private.grant_elevate_role_on_signup() from public, anon, authenticated;

drop trigger if exists on_auth_user_created_grant_elevate_role on auth.users;
create trigger on_auth_user_created_grant_elevate_role
before insert on auth.users
for each row execute function private.grant_elevate_role_on_signup();

-- One-time compatibility backfill for accounts that were created as Elevate
-- before this trusted app_metadata grant existed.
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || jsonb_build_object(
    'roles',
    case
      when coalesce(raw_app_meta_data -> 'roles', '[]'::jsonb) ? 'elevate'
        then coalesce(raw_app_meta_data -> 'roles', '[]'::jsonb)
      else coalesce(raw_app_meta_data -> 'roles', '[]'::jsonb) || jsonb_build_array('elevate')
    end
  )
where raw_user_meta_data ->> 'product' = 'elevate'
  and jsonb_typeof(coalesce(raw_app_meta_data -> 'roles', '[]'::jsonb)) = 'array'
  and not (coalesce(raw_app_meta_data -> 'roles', '[]'::jsonb) ? 'elevate');
