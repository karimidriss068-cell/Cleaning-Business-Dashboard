-- Commercial goal assumptions: defaults, owner/admin-only saving with validation and a log row, staff read the
-- inputs (counts only), cleaners get nothing. Always rolls back; any ALLOWED(BAD) is a failure.
do $$
declare
  adm uuid := gen_random_uuid(); stf uuid := gen_random_uuid(); cln uuid := gen_random_uuid(); a1 uuid;
  r text := ''; n int; j jsonb; w0 int; b0 int; l1 uuid; ts timestamptz; res jsonb;
begin
  insert into auth.users (id, email, aud, role) values
    (adm, 'a@test.invalid', 'authenticated', 'authenticated'), (stf, 's@test.invalid', 'authenticated', 'authenticated'), (cln, 'c@test.invalid', 'authenticated', 'authenticated');
  insert into public.subcontractors (display_name, pay_rate_bps, status) values ('Ana', 4000, 'active') returning id into a1;
  insert into public.profiles (user_id, role, full_name, subcontractor_id) values (adm, 'admin', 'A', null), (stf, 'staff', 'S', null), (cln, 'subcontractor', 'Ana', a1);

  -- the old residential share was folded into the commercial target
  select count(*) into n from public.growth_settings where residential_target_cents = 0 and avg_project_value_cents = 750000 and bid_win_rate_bps = 2500 and net_margin_bps = 3000 and bids_per_month = 6 and selling_hours_per_week = 12;
  r := r || case when n = 1 then 'DEFAULTS_AND_FOLD ok; ' else 'DEFAULTS_AND_FOLD ALLOWED(BAD); ' end;

  perform set_config('request.jwt.claims', json_build_object('sub', stf, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  j := public.commercial_goal_inputs();
  w0 := (j ->> 'winsMonth')::int; b0 := (j ->> 'bidsSentMonth')::int;
  r := r || case when (j -> 'settings' ->> 'avgProjectValueCents')::bigint = 750000 then 'STAFF_READS ok; ' else 'STAFF_READS ALLOWED(BAD); ' end;
  begin perform public.save_commercial_goal_assumptions(900000, 3000, 3500, 8, 10, 120); r := r || 'STAFF_SAVE ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'STAFF_SAVE refused; '; end;
  begin update public.growth_settings set avg_project_value_cents = 1; r := r || 'STAFF_DIRECT ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'STAFF_DIRECT refused; '; end;

  -- a commercial lead that goes to Bid sent and then Won shows up in this month's counts
  res := public.create_lead('Cam', 'Goal', '+13325550323', null, 'commercial', 'referral');
  l1 := (res ->> 'lead_id')::uuid;
  select updated_at into ts from public.leads where id = l1;
  ts := public.move_lead_stage(l1, ts, 'site_visit');
  ts := public.move_lead_stage(l1, ts, 'quoted');
  j := public.commercial_goal_inputs();
  r := r || case when (j ->> 'bidsSentMonth')::int = b0 + 1 and (j ->> 'winsMonth')::int = w0 then 'BID_COUNTED ok; ' else 'BID_COUNTED ALLOWED(BAD); ' end;
  ts := public.move_lead_stage(l1, ts, 'won');
  j := public.commercial_goal_inputs();
  r := r || case when (j ->> 'winsMonth')::int = w0 + 1 and (j ->> 'bidsSentMonth')::int = b0 + 1 then 'WIN_COUNTED ok; ' else 'WIN_COUNTED ALLOWED(BAD); ' end;
  -- a residential lead moving the same way is not counted
  res := public.create_lead('Rae', 'Goal', '+13325550324', null, 'residential', 'referral');
  l1 := (res ->> 'lead_id')::uuid;
  select updated_at into ts from public.leads where id = l1;
  ts := public.move_lead_stage(l1, ts, 'quoted');
  j := public.commercial_goal_inputs();
  r := r || case when (j ->> 'bidsSentMonth')::int = b0 + 1 then 'RESIDENTIAL_NOT_COUNTED ok; ' else 'RESIDENTIAL_NOT_COUNTED ALLOWED(BAD); ' end;

  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  perform public.save_commercial_goal_assumptions(900000, 3000, 3500, 8, 10, 120);
  select count(*) into n from public.growth_settings where avg_project_value_cents = 900000 and bid_win_rate_bps = 3000 and net_margin_bps = 3500 and bids_per_month = 8 and selling_hours_per_week = 10 and selling_minutes_per_bid = 120;
  r := r || case when n = 1 then 'ADMIN_SAVE ok; ' else 'ADMIN_SAVE ALLOWED(BAD); ' end;
  select count(*) into n from public.finance_log where entity = 'growth' and action = 'commercial_goal_saved' and actor_user_id = adm;
  r := r || case when n = 1 then 'SAVE_LOGGED ok; ' else 'SAVE_LOGGED ALLOWED(BAD); ' end;
  begin perform public.save_commercial_goal_assumptions(0, 3000, 3500, 8, 10, 120); r := r || 'ZERO_VALUE ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'ZERO_VALUE refused; '; end;
  begin perform public.save_commercial_goal_assumptions(900000, 10001, 3500, 8, 10, 120); r := r || 'WIN_OVER_100 ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'WIN_OVER_100 refused; '; end;
  begin perform public.save_commercial_goal_assumptions(900000, 3000, 0, 8, 10, 120); r := r || 'ZERO_MARGIN ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'ZERO_MARGIN refused; '; end;
  begin perform public.save_commercial_goal_assumptions(900000, 3000, 3500, 0, 10, 120); r := r || 'ZERO_BIDS ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'ZERO_BIDS refused; '; end;

  perform set_config('request.jwt.claims', json_build_object('sub', cln, 'role', 'authenticated')::text, true);
  begin perform public.commercial_goal_inputs(); r := r || 'CLEANER_READ ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'CLEANER_READ refused; '; end;
  begin perform public.save_commercial_goal_assumptions(900000, 3000, 3500, 8, 10, 120); r := r || 'CLEANER_SAVE ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'CLEANER_SAVE refused; '; end;

  execute 'reset role';
  begin
    set local role anon;
    perform public.commercial_goal_inputs(); r := r || 'ANON ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'ANON refused; '; end;

  raise exception 'RESULTS: %', r;
end;
$$;
