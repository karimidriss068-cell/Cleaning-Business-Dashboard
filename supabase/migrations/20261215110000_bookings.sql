-- Online bookings: what a customer chose on the public booking page, the quote they were shown (a frozen
-- snapshot with the price version it came from), and what the booking made: the customer, the home, the lead
-- (booked), the first visit and, for a regular clean, the recurring series. A booking is "awaiting a card" until
-- a card is saved through the existing card page (card on file, no deposit), then "confirmed". The late-cancel
-- fee is copied from the prices at booking time and the customer's acceptance of the policy is stored with the
-- exact wording. Written only by the service-role function create_booking; the office reads.

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_number bigint generated always as identity unique,
  contact_id uuid not null references public.contacts (id) on delete restrict,
  lead_id uuid references public.leads (id) on delete set null,
  property_id uuid not null references public.properties (id) on delete restrict,
  job_id uuid references public.jobs (id) on delete set null,
  series_id uuid references public.job_series (id) on delete set null,
  card_request_id uuid references public.card_requests (id) on delete set null,
  status text not null default 'awaiting_card' check (status in ('awaiting_card', 'confirmed', 'cancelled')),
  clean_type text not null check (clean_type in ('standard', 'deep', 'move_out', 'post_renovation')),
  frequency text not null check (frequency in ('one_time', 'weekly', 'biweekly', 'monthly')),
  beds smallint not null check (beds between 0 and 12),
  baths_halves smallint not null check (baths_halves between 1 and 20),
  sqft integer not null check (sqft between 200 and 20000),
  addon_keys text[] not null default '{}',
  quote_lines jsonb not null check (jsonb_typeof(quote_lines) = 'array'),
  cleaning_cents bigint not null check (cleaning_cents >= 0),
  addons_cents bigint not null check (addons_cents >= 0),
  first_visit_cents bigint not null check (first_visit_cents > 0),
  recurring_cents bigint check (recurring_cents is null or recurring_cents > 0),
  minutes integer not null check (minutes between 15 and 720 and minutes % 15 = 0),
  pricing_version integer not null,
  late_cancel_fee_cents integer not null check (late_cancel_fee_cents >= 0),
  late_cancel_hours integer not null check (late_cancel_hours >= 0),
  terms_version text not null check (length(terms_version) between 1 and 40),
  terms_wording text not null check (length(terms_wording) between 40 and 2000),
  terms_accepted_at timestamptz not null default now(),
  start_at timestamptz not null,
  access_notes text check (access_notes is null or length(access_notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_recurring_matches_frequency check ((frequency = 'one_time') = (recurring_cents is null)),
  constraint bookings_total_adds_up check (first_visit_cents = cleaning_cents + addons_cents)
);
create index bookings_contact_id_idx on public.bookings (contact_id);
create index bookings_lead_id_idx on public.bookings (lead_id);
create index bookings_property_id_idx on public.bookings (property_id);
create index bookings_job_id_idx on public.bookings (job_id);
create index bookings_series_id_idx on public.bookings (series_id);
create index bookings_card_request_id_idx on public.bookings (card_request_id);
-- A double click or a retry can't book the same person at the same time twice.
create unique index bookings_contact_start_key on public.bookings (contact_id, start_at) where status <> 'cancelled';
create trigger bookings_set_updated_at before update on public.bookings for each row execute function private.set_updated_at();

alter table public.bookings enable row level security;
revoke all on public.bookings from anon;
revoke insert, update, delete on public.bookings from authenticated;
create policy "bookings: staff read" on public.bookings for select to authenticated using ((select private.is_staff()));

-- Everything the public page may know and nothing else, for the service role only: the owner's prices (and
-- whether they are confirmed), the service area, and whether sales tax is on.
create function public.public_booking_context()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'pricing', private.home_pricing_document(),
    'zips', coalesce(to_jsonb(p.service_zips), '[]'::jsonb), 'cities', coalesce(to_jsonb(p.service_cities), '[]'::jsonb),
    'taxOn', coalesce((select tax_rate_ppm > 0 from public.business_settings limit 1), false))
  from (select 1) x left join public.business_profile p on p.id
$$;
revoke execute on function public.public_booking_context() from public, anon, authenticated;
grant execute on function public.public_booking_context() to service_role;

create function public.create_booking(
  p_first_name text, p_last_name text, p_phone text, p_email text,
  p_address_line1 text, p_zip text,
  p_beds integer, p_baths_halves integer, p_sqft integer, p_clean_type text, p_frequency text, p_addon_keys text[],
  p_quote_lines jsonb, p_cleaning_cents bigint, p_addons_cents bigint, p_first_visit_cents bigint, p_recurring_cents bigint,
  p_minutes integer, p_pricing_version integer, p_start_at timestamptz, p_terms_version text, p_terms_wording text,
  p_address_line2 text default null, p_access_notes text default null,
  p_consent boolean default false, p_consent_wording text default null, p_consent_version text default null,
  p_utm jsonb default '{}', p_page text default null, p_ip_hash text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone text := private.normalize_us_phone(p_phone);
  v_email text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_utm jsonb := coalesce(p_utm, '{}');
  v_price public.residential_pricing%rowtype;
  v_ny timestamp := p_start_at at time zone 'America/New_York';
  v_service_name text;
  v_service uuid;
  v_type public.lead_service_type;
  v_dup record;
  v_res jsonb;
  v_contact uuid;
  v_lead uuid;
  v_prop uuid;
  v_job uuid;
  v_series uuid;
  v_booking uuid;
  v_number bigint;
  v_card uuid;
  v_token text;
  v_new_contact boolean := false;
  v_has_card boolean;
  v_sum bigint;
  v_old_stage public.lead_stage;
  v_rule text;
  v_applied boolean := false;
  l jsonb;
  k text;
begin
  if v_phone is null then raise exception 'a valid mobile number is required' using errcode = 'KC005'; end if;
  if length(btrim(coalesce(p_first_name, ''))) not between 1 and 80 then raise exception 'your name is required' using errcode = 'KC005'; end if;
  if v_email is not null and v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'that email address isn''t valid' using errcode = 'KC005'; end if;
  if length(btrim(coalesce(p_address_line1, ''))) not between 3 and 160 or p_zip is null or p_zip !~ '^[0-9]{5}$' then
    raise exception 'check the address and the 5-digit zip code' using errcode = 'KC005';
  end if;
  if p_beds not between 0 and 12 or p_baths_halves not between 1 and 20 or p_sqft not between 200 and 20000 then
    raise exception 'check the size of the home' using errcode = 'KC005';
  end if;
  if p_clean_type is null or p_clean_type not in ('standard', 'deep', 'move_out', 'post_renovation')
     or p_frequency is null or p_frequency not in ('one_time', 'weekly', 'biweekly', 'monthly') then
    raise exception 'choose a clean type and how often' using errcode = 'KC005';
  end if;
  if coalesce(array_length(p_addon_keys, 1), 0) > 10 or (select count(distinct x) from unnest(coalesce(p_addon_keys, '{}')) x) <> coalesce(array_length(p_addon_keys, 1), 0) then
    raise exception 'check the add-ons' using errcode = 'KC005';
  end if;
  foreach k in array coalesce(p_addon_keys, '{}') loop
    if not exists (select 1 from public.residential_addons a where a.key = k and a.active) then
      raise exception 'that add-on isn''t available' using errcode = 'KC005';
    end if;
  end loop;
  if length(btrim(coalesce(p_terms_version, ''))) = 0 or length(coalesce(p_terms_wording, '')) < 40 then
    raise exception 'the cancellation policy must be accepted' using errcode = 'KC005';
  end if;
  if p_access_notes is not null and length(p_access_notes) > 500 then raise exception 'access notes can be up to 500 characters' using errcode = 'KC005'; end if;

  -- When: a fixed arrival window start, at least 12 hours ahead and within 90 days.
  if p_start_at is null or p_start_at < now() + interval '12 hours' or p_start_at > now() + interval '90 days'
     or extract(hour from v_ny) not in (9, 12, 15) or extract(minute from v_ny) <> 0 or extract(second from v_ny) <> 0 then
    raise exception 'choose an arrival window from the list' using errcode = 'KC005';
  end if;

  -- The quote the customer saw: current prices, lines that add up to what is charged.
  select * into v_price from public.residential_pricing where id;
  if p_pricing_version is distinct from v_price.version then
    raise exception 'the prices changed while you were booking; please reload and check the new price' using errcode = 'KC001';
  end if;
  if jsonb_typeof(p_quote_lines) is distinct from 'array' or jsonb_array_length(p_quote_lines) not between 1 and 30 then
    raise exception 'check the quote' using errcode = 'KC005';
  end if;
  v_sum := 0;
  for l in select * from jsonb_array_elements(p_quote_lines) loop
    if jsonb_typeof(l) is distinct from 'object' or (l ->> 'cents') !~ '^-?[0-9]+$' or length(coalesce(l ->> 'label', '')) not between 1 and 120 then
      raise exception 'check the quote' using errcode = 'KC005';
    end if;
    v_sum := v_sum + (l ->> 'cents')::bigint;
  end loop;
  if v_sum <> p_first_visit_cents or p_first_visit_cents <> p_cleaning_cents + p_addons_cents or p_first_visit_cents not between 100 and 5000000
     or (p_frequency = 'one_time') <> (p_recurring_cents is null) or (p_recurring_cents is not null and p_recurring_cents <> p_cleaning_cents)
     or p_minutes not between 15 and 720 or p_minutes % 15 <> 0 then
    raise exception 'the quote doesn''t add up; please reload and try again' using errcode = 'KC005';
  end if;

  v_service_name := case p_clean_type when 'standard' then 'Standard clean' when 'deep' then 'Deep clean'
    when 'move_out' then 'Move-in/move-out clean' else 'Post-construction clean' end;
  select id into v_service from public.services where name = v_service_name and is_active;
  if v_service is null then raise exception 'that kind of clean isn''t set up yet' using errcode = 'KC005'; end if;
  v_type := case when p_clean_type = 'move_out' then 'move_out' when p_frequency <> 'one_time' then 'recurring' else 'residential' end;

  -- The customer: a known phone or email is the same person (no one can look people up through this).
  perform pg_advisory_xact_lock(hashtext('booking-person:' || v_phone));
  select * into v_dup from private.lead_duplicates(v_phone, v_email) limit 1;
  if v_dup.contact_id is not null then
    v_contact := v_dup.contact_id;
    v_lead := v_dup.open_lead_id;
    if v_lead is null then
      v_res := private.create_lead_core(null, p_first_name, p_last_name, p_phone, p_email, v_type, private.ghl_source(v_utm ->> 'source'),
        null, p_address_line1, p_zip, null, null, null, v_contact, true, v_utm);
      v_lead := (v_res ->> 'lead_id')::uuid;
    end if;
  else
    v_res := private.create_lead_core(null, p_first_name, p_last_name, p_phone, p_email, v_type, private.ghl_source(v_utm ->> 'source'),
      null, p_address_line1, p_zip, null, null, null, null, true, v_utm);
    v_contact := (v_res ->> 'contact_id')::uuid;
    v_lead := (v_res ->> 'lead_id')::uuid;
    v_new_contact := true;
  end if;

  -- The home (the same address for the same person is one home).
  select id into v_prop from public.properties
  where contact_id = v_contact and lower(address_line1) = lower(btrim(p_address_line1)) and zip = p_zip limit 1;
  if v_prop is null then
    insert into public.properties (contact_id, address_line1, address_line2, zip, sqft, bedrooms, bathrooms, access_instructions)
    values (v_contact, btrim(p_address_line1), nullif(btrim(coalesce(p_address_line2, '')), ''), p_zip, p_sqft, p_beds, p_baths_halves / 2.0, nullif(btrim(coalesce(p_access_notes, '')), ''))
    returning id into v_prop;
  else
    update public.properties set sqft = p_sqft, bedrooms = p_beds, bathrooms = p_baths_halves / 2.0,
      access_instructions = coalesce(nullif(btrim(coalesce(p_access_notes, '')), ''), access_instructions) where id = v_prop;
  end if;

  -- The first visit, and the regular schedule if they chose one (the daily generator adds the visits after this one).
  if p_frequency <> 'one_time' then
    v_rule := case p_frequency when 'weekly' then 'FREQ=WEEKLY' when 'biweekly' then 'FREQ=WEEKLY;INTERVAL=2' else 'FREQ=WEEKLY;INTERVAL=4' end;
    insert into public.job_series (contact_id, property_id, service_id, recurrence_rule, start_date, local_start_time, duration_minutes, price_cents, notes)
    values (v_contact, v_prop, v_service, v_rule, v_ny::date, v_ny::time, p_minutes, p_recurring_cents, 'Booked online')
    returning id into v_series;
  end if;
  insert into public.jobs (series_id, contact_id, property_id, service_id, scheduled_start, scheduled_end, price_cents, notes)
  values (v_series, v_contact, v_prop, v_service, p_start_at, p_start_at + make_interval(mins => p_minutes), p_first_visit_cents,
    'Booked online' || case when coalesce(array_length(p_addon_keys, 1), 0) > 0 then '. Add-ons: ' || array_to_string(p_addon_keys, ', ') else '' end)
  returning id into v_job;

  -- Card on file: ask for one unless this person already has one.
  select exists (select 1 from public.payment_methods where contact_id = v_contact) into v_has_card;
  if not v_has_card then
    insert into public.card_requests (contact_id) values (v_contact) returning id, token into v_card, v_token;
  end if;

  insert into public.bookings (contact_id, lead_id, property_id, job_id, series_id, card_request_id, status, clean_type, frequency, beds, baths_halves, sqft,
    addon_keys, quote_lines, cleaning_cents, addons_cents, first_visit_cents, recurring_cents, minutes, pricing_version,
    late_cancel_fee_cents, late_cancel_hours, terms_version, terms_wording, start_at, access_notes)
  values (v_contact, v_lead, v_prop, v_job, v_series, v_card, case when v_has_card then 'confirmed' else 'awaiting_card' end, p_clean_type, p_frequency, p_beds, p_baths_halves, p_sqft,
    coalesce(p_addon_keys, '{}'), p_quote_lines, p_cleaning_cents, p_addons_cents, p_first_visit_cents, p_recurring_cents, p_minutes, v_price.version,
    v_price.late_cancel_fee_cents, v_price.late_cancel_hours, btrim(p_terms_version), p_terms_wording, p_start_at, nullif(btrim(coalesce(p_access_notes, '')), ''))
  returning id, booking_number into v_booking, v_number;

  -- The lead is booked. This is the system acting on a customer's own choice, so it writes the timeline itself
  -- (the staff move function needs a signed-in person).
  select stage into v_old_stage from public.leads where id = v_lead;
  if v_old_stage <> 'won' then
    update public.leads set stage = 'won', stage_changed_at = now(), closed_at = now(), next_follow_up_on = null,
      first_response_at = coalesce(first_response_at, now()) where id = v_lead;
    insert into public.activities (type, subject, lead_id, contact_id)
    values ('status_change', 'Stage: ' || private.stage_label(v_old_stage) || ' -> ' || private.stage_label('won'), v_lead, v_contact);
  end if;
  insert into public.activities (type, subject, body, lead_id, contact_id)
  values ('note', format('Booked online (#%s)', v_number),
    format('%s on %s, %s. First visit $%s%s.', p_clean_type, to_char(v_ny, 'Mon DD HH12:MI AM'), p_frequency, to_char(p_first_visit_cents / 100.0, 'FM999990.00'),
      case when v_has_card then '' else '. Waiting for a card on file' end), v_lead, v_contact);

  -- Texting consent: evidence is always kept; the flag is switched on only for a brand-new contact that hasn't replied STOP.
  if p_consent then
    if p_consent_wording is null or p_consent_version is null then raise exception 'the consent wording is required' using errcode = 'KC005'; end if;
    v_applied := v_new_contact and not exists (select 1 from public.opt_outs where channel = 'sms' and value = v_phone);
    insert into public.consent_records (contact_id, source, wording_version, wording, page, ip_hash, applied)
    values (v_contact, 'web_form', p_consent_version, p_consent_wording, left(p_page, 300), p_ip_hash, v_applied);
    if v_applied then
      update public.contacts set sms_consent = true, sms_consent_at = now(), sms_consent_source = 'web_form' where id = v_contact;
    end if;
  end if;

  return jsonb_build_object('booking_id', v_booking, 'booking_number', v_number, 'status', case when v_has_card then 'confirmed' else 'awaiting_card' end,
    'card_token', v_token, 'start_at', p_start_at);
end;
$$;
revoke execute on function public.create_booking(text, text, text, text, text, text, integer, integer, integer, text, text, text[], jsonb, bigint, bigint, bigint, bigint, integer, integer, timestamptz, text, text, text, text, boolean, text, text, jsonb, text, text) from public, anon, authenticated;
grant execute on function public.create_booking(text, text, text, text, text, text, integer, integer, integer, text, text, text[], jsonb, bigint, bigint, bigint, bigint, integer, integer, timestamptz, text, text, text, text, boolean, text, text, jsonb, text, text) to service_role;

-- A saved card confirms the customer's bookings that were waiting for one.
create function private.confirm_bookings_on_card()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.contact_id is not null then
    update public.bookings set status = 'confirmed' where contact_id = new.contact_id and status = 'awaiting_card';
  end if;
  return new;
end;
$$;
create trigger payment_methods_confirm_bookings after insert on public.payment_methods for each row execute function private.confirm_bookings_on_card();
revoke execute on function private.confirm_bookings_on_card() from public, anon, authenticated;
