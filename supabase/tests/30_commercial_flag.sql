-- The commercial flag: off by default, changed only by the owner (not admins, staff or cleaners), logged.
-- Always rolls back; any ALLOWED(BAD) is a failure.
do $$
declare
  own uuid := gen_random_uuid(); adm uuid := gen_random_uuid(); stf uuid := gen_random_uuid(); cln uuid := gen_random_uuid(); a1 uuid;
  r text := ''; n int;
begin
  insert into auth.users (id, email, aud, role) values
    (own, 'o@test.invalid', 'authenticated', 'authenticated'), (adm, 'a@test.invalid', 'authenticated', 'authenticated'),
    (stf, 's@test.invalid', 'authenticated', 'authenticated'), (cln, 'c@test.invalid', 'authenticated', 'authenticated');
  insert into public.subcontractors (display_name, pay_rate_bps, status) values ('Ana', 4000, 'active') returning id into a1;
  insert into public.profiles (user_id, role, full_name, subcontractor_id) values (own, 'owner', 'O', null), (adm, 'admin', 'A', null), (stf, 'staff', 'S', null), (cln, 'subcontractor', 'Ana', a1);

  -- a fresh database ships with it off; a live one may have been switched, so test the default through the column
  select count(*) into n from information_schema.columns where table_schema = 'public' and table_name = 'business_profile' and column_name = 'commercial_enabled' and column_default = 'false';
  r := r || case when n = 1 then 'DEFAULT_OFF ok; ' else 'DEFAULT_OFF ALLOWED(BAD); ' end;
  update public.business_profile set commercial_enabled = false;

  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  begin perform public.set_commercial_enabled(true); r := r || 'ADMIN_SET ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'ADMIN_SET refused; '; end;
  begin update public.business_profile set commercial_enabled = true; r := r || 'ADMIN_DIRECT ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'ADMIN_DIRECT refused; '; end;

  perform set_config('request.jwt.claims', json_build_object('sub', stf, 'role', 'authenticated')::text, true);
  begin perform public.set_commercial_enabled(true); r := r || 'STAFF_SET ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'STAFF_SET refused; '; end;
  select count(*) into n from public.business_profile where not commercial_enabled;
  r := r || case when n = 1 then 'STAFF_READS_FLAG ok; ' else 'STAFF_READS_FLAG ALLOWED(BAD); ' end;

  perform set_config('request.jwt.claims', json_build_object('sub', cln, 'role', 'authenticated')::text, true);
  begin perform public.set_commercial_enabled(true); r := r || 'CLEANER_SET ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'CLEANER_SET refused; '; end;
  select count(*) into n from public.business_profile;
  r := r || case when n = 0 then 'CLEANER_READ ok; ' else 'CLEANER_READ ALLOWED(BAD); ' end;

  perform set_config('request.jwt.claims', json_build_object('sub', own, 'role', 'authenticated')::text, true);
  perform public.set_commercial_enabled(true);
  select count(*) into n from public.business_profile where commercial_enabled;
  r := r || case when n = 1 then 'OWNER_ON ok; ' else 'OWNER_ON ALLOWED(BAD); ' end;
  perform public.set_commercial_enabled(false);
  select count(*) into n from public.business_profile where not commercial_enabled;
  r := r || case when n = 1 then 'OWNER_OFF ok; ' else 'OWNER_OFF ALLOWED(BAD); ' end;
  select count(*) into n from public.finance_log where entity = 'settings' and action in ('commercial_enabled', 'commercial_disabled') and actor_user_id = own;
  r := r || case when n = 2 then 'LOGGED ok; ' else 'LOGGED ALLOWED(BAD); ' end;
  begin perform public.set_commercial_enabled(null); r := r || 'NULL ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'NULL refused; '; end;

  execute 'reset role';
  begin
    set local role anon;
    perform public.set_commercial_enabled(true); r := r || 'ANON ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'ANON refused; '; end;

  raise exception 'RESULTS: %', r;
end;
$$;
