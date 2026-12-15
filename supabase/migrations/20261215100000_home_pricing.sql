-- Home cleaning prices: the owner's own numbers for the instant quote on the public booking page. One row of
-- rules (size, clean-type multipliers, frequency discounts, time estimate, the late-cancellation fee) plus a
-- list of add-ons, replaced together by save_home_pricing, which bumps a version so every booking can say
-- which prices it used. Every number seeded here is a PLACEHOLDER (confirmed_at stays null until the owner
-- saves once). Office roles read it (it is what customers are quoted); only owner/admin change it.
-- Also: a property no longer has to have a borough or a state (those were New York assumptions).

alter table public.properties alter column borough drop not null;
alter table public.properties alter column state drop not null;
alter table public.properties alter column state drop default;

create table public.residential_pricing (
  id boolean primary key default true check (id),
  version integer not null default 1 check (version >= 1),
  -- Size: base + each bedroom + each bathroom + each 100 sq ft (cents).
  base_cents integer not null default 6000 check (base_cents between 0 and 10000000),
  per_bedroom_cents integer not null default 2500 check (per_bedroom_cents between 0 and 1000000),
  per_bathroom_cents integer not null default 2000 check (per_bathroom_cents between 0 and 1000000),
  per_100_sqft_cents integer not null default 500 check (per_100_sqft_cents between 0 and 100000),
  minimum_visit_cents integer not null default 9000 check (minimum_visit_cents between 0 and 10000000),
  -- What a clean type costs relative to a standard one (10000 = 1x). Placeholders.
  standard_bps integer not null default 10000 check (standard_bps between 5000 and 50000),
  deep_bps integer not null default 15000 check (deep_bps between 5000 and 50000),
  move_out_bps integer not null default 17500 check (move_out_bps between 5000 and 50000),
  post_renovation_bps integer not null default 20000 check (post_renovation_bps between 5000 and 50000),
  -- Share taken off for coming back regularly. One-time has none.
  discount_weekly_bps integer not null default 1500 check (discount_weekly_bps between 0 and 5000),
  discount_biweekly_bps integer not null default 1000 check (discount_biweekly_bps between 0 and 5000),
  discount_monthly_bps integer not null default 500 check (discount_monthly_bps between 0 and 5000),
  -- How long a visit takes, for the calendar: base + bedrooms + bathrooms + each 100 sq ft, times the clean type.
  base_minutes integer not null default 60 check (base_minutes between 0 and 1440),
  per_bedroom_minutes integer not null default 20 check (per_bedroom_minutes between 0 and 600),
  per_bathroom_minutes integer not null default 20 check (per_bathroom_minutes between 0 and 600),
  per_100_sqft_minutes integer not null default 6 check (per_100_sqft_minutes between 0 and 100),
  -- Cancelling inside this many hours costs the fee. PLACEHOLDER $40 and 24 hours; shown to the customer when they book.
  late_cancel_fee_cents integer not null default 4000 check (late_cancel_fee_cents between 0 and 1000000),
  late_cancel_hours integer not null default 24 check (late_cancel_hours between 0 and 168),
  confirmed_at timestamptz,
  updated_by uuid references public.profiles (user_id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into public.residential_pricing default values;
create index residential_pricing_updated_by_idx on public.residential_pricing (updated_by);

create table public.residential_addons (
  key text primary key check (key ~ '^[a-z][a-z0-9_]{1,40}$'),
  label text not null check (length(btrim(label)) between 1 and 80),
  price_cents integer not null check (price_cents between 0 and 1000000),
  minutes integer not null default 0 check (minutes between 0 and 600),
  active boolean not null default true,
  sort_order integer not null default 0
);
insert into public.residential_addons (key, label, price_cents, minutes, sort_order) values
  ('inside_oven', 'Inside the oven', 3500, 30, 10), ('inside_fridge', 'Inside the fridge', 3500, 30, 20),
  ('inside_cabinets', 'Inside kitchen cabinets', 4000, 40, 30), ('interior_windows', 'Interior windows', 5000, 45, 40),
  ('laundry', 'Laundry, one load', 2500, 30, 50), ('pet_hair', 'Extra pet hair', 2000, 20, 60);

alter table public.residential_pricing enable row level security;
alter table public.residential_addons enable row level security;
create policy "residential_pricing: staff read" on public.residential_pricing for select to authenticated using ((select private.is_staff()));
create policy "residential_addons: staff read" on public.residential_addons for select to authenticated using ((select private.is_staff()));
revoke all on public.residential_pricing, public.residential_addons from anon, authenticated;
grant select on public.residential_pricing, public.residential_addons to authenticated;

create function private.save_home_pricing(p_expected_version integer, p_rules jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  scalar_keys constant text[] := array['baseCents', 'perBedroomCents', 'perBathroomCents', 'per100SqftCents', 'minimumVisitCents',
    'standardBps', 'deepBps', 'moveOutBps', 'postRenovationBps', 'discountWeeklyBps', 'discountBiweeklyBps', 'discountMonthlyBps',
    'baseMinutes', 'perBedroomMinutes', 'perBathroomMinutes', 'per100SqftMinutes', 'lateCancelFeeCents', 'lateCancelHours'];
  v_old public.residential_pricing%rowtype;
  k text;
  a jsonb;
  v_new integer;
  v_keys text[] := '{}';
begin
  perform private.require_admin();
  if jsonb_typeof(p_rules) is distinct from 'object' or jsonb_typeof(p_rules -> 'addons') is distinct from 'array' then
    raise exception 'check the home cleaning prices' using errcode = 'KC005';
  end if;
  for k in select jsonb_object_keys(p_rules) loop
    if k <> all (scalar_keys || array['addons']) then
      raise exception 'unknown field: %', k using errcode = 'KC005';
    end if;
  end loop;
  foreach k in array scalar_keys loop
    if jsonb_typeof(p_rules -> k) is distinct from 'number' or (p_rules ->> k) !~ '^[0-9]+$' then
      raise exception '% must be a whole number', k using errcode = 'KC005';
    end if;
  end loop;
  if jsonb_array_length(p_rules -> 'addons') > 30 then
    raise exception 'up to 30 add-ons' using errcode = 'KC005';
  end if;
  for a in select * from jsonb_array_elements(p_rules -> 'addons') loop
    if jsonb_typeof(a) is distinct from 'object' or (a ->> 'key') !~ '^[a-z][a-z0-9_]{1,40}$' or (a ->> 'key') = any (v_keys)
       or length(btrim(coalesce(a ->> 'label', ''))) not between 1 and 80
       or (a ->> 'priceCents') !~ '^[0-9]+$' or (a ->> 'minutes') !~ '^[0-9]+$' or jsonb_typeof(a -> 'active') is distinct from 'boolean' then
      raise exception 'check each add-on: a short key, a label, a price and minutes' using errcode = 'KC005';
    end if;
    v_keys := v_keys || (a ->> 'key');
  end loop;
  select * into v_old from public.residential_pricing where id for update;
  if v_old.version is distinct from p_expected_version then
    raise exception 'the prices were changed by someone else; reload and try again' using errcode = 'KC001';
  end if;

  update public.residential_pricing set
    version = version + 1,
    base_cents = (p_rules ->> 'baseCents')::integer, per_bedroom_cents = (p_rules ->> 'perBedroomCents')::integer,
    per_bathroom_cents = (p_rules ->> 'perBathroomCents')::integer, per_100_sqft_cents = (p_rules ->> 'per100SqftCents')::integer,
    minimum_visit_cents = (p_rules ->> 'minimumVisitCents')::integer,
    standard_bps = (p_rules ->> 'standardBps')::integer, deep_bps = (p_rules ->> 'deepBps')::integer,
    move_out_bps = (p_rules ->> 'moveOutBps')::integer, post_renovation_bps = (p_rules ->> 'postRenovationBps')::integer,
    discount_weekly_bps = (p_rules ->> 'discountWeeklyBps')::integer, discount_biweekly_bps = (p_rules ->> 'discountBiweeklyBps')::integer,
    discount_monthly_bps = (p_rules ->> 'discountMonthlyBps')::integer,
    base_minutes = (p_rules ->> 'baseMinutes')::integer, per_bedroom_minutes = (p_rules ->> 'perBedroomMinutes')::integer,
    per_bathroom_minutes = (p_rules ->> 'perBathroomMinutes')::integer, per_100_sqft_minutes = (p_rules ->> 'per100SqftMinutes')::integer,
    late_cancel_fee_cents = (p_rules ->> 'lateCancelFeeCents')::integer, late_cancel_hours = (p_rules ->> 'lateCancelHours')::integer,
    confirmed_at = now(), updated_by = (select auth.uid()), updated_at = now()
  where id
  returning version into v_new;

  -- Add-ons: the list sent replaces the list kept (an add-on missing from it is removed).
  delete from public.residential_addons where key <> all (v_keys);
  for a in select * from jsonb_array_elements(p_rules -> 'addons') loop
    insert into public.residential_addons (key, label, price_cents, minutes, active, sort_order)
    values (a ->> 'key', btrim(a ->> 'label'), (a ->> 'priceCents')::integer, (a ->> 'minutes')::integer, (a ->> 'active')::boolean, coalesce((a ->> 'sortOrder')::integer, 0))
    on conflict (key) do update set label = excluded.label, price_cents = excluded.price_cents, minutes = excluded.minutes,
      active = excluded.active, sort_order = excluded.sort_order;
  end loop;

  perform private.log_finance('pricing', null, 'home_prices_saved', jsonb_build_object(
    'version', jsonb_build_array(v_old.version, v_new),
    'base_cents', jsonb_build_array(v_old.base_cents, (p_rules ->> 'baseCents')::integer),
    'late_cancel_fee_cents', jsonb_build_array(v_old.late_cancel_fee_cents, (p_rules ->> 'lateCancelFeeCents')::integer),
    'addon_count', jsonb_array_length(p_rules -> 'addons')));
  return v_new;
end;
$$;

create function public.save_home_pricing(p_expected_version integer, p_rules jsonb)
returns integer language sql volatile security invoker set search_path = ''
as $$ select private.save_home_pricing(p_expected_version, p_rules) $$;

-- The prices as one JSON document, for the office and (through the service role) the public booking page.
create function private.home_pricing_document()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'version', r.version, 'confirmed', r.confirmed_at is not null,
    'baseCents', r.base_cents, 'perBedroomCents', r.per_bedroom_cents, 'perBathroomCents', r.per_bathroom_cents,
    'per100SqftCents', r.per_100_sqft_cents, 'minimumVisitCents', r.minimum_visit_cents,
    'standardBps', r.standard_bps, 'deepBps', r.deep_bps, 'moveOutBps', r.move_out_bps, 'postRenovationBps', r.post_renovation_bps,
    'discountWeeklyBps', r.discount_weekly_bps, 'discountBiweeklyBps', r.discount_biweekly_bps, 'discountMonthlyBps', r.discount_monthly_bps,
    'baseMinutes', r.base_minutes, 'perBedroomMinutes', r.per_bedroom_minutes, 'perBathroomMinutes', r.per_bathroom_minutes,
    'per100SqftMinutes', r.per_100_sqft_minutes, 'lateCancelFeeCents', r.late_cancel_fee_cents, 'lateCancelHours', r.late_cancel_hours,
    'addons', coalesce((select jsonb_agg(jsonb_build_object('key', a.key, 'label', a.label, 'priceCents', a.price_cents,
      'minutes', a.minutes, 'active', a.active, 'sortOrder', a.sort_order) order by a.sort_order, a.key) from public.residential_addons a), '[]'::jsonb))
  from public.residential_pricing r where r.id
$$;
-- A definer wrapper with the role check inside, so the document function itself needn't be callable by signed-in users.
create function public.home_pricing_snapshot()
returns jsonb language sql stable security definer set search_path = ''
as $$ select case when private.is_staff() then private.home_pricing_document() end $$;

revoke execute on function private.save_home_pricing(integer, jsonb), private.home_pricing_document(), public.save_home_pricing(integer, jsonb), public.home_pricing_snapshot() from public, anon, authenticated;
grant execute on function private.save_home_pricing(integer, jsonb), public.save_home_pricing(integer, jsonb), public.home_pricing_snapshot() to authenticated;
grant execute on function private.home_pricing_document(), public.home_pricing_snapshot() to service_role;
