-- Compliance documents: owner/admin only, validation, no file without a stored object, the COI check when a
-- project starts (refused without a valid COI, owner-only override with a reason), and cleaner/anon lockout.
-- Always rolls back; any ALLOWED(BAD) is a failure.
do $$
declare
  own uuid := gen_random_uuid(); adm uuid := gen_random_uuid(); stf uuid := gen_random_uuid(); cln uuid := gen_random_uuid(); a1 uuid;
  r text := ''; res jsonb; rv int; n int; ts timestamptz; d1 uuid; d2 uuid; d3 uuid; path text;
  v1 uuid; v2 uuid; vb1 uuid; vb2 uuid; vp1 uuid; vp2 uuid; acc1 uuid; acc2 uuid; pts timestamptz;
  lines jsonb := '[{"label":"Labor","cents":60000},{"label":"Supplies","cents":4800}]';
  inputs jsonb := '{"areas":[{"label":"Floor 1","spaceType":"office","sqft":8000}],"cleans":1,"crewSize":2,"rush":false,"overrides":{}}';
begin
  insert into auth.users (id, email, aud, role) values
    (own, 'o@test.invalid', 'authenticated', 'authenticated'), (adm, 'a@test.invalid', 'authenticated', 'authenticated'),
    (stf, 's@test.invalid', 'authenticated', 'authenticated'), (cln, 'c@test.invalid', 'authenticated', 'authenticated');
  insert into public.subcontractors (display_name, pay_rate_bps, status) values ('Ana', 4000, 'active') returning id into a1;
  insert into public.profiles (user_id, role, full_name, subcontractor_id) values (own, 'owner', 'O', null), (adm, 'admin', 'A', null), (stf, 'staff', 'S', null), (cln, 'subcontractor', 'Ana', a1);
  -- stored files the records point at (the app uploads these first)
  insert into storage.objects (bucket_id, name, owner) values
    ('compliance-documents', 'our_coi/test-1.pdf', null), ('compliance-documents', 'client_coi/test-2.pdf', null),
    ('compliance-documents', 'contract/test-3.pdf', null), ('compliance-documents', 'client_coi/test-4.pdf', null);

  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
  select version into rv from public.pricing_rules;

  -- records
  d1 := public.record_compliance_document('our_coi', 'Our certificate of insurance', 'our_coi/test-1.pdf', p_issued_on => current_date - 30, p_expires_on => current_date + 25);
  select count(*) into n from public.compliance_documents where id = d1 and kind = 'our_coi' and expires_on = current_date + 25 and uploaded_by = adm;
  r := r || case when n = 1 then 'RECORD ok; ' else 'RECORD ALLOWED(BAD); ' end;
  select count(*) into n from public.finance_log where entity = 'compliance' and entity_id = d1 and action = 'recorded';
  r := r || case when n = 1 then 'RECORD_LOGGED ok; ' else 'RECORD_LOGGED ALLOWED(BAD); ' end;
  begin perform public.record_compliance_document('badkind', 'X', 'our_coi/test-1.pdf'); r := r || 'BAD_KIND ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'BAD_KIND refused; '; end;
  begin perform public.record_compliance_document('our_coi', 'X', 'our_coi/not-uploaded.pdf'); r := r || 'MISSING_FILE ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'MISSING_FILE refused; '; end;
  begin perform public.record_compliance_document('our_coi', 'X', 'contract/test-3.pdf'); r := r || 'WRONG_FOLDER ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'WRONG_FOLDER refused; '; end;
  begin perform public.record_compliance_document('our_coi', 'X', 'our_coi/test-1.pdf', p_issued_on => current_date, p_expires_on => current_date - 1); r := r || 'DATES ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'DATES refused; '; end;
  begin perform public.record_compliance_document('client_coi', 'X', 'client_coi/test-2.pdf'); r := r || 'CLIENT_COI_NO_ACCOUNT ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'CLIENT_COI_NO_ACCOUNT refused; '; end;
  begin perform public.record_compliance_document('our_coi', 'X', 'our_coi/test-1.pdf', p_contract_status => 'signed'); r := r || 'STATUS_ON_COI ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'STATUS_ON_COI refused; '; end;
  begin perform public.record_compliance_document('our_coi', 'X', 'our_coi/test-1.pdf', p_notes => repeat('x', 301)); r := r || 'LONG_NOTES ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'LONG_NOTES refused; '; end;
  begin insert into public.compliance_documents (kind, title, storage_path) values ('our_coi', 'direct', 'our_coi/x.pdf'); r := r || 'DIRECT_WRITE ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'DIRECT_WRITE refused; '; end;

  d2 := public.record_compliance_document('contract', 'Atlas agreement', 'contract/test-3.pdf');
  select count(*) into n from public.compliance_documents where id = d2 and contract_status = 'draft';
  r := r || case when n = 1 then 'CONTRACT_DEFAULT_DRAFT ok; ' else 'CONTRACT_DEFAULT_DRAFT ALLOWED(BAD); ' end;
  perform public.set_contract_status(d2, 'signed');
  select count(*) into n from public.compliance_documents where id = d2 and contract_status = 'signed';
  r := r || case when n = 1 then 'CONTRACT_SIGNED ok; ' else 'CONTRACT_SIGNED ALLOWED(BAD); ' end;
  begin perform public.set_contract_status(d1, 'signed'); r := r || 'STATUS_NOT_CONTRACT ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'STATUS_NOT_CONTRACT refused; '; end;

  -- two projects for two clients
  res := public.create_lead('Dana', 'Reyes', '+13325550325', 'dana@gc.example.com', 'commercial', 'referral', 'brooklyn', '5 Court St', '11201');
  res := public.save_bid_version('Lobby', inputs, lines, 100000, rv, p_lead_id => (res->>'lead_id')::uuid, p_company_name => 'Atlas Builders');
  vb1 := (res->>'bid_id')::uuid;
  res := public.create_lead('Eli', 'Park', '+13325550326', 'eli@pm.example.com', 'commercial', 'referral', 'queens', '9 Main St', '11354');
  res := public.save_bid_version('Floors', inputs, lines, 100000, rv, p_lead_id => (res->>'lead_id')::uuid, p_company_name => 'Park Property');
  vb2 := (res->>'bid_id')::uuid;
  foreach v1 in array array[vb1, vb2] loop
    select updated_at into ts from public.bids where id = v1;
    res := public.set_bid_status(v1, 'ready', ts);
    res := public.set_bid_status(v1, 'sent', (res->>'updated_at')::timestamptz);
  end loop;
  select updated_at into ts from public.bids where id = vb1;
  res := public.create_project_from_bid(vb1, ts, p_title => 'Atlas lobby');
  vp1 := (res->>'project_id')::uuid;
  select updated_at into ts from public.bids where id = vb2;
  res := public.create_project_from_bid(vb2, ts, p_title => 'Park floors');
  vp2 := (res->>'project_id')::uuid;
  select account_id into acc1 from public.projects where id = vp1;
  select account_id into acc2 from public.projects where id = vp2;

  -- a project starts freely when its client doesn't require a COI
  select updated_at into pts from public.projects where id = vp2;
  pts := public.set_project_status(vp2, 'in_progress', pts);
  r := r || 'START_NO_REQUIREMENT ok; ';

  -- a client that requires a COI: refused without one
  perform public.set_account_coi_required(acc1, true);
  select count(*) into n from public.account_compliance where account_id = acc1 and coi_required;
  r := r || case when n = 1 then 'COI_REQUIRED_SET ok; ' else 'COI_REQUIRED_SET ALLOWED(BAD); ' end;
  select updated_at into pts from public.projects where id = vp1;
  begin perform public.set_project_status(vp1, 'in_progress', pts); r := r || 'START_WITHOUT_COI ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'START_WITHOUT_COI refused; '; end;
  -- an expired COI doesn't count
  d3 := public.record_compliance_document('client_coi', 'Atlas COI', 'client_coi/test-2.pdf', p_account_id => acc1, p_issued_on => current_date - 400, p_expires_on => current_date - 5);
  begin perform public.set_project_status(vp1, 'in_progress', pts); r := r || 'START_EXPIRED_COI ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'START_EXPIRED_COI refused; '; end;
  -- an admin can't override; the reason must be real
  begin perform public.set_project_status(vp1, 'in_progress', pts, 'client sent it by email'); r := r || 'ADMIN_OVERRIDE ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'ADMIN_OVERRIDE refused; '; end;
  -- the owner can, with a reason, and it is stored and logged
  perform set_config('request.jwt.claims', json_build_object('sub', own, 'role', 'authenticated')::text, true);
  begin perform public.set_project_status(vp1, 'in_progress', pts, 'x'); r := r || 'SHORT_REASON ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'SHORT_REASON refused; '; end;
  pts := public.set_project_status(vp1, 'in_progress', pts, 'Client sent the certificate by email; uploading Monday');
  select count(*) into n from public.projects where id = vp1 and status = 'in_progress' and coi_override_reason like 'Client sent%';
  r := r || case when n = 1 then 'OWNER_OVERRIDE ok; ' else 'OWNER_OVERRIDE ALLOWED(BAD); ' end;
  select count(*) into n from public.finance_log where entity = 'project' and entity_id = vp1 and action = 'status_in_progress' and detail ? 'coi_override_reason';
  r := r || case when n = 1 then 'OVERRIDE_LOGGED ok; ' else 'OVERRIDE_LOGGED ALLOWED(BAD); ' end;
  -- a valid COI lets it start with no override: put the project back and add one
  perform set_config('request.jwt.claims', json_build_object('sub', adm, 'role', 'authenticated')::text, true);
  pts := public.set_project_status(vp1, 'cancelled', pts);
  d3 := public.record_compliance_document('client_coi', 'Atlas COI renewed', 'client_coi/test-4.pdf', p_account_id => acc1, p_issued_on => current_date, p_expires_on => current_date + 300);
  r := r || case when private.project_has_valid_coi(vp1) then 'VALID_COI_FOUND ok; ' else 'VALID_COI_FOUND ALLOWED(BAD); ' end;

  -- removing returns the path
  path := public.remove_compliance_document(d1);
  r := r || case when path = 'our_coi/test-1.pdf' then 'REMOVE_PATH ok; ' else 'REMOVE_PATH ALLOWED(BAD); ' end;
  begin perform public.remove_compliance_document(d1); r := r || 'REMOVE_TWICE ALLOWED(BAD); ';
  exception when sqlstate 'KC005' then r := r || 'REMOVE_TWICE refused; '; end;

  -- staff and cleaners: nothing
  perform set_config('request.jwt.claims', json_build_object('sub', stf, 'role', 'authenticated')::text, true);
  select count(*) into n from public.compliance_documents;
  r := r || case when n = 0 then 'STAFF_READ ok; ' else 'STAFF_READ ALLOWED(BAD); ' end;
  select count(*) into n from public.account_compliance;
  r := r || case when n = 0 then 'STAFF_READ_REQ ok; ' else 'STAFF_READ_REQ ALLOWED(BAD); ' end;
  begin perform public.record_compliance_document('our_coi', 'X', 'our_coi/test-1.pdf'); r := r || 'STAFF_RECORD ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'STAFF_RECORD refused; '; end;
  begin perform public.set_account_coi_required(acc1, false); r := r || 'STAFF_REQUIRE ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'STAFF_REQUIRE refused; '; end;
  select count(*) into n from storage.objects where bucket_id = 'compliance-documents';
  r := r || case when n = 0 then 'STAFF_FILES ok; ' else 'STAFF_FILES ALLOWED(BAD); ' end;
  perform set_config('request.jwt.claims', json_build_object('sub', cln, 'role', 'authenticated')::text, true);
  select count(*) into n from public.compliance_documents;
  r := r || case when n = 0 then 'CLEANER_READ ok; ' else 'CLEANER_READ ALLOWED(BAD); ' end;
  begin perform public.remove_compliance_document(d2); r := r || 'CLEANER_REMOVE ALLOWED(BAD); ';
  exception when sqlstate 'KC004' then r := r || 'CLEANER_REMOVE refused; '; end;
  begin
    set local role anon;
    perform public.record_compliance_document('our_coi', 'X', 'our_coi/test-1.pdf'); r := r || 'ANON ALLOWED(BAD); ';
  exception when insufficient_privilege then r := r || 'ANON refused; '; end;

  raise exception 'RESULTS: %', r;
end;
$$;
