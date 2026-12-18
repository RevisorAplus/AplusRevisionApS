/*
  Anonymous visit events for aplusrevision.dk.

  No IP address, no user agent, no form contents. The browser sends a random visit id
  that lives only in sessionStorage. Raw rows are deleted after 13 months.

  RLS is on and there are no policies: anon and authenticated cannot read or write.
  track-visit inserts with the service role. site_funnel is executable only by service_role.

  Existing application tables are left unchanged.

  If pg_cron is not installed, schedule public.purge_site_events() yourself (see
  docs/besoegsstatistik-opsaetning.md).
*/

create table public.site_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  visit_id uuid not null,
  event text not null check (event in ('page_view', 'signup_step', 'signup_submit', 'contact_submit', 'advisory_submit')),
  path text,
  step text,
  step_index smallint,
  flow text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  referrer_host text,
  device text not null,
  test boolean not null default false,
  constraint site_events_path_check check (
    path is null or path in (
      '/', '/ydelser', '/bogforing', '/moms', '/loen', '/aarsregnskab', '/aarsregnskab/bestil',
      '/raadgivning', '/raadgivning/book', '/priser', '/skat-frister', '/om-os', '/kontakt',
      '/privatlivspolitik', '/tilmelding', '/vilkaar-og-betingelser', '/databehandleraftale', '/ukendt'
    )
  ),
  constraint site_events_step_check check (step is null or step in ('ydelser', 'virksomheder', 'program', 'vilkaar', 'moede')),
  constraint site_events_step_index_check check (step_index is null or step_index between 0 and 10),
  constraint site_events_flow_check check (flow is null or flow in ('komplet', 'aarsregnskab', 'blandet')),
  constraint site_events_utm_source_check check (utm_source is null or (char_length(utm_source) <= 64 and utm_source ~ '^[a-z0-9._-]+$')),
  constraint site_events_utm_medium_check check (utm_medium is null or (char_length(utm_medium) <= 64 and utm_medium ~ '^[a-z0-9._-]+$')),
  constraint site_events_utm_campaign_check check (utm_campaign is null or (char_length(utm_campaign) <= 64 and utm_campaign ~ '^[a-z0-9._-]+$')),
  constraint site_events_referrer_check check (
    referrer_host is null or (
      char_length(referrer_host) <= 100
      and referrer_host ~ '^[a-z0-9.-]+$'
      and referrer_host !~ '^[0-9.]+$'
    )
  ),
  constraint site_events_device_check check (device in ('mobil', 'computer')),
  constraint site_events_shape_check check (
    (event = 'page_view' and path is not null and step is null and flow is null and step_index is null)
    or (event = 'signup_step' and step is not null and flow is not null and step_index is not null and path is null)
    or (event in ('signup_submit', 'contact_submit', 'advisory_submit') and path is null and step is null and flow is null and step_index is null)
  )
);

comment on table public.site_events is
  'Anonymous website events. No IP, no user agent, no form data. Deleted after 13 months.';

create index site_events_created_at_idx on public.site_events (created_at);
create index site_events_visit_id_idx on public.site_events (visit_id);
create index site_events_event_created_at_idx on public.site_events (event, created_at);

-- step is null for page views and submits, and Postgres allows many nulls. A signup step is unique per visit,
-- so a corrected ydelser flow updates the same row.
alter table public.site_events add constraint site_events_visit_step_key unique (visit_id, step);

alter table public.site_events enable row level security;

revoke all on table public.site_events from public, anon, authenticated;
grant select, insert on table public.site_events to service_role;

create or replace function public.purge_site_events()
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  removed bigint;
begin
  delete from public.site_events
  where created_at < now() - interval '13 months';
  get diagnostics removed = row_count;
  return removed;
end;
$$;

revoke all on function public.purge_site_events() from public, anon, authenticated;
grant execute on function public.purge_site_events() to service_role;

create or replace function public.site_funnel(p_from date, p_to date, p_utm_source text default null)
returns table (
  kind text,
  dag date,
  visits bigint,
  page_views bigint,
  signup_started bigint,
  signup_submitted bigint,
  step text,
  step_visits bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with ev as (
    select
      e.visit_id,
      e.event,
      e.step,
      e.flow,
      e.created_at,
      (e.created_at at time zone 'Europe/Copenhagen')::date as dag
    from public.site_events e
    where e.test = false
      and (e.created_at at time zone 'Europe/Copenhagen')::date between p_from and p_to
      and (p_utm_source is null or e.utm_source = p_utm_source)
  ),
  -- Ydelser is the shared start. A later step decides komplet, aarsregnskab or blandet.
  latest_step as (
    select distinct on (visit_id, step)
      visit_id, step, flow, created_at
    from ev
    where event = 'signup_step'
    order by visit_id, step, created_at desc
  ),
  committed as (
    select
      s.visit_id,
      coalesce(
        (select l.flow from latest_step l
          where l.visit_id = s.visit_id and l.step is distinct from 'ydelser' and l.flow is not null
          order by l.created_at desc limit 1),
        (select l.flow from latest_step l
          where l.visit_id = s.visit_id and l.step = 'ydelser'
          order by l.created_at desc limit 1)
      ) as flow
    from (select distinct visit_id from latest_step) s
  ),
  days as (
    select generate_series(p_from, p_to, interval '1 day')::date as dag
  ),
  day_rows as (
    select
      'day'::text as kind,
      d.dag,
      (select count(distinct visit_id) from ev where ev.dag = d.dag and ev.event = 'page_view') as visits,
      (select count(*) from ev where ev.dag = d.dag and ev.event = 'page_view') as page_views,
      (select count(distinct visit_id) from ev where ev.dag = d.dag and ev.event = 'signup_step') as signup_started,
      (select count(distinct visit_id) from ev where ev.dag = d.dag and ev.event = 'signup_submit') as signup_submitted,
      null::text as step,
      null::bigint as step_visits,
      d.dag as sort_day,
      0 as sort_step
    from days d
  ),
  step_rows as (
    select
      'step'::text,
      null::date,
      null::bigint,
      null::bigint,
      null::bigint,
      null::bigint,
      s.step,
      case s.step
        when 'forside' then (select count(distinct visit_id) from ev where event = 'page_view')
        when 'tilmelding' then (select count(distinct visit_id) from ev where event = 'signup_submit')
        when 'ydelser' then (select count(distinct visit_id) from latest_step)
        else (select count(distinct visit_id) from latest_step where step = s.step)
      end,
      null::date,
      s.ord
    from (
      values
        ('forside', 1),
        ('ydelser', 2),
        ('virksomheder', 3),
        ('program', 4),
        ('vilkaar', 5),
        ('moede', 6),
        ('tilmelding', 7)
    ) as s(step, ord)
  ),
  flow_rows as (
    select
      'flow'::text,
      null::date,
      null::bigint,
      null::bigint,
      null::bigint,
      null::bigint,
      c.flow,
      c.visits,
      null::date,
      20 + c.ord
    from (
      select flow, count(*)::bigint as visits,
        case flow when 'komplet' then 1 when 'aarsregnskab' then 2 else 3 end as ord
      from committed
      where flow in ('komplet', 'aarsregnskab', 'blandet')
      group by flow
    ) c
  )
  select kind, dag, visits, page_views, signup_started, signup_submitted, step, step_visits
  from (
    select * from day_rows
    union all
    select * from step_rows
    union all
    select * from flow_rows
  ) funnel
  order by kind, sort_day nulls last, sort_step;
$$;

revoke all on function public.site_funnel(date, date, text) from public, anon, authenticated;
grant execute on function public.site_funnel(date, date, text) to service_role;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule(jobid)
    from cron.job
    where jobname = 'purge-site-events';
    perform cron.schedule(
      'purge-site-events',
      '15 3 * * *',
      'select public.purge_site_events()'
    );
  else
    raise notice 'pg_cron er ikke installeret. Kør public.purge_site_events() mindst en gang om måneden.';
  end if;
end $$;
