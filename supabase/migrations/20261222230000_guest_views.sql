-- Views by people who are not signed in, and daily totals that outlive the raw samples.
-- No cookie, no visitor id and no address is stored: a visitor is a hash of address and browser
-- with a secret that is new every day and is deleted a day later, so days cannot be linked.
create table if not exists creator_growth.guest_salts (day date primary key, salt text not null);
create table if not exists creator_growth.guest_counting (one boolean primary key default true check (one), started date not null);
insert into creator_growth.guest_counting(started) values ((now() at time zone 'UTC')::date) on conflict do nothing;

create table if not exists creator_growth.guest_daily (
    video_id uuid not null references public.videos(id) on delete cascade,
    visitor bytea not null,
    network bytea not null,
    day date not null,
    surface text not null check (surface in ('feed','profile','other')),
    created_at timestamptz not null default clock_timestamp(),
    watched_ms integer not null default 0 check (watched_ms between 0 and 900000),
    ratio real not null default 0 check (ratio between 0 and 1),
    sections integer not null default 0 check (sections between 0 and 1048575),
    primary key (video_id, visitor, day, surface)
);
create index if not exists guest_daily_network_idx on creator_growth.guest_daily (network, day);
create index if not exists guest_daily_day_idx on creator_growth.guest_daily (day);

create table if not exists creator_growth.video_day_totals (
    video_id uuid not null references public.videos(id) on delete cascade,
    day date not null,
    views bigint not null default 0, shown bigint not null default 0,
    watch_ms bigint not null default 0, finished bigint not null default 0,
    primary key (video_id, day)
);
alter table creator_growth.guest_salts enable row level security;
alter table creator_growth.guest_counting enable row level security;
alter table creator_growth.guest_daily enable row level security;
alter table creator_growth.video_day_totals enable row level security;
revoke all on creator_growth.guest_salts, creator_growth.guest_counting, creator_growth.guest_daily, creator_growth.video_day_totals from public, anon, authenticated;

create or replace function creator_growth.record_guest(p_video uuid, p_surface text, p_watch_ms integer, p_duration_ms integer, p_sections integer)
returns void
language plpgsql security definer
set search_path to ''
as $function$
declare
    h jsonb;
    address inet;
    agent text;
    secret text;
    who bytea;
    net bytea;
    today date := (now() at time zone 'UTC')::date;
begin
    if auth.uid() is not null then return; end if;
    if p_video is null or p_surface is null or p_surface not in ('feed','profile','other')
       or p_watch_ms is null or p_watch_ms not between 0 and 900000
       or p_sections is null or p_sections not between 0 and 1048575 then return; end if;
    begin
        h := current_setting('request.headers', true)::jsonb;
        address := trim(coalesce(h->>'cf-connecting-ip', split_part(h->>'x-forwarded-for', ',', 1)))::inet;
    exception when others then return; end;
    agent := left(coalesce(h->>'user-agent', ''), 400);
    if address is null or agent = '' or agent ~* '(bot|crawl|spider|slurp|headless|lighthouse|preview|curl|wget|python|axios|node-fetch)' then return; end if;
    -- One home has a whole IPv6 /64.
    if family(address) = 6 then address := network(set_masklen(address, 64)); end if;

    if not exists (
        select 1 from public.videos v where v.id = p_video and v.user_id is not null
        and coalesce(nullif(v.url, ''), nullif(v.s3_url, '')) is not null
    ) then return; end if;

    insert into creator_growth.guest_salts(day, salt)
    values (today, gen_random_uuid()::text || gen_random_uuid()::text) on conflict do nothing;
    select s.salt into secret from creator_growth.guest_salts s where s.day = today;
    net := sha256(convert_to(secret || '|' || address::text, 'UTF8'));
    who := sha256(convert_to(secret || '|' || address::text || '|' || agent, 'UTF8'));

    if not exists (select 1 from creator_growth.guest_daily g where g.video_id = p_video and g.visitor = who and g.day = today and g.surface = p_surface) then
        -- One network cannot inflate a clip or fill the table.
        if (select count(distinct g.visitor) from creator_growth.guest_daily g where g.network = net and g.day = today and g.video_id = p_video and g.visitor <> who) >= 5
           or (select count(*) from creator_growth.guest_daily g where g.network = net and g.day = today) >= 1500 then return; end if;
        insert into creator_growth.guest_daily(video_id, visitor, network, day, surface)
        values (p_video, who, net, today, p_surface) on conflict do nothing;
    end if;

    if p_watch_ms < 250 or p_duration_ms is null or p_duration_ms not between 250 and 3600000 then return; end if;
    -- Nobody can have watched longer than the time since the clip was opened (as for members).
    update creator_growth.guest_daily d
      set watched_ms = greatest(d.watched_ms, bounded.ms),
          ratio = greatest(d.ratio, bit_count(coverage.mask::bit(20)) / 20.0),
          sections = d.sections | coverage.mask
    from (
        select least(p_watch_ms, (extract(epoch from (clock_timestamp() - g.created_at)) * 1000)::bigint + 5000)::integer as ms
        from creator_growth.guest_daily g
        where g.video_id = p_video and g.visitor = who and g.day = today and g.surface = p_surface
    ) bounded
    cross join lateral (
        select case when p_watch_ms <= bounded.ms + 2000
            and bit_count(p_sections::bit(20)) * p_duration_ms::bigint * 0.0325 <= bounded.ms + 1000
            then p_sections else 0 end as mask
    ) coverage
    where d.video_id = p_video and d.visitor = who and d.day = today and d.surface = p_surface;
end;
$function$;

create or replace function public.record_guest_sample(p_video uuid, p_surface text, p_watch_ms integer, p_duration_ms integer, p_sections integer)
returns void
language sql
set search_path to ''
as $function$ select creator_growth.record_guest(p_video, p_surface, p_watch_ms, p_duration_ms, p_sections); $function$;

-- Every night: add samples that are about to be deleted to the permanent totals, then delete them.
create or replace function creator_growth.expire_samples()
returns void
language plpgsql security definer
set search_path to ''
as $function$
declare
    today date := (now() at time zone 'UTC')::date;
begin
    with gone as (delete from creator_growth.guest_daily g where g.day < today - 1 returning g.*)
    insert into creator_growth.video_day_totals as t (video_id, day, views, shown, watch_ms, finished)
    select g.video_id, g.day, count(distinct g.visitor) filter (where g.watched_ms > 0), count(*) filter (where g.surface = 'feed'), sum(g.watched_ms),
           count(distinct g.visitor) filter (where (g.sections & 524288) <> 0 and g.ratio >= 0.90)
    from gone g group by g.video_id, g.day
    on conflict (video_id, day) do update set views = t.views + excluded.views, shown = t.shown + excluded.shown,
        watch_ms = t.watch_ms + excluded.watch_ms, finished = t.finished + excluded.finished;

    with gone as (delete from creator_growth.video_daily d where d.day < today - 34 returning d.*)
    insert into creator_growth.video_day_totals as t (video_id, day, views, shown, watch_ms, finished)
    select g.video_id, g.day, count(distinct g.viewer_id) filter (where g.watched_ms > 0), count(*) filter (where g.surface = 'feed'), sum(g.watched_ms),
           count(distinct g.viewer_id) filter (where (g.sections & 524288) <> 0 and g.ratio >= 0.90)
    from gone g join public.videos v on v.id = g.video_id
    where g.viewer_id is distinct from v.user_id group by g.video_id, g.day
    on conflict (video_id, day) do update set views = t.views + excluded.views, shown = t.shown + excluded.shown,
        watch_ms = t.watch_ms + excluded.watch_ms, finished = t.finished + excluded.finished;

    delete from creator_growth.guest_salts s where s.day < today - 1;
end;
$function$;

create or replace function creator_growth.analytics()
returns jsonb
language sql stable security definer
set search_path to ''
as $function$
    with owned as materialized (
        select v.id from public.videos v where v.user_id = auth.uid()
    ), watched as (
        select d.video_id, d.day, count(distinct d.viewer_id) filter (where d.watched_ms > 0) as views, count(*) filter (where d.surface = 'feed') as shown,
               sum(d.watched_ms) as watch_ms, count(distinct d.viewer_id) filter (where (d.sections & 524288) <> 0 and d.ratio >= 0.90) as finished
        from creator_growth.video_daily d join owned o on o.id = d.video_id
        where d.viewer_id <> auth.uid() group by 1, 2
        union all
        select g.video_id, g.day, count(distinct g.visitor) filter (where g.watched_ms > 0), count(*) filter (where g.surface = 'feed'),
               sum(g.watched_ms), count(distinct g.visitor) filter (where (g.sections & 524288) <> 0 and g.ratio >= 0.90)
        from creator_growth.guest_daily g join owned o on o.id = g.video_id group by 1, 2
        union all
        select t.video_id, t.day, t.views, t.shown, t.watch_ms, t.finished
        from creator_growth.video_day_totals t join owned o on o.id = t.video_id
    ), events as (
        select w.video_id, w.day, k.kind, sum(k.n) as n
        from watched w cross join lateral (values ('views', w.views), ('shown', w.shown), ('watchMs', w.watch_ms), ('finished', w.finished)) k(kind, n)
        group by 1, 2, 3
        union all
        select l.video_id, (l.created_at at time zone 'UTC')::date, 'likes', count(*)
        from public.likes l join owned o on o.id = l.video_id group by 1, 2
        union all
        select c.video_id, (c.created_at at time zone 'UTC')::date, 'replies', count(*)
        from public.comments c join owned o on o.id = c.video_id group by 1, 2
        union all
        select s.video_id, (s.created_at at time zone 'UTC')::date, 'saves', count(*)
        from public.save_actions s join owned o on o.id = s.video_id group by 1, 2
    ), daily as (
        select e.day, e.video_id, jsonb_object_agg(e.kind, e.n) as counts
        from events e where e.n > 0 and e.day is not null group by e.day, e.video_id
    )
    select case when auth.uid() is null then null else jsonb_build_object(
        'today', (now() at time zone 'UTC')::date,
        'viewsSince', least((select min(day) from creator_growth.video_daily), (select min(day) from creator_growth.video_day_totals)),
        'guestsSince', (select started from creator_growth.guest_counting),
        'days', coalesce((select jsonb_agg(d.counts || jsonb_build_object('day', d.day, 'video', d.video_id) order by d.day, d.video_id) from daily d), '[]'::jsonb),
        'followers', coalesce((select jsonb_agg(jsonb_build_object('day', f.day, 'n', f.n) order by f.day) from (
            select (w.created_at at time zone 'UTC')::date as day, count(*) as n
            from public.follows w where w.following_id = auth.uid() and w.created_at is not null group by 1
        ) f), '[]'::jsonb)
    ) end;
$function$;

revoke all on function creator_growth.record_guest(uuid, text, integer, integer, integer) from public, authenticated;
revoke all on function public.record_guest_sample(uuid, text, integer, integer, integer) from public, authenticated;
revoke all on function creator_growth.expire_samples() from public, anon, authenticated;
grant execute on function creator_growth.record_guest(uuid, text, integer, integer, integer) to anon;
grant execute on function public.record_guest_sample(uuid, text, integer, integer, integer) to anon;

select cron.schedule('creator-growth-expire-samples', '23 3 * * *', 'select creator_growth.expire_samples()');
