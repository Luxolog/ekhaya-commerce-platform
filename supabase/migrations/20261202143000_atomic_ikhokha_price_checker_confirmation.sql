-- Atomically confirm an independently verified iKhokha payment,
-- activate its subscription, and allocate its paid search credits.
create or replace function public.confirm_ikhokha_price_checker_payment(
  p_payment_transaction_id uuid,
  p_paylink_id text,
  p_verified_amount_cents bigint
) returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tx record;
  v_plan text;
  v_credits integer;
  v_now timestamptz := now();
begin
  select id, user_id, subscription_id, amount, currency, status,
         provider_payment_id, merchant_reference, payment_provider
    into v_tx
  from public.payment_transactions
  where id = p_payment_transaction_id
  for update;

  if not found
     or v_tx.payment_provider <> 'ikhokha'
     or v_tx.currency <> 'ZAR'
     or v_tx.provider_payment_id is distinct from p_paylink_id
     or round(v_tx.amount * 100)::bigint <> p_verified_amount_cents
     or v_tx.status not in ('pending', 'paid') then
    return false;
  end if;

  if v_tx.amount = 49 then
    v_plan := 'starter'; v_credits := 15;
  elsif v_tx.amount = 99 then
    v_plan := 'growth'; v_credits := 50;
  elsif v_tx.amount = 149 then
    v_plan := 'pro'; v_credits := 100;
  else
    return false;
  end if;

  if v_tx.status = 'pending' then
    update public.payment_transactions
      set status = 'paid', paid_at = v_now,
          provider_response = coalesce(provider_response, '{}'::jsonb)
            || jsonb_build_object('paylinkID', p_paylink_id,
                                  'verified_amount_cents', p_verified_amount_cents)
    where id = v_tx.id;
  end if;

  update public.subscriptions
    set status = 'active',
        current_period_start = coalesce(current_period_start, v_now),
        current_period_end = case
          when status = 'active' and current_period_end > v_now then current_period_end
          else v_now + interval '30 days'
        end,
        intro_payment_completed_at = coalesce(intro_payment_completed_at, v_now)
  where id = v_tx.subscription_id
    and user_id = v_tx.user_id;

  if not found then
    raise exception 'Subscription for verified payment was not found';
  end if;

  perform public.grant_paid_search_credits(
    v_tx.user_id, v_plan, v_credits, v_tx.merchant_reference, v_tx.id
  );

  return true;
end;
$$;

revoke all on function public.confirm_ikhokha_price_checker_payment(uuid, text, bigint)
  from public, anon, authenticated;
grant execute on function public.confirm_ikhokha_price_checker_payment(uuid, text, bigint)
  to service_role;
