-- Daily results of the signed-in creator's own clips, for the Video analytics screen.
-- Read only. Returns counts per clip and day, never who watched or reacted.
create or replace function creator_growth.analytics()
returns jsonb
language sql stable security definer
set search_path to ''
as $function$
    with owned as materialized (
        select v.id from public.videos v where v.user_id = auth.uid()
    ), events as (
        select d.video_id, d.day, 'views' as kind, count(distinct d.viewer_id) filter (where d.watched_ms > 0) as n
        from creator_growth.video_daily d join owned o on o.id = d.video_id
        where d.viewer_id <> auth.uid() group by 1, 2
        union all
        select d.video_id, d.day, 'shown', count(*) filter (where d.surface = 'feed')
        from creator_growth.video_daily d join owned o on o.id = d.video_id
        where d.viewer_id <> auth.uid() group by 1, 2
        union all
        select d.video_id, d.day, 'watchMs', coalesce(sum(d.watched_ms), 0)
        from creator_growth.video_daily d join owned o on o.id = d.video_id
        where d.viewer_id <> auth.uid() group by 1, 2
        union all
        select d.video_id, d.day, 'finished', count(distinct d.viewer_id) filter (where (d.sections & 524288) <> 0 and d.ratio >= 0.90)
        from creator_growth.video_daily d join owned o on o.id = d.video_id
        where d.viewer_id <> auth.uid() group by 1, 2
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
        'viewsSince', (select min(day) from creator_growth.video_daily),
        'days', coalesce((select jsonb_agg(d.counts || jsonb_build_object('day', d.day, 'video', d.video_id) order by d.day, d.video_id) from daily d), '[]'::jsonb),
        'followers', coalesce((select jsonb_agg(jsonb_build_object('day', f.day, 'n', f.n) order by f.day) from (
            select (w.created_at at time zone 'UTC')::date as day, count(*) as n
            from public.follows w where w.following_id = auth.uid() and w.created_at is not null group by 1
        ) f), '[]'::jsonb)
    ) end;
$function$;

create or replace function public.creator_analytics()
returns jsonb
language sql stable
set search_path to ''
as $function$ select creator_growth.analytics(); $function$;

revoke all on function creator_growth.analytics() from public, anon;
revoke all on function public.creator_analytics() from public, anon;
grant execute on function creator_growth.analytics() to authenticated;
grant execute on function public.creator_analytics() to authenticated;
