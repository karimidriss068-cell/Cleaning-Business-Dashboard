-- Business profile: the service area is read by the office, written only by owner/admin through the function,
-- validated, and closed to cleaners and anon. Always rolls back; any ALLOWED(BAD) is a failure.
do $$
declare
  adm uuid := gen_random_uuid(); stf uuid := gen_random_uuid(); cln uuid := gen_random_uuid(); a1 uuid;
  r text := ''; n int; z text[]; c text[];
begin
  insert into auth.users (id, email, aud, role) values
    (adm, 'a@test.invalid', 'authenticated', 'authenticated'), (stf, 's@test.invalid', 'authenticated', 'authenticated'), (cln, 'c@test.invalid', 'authenticated', 'authenticated');
  insert into public.subcontractors (display_name, pay_rate_bps, status) values ('Ana', 4000, 'active') returning id into a1;
  insert into public.profiles (user_id, role, full_name, subcontractor_id) values (adm, 'admin', 'A', null), (stf, 'staff', 'S', null), (cln, 'subcontractor', 'Ana', a1);

  perform set_config('request.jwt.claims', json_build_object('sub', stf, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.business_profile;
  r := r || case when n = 1 then 'STAFF_READS ok; ' else 'STAFF_READS ALLOWED(BAD); ' end;
  begin perform public.save_service_area(array['10001'], array['X']); r := r || 'STAFF_SAVE ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'STAFF_SAVE refused; '; end;
  begin update public.business_profile set service_zips = array['10001']; r := r || 'STAFF_DIRECT ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'STAFF_DIRECT refused; '; end;

  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  perform public.save_service_area(array['60601', '10001', '60601'], array['Springfield', ' springfield ', 'Capital City']);
  select service_zips, service_cities into z, c from public.business_profile;
  r := r || case when z = array['10001', '60601'] and c = array['Capital City', 'Springfield'] then 'SAVE_DEDUPED ok; ' else 'SAVE_DEDUPED ALLOWED(BAD) ' || z::text || c::text || '; ' end;
  select count(*) into n from public.finance_log where entity = 'settings' and action = 'service_area_saved' and actor_user_id = adm and (detail ->> 'zip_count')::int = 2;
  r := r || case when n = 1 then 'SAVE_LOGGED ok; ' else 'SAVE_LOGGED ALLOWED(BAD); ' end;
  begin perform public.save_service_area(array['1000'], array[]::text[]); r := r || 'SHORT_ZIP ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'SHORT_ZIP refused; '; end;
  begin perform public.save_service_area(array['1000a'], array[]::text[]); r := r || 'LETTER_ZIP ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'LETTER_ZIP refused; '; end;
  begin perform public.save_service_area(array[]::text[], array['']); r := r || 'EMPTY_CITY ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'EMPTY_CITY refused; '; end;
  begin perform public.save_service_area(null, array[]::text[]); r := r || 'NULL_LIST ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'NULL_LIST refused; '; end;
  begin perform public.save_service_area((select array_agg(lpad(g::text, 5, '0')) from generate_series(1, 501) g), array[]::text[]); r := r || 'TOO_MANY ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'TOO_MANY refused; '; end;
  perform public.save_service_area(array[]::text[], array[]::text[]);
  select count(*) into n from public.business_profile where cardinality(service_zips) = 0 and cardinality(service_cities) = 0;
  r := r || case when n = 1 then 'CLEAR_TO_UNSET ok; ' else 'CLEAR_TO_UNSET ALLOWED(BAD); ' end;

  perform set_config('request.jwt.claims', json_build_object('sub', cln, 'role', 'authenticated')::text, true);
  select count(*) into n from public.business_profile;
  r := r || case when n = 0 then 'CLEANER_READ ok; ' else 'CLEANER_READ ALLOWED(BAD); ' end;
  begin perform public.save_service_area(array['10001'], array[]::text[]); r := r || 'CLEANER_SAVE ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'CLEANER_SAVE refused; '; end;
  execute 'reset role';
  begin
    set local role anon;
    perform public.save_service_area(array['10001'], array[]::text[]); r := r || 'ANON_SAVE ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'ANON_SAVE refused; '; end;
  begin
    set local role anon;
    perform 1 from public.business_profile; r := r || 'ANON_READ ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'ANON_READ refused; '; end;

  raise exception 'RESULTS: %', r;
end;
$$;
