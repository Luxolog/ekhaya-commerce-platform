-- Remove the retired partner programme from operational data.
-- The migration preserves any financial/audit records if they exist; it deletes
-- the programme only when no referrals, commissions, statements, or partner user
-- are linked. Invitations and commission-rate rows cascade from the programme.
delete from public.partner_programs p
where p.partner_slug = 'saechamber'
  and p.partner_user_id is null
  and not exists (select 1 from public.partner_referrals r where r.partner_id = p.id)
  and not exists (select 1 from public.partner_commission_ledger c where c.partner_id = p.id)
  and not exists (select 1 from public.partner_monthly_statements s where s.partner_id = p.id);
