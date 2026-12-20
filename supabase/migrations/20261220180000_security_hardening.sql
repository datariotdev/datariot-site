-- Security hardening after the December 2026 audit.
--
-- Postgres ORs permissive policies together, so every legacy "... via function"
-- policy with `true` opened the table to anyone, whatever the owner-only
-- policies next to it said. This migration removes those, closes the legacy
-- password table, and stops anonymous callers from running privileged helpers.

begin;

-- 1. Legacy custom-auth tables: emails and bcrypt hashes were readable (and
--    writable) by anyone holding the public anon key. The app signs in through
--    Supabase Auth and never touches these tables.
drop policy if exists "Allow public read on users" on public.users;
drop policy if exists "Allow select on users" on public.users;
drop policy if exists "Allow insert on users" on public.users;
drop policy if exists "Allow update on users" on public.users;
revoke all on public.users from anon, authenticated;
revoke all on public.login_tokens from anon, authenticated;

-- 2. Profiles: anyone could update or delete any profile.
drop policy if exists "Profiles can be deleted" on public.profiles;
drop policy if exists "Profiles can be created via function" on public.profiles;
drop policy if exists "Profiles can be updated via function" on public.profiles;
revoke insert, update, delete on public.profiles from anon;
-- Members edit only their public fields; counters and impact stay server-side.
revoke update on public.profiles from authenticated;
grant update (id, username, nickname, display_name, bio, avatar_url, banner_url, updated_at)
    on public.profiles to authenticated;

-- 3. Videos: any member could update or delete anyone's video.
drop policy if exists "Videos can be deleted via function" on public.videos;
drop policy if exists "Videos can be updated via function" on public.videos;
drop policy if exists "Videos can be created via function" on public.videos;

-- 4. Likes, comments, posts: inserts on behalf of another user.
drop policy if exists "insert likes" on public.likes;
drop policy if exists "insert comments" on public.comments;
drop policy if exists "insert posts" on public.posts;

-- 5. Chats: anyone could add themselves to any chat and read its messages.
--    Direct chats are opened through get_or_create_direct_chat, which now
--    runs with owner rights and checks the caller itself.
drop policy if exists "Users can insert participants" on public.chat_participants;
drop policy if exists "Users can add participants" on public.chat_participants;
drop policy if exists "Users can create chats" on public.chats;

create or replace function public.get_or_create_direct_chat(recipient_id uuid)
 returns uuid
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
    sender_id uuid := auth.uid();
    direct_chat_id uuid;
begin
    if sender_id is null then
        raise exception 'Sign in to open a conversation.' using errcode = '42501';
    end if;

    if not public.has_access() then
        raise exception 'Datariot is invite-only right now.' using errcode = '42501';
    end if;

    if recipient_id is null or recipient_id = sender_id then
        raise exception 'Choose another user to message.' using errcode = '22023';
    end if;

    if not exists (select 1 from public.profiles where id = recipient_id) then
        raise exception 'The recipient is unavailable.' using errcode = '22023';
    end if;

    -- Concurrent opens by either participant must resolve to the same chat.
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(
        least(sender_id, recipient_id)::text || ':' || greatest(sender_id, recipient_id)::text, 0
    ));

    select chat.id into direct_chat_id
    from public.chats chat
    join public.chat_participants sender on sender.chat_id = chat.id and sender.user_id = sender_id
    join public.chat_participants recipient on recipient.chat_id = chat.id and recipient.user_id = recipient_id
    where chat.type = 'direct'
      and not exists (
          select 1 from public.chat_participants member
          where member.chat_id = chat.id and member.user_id not in (sender_id, recipient_id)
      )
    order by chat.created_at, chat.id
    limit 1;

    if direct_chat_id is null then
        direct_chat_id := pg_catalog.gen_random_uuid();
        insert into public.chats (id, type) values (direct_chat_id, 'direct');
        insert into public.chat_participants (chat_id, user_id)
        values (direct_chat_id, sender_id), (direct_chat_id, recipient_id);
    end if;

    return direct_chat_id;
end;
$function$;
revoke execute on function public.get_or_create_direct_chat(uuid) from public, anon;
grant execute on function public.get_or_create_direct_chat(uuid) to authenticated;

-- 6. Impact counters were written by the saving user's own rights, which only
--    worked because of the open policies above. Run them with owner rights and
--    keep the writer itself off the public API.
drop policy if exists "System can insert impact_daily" on public.impact_daily;
drop policy if exists "System can update impact_daily" on public.impact_daily;
alter function public.update_daily_impact(uuid, bigint) security definer set search_path = public;
alter function public.trigger_inspire_impact() security definer set search_path = public;
alter function public.trigger_save_impact() security definer set search_path = public;
alter function public.trigger_later_impact() security definer set search_path = public;
alter function public.update_comment_likes_count() security definer set search_path = public;
revoke execute on function public.update_daily_impact(uuid, bigint) from public, anon, authenticated;
revoke execute on function public.calculate_user_impact_score(uuid) from public, anon;

-- 7. Legacy privileged helpers the app no longer calls. Several let anyone
--    create or overwrite profiles and videos by email, or look up accounts
--    by email.
revoke execute on function public.create_profile_safe(text, text, text) from public, anon, authenticated;
do $$
declare f regprocedure;
begin
    for f in
        select p.oid::regprocedure from pg_proc p
        where p.pronamespace = 'public'::regnamespace
          and p.proname in ('create_video_safe', 'search_videos_by_tags', 'get_videos_with_profiles')
    loop
        execute format('revoke execute on function %s from public, anon, authenticated', f);
    end loop;
end $$;
revoke execute on function public.get_profile_by_email(text) from public, anon, authenticated;
revoke execute on function public.get_user_videos(text, integer, integer) from public, anon, authenticated;
revoke execute on function public.register_user(text, text, text) from public, anon, authenticated;
revoke execute on function public.hash_password(text, integer) from public, anon, authenticated;
revoke execute on function public.verify_login_code(text, text) from public, anon, authenticated;
revoke execute on function public.ensure_rating_row(uuid) from public, anon, authenticated;

-- Game helpers check auth.uid() themselves; signed-out callers have no use for them.
revoke execute on function public.cast_vote(uuid, uuid) from public, anon;
revoke execute on function public.finalize_battle(uuid) from public, anon;
revoke execute on function public.finalize_debate(uuid) from public, anon;
revoke execute on function public.place_xp_bet(uuid, text, integer) from public, anon;
do $$
declare f regprocedure;
begin
    for f in select p.oid::regprocedure from pg_proc p
             where p.pronamespace = 'public'::regnamespace and p.proname in ('create_battle', 'submit_video')
    loop
        execute format('revoke execute on function %s from public, anon', f);
    end loop;
end $$;

-- Trigger functions are never called through the API.
do $$
declare f regprocedure;
begin
    for f in
        select p.oid::regprocedure from pg_proc p
        where p.pronamespace = 'public'::regnamespace
          and p.prorettype = 'trigger'::regtype
    loop
        execute format('revoke execute on function %s from public, anon, authenticated', f);
    end loop;
end $$;

-- 8. Pin search_path on the remaining functions that left it mutable.
do $$
declare f regprocedure;
begin
    for f in
        select p.oid::regprocedure from pg_proc p
        where p.pronamespace = 'public'::regnamespace
          and p.prokind = 'f'
          and p.proname in ('handle_updated_at', 'calculate_user_impact_score', 'is_chat_participant',
                            'update_updated_at_column', 'get_videos_with_profiles', 'create_battle',
                            'submit_video', 'cast_vote', 'finalize_battle')
          and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
    loop
        execute format('alter function %s set search_path = public', f);
    end loop;
end $$;

-- 9. TRUNCATE bypasses row level security; API roles never need it.
do $$
declare t regclass;
begin
    for t in select c.oid::regclass from pg_class c
             where c.relnamespace = 'public'::regnamespace and c.relkind in ('r', 'p')
    loop
        execute format('revoke truncate on %s from anon, authenticated', t);
    end loop;
end $$;

-- 10. Storage: uploads into the public buckets must sit under the uploader's
--     own folder, and chat media belongs to the chat's participants only.
drop policy if exists "Own folder in public buckets" on storage.objects;
create policy "Own folder in public buckets" on storage.objects
    as restrictive for insert to anon, authenticated
    with check (
        bucket_id <> all (array['videos', 'posts', 'avatars'])
        or (storage.foldername(name))[1] = (select auth.uid())::text
    );

drop policy if exists "Chat media stays in the chat" on storage.objects;
create policy "Chat media stays in the chat" on storage.objects
    as restrictive for insert to anon, authenticated
    with check (
        bucket_id <> 'chat-media'
        or (storage.foldername(name))[1] in (select public.get_user_chat_ids()::text)
    );

drop policy if exists "Users can download chat media" on storage.objects;
drop policy if exists "Chat participants download chat media" on storage.objects;
create policy "Chat participants download chat media" on storage.objects
    for select to authenticated
    using (
        bucket_id = 'chat-media'
        and (storage.foldername(name))[1] in (select public.get_user_chat_ids()::text)
    );

commit;
