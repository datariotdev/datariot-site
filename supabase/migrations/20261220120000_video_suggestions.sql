-- Viewer picks: viewers suggest a video for a feed category, other viewers star it.
-- The editors re-host the ones with a licence that allows it and credit the viewer.

create table if not exists public.video_suggestions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    category text not null check (char_length(category) between 1 and 40),
    url text not null check (char_length(url) <= 600 and url ~* '^https?://[^[:space:]]{4,}$'),
    note text check (note is null or char_length(note) <= 160),
    status text not null default 'open' check (status in ('open', 'accepted', 'declined')),
    video_id uuid references public.videos (id) on delete set null,
    created_at timestamptz not null default now()
);

create unique index if not exists video_suggestions_once_per_category
    on public.video_suggestions (category, lower(url));
create index if not exists video_suggestions_category_idx
    on public.video_suggestions (category, created_at desc);

create table if not exists public.video_suggestion_votes (
    suggestion_id uuid not null references public.video_suggestions (id) on delete cascade,
    user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (suggestion_id, user_id)
);

alter table public.video_suggestions enable row level security;
alter table public.video_suggestion_votes enable row level security;

create policy "members read suggestions" on public.video_suggestions
    for select to authenticated using ((select public.has_access()));
create policy "members suggest" on public.video_suggestions
    for insert to authenticated with check ((select public.has_access()) and user_id = auth.uid() and status = 'open' and video_id is null);
create policy "authors withdraw open suggestions" on public.video_suggestions
    for delete to authenticated using (user_id = auth.uid() and status = 'open');

create policy "members read votes" on public.video_suggestion_votes
    for select to authenticated using ((select public.has_access()));
create policy "members star" on public.video_suggestion_votes
    for insert to authenticated with check ((select public.has_access()) and user_id = auth.uid());
create policy "members unstar" on public.video_suggestion_votes
    for delete to authenticated using (user_id = auth.uid());

-- One call for the feed: a category's open suggestions with star counts and the suggester.
create or replace function public.category_suggestions(p_category text)
returns table (
    id uuid, url text, note text, created_at timestamptz,
    username text, display_name text, stars bigint, starred boolean, mine boolean
)
language sql stable security invoker set search_path = public as $$
    select s.id, s.url, s.note, s.created_at, p.username, p.display_name,
        count(v.user_id) as stars,
        coalesce(bool_or(v.user_id = auth.uid()), false) as starred,
        s.user_id = auth.uid() as mine
    from public.video_suggestions s
    left join public.profiles p on p.id = s.user_id
    left join public.video_suggestion_votes v on v.suggestion_id = s.id
    where s.category = p_category and s.status = 'open'
    group by s.id, p.username, p.display_name
    order by count(v.user_id) desc, s.created_at desc
    limit 30;
$$;

grant execute on function public.category_suggestions(text) to authenticated;
