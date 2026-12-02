-- Align Price Checker paid plans with the public offer and prepare iKhokha payments.
-- This migration is intentionally additive: existing payment history is preserved.

begin;

alter table public.subscriptions
  alter column payment_provider set default 'ikhokha';

alter table public.payment_transactions
  alter column payment_provider set default 'ikhokha';

-- The website's current paid offer is Starter R49 / 15, Growth R99 / 50,
-- and Pro R149 / 100 marketplace searches per calendar month.
update public.billing_plans
set name = 'Starter', intro_price = 0, monthly_price = 49, currency = 'ZAR',
    is_active = true, display_order = 1, updated_at = now()
where code = 'starter';

update public.billing_plans
set name = 'Growth', intro_price = 0, monthly_price = 99, currency = 'ZAR',
    is_active = true, display_order = 2, updated_at = now()
where code = 'growth';

update public.billing_plans
set name = 'Pro', intro_price = 0, monthly_price = 149, currency = 'ZAR',
    is_active = true, display_order = 3, updated_at = now()
where code = 'pro';

update public.plan_search_allowances
set monthly_search_credits = case plan_code
  when 'starter' then 15
  when 'growth' then 50
  when 'pro' then 100
  else monthly_search_credits
end,
updated_at = now()
where plan_code in ('starter','growth','pro');

commit;
