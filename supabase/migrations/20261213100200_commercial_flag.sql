-- One switch for the commercial bidding side of the app: the bid pipeline language, bid builder, projects,
-- pricing rules and the commercial metrics and goals. Off by default (residential first). Nothing is deleted:
-- turning it on brings everything back, and the commercial SQL, unit and browser tests keep running with it on.
-- Only the owner changes it. The app hides screens and actions when it is off; compliance documents, the cash
-- forecast and AI spend control are not part of it.

alter table public.business_profile add column commercial_enabled boolean not null default false;

create function private.set_commercial_enabled(p_enabled boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.require_owner();
  if p_enabled is null then
    raise exception 'choose on or off' using errcode = 'KC005';
  end if;
  update public.business_profile set commercial_enabled = p_enabled, updated_by = (select auth.uid()) where id;
  perform private.log_finance('settings', null, case when p_enabled then 'commercial_enabled' else 'commercial_disabled' end, '{}'::jsonb);
end;
$$;
create function public.set_commercial_enabled(p_enabled boolean)
returns void language sql volatile security invoker set search_path = ''
as $$ select private.set_commercial_enabled(p_enabled) $$;
revoke execute on function private.set_commercial_enabled(boolean), public.set_commercial_enabled(boolean) from public, anon;
grant execute on function private.set_commercial_enabled(boolean), public.set_commercial_enabled(boolean) to authenticated;
