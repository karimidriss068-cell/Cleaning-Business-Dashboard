-- Home cleaning prices: staff read, owner/admin save through the function (versioned, validated, logged),
-- cleaners and anon get nothing, and a property no longer needs a borough or state. Always rolls back.
do $$
declare
  adm uuid := gen_random_uuid(); stf uuid := gen_random_uuid(); cln uuid := gen_random_uuid(); a1 uuid;
  r text := ''; n int; v int; doc jsonb; good jsonb; c1 uuid; p1 uuid;
begin
  insert into auth.users (id, email, aud, role) values
    (adm, 'a@test.invalid', 'authenticated', 'authenticated'), (stf, 's@test.invalid', 'authenticated', 'authenticated'), (cln, 'c@test.invalid', 'authenticated', 'authenticated');
  insert into public.subcontractors (display_name, pay_rate_bps, status) values ('Ana', 4000, 'active') returning id into a1;
  insert into public.profiles (user_id, role, full_name, subcontractor_id) values (adm, 'admin', 'A', null), (stf, 'staff', 'S', null), (cln, 'subcontractor', 'Ana', a1);

  -- a property can exist without a borough or state
  insert into public.contacts (first_name, phone) values ('Pat', '+13325550331') returning id into c1;
  insert into public.properties (contact_id, address_line1, zip) values (c1, '1 Test Way', '12345') returning id into p1;
  select count(*) into n from public.properties where id = p1 and borough is null and state is null;
  r := r || case when n = 1 then 'PROPERTY_NO_BOROUGH ok; ' else 'PROPERTY_NO_BOROUGH ALLOWED(BAD); ' end;

  perform set_config('request.jwt.claims', json_build_object('sub', stf, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  doc := public.home_pricing_snapshot();
  v := (doc ->> 'version')::int;
  r := r || case when doc is not null and jsonb_array_length(doc -> 'addons') >= 1 and (doc ->> 'lateCancelFeeCents')::int = 4000 then 'STAFF_READS ok; ' else 'STAFF_READS ALLOWED(BAD); ' end;
  good := doc - 'version' - 'confirmed';
  begin perform public.save_home_pricing(v, good); r := r || 'STAFF_SAVE ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'STAFF_SAVE refused; '; end;
  begin update public.residential_pricing set base_cents = 1; r := r || 'STAFF_DIRECT ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'STAFF_DIRECT refused; '; end;

  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  perform public.save_home_pricing(v, jsonb_set(jsonb_set(good, '{baseCents}', '7000'), '{lateCancelFeeCents}', '5000'));
  select count(*) into n from public.residential_pricing where base_cents = 7000 and late_cancel_fee_cents = 5000 and version = v + 1 and confirmed_at is not null;
  r := r || case when n = 1 then 'ADMIN_SAVE ok; ' else 'ADMIN_SAVE ALLOWED(BAD); ' end;
  select count(*) into n from public.finance_log where entity = 'pricing' and action = 'home_prices_saved' and actor_user_id = adm;
  r := r || case when n = 1 then 'SAVE_LOGGED ok; ' else 'SAVE_LOGGED ALLOWED(BAD); ' end;
  begin perform public.save_home_pricing(v, good); r := r || 'STALE ALLOWED(BAD); ';
  exception when sqlstate 'KC001' then r := r || 'STALE refused; '; end;
  begin perform public.save_home_pricing(v + 1, jsonb_set(good, '{baseCents}', '-5')); r := r || 'NEGATIVE ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'NEGATIVE refused; '; end;
  begin perform public.save_home_pricing(v + 1, good || '{"mystery": 1}'); r := r || 'UNKNOWN_FIELD ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'UNKNOWN_FIELD refused; '; end;
  begin perform public.save_home_pricing(v + 1, jsonb_set(good, '{addons}', '[{"key":"Bad Key","label":"x","priceCents":1,"minutes":1,"active":true}]')); r := r || 'BAD_ADDON_KEY ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'BAD_ADDON_KEY refused; '; end;
  begin perform public.save_home_pricing(v + 1, jsonb_set(good, '{addons}', '[{"key":"a1","label":"x","priceCents":1,"minutes":1,"active":true},{"key":"a1","label":"y","priceCents":1,"minutes":1,"active":true}]')); r := r || 'DUP_ADDON ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'DUP_ADDON refused; '; end;
  -- the list sent replaces the list kept
  perform public.save_home_pricing(v + 1, jsonb_set(good, '{addons}', '[{"key":"only_one","label":"Only one","priceCents":1000,"minutes":10,"active":true,"sortOrder":1}]'));
  select count(*) into n from public.residential_addons;
  r := r || case when n = 1 then 'ADDONS_REPLACED ok; ' else 'ADDONS_REPLACED ALLOWED(BAD); ' end;

  perform set_config('request.jwt.claims', json_build_object('sub', cln, 'role', 'authenticated')::text, true);
  select count(*) into n from public.residential_pricing;
  r := r || case when n = 0 then 'CLEANER_READ ok; ' else 'CLEANER_READ ALLOWED(BAD); ' end;
  r := r || case when public.home_pricing_snapshot() is null then 'CLEANER_SNAPSHOT_NULL ok; ' else 'CLEANER_SNAPSHOT_NULL ALLOWED(BAD); ' end;
  begin perform public.save_home_pricing(v + 2, good); r := r || 'CLEANER_SAVE ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'CLEANER_SAVE refused; '; end;
  execute 'reset role';
  begin
    set local role anon;
    perform public.home_pricing_snapshot(); r := r || 'ANON ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'ANON refused; '; end;
  begin
    set local role authenticated;
    perform private.home_pricing_document(); r := r || 'DOC_FUNCTION_OPEN ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'DOC_FUNCTION_CLOSED ok; '; end;

  raise exception 'RESULTS: %', r;
end;
$$;
