-- Commercial scope: residential leads are not counted in the conversion report or the Growth snapshot, and
-- commercial ones are. Always rolls back; any ALLOWED(BAD) is a failure.
do $$
declare
  adm uuid := gen_random_uuid();
  r text := ''; res jsonb; n0 bigint; n1 bigint; n2 bigint; g0 int; g1 int; g2 int; sell int;
begin
  insert into auth.users (id, email, aud, role) values (adm, 'a@test.invalid', 'authenticated', 'authenticated');
  insert into public.profiles (user_id, role, full_name) values (adm, 'admin', 'A');
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';

  select coalesce(sum(leads), 0) into n0 from public.lead_conversion_by_source(current_date - 1, current_date + 1);
  g0 := (public.growth_inputs() -> 'leads' ->> 'last28')::int;

  res := public.create_lead('Rae', 'Resident', '+13325550321', null, 'residential', 'referral');
  select coalesce(sum(leads), 0) into n1 from public.lead_conversion_by_source(current_date - 1, current_date + 1);
  g1 := (public.growth_inputs() -> 'leads' ->> 'last28')::int;
  r := r || case when n1 = n0 and g1 = g0 then 'RESIDENTIAL_NOT_COUNTED ok; ' else 'RESIDENTIAL_NOT_COUNTED ALLOWED(BAD); ' end;

  res := public.create_lead('Cam', 'Commercial', '+13325550322', null, 'commercial', 'referral');
  select coalesce(sum(leads), 0) into n2 from public.lead_conversion_by_source(current_date - 1, current_date + 1);
  g2 := (public.growth_inputs() -> 'leads' ->> 'last28')::int;
  r := r || case when n2 = n0 + 1 and g2 = g0 + 1 then 'COMMERCIAL_COUNTED ok; ' else 'COMMERCIAL_COUNTED ALLOWED(BAD); ' end;

  select selling_minutes_per_bid into sell from public.growth_settings;
  r := r || case when sell = 180 then 'SELLING_MINUTES_DEFAULT ok; ' else 'SELLING_MINUTES_DEFAULT ALLOWED(BAD); ' end;
  begin update public.growth_settings set selling_minutes_per_bid = -5; r := r || 'SELLING_MINUTES_CHECK ALLOWED(BAD); ';
  exception when insufficient_privilege or check_violation then r := r || 'SELLING_MINUTES_WRITE refused; '; end;

  raise exception 'RESULTS: %', r;
end;
$$;
