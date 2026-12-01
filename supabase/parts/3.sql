-- part 3 of 7 (run in order)
create or replace function kc_award_match(p_mode text, p_correct int, p_tiles int, p_place int, p_players int, p_won boolean, p_abandoned boolean default false) returns jsonb
language plpgsql security definer as $$
declare me profiles; today date:=(now() at time zone 'utc')::date; wk date:=date_trunc('week', now() at time zone 'utc')::date;
  first boolean; st int; fw boolean; base int; mult numeric; total int; gain int; cnt int; nx int; dx int;
begin
  select * into me from profiles where uid=auth.uid() for update;
  if me.uid is null then return jsonb_build_object('error','noprofile'); end if;
  if p_abandoned then return jsonb_build_object('gain',0,'total',0,'capped',false,'xp',me.xp,'before',me.xp,'streak',coalesce(me.streak,0),'abandoned',true); end if;
  p_mode:=case when p_mode in ('ai','friends','ranked') then p_mode else 'ai' end;
  p_correct:=greatest(0,least(coalesce(p_correct,0),80)); p_tiles:=greatest(0,least(coalesce(p_tiles,0),60)); p_place:=greatest(1,least(coalesce(p_place,4),4)); p_players:=greatest(1,least(coalesce(p_players,1),4));
  dx:=case when me.daily_date=today then coalesce(me.daily_xp,0) else 0 end;
  first:= me.last_play is distinct from today;
  st:= case when not first then coalesce(me.streak,1) when me.last_play=today-1 then coalesce(me.streak,0)+1 else 1 end;
  fw:= coalesce(p_won,false) and me.win_day is distinct from today;
  base:=30+p_correct*3+p_tiles*4+(case when p_players>1 then (array[40,20,10,0])[p_place] else 0 end)+(case when fw then 50 else 0 end)+(case when first then least(35,5*st) else 0 end);
  mult:=case p_mode when 'ranked' then 1.25 when 'friends' then 1 else 0.6 end;
  total:=round(base*mult);
  if p_mode='friends' then select count(*) into cnt from xp_log where uid=auth.uid() and reason='friends' and amount>0 and created_at>now()-interval '1 hour'; if cnt>=5 then total:=0; end if; end if;
  gain:=greatest(0,least(total,1500-dx));
  perform set_config('kc.trusted','1',true);
  update profiles set xp=xp+gain, daily_xp=dx+gain, daily_date=today, streak=st, last_play=today, win_day=case when fw then today else win_day end,
    matches=coalesce(matches,0)+1, wins=coalesce(wins,0)+(case when p_won then 1 else 0 end),
    week_xp=(case when week_start=wk then coalesce(week_xp,0) else 0 end)+gain, week_start=wk where uid=auth.uid() returning xp into nx;
  insert into xp_log(uid,amount,reason) values(auth.uid(),gain,p_mode);
  return jsonb_build_object('gain',gain,'total',total,'capped',gain<total,'xp',nx,'before',me.xp,'streak',st,'first',first,'fw',fw);
end $$;

-- ===== ranked mode (phase 2): matchmaking queue, result agreement, Elo rating =====
alter table rooms alter column tribe_id drop not null;
drop policy if exists r_read on rooms; create policy r_read on rooms for select to authenticated using (
  tribe_id=my_tribe() or exists(select 1 from jsonb_array_elements(players) x where x->>'uid'=auth.uid()::text));
create table if not exists ranked_queue(uid uuid primary key, rating int not null, joined timestamptz default now(), seen timestamptz default now(), room_code text);
create table if not exists ranked_results(room_code text not null, uid uuid not null, ord jsonb, forfeit boolean default false, created_at timestamptz default now(), primary key(room_code,uid));
create table if not exists rating_history(id bigserial primary key, uid uuid not null, room_code text, old_rating int, new_rating int, delta int, place int, opponents jsonb, season int, created_at timestamptz default now(), unique(room_code,uid));
create index if not exists rating_history_uid on rating_history(uid, created_at desc);
alter table ranked_queue enable row level security; alter table ranked_results enable row level security; alter table rating_history enable row level security;
drop policy if exists rh_read on rating_history; create policy rh_read on rating_history for select to authenticated using (uid=auth.uid());
-- current season: 8 weeks counted from 2026-01-05 (UTC)
create or replace function kc_season() returns int language sql stable as $$ select floor(extract(epoch from (now() - timestamptz '2026-01-05 00:00:00+00'))/(56*86400))::int+1 $$;
create table if not exists season_history(uid uuid not null, season int not null, final_rating int, tier int, matches int, primary key(uid,season));
alter table season_history enable row level security; drop policy if exists sh_read on season_history; create policy sh_read on season_history for select to authenticated using (true);
create or replace function kc_tier(r int) returns int language sql immutable as $$ select case when r>=2200 then 5 when r>=1900 then 4 when r>=1600 then 3 when r>=1300 then 2 when r>=1000 then 1 else 0 end $$;
-- lazy season rollover: soft reset (1000 + (r-1000)/2) once per missed season, remembering the final rating
create or replace function kc_sync_season(p_uid uuid) returns void language plpgsql security definer as $$ declare p profiles; cur int:=kc_season(); begin
  select * into p from profiles where uid=p_uid for update; if p.uid is null or coalesce(p.season_id,1)>=cur then return; end if;
  perform set_config('kc.trusted','1',true);
  insert into season_history(uid,season,final_rating,tier,matches) values(p_uid,coalesce(p.season_id,1),p.rating,kc_tier(p.rating),coalesce(p.ranked_matches,0)) on conflict do nothing;
  update profiles set rating=round(1000+(coalesce(rating,1000)-1000)*power(0.5,cur-coalesce(season_id,1)))::int, season_id=cur where uid=p_uid; end $$;

select 'part 3 of 7 OK' as result;
