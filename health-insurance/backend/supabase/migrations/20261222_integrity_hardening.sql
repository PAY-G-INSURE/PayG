-- Database-level guardrails for claim review values.
-- Apply after the base schema. The API validates this too, but the database
-- must remain safe if an admin tool or future service writes directly.
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.claims'::regclass
      and conname = 'claims_amount_approved_valid'
  ) then
    alter table public.claims
      add constraint claims_amount_approved_valid
      check ("amountApproved" >= 0 and "amountApproved" <= "amountClaimed");
  end if;
end;
$$;
