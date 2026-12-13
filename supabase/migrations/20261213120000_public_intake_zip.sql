-- The public form asks for a zip code instead of a borough (so no place is built in), and checks it against the
-- service area the owner entered. The form needs to know two things the visitor has no right to read directly:
-- whether commercial bidding is on (which request types to offer) and the service area. public_intake_context()
-- answers only that, to the service role only. intake_lead gains an optional zip, stored on the contact.

create function public.public_intake_context()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object('commercialEnabled', coalesce(p.commercial_enabled, false),
                            'zips', coalesce(to_jsonb(p.service_zips), '[]'::jsonb), 'cities', coalesce(to_jsonb(p.service_cities), '[]'::jsonb))
  from (select 1) x left join public.business_profile p on p.id
$$;
revoke execute on function public.public_intake_context() from public, anon, authenticated;
grant execute on function public.public_intake_context() to service_role;

do $patch$
declare
  v_def text := pg_get_functiondef('public.intake_lead(text, text, text, text, public.lead_service_type, public.borough, jsonb, text, boolean, text, text, text)'::regprocedure);
  v_new text;
begin
  v_new := replace(v_def, 'p_ip_hash text DEFAULT NULL::text', 'p_ip_hash text DEFAULT NULL::text, p_zip text DEFAULT NULL::text');
  if v_new = v_def then raise exception 'intake_lead signature not patched'; end if;
  v_def := v_new;
  v_new := replace(v_def, 'p_borough, null, null, null, null,', 'p_borough, null, p_zip, null, null,');
  if v_new = v_def then raise exception 'intake_lead core calls not patched'; end if;
  v_def := v_new;
  v_new := regexp_replace(v_def, E'\\mBEGIN\\n', E'BEGIN\n  if p_zip is not null and p_zip !~ ''^[0-9]{5}$'' then\n    raise exception ''the zip code must be 5 digits'' using errcode = ''KC005'';\n  end if;\n', 'i');
  if v_new = v_def then raise exception 'intake_lead zip check not added'; end if;
  drop function public.intake_lead(text, text, text, text, public.lead_service_type, public.borough, jsonb, text, boolean, text, text, text);
  execute v_new;
end;
$patch$;
revoke execute on function public.intake_lead(text, text, text, text, public.lead_service_type, public.borough, jsonb, text, boolean, text, text, text, text) from public, anon, authenticated;
grant execute on function public.intake_lead(text, text, text, text, public.lead_service_type, public.borough, jsonb, text, boolean, text, text, text, text) to service_role;
