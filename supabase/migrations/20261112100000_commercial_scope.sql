-- Commercial scope for the numbers: the Growth snapshot and the "Conversion by source" report count only the
-- service types the app shows (residential is hidden, never deleted). One function names them, so widening the
-- list is one edit here plus SHOWN_SERVICE_TYPES in src/config/business.ts. Also the selling time spent per bid,
-- which "cost to win a project" multiplies by the selling rate in the pricing rules.

create function private.shown_service_types()
returns text[]
language sql
immutable
set search_path = ''
as $$ select array['commercial']::text[] $$;
revoke execute on function private.shown_service_types() from public, anon;
grant execute on function private.shown_service_types() to authenticated, service_role;

-- PLACEHOLDER 3 hours of the owner's time per bid sent (site visit, takeoff, writing it up): confirm after a few bids.
alter table public.growth_settings add column selling_minutes_per_bid integer not null default 180 check (selling_minutes_per_bid between 0 and 6000);

do $$
declare
  v_fn text;
  v_def text;
  v_new text;
  v_name text;
begin
  foreach v_name in array array['private.growth_core_base(boolean)', 'private.growth_extra(boolean)'] loop
    begin
      v_fn := v_name::regprocedure::text;
    exception when others then
      raise exception 'function % not found', v_name;
    end;
    v_def := pg_get_functiondef(v_name::regprocedure);
    v_new := regexp_replace(v_def, 'from public\.leads l(\s+)where ', 'from public.leads l\1where l.service_type::text = any(private.shown_service_types()) and ', 'g');
    if v_new = v_def then raise exception 'no lead query found in %', v_name; end if;
    execute v_new;
  end loop;

  v_def := pg_get_functiondef('public.lead_conversion_by_source(date, date)'::regprocedure);
  v_new := replace(v_def, 'where private.is_staff()', 'where private.is_staff() and l.service_type::text = any(private.shown_service_types())');
  if v_new = v_def then raise exception 'conversion report not patched'; end if;
  execute v_new;
end;
$$;
