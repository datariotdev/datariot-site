-- Invite codes become six characters (e.g. K7M4QX), from an alphabet without look-alikes (no 0/O, 1/I/L).
-- 31^6 ≈ 887 million codes, so guessing gets a limit: 20 wrong codes per 10 minutes per visitor.

create function public.new_access_code() returns text language plpgsql volatile set search_path='' as $$
declare
 alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
 b bytea; v text;
begin
 loop
  b := uuid_send(gen_random_uuid());        -- bytes 0-5 of a v4 uuid are random
  v := '';
  for i in 0..5 loop v := v || substr(alphabet, 1 + get_byte(b, i) % 31, 1); end loop;
  if not exists (select 1 from public.access_codes where code = v) then return v; end if;
 end loop;
end $$;

-- wrong guesses, per visitor (signed-in user, else the client address PostgREST forwards)
create table public.access_attempts (key text not null, at timestamptz not null default now());
create index access_attempts_key_at on public.access_attempts(key, at);
alter table public.access_attempts enable row level security;
revoke all on public.access_attempts from public, anon, authenticated;

create function public.access_attempt_key() returns text language plpgsql stable set search_path='' as $$
declare h jsonb; ip text;
begin
 if auth.uid() is not null then return 'u:' || auth.uid()::text; end if;
 begin h := current_setting('request.headers', true)::jsonb; exception when others then h := null; end;
 ip := split_part(coalesce(h->>'x-forwarded-for', h->>'x-real-ip', ''), ',', 1);
 return 'ip:' || coalesce(nullif(trim(ip), ''), 'unknown');
end $$;

create function public.access_attempts_exceeded(p_key text) returns boolean language sql stable set search_path='' as $$
 select count(*) >= 20 from public.access_attempts where key = p_key and at > now() - interval '10 minutes'
$$;

create function public.note_failed_access_attempt(p_key text) returns void language sql volatile set search_path='' as $$
 delete from public.access_attempts where at < now() - interval '1 day';
 insert into public.access_attempts(key) values (p_key);
$$;

-- 'slow' joins the possible answers when a visitor has guessed wrong too often
create or replace function public.check_access_code(p_code text) returns text language plpgsql volatile security definer set search_path='' as $$
declare c public.access_codes; k text := public.access_attempt_key();
begin
 perform pg_advisory_xact_lock(hashtextextended(k,1));
 if public.access_attempts_exceeded(k) then return 'slow'; end if;
 select * into c from public.access_codes where code=public.normalize_access_code(p_code);
 if not found or not c.active then perform public.note_failed_access_attempt(k); return 'invalid'; end if;
 if c.uses>=c.max_uses then return 'full'; end if;
 return 'ok';
end $$;

create or replace function public.redeem_access_code(p_code text) returns text language plpgsql security definer set search_path='' as $$
declare v_user uuid:=auth.uid(); c public.access_codes; k text;
begin
 if v_user is null then return 'signed_out'; end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text,0));
 if exists(select 1 from public.access_grants where user_id=v_user) then return 'ok'; end if;
 k := public.access_attempt_key();
 perform pg_advisory_xact_lock(hashtextextended(k,1));
 if public.access_attempts_exceeded(k) then return 'slow'; end if;
 select * into c from public.access_codes where code=public.normalize_access_code(p_code) for update;
 if not found or not c.active then perform public.note_failed_access_attempt(k); return 'invalid'; end if;
 if c.owner_id=v_user then return 'own'; end if;
 if c.uses>=c.max_uses then return 'full'; end if;
 update public.access_codes set uses=uses+1 where code=c.code;
 insert into public.access_grants(user_id,code) values(v_user,c.code);
 return 'ok';
end $$;

create or replace function public.ensure_referral_code(p_user uuid) returns public.access_codes language plpgsql security definer set search_path='' as $$
declare c public.access_codes;
begin
 if p_user is null or not exists(select 1 from public.access_grants where user_id=p_user) then raise exception 'Access required'; end if;
 select * into c from public.access_codes where owner_id=p_user and kind='referral';
 if found then return c; end if;
 loop
  begin
   insert into public.access_codes(code,kind,owner_id,max_uses) values(public.new_access_code(),'referral',p_user,public.referral_invite_limit()) returning * into c;
   return c;
  exception when unique_violation then
   select * into c from public.access_codes where owner_id=p_user and kind='referral';
   if found then return c; end if;
  end;
 end loop;
end $$;

-- SQL editor only: select public.create_access_key(null, 50, 'launch');  → a fresh six-character key
create or replace function public.create_access_key(p_code text,p_max_uses integer,p_note text default null) returns text language plpgsql security definer set search_path='' as $$
declare v_code text:=coalesce(nullif(public.normalize_access_code(p_code),''), public.new_access_code());
begin
 if length(v_code) <> 6 or translate(v_code,'ABCDEFGHJKMNPQRSTUVWXYZ23456789','') <> '' then raise exception 'Access codes are six unambiguous characters'; end if;
 insert into public.access_codes(code,kind,max_uses,note) values(v_code,'key',p_max_uses,p_note);
 return v_code;
end $$;

-- Existing long referral codes nobody has used yet get a short one. Used ones stay as they are,
-- because access_grants points at them.
update public.access_codes set code = public.new_access_code()
 where kind = 'referral' and uses = 0 and length(code) <> 6;

revoke all on function public.new_access_code() from public,anon,authenticated;
revoke all on function public.access_attempt_key() from public,anon,authenticated;
revoke all on function public.access_attempts_exceeded(text) from public,anon,authenticated;
revoke all on function public.note_failed_access_attempt(text) from public,anon,authenticated;
revoke all on function public.check_access_code(text) from public,anon,authenticated;
revoke all on function public.redeem_access_code(text) from public,anon,authenticated;
revoke all on function public.ensure_referral_code(uuid) from public,anon,authenticated;
revoke all on function public.create_access_key(text,integer,text) from public,anon,authenticated;
grant execute on function public.check_access_code(text) to anon,authenticated;
grant execute on function public.redeem_access_code(text) to authenticated;
