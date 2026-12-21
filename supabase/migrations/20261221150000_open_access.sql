-- Datariot leaves the private beta: anyone can browse public content without an account,
-- and any signed-in account can post, react and comment. No invite code is needed.
--
-- The invite-only migration added a restrictive `private_beta_members` policy (FOR ALL,
-- has_access()) to every content table. Restrictive policies are ANDed with the existing
-- permissive ones, so ownership and moderation rules are untouched by this change.

-- 1. Access now means "signed in with a real (non-anonymous) account".
create or replace function public.has_access() returns boolean language sql stable security definer set search_path='' as $$
 select auth.uid() is not null
   and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
$$;

-- 2. Public content: readable by everyone, writable only by signed-in accounts.
do $$
declare t text;
begin
 foreach t in array array['videos','curated_reels','posts','comments','comment_likes','likes','post_likes','followers','debate_challenges','debate_results','debate_votes','orvelis_clip_badges'] loop
  execute format('drop policy if exists private_beta_members on public.%I', t);
  execute format('drop policy if exists signed_in_inserts on public.%I', t);
  execute format('drop policy if exists signed_in_updates on public.%I', t);
  execute format('drop policy if exists signed_in_deletes on public.%I', t);
  execute format('create policy signed_in_inserts on public.%I as restrictive for insert to anon, authenticated with check ((select public.has_access()))', t);
  execute format('create policy signed_in_updates on public.%I as restrictive for update to anon, authenticated using ((select public.has_access())) with check ((select public.has_access()))', t);
  execute format('create policy signed_in_deletes on public.%I as restrictive for delete to anon, authenticated using ((select public.has_access()))', t);
 end loop;
end $$;

-- 3. Personal data stays signed-in only: the existing private_beta_members policy on
--    chats, chat_participants, messages, notifications, views and the save/later/inspire
--    actions now simply requires an account, through has_access() above.
