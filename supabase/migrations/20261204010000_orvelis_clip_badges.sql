-- Feed readers only need to know whether a completed analysis is available.
create table public.orvelis_clip_badges (
  video_id uuid primary key references public.videos(id) on delete cascade,
  expires_at timestamptz not null
);

alter table public.orvelis_clip_badges enable row level security;
revoke all on public.orvelis_clip_badges from public, anon, authenticated;
grant select on public.orvelis_clip_badges to anon, authenticated;
create policy visible_clip_badges on public.orvelis_clip_badges for select
  to anon, authenticated using (
    expires_at > now() and exists (select 1 from public.videos v where v.id = video_id)
  );

create function public.record_orvelis_clip_badge() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.orvelis_clip_badges (video_id, expires_at)
    values (new.video_id, new.expires_at)
    on conflict (video_id) do update set expires_at = excluded.expires_at;
  return null;
end;
$$;
revoke all on function public.record_orvelis_clip_badge() from public, anon, authenticated;
create trigger record_orvelis_clip_badge after insert or update of analysis on public.orvelis_clip_cache
  for each row when (new.analysis->>'context' = 'video')
  execute function public.record_orvelis_clip_badge();

create function public.invalidate_orvelis_clip_badge() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.orvelis_clip_badges where video_id = new.id;
  return null;
end;
$$;
revoke all on function public.invalidate_orvelis_clip_badge() from public, anon, authenticated;
create trigger invalidate_orvelis_clip_badge after update on public.videos
  for each row when ((new.url, new.s3_url, new.title, new.description, new.duration)
    is distinct from (old.url, old.s3_url, old.title, old.description, old.duration))
  execute function public.invalidate_orvelis_clip_badge();

insert into public.orvelis_clip_badges (video_id, expires_at)
  select video_id, max(expires_at) from public.orvelis_clip_cache
  where analysis->>'context' = 'video' and expires_at > now() group by video_id;
