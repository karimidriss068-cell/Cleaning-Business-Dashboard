-- Business profile: where the business works (zip codes and cities), filled in by the owner or an admin later.
-- Nothing is assumed: an empty list means "not set yet", and no code names a state, city or tax rate.
-- Sales tax goes back to OFF with no rate (the rate and per-line default live in business_settings).

create table public.business_profile (
  id boolean primary key default true check (id),
  service_zips text[] not null default '{}' check (cardinality(service_zips) <= 500),
  service_cities text[] not null default '{}' check (cardinality(service_cities) <= 100),
  updated_by uuid references public.profiles (user_id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
insert into public.business_profile default values;
create index business_profile_updated_by_idx on public.business_profile (updated_by);
create trigger business_profile_set_updated_at before update on public.business_profile for each row execute function private.set_updated_at();

alter table public.business_profile enable row level security;
revoke all on public.business_profile from anon;
revoke insert, update, delete on public.business_profile from authenticated;
create policy "business_profile: staff read" on public.business_profile for select to authenticated using ((select private.is_staff()));

create function private.save_service_area(p_zips text[], p_cities text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zips text[];
  v_cities text[];
begin
  perform private.require_admin();
  if p_zips is null or p_cities is null then
    raise exception 'send both lists (they can be empty)' using errcode = 'KC005';
  end if;
  if exists (select 1 from unnest(p_zips) z where z !~ '^[0-9]{5}$') then
    raise exception 'zip codes must be 5 digits' using errcode = 'KC005';
  end if;
  if exists (select 1 from unnest(p_cities) c where length(btrim(c)) not between 1 and 80) then
    raise exception 'each city must be 1 to 80 characters' using errcode = 'KC005';
  end if;
  select coalesce(array_agg(distinct z order by z), '{}') into v_zips from unnest(p_zips) z;
  -- one spelling per city, ignoring case, keeping the first
  select coalesce(array_agg(c order by lower(c)), '{}') into v_cities
  from (select distinct on (lower(btrim(c))) btrim(c) as c from unnest(p_cities) c order by lower(btrim(c))) d;
  if cardinality(v_zips) > 500 or cardinality(v_cities) > 100 then
    raise exception 'too many entries: up to 500 zip codes and 100 cities' using errcode = 'KC005';
  end if;
  update public.business_profile set service_zips = v_zips, service_cities = v_cities, updated_by = (select auth.uid()) where id;
  perform private.log_finance('settings', null, 'service_area_saved', jsonb_build_object('zip_count', cardinality(v_zips), 'city_count', cardinality(v_cities)));
end;
$$;
create function public.save_service_area(p_zips text[], p_cities text[])
returns void language sql volatile security invoker set search_path = ''
as $$ select private.save_service_area(p_zips, p_cities) $$;
revoke execute on function private.save_service_area(text[], text[]), public.save_service_area(text[], text[]) from public, anon;
grant execute on function private.save_service_area(text[], text[]), public.save_service_area(text[], text[]) to authenticated;

-- Sales tax OFF with no rate until the owner enters one for where they work.
update public.business_settings set tax_rate_ppm = 0, default_line_taxable = false;
