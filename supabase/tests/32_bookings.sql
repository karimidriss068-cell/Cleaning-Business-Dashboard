-- Online bookings: a booking makes the customer, home, booked lead, first visit and (for a regular clean) the
-- schedule; the quote must add up and match the current price version; the arrival window and the cancellation
-- policy are checked; a card confirms it; only the service role books and only the office reads.
-- Always rolls back; any ALLOWED(BAD) is a failure.
do $$
declare
  stf uuid := gen_random_uuid(); cln uuid := gen_random_uuid(); a1 uuid;
  r text := ''; n int; res jsonb; res2 jsonb; ver int; start1 timestamptz; c1 uuid; b1 uuid; s1 uuid; j1 uuid;
  lines jsonb := '[{"kind":"size","label":"Your home","cents":17500},{"kind":"discount","label":"Weekly (15% off)","cents":-2625},{"kind":"addon","label":"Inside the oven","cents":3500}]';
  terms text := 'Cancel or move a visit at least 24 hours before it starts. Inside 24 hours a $40.00 fee applies.';
begin
  insert into auth.users (id, email, aud, role) values (stf, 's@test.invalid', 'authenticated', 'authenticated'), (cln, 'c@test.invalid', 'authenticated', 'authenticated');
  insert into public.subcontractors (display_name, pay_rate_bps, status) values ('Ana', 4000, 'active') returning id into a1;
  insert into public.profiles (user_id, role, full_name, subcontractor_id) values (stf, 'staff', 'S', null), (cln, 'subcontractor', 'Ana', a1);
  select version into ver from public.residential_pricing;
  start1 := ((date_trunc('day', now() at time zone 'America/New_York') + interval '3 days 9 hours') at time zone 'America/New_York');

  execute 'set local role service_role';
  -- a weekly booking with an add-on
  res := public.create_booking('Bea', 'Booker', '332-555-0341', 'Bea@Example.com', '1 Test Way', '12345', 2, 2, 900, 'standard', 'weekly', array['inside_oven'],
    lines, 14875, 3500, 18375, 14875, 180, ver, start1, 'v1', terms, p_access_notes => 'Key under the mat', p_consent => true,
    p_consent_wording => 'I agree to receive texts about my cleaning. Reply STOP to opt out.', p_consent_version => 'c1', p_ip_hash => repeat('a', 64));
  b1 := (res ->> 'booking_id')::uuid;
  r := r || case when res ->> 'status' = 'awaiting_card' and (res ->> 'card_token') is not null then 'WAITS_FOR_CARD ok; ' else 'WAITS_FOR_CARD ALLOWED(BAD); ' end;
  select contact_id, series_id, job_id into c1, s1, j1 from public.bookings where id = b1;
  select count(*) into n from public.contacts where id = c1 and phone = '+13325550341' and email = 'bea@example.com' and sms_consent;
  r := r || case when n = 1 then 'CONTACT_AND_CONSENT ok; ' else 'CONTACT_AND_CONSENT ALLOWED(BAD); ' end;
  select count(*) into n from public.properties where contact_id = c1 and zip = '12345' and borough is null and bedrooms = 2 and bathrooms = 1.0 and sqft = 900 and access_instructions = 'Key under the mat';
  r := r || case when n = 1 then 'HOME ok; ' else 'HOME ALLOWED(BAD); ' end;
  select count(*) into n from public.jobs where id = j1 and series_id = s1 and price_cents = 18375 and scheduled_start = start1 and scheduled_end = start1 + interval '180 minutes' and status = 'scheduled';
  r := r || case when n = 1 then 'FIRST_VISIT ok; ' else 'FIRST_VISIT ALLOWED(BAD); ' end;
  select count(*) into n from public.job_series where id = s1 and recurrence_rule = 'FREQ=WEEKLY' and price_cents = 14875 and duration_minutes = 180 and start_date = (start1 at time zone 'America/New_York')::date and local_start_time = '09:00';
  r := r || case when n = 1 then 'SCHEDULE ok; ' else 'SCHEDULE ALLOWED(BAD); ' end;
  select count(*) into n from public.leads l where l.contact_id = c1 and l.stage = 'won' and l.service_type = 'recurring' and l.closed_at is not null;
  r := r || case when n = 1 then 'LEAD_BOOKED ok; ' else 'LEAD_BOOKED ALLOWED(BAD); ' end;
  select count(*) into n from public.activities where contact_id = c1 and subject like 'Stage: Lead -> Booked%';
  r := r || case when n = 1 then 'TIMELINE_STAGE ok; ' else 'TIMELINE_STAGE ALLOWED(BAD); ' end;
  select count(*) into n from public.bookings where id = b1 and late_cancel_fee_cents = 4000 and late_cancel_hours = 24 and pricing_version = ver and terms_version = 'v1' and recurring_cents = 14875;
  r := r || case when n = 1 then 'POLICY_SNAPSHOT ok; ' else 'POLICY_SNAPSHOT ALLOWED(BAD); ' end;

  -- a saved card confirms it
  execute 'reset role';
  insert into public.payment_methods (contact_id, stripe_payment_method_id, last4) values (c1, 'pm_test_booking', '4242');
  select count(*) into n from public.bookings where id = b1 and status = 'confirmed';
  r := r || case when n = 1 then 'CARD_CONFIRMS ok; ' else 'CARD_CONFIRMS ALLOWED(BAD); ' end;

  -- the same person again: same contact, no new card asked for, confirmed at once; a one-time clean makes no schedule
  execute 'set local role service_role';
  res2 := public.create_booking('Bea', 'Booker', '(332) 555-0341', null, '1 test way', '12345', 2, 2, 900, 'deep', 'one_time', '{}',
    '[{"kind":"size","label":"Your home","cents":17500},{"kind":"clean_type","label":"Deep clean (1.5x)","cents":8750}]', 26250, 0, 26250, null, 300, ver, start1 + interval '1 day', 'v1', terms);
  select count(*) into n from public.bookings where id = (res2 ->> 'booking_id')::uuid and contact_id = c1 and status = 'confirmed' and series_id is null and card_request_id is null;
  r := r || case when n = 1 and (res2 ->> 'card_token') is null then 'RETURNING_CUSTOMER ok; ' else 'RETURNING_CUSTOMER ALLOWED(BAD); ' end;
  select count(*) into n from public.properties where contact_id = c1;
  r := r || case when n = 1 then 'SAME_HOME_ONE_ROW ok; ' else 'SAME_HOME_ONE_ROW ALLOWED(BAD); ' end;
  begin perform public.create_booking('Bea', 'Booker', '332-555-0341', null, '1 Test Way', '12345', 2, 2, 900, 'deep', 'one_time', '{}',
    '[{"kind":"size","label":"Your home","cents":17500},{"kind":"clean_type","label":"Deep clean (1.5x)","cents":8750}]', 26250, 0, 26250, null, 300, ver, start1 + interval '1 day', 'v1', terms);
    r := r || 'DOUBLE_BOOKING ALLOWED(BAD); ';
  exception when unique_violation then r := r || 'DOUBLE_BOOKING refused; '; end;

  -- refusals (each with its code)
  begin perform public.create_booking('X', null, '332-555-0342', null, '2 Test Way', '12345', 2, 2, 900, 'standard', 'one_time', '{}', lines, 14875, 3500, 18375, null, 180, ver + 1, start1, 'v1', terms);
    r := r || 'STALE_PRICES ALLOWED(BAD); '; exception when sqlstate 'KC001' then r := r || 'STALE_PRICES refused; '; end;
  begin perform public.create_booking('X', null, '332-555-0342', null, '2 Test Way', '12345', 2, 2, 900, 'standard', 'one_time', '{}', lines, 14875, 3500, 18400, null, 180, ver, start1, 'v1', terms);
    r := r || 'LINES_DONT_ADD_UP ALLOWED(BAD); '; exception when sqlstate 'KC005' then r := r || 'LINES_DONT_ADD_UP refused; '; end;
  begin perform public.create_booking('X', null, '332-555-0342', null, '2 Test Way', '12345', 2, 2, 900, 'standard', 'weekly', '{}',
    '[{"kind":"size","label":"x","cents":17500}]', 17500, 0, 17500, 99999, 180, ver, start1, 'v1', terms);
    r := r || 'RECURRING_MISMATCH ALLOWED(BAD); '; exception when sqlstate 'KC005' then r := r || 'RECURRING_MISMATCH refused; '; end;
  begin perform public.create_booking('X', null, '332-555-0342', null, '2 Test Way', '12345', 2, 2, 900, 'standard', 'one_time', '{}',
    '[{"kind":"size","label":"x","cents":17500}]', 17500, 0, 17500, null, 180, ver, start1 + interval '30 minutes', 'v1', terms);
    r := r || 'ODD_ARRIVAL_TIME ALLOWED(BAD); '; exception when sqlstate 'KC005' then r := r || 'ODD_ARRIVAL_TIME refused; '; end;
  begin perform public.create_booking('X', null, '332-555-0342', null, '2 Test Way', '12345', 2, 2, 900, 'standard', 'one_time', '{}',
    '[{"kind":"size","label":"x","cents":17500}]', 17500, 0, 17500, null, 180, ver, now() + interval '2 hours', 'v1', terms);
    r := r || 'TOO_SOON ALLOWED(BAD); '; exception when sqlstate 'KC005' then r := r || 'TOO_SOON refused; '; end;
  begin perform public.create_booking('X', null, '332-555-0342', null, '2 Test Way', '1234', 2, 2, 900, 'standard', 'one_time', '{}',
    '[{"kind":"size","label":"x","cents":17500}]', 17500, 0, 17500, null, 180, ver, start1, 'v1', terms);
    r := r || 'BAD_ZIP ALLOWED(BAD); '; exception when sqlstate 'KC005' then r := r || 'BAD_ZIP refused; '; end;
  begin perform public.create_booking('X', null, '332-555-0342', null, '2 Test Way', '12345', 2, 2, 900, 'standard', 'one_time', array['not_an_addon'],
    '[{"kind":"size","label":"x","cents":17500}]', 17500, 0, 17500, null, 180, ver, start1, 'v1', terms);
    r := r || 'UNKNOWN_ADDON ALLOWED(BAD); '; exception when sqlstate 'KC005' then r := r || 'UNKNOWN_ADDON refused; '; end;
  begin perform public.create_booking('X', null, '332-555-0342', null, '2 Test Way', '12345', 2, 2, 900, 'standard', 'one_time', '{}',
    '[{"kind":"size","label":"x","cents":17500}]', 17500, 0, 17500, null, 180, ver, start1, 'v1', 'short');
    r := r || 'NO_POLICY ALLOWED(BAD); '; exception when sqlstate 'KC005' then r := r || 'NO_POLICY refused; '; end;
  begin perform public.create_booking('X', null, '12', null, '2 Test Way', '12345', 2, 2, 900, 'standard', 'one_time', '{}',
    '[{"kind":"size","label":"x","cents":17500}]', 17500, 0, 17500, null, 180, ver, start1, 'v1', terms);
    r := r || 'BAD_PHONE ALLOWED(BAD); '; exception when sqlstate 'KC005' then r := r || 'BAD_PHONE refused; '; end;
  select count(*) into n from public.contacts where phone = '+13325550342';
  r := r || case when n = 0 then 'REFUSED_LEFT_NOTHING ok; ' else 'REFUSED_LEFT_NOTHING ALLOWED(BAD); ' end;

  -- who can do what
  execute 'reset role';
  perform set_config('request.jwt.claims', json_build_object('sub', stf, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select count(*) into n from public.bookings;
  r := r || case when n >= 2 then 'STAFF_READS ok; ' else 'STAFF_READS ALLOWED(BAD); ' end;
  begin perform public.create_booking('Z', null, '332-555-0343', null, '3 Test Way', '12345', 2, 2, 900, 'standard', 'one_time', '{}',
    '[{"kind":"size","label":"x","cents":17500}]', 17500, 0, 17500, null, 180, ver, start1, 'v1', terms);
    r := r || 'STAFF_BOOK ALLOWED(BAD); '; exception when insufficient_privilege then r := r || 'STAFF_BOOK refused; '; end;
  begin update public.bookings set status = 'cancelled'; r := r || 'STAFF_WRITE ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'STAFF_WRITE refused; '; end;
  begin perform public.public_booking_context(); r := r || 'STAFF_CONTEXT ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'STAFF_CONTEXT refused; '; end;
  perform set_config('request.jwt.claims', json_build_object('sub', cln, 'role', 'authenticated')::text, true);
  select count(*) into n from public.bookings;
  r := r || case when n = 0 then 'CLEANER_READ ok; ' else 'CLEANER_READ ALLOWED(BAD); ' end;
  execute 'reset role';
  begin
    set local role anon;
    perform public.create_booking('Z', null, '332-555-0343', null, '3 Test Way', '12345', 2, 2, 900, 'standard', 'one_time', '{}',
      '[{"kind":"size","label":"x","cents":17500}]', 17500, 0, 17500, null, 180, ver, start1, 'v1', terms);
    r := r || 'ANON_BOOK ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'ANON_BOOK refused; '; end;
  execute 'set local role service_role';
  r := r || 'context-keys=' || (select string_agg(k, ',' order by k) from jsonb_object_keys(public.public_booking_context()) k) || ' ';

  raise exception 'RESULTS: %', r;
end;
$$;
