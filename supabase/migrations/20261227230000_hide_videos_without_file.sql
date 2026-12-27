-- 537 editorial clips lost their file when Supabase Storage was emptied on 27 December 2026.
-- Hide them from readers and from the feed ranking. Rows, likes and source links stay, so a clip comes
-- back by giving it a working url and setting file_missing to false.
begin;

alter table public.videos add column if not exists file_missing boolean not null default false;

update public.videos v set file_missing = true
where coalesce(v.url, v.s3_url) like 'https://uycrtobdewnscwazshcu.supabase.co/storage/v1/object/public/videos/%'
  and not exists (
      select 1 from storage.objects o
      where o.bucket_id = 'videos'
        and o.name = replace(split_part(split_part(coalesce(v.url, v.s3_url), '/object/public/videos/', 2), '?', 1), '%20', ' ')
  );

-- Stop if the count is not the one that was checked by hand.
do $$
declare hidden integer := (select count(*) from public.videos where file_missing);
begin
    if hidden <> 537 then raise exception 'expected 537 videos without a file, found %', hidden; end if;
end $$;

drop policy if exists "Hide videos without a file" on public.videos;
create policy "Hide videos without a file" on public.videos
    as restrictive for select to anon, authenticated
    using (not file_missing);

CREATE OR REPLACE FUNCTION creator_growth.feed_order(p_category text)
 RETURNS TABLE(video_id uuid, rank_index integer)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    with candidates as materialized (
        select v.id, v.user_id, v.category, v.created_at
        from public.videos v
        where v.user_id is not null
          and v.user_id <> '00000000-0000-0000-0000-000000000000'::uuid
          and v.category is distinct from 'animated-shorts'
          and not v.file_missing
          and (p_category is null or v.category = p_category)
          and exists (
              select 1 from unnest(array[v.url, v.s3_url]) as u(media)
              where u.media ~ '^https?://'
                and u.media !~* '(clipto-videos\.s3\.eu-north-1\.amazonaws\.com|commondatastorage\.googleapis\.com|/sample/|placeholder)'
          )
        order by v.created_at desc nulls last, v.id
        limit 2000
    ), samples as (
        select d.video_id, d.viewer_id,
               max(d.watched_ms) as watch_ms, max(d.ratio) as ratio,
               bool_or((d.sections & 524288) <> 0 and d.ratio >= 0.90) as completed
        from creator_growth.video_daily d join candidates c on c.id = d.video_id
        where d.surface = 'feed' and d.day >= (now() at time zone 'UTC')::date - 13
        group by d.video_id, d.viewer_id
    ), statistics as (
        select s.video_id, count(*) as reach,
               count(*) filter(where s.watch_ms > 0) as starts,
               sum(s.ratio) as ratios, count(*) filter(where s.completed) as completions,
               count(*) filter(where s.watch_ms between 1 and 2499 and not s.completed) as skips
        from samples s group by s.video_id
    ), interactions as (
        select v.id, (
            select count(distinct l.user_id) from public.likes l
            where l.video_id = v.id and l.user_id <> v.user_id and l.created_at >= now() - interval '14 days'
        ) + (
            select 2 * count(distinct s.user_id) from public.save_actions s
            where s.video_id = v.id and s.user_id <> v.user_id and s.created_at >= now() - interval '14 days'
        ) + (
            select 2 * count(distinct c.user_id) from public.comments c
            where c.video_id = v.id and c.user_id <> v.user_id and c.created_at >= now() - interval '14 days'
        ) as intent
        from candidates v
    ), viewer_history as materialized (
        select d.video_id, max(d.watched_ms) as watch_ms, max(d.ratio) as ratio
        from creator_growth.video_daily d
        where d.viewer_id = auth.uid() and d.day >= (now() at time zone 'UTC')::date - 13
        group by d.video_id
    ), interests as (
        select v.category, least(1.0, sum(h.ratio) / 4.0) as affinity
        from viewer_history h join public.videos v on h.video_id = v.id
        where h.watch_ms >= 2500 and h.ratio >= 0.25
        group by v.category
    ), scored as (
        select c.*, coalesce(s.reach, 0) as reach, coalesce(h.watch_ms, 0) >= 2500 as seen,
               c.created_at > now() - interval '7 days' and coalesce(s.reach, 0) < 40
                   and coalesce(h.watch_ms, 0) < 2500 as explore,
               0.36 * (coalesce(s.ratios, 0) + 12 * 0.38) / (coalesce(s.starts, 0) + 12)
             + 0.23 * (coalesce(s.completions, 0) + 12 * 0.25) / (coalesce(s.starts, 0) + 12)
             - 0.19 * (coalesce(s.skips, 0) + 12 * 0.28) / (coalesce(s.starts, 0) + 12)
             + 0.12 * least(1.0, (coalesce(a.intent, 0) + 1.0) / (coalesce(s.starts, 0) + 12))
             + 0.17 * coalesce(i.affinity, 0)
             + 0.14 * exp(-greatest(0, extract(epoch from (now() - c.created_at))) / 345600)
             - case when coalesce(h.watch_ms, 0) >= 2500 then 0.30 else 0 end as score
        from candidates c
        left join statistics s on s.video_id = c.id
        left join viewer_history h on h.video_id = c.id
        left join interests i on i.category = c.category
        left join interactions a on a.id = c.id
    ), author_slots as (
        select s.*,
            row_number() over(partition by s.explore, s.user_id order by
                case when s.explore then s.reach end asc nulls last, s.score desc, s.id) as author_slot
        from scored s
    ), first_exploration as (
        select s.id
        from author_slots s where s.explore
        order by s.author_slot, s.reach, s.score desc, s.id
        limit 150
    ), lanes as (
        select s.*, e.id is not null as test_slot,
            row_number() over(partition by (e.id is not null) order by
                case when e.id is not null then s.author_slot end asc nulls last,
                case when e.id is not null then s.reach end asc nulls last,
                s.score - least(s.author_slot - 1, 8) * 0.05 desc, s.id) - 1 as lane_index
        from author_slots s left join first_exploration e on e.id = s.id
    )
    select l.id, row_number() over(order by
        case when l.test_slot then l.lane_index * 4 + 2
             else (l.lane_index / 3) * 4 + case when l.lane_index % 3 = 2 then 3 else l.lane_index % 3 end
        end, l.id)::integer
    from lanes l order by 2;
$function$;

commit;
