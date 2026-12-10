-- Private beta: keep existing accounts and enforce invite limits in the database.
create table public.access_codes (
 code text primary key check (code ~ '^[A-Z0-9][A-Z0-9-]{3,31}$'),
 kind text not null check (kind in ('key','referral')),
 owner_id uuid references auth.users(id) on delete cascade,
 max_uses integer not null check (max_uses > 0),
 uses integer not null default 0 check (uses >= 0 and uses <= max_uses),
 active boolean not null default true, note text, created_at timestamptz not null default now(),
 check ((kind = 'referral') = (owner_id is not null))
);
create unique index access_codes_one_referral_per_member on public.access_codes(owner_id) where kind='referral';
create table public.access_grants (
 user_id uuid primary key references auth.users(id) on delete cascade,
 code text references public.access_codes(code) on delete set null,
 granted_at timestamptz not null default now()
);
alter table public.access_codes enable row level security;
alter table public.access_grants enable row level security;
revoke all on public.access_codes, public.access_grants from public, anon, authenticated;
insert into public.access_grants(user_id) select id from auth.users on conflict do nothing;
create function public.referral_invite_limit() returns integer language sql immutable set search_path='' as $$ select 5 $$;
create function public.normalize_access_code(p_code text) returns text language sql immutable set search_path='' as $$
 select upper(regexp_replace(coalesce(p_code,''), '\s','','g'))
$$;
create function public.check_access_code(p_code text) returns text language plpgsql stable security definer set search_path='' as $$
declare c public.access_codes;
begin
 select * into c from public.access_codes where code=public.normalize_access_code(p_code);
 if not found or not c.active then return 'invalid'; end if;
 if c.uses>=c.max_uses then return 'full'; end if;
 return 'ok';
end $$;
create function public.has_access() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.access_grants where user_id=auth.uid())
$$;
create function public.ensure_referral_code(p_user uuid) returns public.access_codes language plpgsql security definer set search_path='' as $$
declare c public.access_codes; v_code text;
begin
 if p_user is null or not exists(select 1 from public.access_grants where user_id=p_user) then raise exception 'Access required'; end if;
 select * into c from public.access_codes where owner_id=p_user and kind='referral';
 if found then return c; end if;
 loop
  v_code := 'DR-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,20));
  begin
   insert into public.access_codes(code,kind,owner_id,max_uses) values(v_code,'referral',p_user,public.referral_invite_limit()) returning * into c;
   return c;
  exception when unique_violation then
   select * into c from public.access_codes where owner_id=p_user and kind='referral';
   if found then return c; end if;
  end;
 end loop;
end $$;
create function public.redeem_access_code(p_code text) returns text language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); c public.access_codes;
begin
 if v_user is null then return 'signed_out'; end if;
 -- Serialize simultaneous redemption attempts by the same account.
 perform pg_advisory_xact_lock(hashtextextended(v_user::text,0));
 if exists(select 1 from public.access_grants where user_id=v_user) then return 'ok'; end if;
 select * into c from public.access_codes where code=public.normalize_access_code(p_code) for update;
 if not found or not c.active then return 'invalid'; end if;
 if c.owner_id=v_user then return 'own'; end if;
 if c.uses>=c.max_uses then return 'full'; end if;
 update public.access_codes set uses=uses+1 where code=c.code;
 insert into public.access_grants(user_id,code) values(v_user,c.code);
 return 'ok';
end $$;
create function public.my_referral() returns jsonb language plpgsql security definer set search_path='' as $$
declare c public.access_codes;
begin
 if not public.has_access() then return null; end if;
 c:=public.ensure_referral_code(auth.uid());
 return jsonb_build_object('code',c.code,'uses',c.uses,'max_uses',c.max_uses,'active',c.active);
end $$;
create function public.create_access_key(p_code text,p_max_uses integer,p_note text default null) returns text language plpgsql security definer set search_path='' as $$
declare v_code text:=public.normalize_access_code(p_code);
begin
 insert into public.access_codes(code,kind,max_uses,note) values(v_code,'key',p_max_uses,p_note);
 return v_code;
end $$;
revoke all on function public.referral_invite_limit() from public,anon,authenticated;
revoke all on function public.normalize_access_code(text) from public,anon,authenticated;
revoke all on function public.check_access_code(text) from public,anon,authenticated;
revoke all on function public.has_access() from public,anon,authenticated;
revoke all on function public.ensure_referral_code(uuid) from public,anon,authenticated;
revoke all on function public.redeem_access_code(text) from public,anon,authenticated;
revoke all on function public.my_referral() from public,anon,authenticated;
revoke all on function public.create_access_key(text,integer,text) from public,anon,authenticated;
grant execute on function public.check_access_code(text) to anon,authenticated;
grant execute on function public.has_access() to anon,authenticated;
grant execute on function public.redeem_access_code(text) to authenticated;
grant execute on function public.my_referral() to authenticated;
-- Restrictive policies are ANDed with existing RLS policies: ownership and moderation stay intact.
-- Keep profiles and users available for the existing signup flow; media bucket migration is separate.
do $$
declare t text;
begin
 foreach t in array array['videos','curated_reels','posts','comments','comment_likes','likes','post_likes','views','followers','inspire_actions','later_actions','save_actions','debate_challenges','debate_results','debate_votes','chat_participants','chats','messages','notifications','orvelis_clip_badges'] loop
  execute format('create policy private_beta_members on public.%I as restrictive for all to anon, authenticated using ((select public.has_access())) with check ((select public.has_access()))',t);
 end loop;
end $$;
