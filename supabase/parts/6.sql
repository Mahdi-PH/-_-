-- part 6 of 7 (run in order)
create or replace function kc_ranked_forfeit(p_code text) returns jsonb language plpgsql security definer as $$ begin
  if not exists(select 1 from rooms r, jsonb_array_elements(r.players) x where r.code=p_code and x->>'uid'=auth.uid()::text) then return jsonb_build_object('status','void'); end if;
  insert into ranked_results(room_code,uid,ord,forfeit) values(p_code,auth.uid(),null,true) on conflict (room_code,uid) do nothing;
  perform kc_ranked_resolve(p_code); return kc_ranked_status(p_code); end $$;

-- ===== leaderboards (phase 3) =====
create index if not exists prof_rating on profiles(rating desc) where coalesce(ranked_matches,0)>=10;
create index if not exists prof_country_rating on profiles(country, rating desc) where coalesce(ranked_matches,0)>=10;
create index if not exists prof_week on profiles(week_start, week_xp desc);
create or replace function kc_set_country(p_code text) returns jsonb language plpgsql security definer as $$ declare me profiles; c text:=upper(coalesce(p_code,'')); begin
  select * into me from profiles where uid=auth.uid(); if me.uid is null then return jsonb_build_object('error','noprofile'); end if;
  if c !~ '^[A-Z]{2}$' then return jsonb_build_object('error','invalid'); end if;
  if me.country is not distinct from c then return jsonb_build_object('ok',true,'country',c); end if;
  if me.country_changed is not null and me.country_changed>now()-interval '30 days' then return jsonb_build_object('error','locked','until',me.country_changed+interval '30 days'); end if;
  perform set_config('kc.trusted','1',true);
  update profiles set country=c, country_changed=case when me.country is null then null else now() end where uid=auth.uid();
  return jsonb_build_object('ok',true,'country',c); end $$;
create or replace function kc_leaderboard(p_kind text, p_country text default null, p_limit int default 100) returns jsonb language plpgsql stable security definer as $$
declare lim int:=greatest(1,least(coalesce(p_limit,100),100)); wk date:=date_trunc('week', now() at time zone 'utc')::date; mine profiles; mc text; rows jsonb; myrank int;
begin
  select * into mine from profiles where uid=auth.uid(); mc:=upper(coalesce(p_country,mine.country,''));
  if p_kind in ('global','country') then
    with r as (select row_number() over (order by rating desc, xp desc, uid) rk, * from profiles where coalesce(ranked_matches,0)>=10 and (p_kind='global' or country=mc))
    select coalesce(jsonb_agg(jsonb_build_object('rank',rk,'uid',uid,'name',name,'av',av,'rating',rating,'level',kc_level(xp),'matches',ranked_matches,'country',country,'xp',xp) order by rk) filter (where rk<=lim),'[]'::jsonb), max(case when uid=auth.uid() then rk end) into rows, myrank from r;
  elsif p_kind='weekly' then
    with r as (select row_number() over (order by week_xp desc, xp desc, uid) rk, * from profiles where week_start=wk and coalesce(week_xp,0)>0)
    select coalesce(jsonb_agg(jsonb_build_object('rank',rk,'uid',uid,'name',name,'av',av,'rating',rating,'level',kc_level(xp),'matches',ranked_matches,'country',country,'xp',xp,'wxp',week_xp) order by rk) filter (where rk<=lim),'[]'::jsonb), max(case when uid=auth.uid() then rk end) into rows, myrank from r;
  elsif p_kind='friends' then
    with r as (select row_number() over (order by xp desc, uid) rk, * from profiles where mine.tribe_id is not null and tribe_id=mine.tribe_id)
    select coalesce(jsonb_agg(jsonb_build_object('rank',rk,'uid',uid,'name',name,'av',av,'rating',rating,'level',kc_level(xp),'matches',ranked_matches,'country',country,'xp',xp) order by rk) filter (where rk<=lim),'[]'::jsonb), max(case when uid=auth.uid() then rk end) into rows, myrank from r;
  elsif p_kind='tribes' then
    with r as (select row_number() over (order by sum(p.xp) desc, t.name) rk, t.id, t.name, t.emblem, count(*) members, sum(p.xp)::bigint txp from tribes t join profiles p on p.tribe_id=t.id group by t.id)
    select coalesce(jsonb_agg(jsonb_build_object('rank',rk,'id',id,'name',name,'emblem',emblem,'members',members,'xp',txp,'mine',id=mine.tribe_id) order by rk) filter (where rk<=lim),'[]'::jsonb), max(case when id=mine.tribe_id then rk end) into rows, myrank from r;
  else return jsonb_build_object('rows','[]'::jsonb,'me',null); end if;
  return jsonb_build_object('rows',rows,'me',case when myrank is null then null else jsonb_build_object('rank',myrank) end,'country',mc);
end $$;

-- ===== privileges (new Supabase projects no longer auto-grant table access; RLS still guards every row) =====
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;

select 'part 6 of 7 OK' as result;
