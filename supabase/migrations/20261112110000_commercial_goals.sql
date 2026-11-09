-- Goals for commercial project work: how many bids and wins a month takes, from editable assumptions that are
-- PLACEHOLDERS until real bids close (average project value, win rate, net margin, bids per month, selling
-- hours a week). The plan's goal becomes commercial-only (the old residential share moves into the commercial
-- target; the total and the milestones don't change). Saved through a function by owner/admin, logged.

alter table public.growth_settings
  -- Placeholder $7,500: what a typical won project is worth.
  add column avg_project_value_cents bigint not null default 750000 check (avg_project_value_cents > 0),
  -- Placeholder 25%: share of bids sent that are won.
  add column bid_win_rate_bps integer not null default 2500 check (bid_win_rate_bps between 1 and 10000),
  -- Placeholder 30%: what is left of revenue after cleaner pay, project costs and overhead.
  add column net_margin_bps integer not null default 3000 check (net_margin_bps between 1 and 10000),
  -- Placeholder: bids the owner plans to send in a month.
  add column bids_per_month integer not null default 6 check (bids_per_month between 1 and 200),
  -- Placeholder 12: hours a week the owner can spend selling (site visits, takeoffs, writing bids).
  add column selling_hours_per_week integer not null default 12 check (selling_hours_per_week between 1 and 100);

update public.growth_settings set commercial_target_cents = commercial_target_cents + residential_target_cents, residential_target_cents = 0 where id;

create function private.save_commercial_goal_assumptions(
  p_avg_project_value_cents bigint, p_win_rate_bps integer, p_net_margin_bps integer, p_bids_per_month integer,
  p_selling_hours_per_week integer, p_selling_minutes_per_bid integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old public.growth_settings%rowtype;
begin
  perform private.require_admin();
  if p_avg_project_value_cents is null or p_avg_project_value_cents <= 0 or p_avg_project_value_cents > 100000000000
     or p_win_rate_bps is null or p_win_rate_bps not between 1 and 10000
     or p_net_margin_bps is null or p_net_margin_bps not between 1 and 10000
     or p_bids_per_month is null or p_bids_per_month not between 1 and 200
     or p_selling_hours_per_week is null or p_selling_hours_per_week not between 1 and 100
     or p_selling_minutes_per_bid is null or p_selling_minutes_per_bid not between 0 and 6000 then
    raise exception 'one of the goal assumptions is out of range' using errcode = 'KC005';
  end if;
  select * into v_old from public.growth_settings where id;
  update public.growth_settings
  set avg_project_value_cents = p_avg_project_value_cents, bid_win_rate_bps = p_win_rate_bps, net_margin_bps = p_net_margin_bps,
      bids_per_month = p_bids_per_month, selling_hours_per_week = p_selling_hours_per_week,
      selling_minutes_per_bid = p_selling_minutes_per_bid, updated_by = (select auth.uid())
  where id;
  perform private.log_finance('growth', null, 'commercial_goal_saved', jsonb_build_object(
    'avg_project_value_cents', jsonb_build_array(v_old.avg_project_value_cents, p_avg_project_value_cents),
    'bid_win_rate_bps', jsonb_build_array(v_old.bid_win_rate_bps, p_win_rate_bps),
    'net_margin_bps', jsonb_build_array(v_old.net_margin_bps, p_net_margin_bps),
    'bids_per_month', jsonb_build_array(v_old.bids_per_month, p_bids_per_month),
    'selling_hours_per_week', jsonb_build_array(v_old.selling_hours_per_week, p_selling_hours_per_week),
    'selling_minutes_per_bid', jsonb_build_array(v_old.selling_minutes_per_bid, p_selling_minutes_per_bid)));
end;
$$;

create function public.save_commercial_goal_assumptions(
  p_avg_project_value_cents bigint, p_win_rate_bps integer, p_net_margin_bps integer, p_bids_per_month integer,
  p_selling_hours_per_week integer, p_selling_minutes_per_bid integer)
returns void language sql volatile security invoker set search_path = ''
as $$ select private.save_commercial_goal_assumptions(p_avg_project_value_cents, p_win_rate_bps, p_net_margin_bps, p_bids_per_month,
  p_selling_hours_per_week, p_selling_minutes_per_bid) $$;

-- What the goal math needs from the data, for any office role: this month's commercial wins and bids sent
-- (a bid counts when its opportunity moved to Bid sent this New York month). Counts only, no names.
create function private.commercial_goal_inputs()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_today date := (now() at time zone 'America/New_York')::date;
  v_month date := date_trunc('month', now() at time zone 'America/New_York')::date;
  v_next date := (date_trunc('month', now() at time zone 'America/New_York') + interval '1 month')::date;
begin
  if not private.is_staff() then
    raise exception 'not allowed' using errcode = 'KC004';
  end if;
  return jsonb_build_object(
    'today', v_today, 'monthStart', v_month,
    'winsMonth', (select count(*) from public.leads l
                  where l.stage = 'won' and l.service_type::text = any(private.shown_service_types())
                    and (l.closed_at at time zone 'America/New_York')::date >= v_month and (l.closed_at at time zone 'America/New_York')::date < v_next),
    'bidsSentMonth', (select count(distinct a.lead_id) from public.activities a join public.leads l on l.id = a.lead_id
                      where a.type = 'status_change' and a.subject like '% -> Bid sent' and l.service_type::text = any(private.shown_service_types())
                        and (a.created_at at time zone 'America/New_York')::date >= v_month and (a.created_at at time zone 'America/New_York')::date < v_next),
    'settings', (select jsonb_build_object(
        'avgProjectValueCents', s.avg_project_value_cents, 'winRateBps', s.bid_win_rate_bps, 'netMarginBps', s.net_margin_bps,
        'bidsPerMonth', s.bids_per_month, 'sellingHoursPerWeek', s.selling_hours_per_week, 'sellingMinutesPerBid', s.selling_minutes_per_bid,
        'revenueGoalCents', s.residential_target_cents + s.commercial_target_cents, 'profitGoalCents', s.tier_north_profit_cents)
      from public.growth_settings s where s.id));
end;
$$;
create function public.commercial_goal_inputs()
returns jsonb language sql stable security invoker set search_path = ''
as $$ select private.commercial_goal_inputs() $$;

revoke execute on function private.save_commercial_goal_assumptions(bigint, integer, integer, integer, integer, integer), private.commercial_goal_inputs(),
  public.save_commercial_goal_assumptions(bigint, integer, integer, integer, integer, integer), public.commercial_goal_inputs() from public, anon;
grant execute on function private.save_commercial_goal_assumptions(bigint, integer, integer, integer, integer, integer), private.commercial_goal_inputs(),
  public.save_commercial_goal_assumptions(bigint, integer, integer, integer, integer, integer), public.commercial_goal_inputs() to authenticated;
