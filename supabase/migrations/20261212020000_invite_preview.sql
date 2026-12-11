-- Public invite link preview: only public profile identity, and only for a valid, unused referral code.
create or replace function public.invite_preview(p_code text) returns jsonb language plpgsql volatile security definer set search_path='' as $$
declare c public.access_codes; k text := public.access_attempt_key(); who jsonb;
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(k,1));
 if public.access_attempts_exceeded(k) then return jsonb_build_object('status','slow'); end if;
 select * into c from public.access_codes where code=public.normalize_access_code(p_code);
 if not found or not c.active then perform public.note_failed_access_attempt(k); return jsonb_build_object('status','invalid'); end if;
 if c.uses>=c.max_uses then return jsonb_build_object('status','full'); end if;
 if c.kind='referral' and c.owner_id is not null then
  select jsonb_build_object('name', coalesce(nullif(trim(p.display_name),''), p.username), 'username', p.username, 'avatar_url', p.avatar_url)
    into who from public.profiles p where p.id=c.owner_id;
 end if;
 return jsonb_build_object('status','ok','inviter',who);
end $$;
revoke all on function public.invite_preview(text) from public,anon,authenticated;
grant execute on function public.invite_preview(text) to anon,authenticated;
