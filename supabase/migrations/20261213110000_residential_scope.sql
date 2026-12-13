-- Residential comes back. What the numbers and the pipeline count follows the commercial switch: residential,
-- recurring and move-out work always, commercial work only while commercial bidding is on. The pipeline words
-- follow it too: Quote sent and Booked for residential, Bid sent and Won for commercial bidding. The goal goes
-- back to one residential figure while commercial is off (the split can be set again when it is turned on).

create function private.commercial_enabled()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$ select coalesce((select commercial_enabled from public.business_profile where id), false) $$;
revoke execute on function private.commercial_enabled() from public, anon;
grant execute on function private.commercial_enabled() to authenticated, service_role;

create or replace function private.shown_service_types()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select case when private.commercial_enabled() then array['residential', 'recurring', 'move_out', 'commercial']::text[]
              else array['residential', 'recurring', 'move_out']::text[] end
$$;

create or replace function private.stage_label(s public.lead_stage)
returns text
language sql
stable
set search_path = ''
as $$
  select case s when 'new' then 'Lead' when 'site_visit' then 'Site visit' when 'contacted' then 'Lead'
    when 'quoted' then case when private.commercial_enabled() then 'Bid sent' else 'Quote sent' end
    when 'follow_up' then 'Follow-up'
    when 'won' then case when private.commercial_enabled() then 'Won' else 'Booked' end
    else 'Lost' end
$$;

-- The commercial goal counts commercial leads only (whatever else the app shows), and a bid or a quote going out
-- counts, whichever word the timeline used when it happened.
do $patch$
declare
  v_def text := pg_get_functiondef('private.commercial_goal_inputs()'::regprocedure);
  v_new text;
begin
  v_new := replace(v_def, 'a.subject like ''% -> Bid sent''', '(a.subject like ''% -> Bid sent'' or a.subject like ''% -> Quote sent'')');
  if v_new = v_def then raise exception 'commercial_goal_inputs bid wording not patched'; end if;
  v_def := v_new;
  v_new := replace(v_def, 'l.service_type::text = any(private.shown_service_types())', 'l.service_type::text = ''commercial''');
  if v_new = v_def then raise exception 'commercial_goal_inputs scope not patched'; end if;
  execute v_new;
end;
$patch$;

-- One residential goal while commercial bidding is off.
update public.growth_settings g
set residential_target_cents = g.residential_target_cents + g.commercial_target_cents, commercial_target_cents = 0
where g.id and not private.commercial_enabled();
