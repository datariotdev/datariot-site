-- Site-wide numbers for the owner's Site analytics screen (/stats).
-- Read only. Returns counts per day, never names, emails or ids.
-- Only an account whose auth.users.raw_app_meta_data holds "datariot_owner": true gets an answer. People cannot
-- change that field themselves, and the function reads it from the table, so taking it away works at once.
-- Datariot's own accounts and the owner's own account are left out of every number.
create or replace function creator_growth.owner_stats()
returns jsonb
language plpgsql stable security definer
set search_path to ''
as $function$
begin
    if not exists (select 1 from auth.users u where u.id = auth.uid() and (u.raw_app_meta_data -> 'datariot_owner') = 'true'::jsonb) then
        return null;
    end if;
    return (
        with people as materialized (
            select u.id, u.created_at, u.last_sign_in_at from auth.users u
            where (u.raw_app_meta_data -> 'datariot_owner') is distinct from 'true'::jsonb
              and (u.raw_app_meta_data -> 'datariot_editorial') is distinct from 'true'::jsonb
              and not exists (select 1 from public.profiles p where p.id = u.id and p.username ~* '^datariot_')
        ), events as (
            select (created_at at time zone 'UTC')::date as day, 'signups' as kind from people
            union all
            select (coalesce(v.created_at, v.uploaded_at) at time zone 'UTC')::date, 'uploads' from public.videos v join people on people.id = v.user_id where not v.file_missing
            union all
            select (l.created_at at time zone 'UTC')::date, 'likes' from public.likes l join people on people.id = l.user_id
            union all
            select (c.created_at at time zone 'UTC')::date, 'comments' from public.comments c join people on people.id = c.user_id
        ), daily as (
            select e.day, e.kind, count(*) as n from events e where e.day is not null group by 1, 2
        )
        select jsonb_build_object(
            'today', (now() at time zone 'UTC')::date,
            'people', (select count(*) from people),
            'signedIn', (select count(*) from people where last_sign_in_at is not null),
            'active7', (select count(*) from people where last_sign_in_at > now() - interval '7 days'),
            'active30', (select count(*) from people where last_sign_in_at > now() - interval '30 days'),
            'uploaders', (select count(distinct v.user_id) from public.videos v join people on people.id = v.user_id where not v.file_missing),
            'days', coalesce((select jsonb_agg(jsonb_build_object('day', d.day, 'kind', d.kind, 'n', d.n) order by d.day, d.kind) from daily d), '[]'::jsonb)
        )
    );
end;
$function$;

create or replace function public.owner_stats()
returns jsonb
language sql stable
set search_path to ''
as $function$ select creator_growth.owner_stats(); $function$;

revoke all on function creator_growth.owner_stats() from public, anon;
revoke all on function public.owner_stats() from public, anon;
grant execute on function creator_growth.owner_stats() to authenticated;
grant execute on function public.owner_stats() to authenticated;
