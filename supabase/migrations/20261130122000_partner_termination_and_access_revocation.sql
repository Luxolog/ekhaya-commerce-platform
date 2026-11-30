alter table public.partner_programs
  drop constraint if exists partner_programs_status_check;
alter table public.partner_programs
  add constraint partner_programs_status_check
  check (status = any (array['pending'::text, 'active'::text, 'suspended'::text, 'terminated'::text]));

alter table public.partner_programs
  add column if not exists terminated_at timestamptz,
  add column if not exists termination_reason text,
  add column if not exists terminated_by uuid references auth.users(id);

drop policy if exists "Partners can view own program" on public.partner_programs;
create policy "Active partners can view own program"
  on public.partner_programs for select to authenticated
  using (partner_user_id = (select auth.uid()) and status = 'active');

drop policy if exists "Partners can view own referrals" on public.partner_referrals;
create policy "Active partners can view own referrals"
  on public.partner_referrals for select to authenticated
  using (exists (select 1 from public.partner_programs p
    where p.id = partner_referrals.partner_id
      and p.partner_user_id = (select auth.uid()) and p.status = 'active'));

drop policy if exists "Partners can view own commissions" on public.partner_commission_ledger;
create policy "Active partners can view own commissions"
  on public.partner_commission_ledger for select to authenticated
  using (exists (select 1 from public.partner_programs p
    where p.id = partner_commission_ledger.partner_id
      and p.partner_user_id = (select auth.uid()) and p.status = 'active'));

drop policy if exists "Partners can view own statements" on public.partner_monthly_statements;
create policy "Active partners can view own statements"
  on public.partner_monthly_statements for select to authenticated
  using (exists (select 1 from public.partner_programs p
    where p.id = partner_monthly_statements.partner_id
      and p.partner_user_id = (select auth.uid()) and p.status = 'active'));
