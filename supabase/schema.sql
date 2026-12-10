-- قلاع المعرفة — Supabase schema. Run once in Supabase → SQL Editor.
-- Enable: Authentication → Providers → Anonymous sign-ins = ON.
create table if not exists profiles(uid uuid primary key references auth.users on delete cascade, username text unique, name text, av int default 0, xp int default 0, tribe_id uuid, role text, seen timestamptz default now());
alter table profiles add column if not exists rating int default 1000, add column if not exists ranked_matches int default 0, add column if not exists ranked_wins int default 0, add column if not exists season_id int default 1,
  add column if not exists daily_xp int default 0, add column if not exists daily_date date, add column if not exists streak int default 0, add column if not exists last_play date, add column if not exists win_day date,
  add column if not exists matches int default 0, add column if not exists wins int default 0, add column if not exists week_xp int default 0, add column if not exists week_start date,
  add column if not exists country text, add column if not exists country_changed timestamptz;
create table if not exists xp_log(id bigserial primary key, uid uuid not null, amount int not null, reason text, match_id text, created_at timestamptz default now());
create index if not exists xp_log_uid_t on xp_log(uid, created_at desc);
alter table xp_log enable row level security; drop policy if exists xl_read on xp_log; create policy xl_read on xp_log for select to authenticated using (uid=auth.uid());
create table if not exists tribes(id uuid primary key default gen_random_uuid(), code text unique not null, name text unique not null, descr text default '', emblem int default 0, privacy text default 'open', leader uuid, matches int default 0, wins int default 0, created_at timestamptz default now());
create table if not exists messages(id uuid primary key default gen_random_uuid(), tribe_id uuid not null references tribes on delete cascade, uid uuid, name text, av int, type text default 'text', text text, data jsonb, created_at timestamptz default now());
create table if not exists rooms(code text primary key, tribe_id uuid not null references tribes on delete cascade, host uuid, settings jsonb, state text default 'lobby', players jsonb default '[]', created_at timestamptz default now());
alter table profiles enable row level security; alter table tribes enable row level security; alter table messages enable row level security; alter table rooms enable row level security;
create or replace function my_tribe() returns uuid language sql stable security definer as $$ select tribe_id from profiles where uid=auth.uid() $$;
-- profiles: everyone signed in can read; you can only write your own row (xp/tribe/role only through functions below)
drop policy if exists p_read on profiles; create policy p_read on profiles for select to authenticated using (true);
drop policy if exists p_ins on profiles; create policy p_ins on profiles for insert to authenticated with check (uid=auth.uid() and xp=0 and tribe_id is null);
drop policy if exists p_upd on profiles; create policy p_upd on profiles for update to authenticated using (uid=auth.uid()) with check (uid=auth.uid());
alter table profiles add column if not exists arkan int not null default 0;
alter table profiles add column if not exists equipped jsonb not null default '{}'::jsonb;
create or replace function lock_profile() returns trigger language plpgsql as $$ begin
  if current_setting('kc.trusted',true) is distinct from '1' then
    new.xp:=old.xp; new.rating:=old.rating; new.ranked_matches:=old.ranked_matches; new.ranked_wins:=old.ranked_wins; new.season_id:=old.season_id;
    new.daily_xp:=old.daily_xp; new.daily_date:=old.daily_date; new.streak:=old.streak; new.last_play:=old.last_play; new.win_day:=old.win_day;
    new.matches:=old.matches; new.wins:=old.wins; new.week_xp:=old.week_xp; new.week_start:=old.week_start; new.country:=old.country; new.country_changed:=old.country_changed;
    new.arkan:=old.arkan; new.equipped:=old.equipped;
  end if; return new; end $$;
drop trigger if exists lock_profile_t on profiles; create trigger lock_profile_t before update on profiles for each row execute function lock_profile();
drop policy if exists t_read on tribes; create policy t_read on tribes for select to authenticated using (true);
drop policy if exists t_ins on tribes; create policy t_ins on tribes for insert to authenticated with check (leader=auth.uid());
drop policy if exists t_upd on tribes; create policy t_upd on tribes for update to authenticated using (leader=auth.uid());
drop policy if exists t_del on tribes; create policy t_del on tribes for delete to authenticated using (true);
drop policy if exists m_read on messages; create policy m_read on messages for select to authenticated using (tribe_id=my_tribe());
drop policy if exists m_ins on messages; create policy m_ins on messages for insert to authenticated with check (tribe_id=my_tribe() and uid=auth.uid());
drop policy if exists r_read on rooms; create policy r_read on rooms for select to authenticated using (tribe_id=my_tribe());
drop policy if exists r_ins on rooms; create policy r_ins on rooms for insert to authenticated with check (tribe_id=my_tribe() and host=auth.uid());
drop policy if exists r_upd on rooms; create policy r_upd on rooms for update to authenticated using (host=auth.uid());
-- trusted functions
create or replace function kc_add_xp(n int) returns int language plpgsql security definer as $$ declare v int; begin
  n:=greatest(0,least(n,400)); perform set_config('kc.trusted','1',true);
  update profiles set xp=xp+n where uid=auth.uid() returning xp into v; return v; end $$;
create or replace function kc_match_report(p_win boolean) returns void language plpgsql security definer as $$ begin
  update tribes set matches=matches+1, wins=wins+(case when p_win then 1 else 0 end) where id=my_tribe(); end $$;
create or replace function kc_kick(target uuid) returns void language plpgsql security definer as $$ begin
  if exists(select 1 from tribes where id=my_tribe() and leader=auth.uid()) and target<>auth.uid() then
    update profiles set tribe_id=null, role=null where uid=target and tribe_id=my_tribe(); end if; end $$;
create or replace function kc_transfer(target uuid) returns void language plpgsql security definer as $$ begin
  if exists(select 1 from tribes where id=my_tribe() and leader=auth.uid()) and exists(select 1 from profiles where uid=target and tribe_id=my_tribe()) then
    update tribes set leader=target where id=my_tribe(); update profiles set role='member' where uid=auth.uid(); update profiles set role='leader' where uid=target; end if; end $$;
create or replace function kc_room_join(p_code text) returns jsonb language plpgsql security definer as $$ declare r rooms; me profiles; begin
  select * into me from profiles where uid=auth.uid(); select * into r from rooms where code=p_code for update;
  if r.code is null then return null; end if;
  if r.tribe_id is distinct from me.tribe_id then return jsonb_build_object('error','forbidden'); end if;
  if exists(select 1 from jsonb_array_elements(r.players) x where x->>'uid'=auth.uid()::text) then return jsonb_build_object('room',to_jsonb(r)); end if;
  if r.state<>'lobby' then return jsonb_build_object('error','started'); end if;
  if jsonb_array_length(r.players)>=coalesce((r.settings->>'players')::int,4) then return jsonb_build_object('error','full'); end if;
  update rooms set players=players||jsonb_build_array(jsonb_build_object('uid',auth.uid(),'name',me.name,'av',me.av,'ready',false)) where code=p_code returning * into r;
  return jsonb_build_object('room',to_jsonb(r)); end $$;
create or replace function kc_room_leave(p_code text) returns void language plpgsql security definer as $$ declare r rooms; np jsonb; begin
  select * into r from rooms where code=p_code for update; if r.code is null then return; end if;
  select coalesce(jsonb_agg(x),'[]'::jsonb) into np from jsonb_array_elements(r.players) x where x->>'uid'<>auth.uid()::text;
  if jsonb_array_length(np)=0 then delete from rooms where code=p_code; else
    update rooms set players=np, host=case when host=auth.uid() then (np->0->>'uid')::uuid else host end where code=p_code; end if; end $$;
create or replace function kc_room_ready(p_code text, p_ready boolean) returns void language plpgsql security definer as $$ begin
  update rooms set players=(select jsonb_agg(case when x->>'uid'=auth.uid()::text then jsonb_set(x,'{ready}',to_jsonb(p_ready)) else x end) from jsonb_array_elements(players) x) where code=p_code; end $$;
create or replace function kc_room_kick(p_code text, target uuid) returns void language plpgsql security definer as $$ begin
  update rooms set players=(select coalesce(jsonb_agg(x),'[]'::jsonb) from jsonb_array_elements(players) x where x->>'uid'<>target::text) where code=p_code and host=auth.uid() and target<>auth.uid(); end $$;
create or replace function kc_room_start(p_code text) returns jsonb language plpgsql security definer as $$ declare r rooms; begin
  select * into r from rooms where code=p_code and host=auth.uid() for update; if r.code is null then return jsonb_build_object('error','forbidden'); end if;
  if jsonb_array_length(r.players)<2 then return jsonb_build_object('error','few'); end if;
  if exists(select 1 from jsonb_array_elements(r.players) x where (x->>'ready')::boolean=false) then return jsonb_build_object('error','notready'); end if;
  update rooms set state='playing' where code=p_code returning * into r; return jsonb_build_object('room',to_jsonb(r)); end $$;
-- realtime
do $$ declare t text; begin foreach t in array array['profiles','tribes','messages','rooms'] loop
  begin execute format('alter publication supabase_realtime add table %I',t); exception when duplicate_object then null; end; end loop; end $$;

-- ===== progression (phase 1): levels + XP (all formulas run on the server) =====
create or replace function kc_level(p_xp int) returns int language plpgsql immutable as $$
declare l int:=1; need int; rem int:=greatest(coalesce(p_xp,0),0); begin
  while l<100 loop need:=round(150*power(l,0.85)); exit when rem<need; rem:=rem-need; l:=l+1; end loop; return l; end $$;
drop function if exists kc_award_match(text,int,int,int,int,boolean,boolean);
-- p_ticket..p_cats (stage 6): a match ticket from kc_match_begin and what happened in the match; only a valid ticket moves missions, achievements and stats
drop function if exists kc_award_match(text,int,int,int,int,boolean,boolean,uuid,int,int,boolean,jsonb);
create or replace function kc_award_match(p_mode text, p_correct int, p_tiles int, p_place int, p_players int, p_won boolean, p_abandoned boolean default false,
  p_ticket uuid default null, p_caps int default 0, p_duels int default 0, p_castle boolean default false, p_cats jsonb default null, p_qs jsonb default null) returns jsonb
language plpgsql security definer as $$
declare me profiles; today date:=kc_today(); wk date:=date_trunc('week', now() at time zone 'utc')::date;
  first boolean; st int; fw boolean; base int; mult numeric; total int; gain int; cnt int; nx int; dx int;
begin perform kc_guard_banned();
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
  perform kc_match_log_add(auth.uid(),p_mode,coalesce(p_won,false),p_correct,p_tiles,p_place,p_players,gain,p_ticket);
  perform kc_progress_report(p_ticket,p_mode,coalesce(p_won,false),p_correct,p_caps,p_duels,p_castle,p_cats,st);
  perform kc_qstats_add(auth.uid(),p_ticket,p_qs);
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
-- queue: join / leave / poll (poll also runs matchmaking: window +-100, +50 per 10 s up to +-400; start with 4, or after 45 s with >=2)
create or replace function kc_ranked_join() returns jsonb language plpgsql security definer as $$ declare me profiles; begin perform kc_guard_banned();
  select * into me from profiles where uid=auth.uid(); if me.uid is null then return jsonb_build_object('error','noprofile'); end if;
  perform kc_sync_season(auth.uid()); select * into me from profiles where uid=auth.uid();
  insert into ranked_queue(uid,rating,joined,seen,room_code) values(auth.uid(),coalesce(me.rating,1000),now(),now(),null)
    on conflict (uid) do update set rating=excluded.rating, joined=now(), seen=now(), room_code=null;
  return jsonb_build_object('status','waiting'); end $$;
create or replace function kc_ranked_leave() returns void language plpgsql security definer as $$ begin delete from ranked_queue where uid=auth.uid() and room_code is null; end $$;
create or replace function kc_ranked_poll() returns jsonb language plpgsql security definer as $$
declare me ranked_queue; a record; c record; grp uuid[]; n int; win_a numeric; win_c numeric; rcode text; r rooms; pl jsonb; used uuid[]:='{}'; elapsed numeric;
begin
  perform pg_advisory_xact_lock(7001);
  update ranked_queue set seen=now() where uid=auth.uid() and room_code is null;
  delete from ranked_queue where room_code is null and seen<now()-interval '20 seconds';
  delete from ranked_queue where room_code is not null and seen<now()-interval '5 minutes';
  select * into me from ranked_queue where uid=auth.uid();
  if me.uid is null then return jsonb_build_object('status','idle'); end if;
  if me.room_code is null then
    for a in select * from ranked_queue where room_code is null order by joined loop
      continue when a.uid=any(used);
      grp:=array[a.uid]; win_a:=least(400,100+50*floor(extract(epoch from now()-a.joined)/10));
      for c in select * from ranked_queue q where q.room_code is null and q.uid<>a.uid and not (q.uid=any(used))
          and abs(q.rating-a.rating)<=least(win_a,least(400,100+50*floor(extract(epoch from now()-q.joined)/10))) order by abs(q.rating-a.rating), q.joined limit 3 loop
        grp:=grp||c.uid; end loop;
      n:=array_length(grp,1); elapsed:=extract(epoch from now()-a.joined);
      if n=4 or (n>=2 and elapsed>=45) then
        used:=used||grp;
        select jsonb_agg(jsonb_build_object('uid',p.uid,'name',p.name,'av',p.av,'ready',true) order by array_position(grp,p.uid)) into pl from profiles p where p.uid=any(grp);
        loop rcode:='R'||upper(substr(md5(random()::text||clock_timestamp()::text),1,5)); exit when not exists(select 1 from rooms where rooms.code=rcode); end loop;
        insert into rooms(code,tribe_id,host,settings,state,players) values(rcode,null,grp[1],
          jsonb_build_object('ranked',true,'players',n,'rounds',14,'qdiff',0,'timer',30,'turnTime',20),'playing',pl);
        update ranked_queue set room_code=rcode where uid=any(grp);
      end if;
    end loop;
    select * into me from ranked_queue where uid=auth.uid();
  end if;
  if me.room_code is not null then
    select * into r from rooms where rooms.code=me.room_code; delete from ranked_queue where uid=auth.uid();
    return jsonb_build_object('status','matched','room',to_jsonb(r));
  end if;
  return jsonb_build_object('status','waiting','elapsed',extract(epoch from now()-me.joined),'window',least(400,100+50*floor(extract(epoch from now()-me.joined)/10)),
    'waiting',(select count(*) from ranked_queue where room_code is null));
end $$;

-- result agreement + Elo. Each player reports the final order; a strict majority of the (non-forfeited) reports wins, otherwise the match is voided.
create or replace function kc_ranked_resolve(p_code text) returns void language plpgsql security definer as $$
declare r rooms; plist text[]; forf text[]:='{}'; act text[]; rep text[]; missing text[]; timed boolean; best text[]; bestc int; total int; n int; i int; j int; s numeric; k int;
  ratings int[]:='{}'; mts int[]:='{}'; deltas int[]:='{}'; cand text[]; votes jsonb:='{}'; bestk text; u text; pr profiles; cur int:=kc_season(); opp jsonb;
begin
  select * into r from rooms where code=p_code for update;
  if r.code is null or r.state='done' or coalesce((r.settings->>'ranked')::boolean,false) is not true then return; end if;
  select array_agg(x->>'uid' order by ord) into plist from jsonb_array_elements(r.players) with ordinality t(x,ord); n:=array_length(plist,1);
  select coalesce(array_agg(uid::text order by created_at),'{}') into forf from ranked_results where room_code=p_code and forfeit;
  select coalesce(array_agg(u2),'{}') into act from unnest(plist) u2 where not (u2=any(forf));
  select coalesce(array_agg(uid::text),'{}') into rep from ranked_results where room_code=p_code and not forfeit and uid::text=any(act);
  select coalesce(array_agg(u2),'{}') into missing from unnest(act) u2 where not (u2=any(rep));
  timed:= exists(select 1 from ranked_results where room_code=p_code and not forfeit and created_at<now()-interval '60 seconds');
  if array_length(missing,1) is not null then
    if not timed then return; end if;
    forf:=forf||missing; rep:=(select coalesce(array_agg(x),'{}') from unnest(rep) x);
  end if;
  if coalesce(array_length(rep,1),0)=0 then update rooms set state='done', settings=settings||'{"void":true}' where code=p_code; return; end if;
  total:=array_length(rep,1);
  for u in select unnest(rep) loop
    select array(select e.v from jsonb_array_elements_text(rr.ord) with ordinality e(v,o) where not (e.v=any(forf)) order by e.o)
           || (select coalesce(array_agg(f order by ford desc),'{}') from unnest(forf) with ordinality ff(f,ford)) into cand
      from ranked_results rr where rr.room_code=p_code and rr.uid=u::uuid;
    votes:=jsonb_set(votes, array[cand::text], to_jsonb(coalesce((votes->>(cand::text))::int,0)+1));
  end loop;
  select key, value::int into bestk, bestc from jsonb_each_text(votes) order by value::int desc limit 1;
  best:=bestk::text[];
  if best is null or bestc*2<=total or array_length(best,1)<>n or exists(select 1 from unnest(plist) p where not (p=any(best))) then
    update rooms set state='done', settings=settings||'{"void":true}' where code=p_code; return; end if;
  -- ratings (after season rollover)
  foreach u in array best loop perform kc_sync_season(u::uuid); select * into pr from profiles where uid=u::uuid;
    ratings:=ratings||coalesce(pr.rating,1000); mts:=mts||coalesce(pr.ranked_matches,0); end loop;
  for i in 1..n loop s:=0;
    for j in 1..n loop continue when i=j; s:=s+(case when i<j then 1 when i=j then 0.5 else 0 end)-1/(1+power(10,(ratings[j]-ratings[i])/400.0)); end loop;
    k:=case when mts[i]<10 then 40 when ratings[i]<1800 then 24 else 16 end;
    deltas:=deltas||(case when (k*s/(n-1))<0 then -round(abs(k*s/(n-1))) else round(k*s/(n-1)) end)::int;
  end loop;
  perform set_config('kc.trusted','1',true);
  for i in 1..n loop
    opp:=(select jsonb_agg(best[x]) from generate_series(1,n) x where x<>i);
    update profiles set rating=greatest(0,ratings[i]+deltas[i]), ranked_matches=coalesce(ranked_matches,0)+1, ranked_wins=coalesce(ranked_wins,0)+(case when i=1 then 1 else 0 end), season_id=cur where uid=best[i]::uuid;
    insert into rating_history(uid,room_code,old_rating,new_rating,delta,place,opponents,season) values(best[i]::uuid,p_code,ratings[i],greatest(0,ratings[i]+deltas[i]),deltas[i],i,opp,cur) on conflict do nothing;
  end loop;
  update rooms set state='done' where code=p_code;
end $$;
create or replace function kc_ranked_status(p_code text) returns jsonb language plpgsql security definer as $$ declare h rating_history; r rooms; begin
  select * into h from rating_history where room_code=p_code and uid=auth.uid();
  if h.id is not null then return jsonb_build_object('status','done','old',h.old_rating,'rating',h.new_rating,'delta',h.delta,'place',h.place,'season',h.season,'matches',(select ranked_matches from profiles where uid=auth.uid())); end if;
  select * into r from rooms where code=p_code; if r.code is null then return jsonb_build_object('status','void'); end if;
  if coalesce((r.settings->>'void')::boolean,false) then return jsonb_build_object('status','void'); end if;
  return jsonb_build_object('status','pending'); end $$;
create or replace function kc_ranked_submit_result(p_code text, p_order jsonb) returns jsonb language plpgsql security definer as $$ begin
  if not exists(select 1 from rooms r, jsonb_array_elements(r.players) x where r.code=p_code and x->>'uid'=auth.uid()::text) then return jsonb_build_object('status','void'); end if;
  insert into ranked_results(room_code,uid,ord) values(p_code,auth.uid(),p_order) on conflict (room_code,uid) do nothing;
  perform kc_ranked_resolve(p_code); return kc_ranked_status(p_code); end $$;
create or replace function kc_ranked_result(p_code text) returns jsonb language plpgsql security definer as $$ begin
  perform kc_ranked_resolve(p_code); return kc_ranked_status(p_code); end $$;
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

-- ===== profile save via RPC (avoids client-side upsert RLS edge cases) =====
create or replace function kc_save_profile(p_name text, p_username text, p_av int) returns profiles language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); r profiles;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  insert into profiles(uid,name,username,av,seen,season_id) values(me,left(p_name,14),left(p_username,16),coalesce(p_av,0),now(),kc_season())
  on conflict(uid) do update set name=excluded.name, username=excluded.username, av=excluded.av, seen=now()
  returning * into r;
  return r;
end $$;
grant execute on function kc_save_profile(text,text,int) to authenticated;

-- one-off cleanup: empty season rows created by the old season default
delete from season_history where coalesce(matches,0)=0;

-- ===== ARKAN currency (phase 5): wallet, assistance tool pricing, daily login rewards =====
-- All balance changes happen only inside these SECURITY DEFINER functions, under a row lock, with an idempotency key (p_ref).
do $$ begin alter table profiles add constraint profiles_arkan_nonneg check (arkan>=0); exception when duplicate_object then null; end $$;
drop policy if exists p_ins on profiles;  -- profiles are created only through kc_save_profile (prevents inserting a forged balance/rating)
create table if not exists arkan_tx(id bigserial primary key, uid uuid not null references profiles(uid) on delete cascade, delta int not null, reason text not null, tool text, ref uuid not null, balance int not null, created_at timestamptz not null default now(), unique(uid,ref));
alter table arkan_tx enable row level security; drop policy if exists ax_read on arkan_tx; create policy ax_read on arkan_tx for select to authenticated using (uid=auth.uid());
create table if not exists tool_uses(uid uuid not null references profiles(uid) on delete cascade, tool text not null check (tool in ('fifty','time','skip')), uses int not null default 0 check (uses>=0), primary key(uid,tool));
alter table tool_uses enable row level security; drop policy if exists tu_read on tool_uses; create policy tu_read on tool_uses for select to authenticated using (uid=auth.uid());
create table if not exists daily_claims(uid uuid primary key references profiles(uid) on delete cascade, day int not null default 0 check (day between 0 and 7), last_date date, claims int not null default 0);
alter table daily_claims enable row level security; drop policy if exists dc_read on daily_claims; create policy dc_read on daily_claims for select to authenticated using (uid=auth.uid());
grant select on arkan_tx, tool_uses, daily_claims to authenticated;
create or replace function kc_tool_price(p_uses int) returns int language sql immutable as $$ select case when coalesce(p_uses,0)<=0 then 0 else (2^least(p_uses-1,30))::int end $$;
-- the game day starts at midnight in Baghdad (daily gift, daily XP cap, streak, daily missions)
create or replace function kc_today() returns date language sql stable as $$ select (now() at time zone 'Asia/Baghdad')::date $$;
-- daily ARKAN streak: 7 days in a row (day 7 = 3 ARKAN, then a new cycle). A missed Baghdad day starts it again from day 1.
-- Days missed before kc_streak_since() (the day this rule went live) do not count, so nobody lost their place on the update day.
create or replace function kc_streak_since() returns date language sql stable as $$ select date '2026-12-11' $$;
create or replace function kc_streak_broken(p_last date) returns boolean language sql stable as $$
  select p_last is not null and p_last<kc_today()-1 and kc_today()-1>=kc_streak_since() $$;
create or replace function kc_wallet() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); bal int; d daily_claims; tools jsonb; nd int; eff int; br boolean;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  select arkan into bal from profiles where uid=me; if not found then return jsonb_build_object('error','noprofile'); end if;
  select coalesce(jsonb_object_agg(x.tool,jsonb_build_object('uses',coalesce(u.uses,0),'price',kc_tool_price(coalesce(u.uses,0)))),'{}') into tools
    from (values('fifty'),('time'),('skip')) x(tool) left join tool_uses u on u.uid=me and u.tool=x.tool;
  select * into d from daily_claims where uid=me;
  br:=kc_streak_broken(d.last_date) and coalesce(d.day,0) between 1 and 6;   -- after day 7 a new cycle starts anyway
  eff:=case when kc_streak_broken(d.last_date) then 0 else coalesce(d.day,0) end; nd:=(eff%7)+1;
  return jsonb_build_object('balance',bal,'tools',tools,'daily',jsonb_build_object('day',eff,'last',d.last_date,'today',kc_today(),
    'can',d.last_date is null or d.last_date<kc_today(),'next',nd,'reward',case when nd=7 then 3 else 1 end,'broken',br,'lost',case when br then d.day else 0 end,
    'reset_at',((kc_today()+1)::timestamp at time zone 'Asia/Baghdad')),'now',now());
end $$;
create or replace function kc_use_tool(p_tool text, p_ref uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); bal int; u int; price int; x arkan_tx;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if p_tool not in ('fifty','time','skip') or p_ref is null then return jsonb_build_object('error','invalid'); end if;
  select arkan into bal from profiles where uid=me for update; if not found then return jsonb_build_object('error','noprofile'); end if;
  select * into x from arkan_tx where uid=me and ref=p_ref;
  if found then return jsonb_build_object('ok',true,'replay',true,'tool',x.tool,'cost',-x.delta,'balance',bal,
    'uses',(select uses from tool_uses where uid=me and tool=x.tool),'next',kc_tool_price((select uses from tool_uses where uid=me and tool=x.tool))); end if;
  insert into tool_uses(uid,tool,uses) values(me,p_tool,0) on conflict do nothing;
  select uses into u from tool_uses where uid=me and tool=p_tool for update;
  price:=kc_tool_price(u);
  if bal<price then return jsonb_build_object('error','insufficient','price',price,'balance',bal); end if;
  perform set_config('kc.trusted','1',true);
  update profiles set arkan=arkan-price where uid=me;
  perform set_config('kc.trusted','',true);
  update tool_uses set uses=uses+1 where uid=me and tool=p_tool;
  insert into arkan_tx(uid,delta,reason,tool,ref,balance) values(me,-price,'tool',p_tool,p_ref,bal-price);
  return jsonb_build_object('ok',true,'tool',p_tool,'cost',price,'balance',bal-price,'uses',u+1,'next',kc_tool_price(u+1));
end $$;
create or replace function kc_claim_daily(p_ref uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); bal int; d daily_claims; nd int; rw int; x arkan_tx; br boolean;
begin perform kc_guard_banned();
  if me is null then raise exception 'not_authenticated'; end if;
  if p_ref is null then return jsonb_build_object('error','invalid'); end if;
  select arkan into bal from profiles where uid=me for update; if not found then return jsonb_build_object('error','noprofile'); end if;
  select * into x from arkan_tx where uid=me and ref=p_ref;
  if found then return jsonb_build_object('ok',true,'replay',true,'reward',x.delta,'balance',bal,'day',(select day from daily_claims where uid=me)); end if;
  insert into daily_claims(uid) values(me) on conflict do nothing;
  select * into d from daily_claims where uid=me for update;
  if d.last_date is not null and d.last_date>=kc_today() then
    return jsonb_build_object('error','claimed','day',d.day,'reset_at',((kc_today()+1)::timestamp at time zone 'Asia/Baghdad'));
  end if;
  br:=kc_streak_broken(d.last_date); nd:=case when br then 1 else (d.day%7)+1 end; rw:=case when nd=7 then 3 else 1 end;
  perform set_config('kc.trusted','1',true);
  update profiles set arkan=arkan+rw where uid=me;
  perform set_config('kc.trusted','',true);
  update daily_claims set day=nd, last_date=kc_today(), claims=claims+1 where uid=me;
  insert into arkan_tx(uid,delta,reason,ref,balance) values(me,rw,'daily',p_ref,bal+rw);
  return jsonb_build_object('ok',true,'day',nd,'reward',rw,'balance',bal+rw,'next',(nd%7)+1,'reset',br and d.day between 1 and 6,'reset_at',((kc_today()+1)::timestamp at time zone 'Asia/Baghdad'));
end $$;
revoke execute on function kc_tool_price(int) from public; grant execute on function kc_tool_price(int) to authenticated;
grant execute on function kc_wallet(), kc_use_tool(text,uuid), kc_claim_daily(uuid) to authenticated;

-- ===== ARKAN v2: per-match pricing. Each tool has 1 free use per match (client match charge); after that every paid use
-- in the SAME match costs 1, 2, 4, 8 ... ARKAN. Prices are enforced here; the client must send the price it showed (p_expect).
alter table arkan_tx add column if not exists match uuid;
create table if not exists tool_match_uses(uid uuid not null references profiles(uid) on delete cascade, match uuid not null, tool text not null check (tool in ('fifty','time','skip')), uses int not null default 0, created_at timestamptz not null default now(), primary key(uid,match,tool));
alter table tool_match_uses enable row level security; drop policy if exists tm_read on tool_match_uses; create policy tm_read on tool_match_uses for select to authenticated using (uid=auth.uid());
grant select on tool_match_uses to authenticated;
drop function if exists kc_use_tool(text,uuid);
create or replace function kc_use_tool(p_tool text, p_ref uuid, p_match uuid, p_expect int default null) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); bal int; u int; price int; x arkan_tx; nm int;
begin perform kc_guard_banned();
  if me is null then raise exception 'not_authenticated'; end if;
  if p_tool not in ('fifty','time','skip') or p_ref is null or p_match is null then return jsonb_build_object('error','invalid'); end if;
  select arkan into bal from profiles where uid=me for update; if not found then return jsonb_build_object('error','noprofile'); end if;
  select * into x from arkan_tx where uid=me and ref=p_ref;
  if found then return jsonb_build_object('ok',true,'replay',true,'tool',x.tool,'cost',-x.delta,'balance',bal,
    'uses',(select uses from tool_match_uses where uid=me and match=x.match and tool=x.tool),'next',2^least((select uses from tool_match_uses where uid=me and match=x.match and tool=x.tool),30)); end if;
  delete from tool_match_uses where uid=me and created_at<now()-interval '2 days';
  if not exists(select 1 from tool_match_uses where uid=me and match=p_match) then
    select count(distinct match) into nm from tool_match_uses where uid=me and created_at>now()-interval '1 hour';
    if nm>=8 then return jsonb_build_object('error','rate'); end if;   -- stops resetting prices with fake match ids
  end if;
  insert into tool_match_uses(uid,match,tool) values(me,p_match,p_tool) on conflict do nothing;
  select uses into u from tool_match_uses where uid=me and match=p_match and tool=p_tool for update;
  price:=(2^least(u,30))::int;
  if p_expect is not null and p_expect<>price then return jsonb_build_object('error','price','price',price,'uses',u,'balance',bal); end if;
  if bal<price then return jsonb_build_object('error','insufficient','price',price,'uses',u,'balance',bal); end if;
  perform set_config('kc.trusted','1',true);
  update profiles set arkan=arkan-price where uid=me;
  perform set_config('kc.trusted','',true);
  update tool_match_uses set uses=uses+1 where uid=me and match=p_match and tool=p_tool;
  insert into tool_uses(uid,tool,uses) values(me,p_tool,1) on conflict(uid,tool) do update set uses=tool_uses.uses+1;
  insert into arkan_tx(uid,delta,reason,tool,ref,balance,match) values(me,-price,'tool',p_tool,p_ref,bal-price,p_match);
  return jsonb_build_object('ok',true,'tool',p_tool,'cost',price,'balance',bal-price,'uses',u+1,'next',(2^least(u+1,30))::int);
end $$;
grant execute on function kc_use_tool(text,uuid,uuid,int) to authenticated;

-- ===== Level reward track (phase 6): cosmetic rewards every 5 levels, server-validated claims, equip =====
-- Items: av_* avatars (unlock index in the avatar picker), frame_*, bg_*, flag_*, castle_*, win_*, cap_*, entry_*, badge_* (equippable), chat_* packs.
-- Titles stay automatic by level (kc_level / PRG.titleOf); the track only presents them.
create table if not exists level_rewards(lv int primary key, items text[] not null);
insert into level_rewards(lv,items) values
 (5,'{av_tiger}'),(10,'{frame_royal}'),(15,'{chat_pack1}'),(20,'{flag_royal}'),(25,'{frame_silver}'),(30,'{av_knight}'),(35,'{win_fireworks}'),
 (40,'{frame_silver_anim}'),(45,'{bg_palace}'),(50,'{av_phoenix}'),(55,'{chat_stickers}'),(60,'{castle_banner}'),(65,'{frame_gold}'),
 (70,'{cap_sparks}'),(75,'{bg_stars}'),(80,'{av_chest,badge_50}'),(85,'{frame_gold_anim}'),(90,'{av_gem}'),(95,'{av_scroll}'),(100,'{frame_legend,av_crown,badge_100}')
on conflict (lv) do update set items=excluded.items;
alter table level_rewards enable row level security; drop policy if exists lr_read on level_rewards; create policy lr_read on level_rewards for select to authenticated using (true);
grant select on level_rewards to authenticated;
create table if not exists reward_claims(uid uuid not null references profiles(uid) on delete cascade, lv int not null references level_rewards(lv), ref uuid not null, claimed_at timestamptz not null default now(), primary key(uid,lv));
alter table reward_claims enable row level security; drop policy if exists rc_read on reward_claims; create policy rc_read on reward_claims for select to authenticated using (uid=auth.uid());
grant select on reward_claims to authenticated;
create or replace function kc_owned(p_uid uuid) returns text[] language sql stable security definer set search_path=public as $$
  select coalesce(array_agg(i),'{}') from reward_claims c join level_rewards r on r.lv=c.lv, unnest(r.items) i where c.uid=p_uid $$;
-- avatar picker index -> item (indices 0..11 are free)
create or replace function kc_av_item(p_av int) returns text language sql immutable as $$
  select case p_av when 12 then 'av_tiger' when 13 then 'av_knight' when 14 then 'av_dragon' when 15 then 'av_phoenix'
    when 16 then 'av_chest' when 17 then 'av_gem' when 18 then 'av_scroll' when 19 then 'av_crown' else null end $$;
create or replace function kc_rewards_state() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); p profiles;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  select * into p from profiles where uid=me; if not found then return jsonb_build_object('error','noprofile'); end if;
  return jsonb_build_object('level',kc_level(coalesce(p.xp,0)),'xp',coalesce(p.xp,0),
    'claimed',(select coalesce(jsonb_agg(lv order by lv),'[]') from reward_claims where uid=me),
    'owned',to_jsonb(kc_owned(me)),'equipped',coalesce(p.equipped,'{}'::jsonb),
    'track',(select jsonb_agg(jsonb_build_object('lv',lv,'items',items) order by lv) from level_rewards));
end $$;
create or replace function kc_claim_level_reward(p_lv int, p_ref uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); p profiles; c reward_claims; it text[];
begin perform kc_guard_banned();
  if me is null then raise exception 'not_authenticated'; end if;
  if p_ref is null then return jsonb_build_object('error','invalid'); end if;
  select * into p from profiles where uid=me for update; if not found then return jsonb_build_object('error','noprofile'); end if;
  select items into it from level_rewards where lv=p_lv; if not found then return jsonb_build_object('error','invalid'); end if;
  select * into c from reward_claims where uid=me and lv=p_lv;
  if found then
    if c.ref=p_ref then return jsonb_build_object('ok',true,'replay',true,'lv',p_lv,'items',to_jsonb(it)); end if;
    return jsonb_build_object('error','claimed','lv',p_lv);
  end if;
  if kc_level(coalesce(p.xp,0))<p_lv then return jsonb_build_object('error','locked','lv',p_lv,'level',kc_level(coalesce(p.xp,0))); end if;
  insert into reward_claims(uid,lv,ref) values(me,p_lv,p_ref);
  return jsonb_build_object('ok',true,'lv',p_lv,'items',to_jsonb(it),'owned',to_jsonb(kc_owned(me)));
end $$;
create or replace function kc_equip(p_slot text, p_item text) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); eq jsonb;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if p_slot not in ('frame','bg','flag','castle','win','cap','entry','badge') then return jsonb_build_object('error','invalid'); end if;
  if p_item is not null and (split_part(p_item,'_',1)<>p_slot or not (p_item=any(kc_owned(me)))) then return jsonb_build_object('error','not_owned'); end if;
  select coalesce(equipped,'{}'::jsonb) into eq from profiles where uid=me for update; if not found then return jsonb_build_object('error','noprofile'); end if;
  eq:=case when p_item is null then eq-p_slot else jsonb_set(eq,array[p_slot],to_jsonb(p_item)) end;
  perform set_config('kc.trusted','1',true); update profiles set equipped=eq where uid=me; perform set_config('kc.trusted','',true);
  return jsonb_build_object('ok',true,'equipped',eq);
end $$;
-- equipped cosmetics of opponents (public, read-only); used at match start
create or replace function kc_cosmetics(p_uids uuid[]) returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_object_agg(uid,coalesce(equipped,'{}'::jsonb)),'{}') from profiles where uid=any(p_uids[1:8]) $$;
-- profile save: locked avatars require the matching reward claim
create or replace function kc_save_profile(p_name text, p_username text, p_av int) returns profiles language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); r profiles; av int:=coalesce(p_av,0);
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if av<0 or av>19 or (kc_av_item(av) is not null and not (kc_av_item(av)=any(kc_owned(me)))) then av:=0; end if;
  insert into profiles(uid,name,username,av,seen,season_id) values(me,left(p_name,14),left(p_username,16),av,now(),kc_season())
  on conflict(uid) do update set name=excluded.name, username=excluded.username, av=excluded.av, seen=now()
  returning * into r;
  return r;
end $$;
grant execute on function kc_rewards_state(), kc_claim_level_reward(int,uuid), kc_equip(text,text), kc_cosmetics(uuid[]) to authenticated;
revoke execute on function kc_owned(uuid) from public, authenticated;

-- ===== Accounts (phase 7): username + password login =====
-- A player starts as an anonymous Supabase user. Securing the account stores a bcrypt password on that SAME auth user,
-- with the login address <username>@players.invalid (".invalid" is a reserved TLD: never routable, no mail is ever sent),
-- so every bit of progress stays on the same uid. Logging in goes through Supabase Auth itself (rate-limited, issues the
-- session) with that address + password. Project setting "Confirm email" can stay on: no email is involved.
create extension if not exists pgcrypto with schema extensions;
create or replace function kc_login_email(p_username text) returns text language sql immutable as $$ select lower(p_username)||'@players.invalid' $$;
create or replace function kc_username_free(p_username text) returns boolean language sql stable security definer set search_path=public as $$
  select lower(coalesce(p_username,'')) ~ '^[a-z][a-z0-9_]{2,15}$'
     and not exists(select 1 from profiles where lower(username)=lower(p_username) and uid is distinct from auth.uid()) $$;
create or replace function kc_is_secured(p_uid uuid) returns boolean language sql stable security definer set search_path=public as $$
  select coalesce((select coalesce(encrypted_password,'')<>'' from auth.users where id=p_uid),false) $$;
create or replace function kc_account_state() returns jsonb language plpgsql stable security definer set search_path=public as $$
declare me uuid:=auth.uid();
begin
  if me is null then raise exception 'not_authenticated'; end if;
  return jsonb_build_object('secured',kc_is_secured(me),'login',(select username from profiles where uid=me));
end $$;
create or replace function kc_account_secure(p_password text) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); un text; cur text;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if p_password is null or length(p_password)<6 or length(p_password)>72 then return jsonb_build_object('ok',false,'error','weak'); end if;
  select username into un from profiles where uid=me;
  if un is null then return jsonb_build_object('ok',false,'error','noprofile'); end if;
  select encrypted_password into cur from auth.users where id=me for update;
  if not found then return jsonb_build_object('ok',false,'error','noauth'); end if;
  if coalesce(cur,'')<>'' then return jsonb_build_object('ok',false,'error','already','login',un); end if;
  if exists(select 1 from auth.users where lower(email)=kc_login_email(un) and id<>me) then return jsonb_build_object('ok',false,'error','taken'); end if;
  update auth.users set email=kc_login_email(un), encrypted_password=extensions.crypt(p_password, extensions.gen_salt('bf',10)),
      email_confirmed_at=coalesce(email_confirmed_at,now()), is_anonymous=false,
      confirmation_token=coalesce(confirmation_token,''), recovery_token=coalesce(recovery_token,''),
      email_change_token_new=coalesce(email_change_token_new,''), email_change=coalesce(email_change,''),
      raw_app_meta_data=coalesce(raw_app_meta_data,'{}'::jsonb)||'{"provider":"email","providers":["email"]}'::jsonb, updated_at=now()
    where id=me;
  return jsonb_build_object('ok',true,'login',un);
end $$;
create table if not exists account_pw_fails(uid uuid primary key references auth.users on delete cascade, n int not null default 0, since timestamptz not null default now());
alter table account_pw_fails enable row level security;
create or replace function kc_account_password(p_old text, p_new text) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); cur text; f account_pw_fails;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if p_new is null or length(p_new)<6 or length(p_new)>72 then return jsonb_build_object('ok',false,'error','weak'); end if;
  select encrypted_password into cur from auth.users where id=me for update;
  if coalesce(cur,'')='' then return jsonb_build_object('ok',false,'error','notsecured'); end if;
  select * into f from account_pw_fails where uid=me;
  if f.n>=5 and f.since>now()-interval '15 minutes' then return jsonb_build_object('ok',false,'error','rate'); end if;
  if extensions.crypt(coalesce(p_old,''),cur)<>cur then
    insert into account_pw_fails(uid,n,since) values(me,1,now())
      on conflict(uid) do update set n=case when account_pw_fails.since<now()-interval '15 minutes' then 1 else account_pw_fails.n+1 end,
                                     since=case when account_pw_fails.since<now()-interval '15 minutes' then now() else account_pw_fails.since end;
    return jsonb_build_object('ok',false,'error','wrong');
  end if;
  delete from account_pw_fails where uid=me;
  update auth.users set encrypted_password=extensions.crypt(p_new, extensions.gen_salt('bf',10)), updated_at=now() where id=me;
  return jsonb_build_object('ok',true);
end $$;
-- ---- password recovery: a one-time recovery code shown once to the player (KC-XXXX-XXXX-XXXX), stored only as a bcrypt hash ----
create table if not exists account_recovery(uid uuid primary key references auth.users on delete cascade, code_hash text not null, created_at timestamptz not null default now());
alter table account_recovery enable row level security;
create table if not exists account_recovery_fails(login text primary key, n int not null default 0, since timestamptz not null default now());
alter table account_recovery_fails enable row level security;
-- typed code → its 12 code letters: case, spaces, dashes and the KC prefix do not matter
create or replace function kc_recovery_norm(p_code text) returns text language sql immutable as $$
  select case when length(c)=14 and left(c,2)='KC' then substr(c,3) else c end
    from (select upper(regexp_replace(coalesce(p_code,''),'[^A-Za-z0-9]','','g')) c) x $$;
-- a new code for the signed-in, password-protected account; any older code stops working
create or replace function kc_recovery_new() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); a text:='ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; c text:=''; i int;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if not kc_is_secured(me) then return jsonb_build_object('ok',false,'error','notsecured'); end if;
  b:=extensions.gen_random_bytes(12);
  for i in 0..11 loop c:=c||substr(a,1+(get_byte(b,i)%31),1); end loop;
  insert into account_recovery(uid,code_hash,created_at) values(me,extensions.crypt(c,extensions.gen_salt('bf',10)),now())
    on conflict(uid) do update set code_hash=excluded.code_hash, created_at=now();
  return jsonb_build_object('ok',true,'code','KC-'||substr(c,1,4)||'-'||substr(c,5,4)||'-'||substr(c,9,4));
end $$;
create or replace function kc_recovery_state() returns jsonb language plpgsql stable security definer set search_path=public as $$
declare me uuid:=auth.uid(); at timestamptz;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  select created_at into at from account_recovery where uid=me;
  return jsonb_build_object('has',at is not null,'at',at);
end $$;
-- forgotten password: username + recovery code → new password. Works without being signed in. 5 wrong tries per username per hour;
-- the same answer for an unknown username and a wrong code; a used code is spent (the player makes a new one).
create or replace function kc_recover(p_username text, p_code text, p_new text) returns jsonb language plpgsql security definer set search_path=public as $$
declare un text:=lower(trim(coalesce(p_username,''))); c text:=kc_recovery_norm(p_code); who uuid; h text; f account_recovery_fails;
begin
  if p_new is null or length(p_new)<6 or length(p_new)>72 then return jsonb_build_object('ok',false,'error','weak'); end if;
  if un !~ '^[a-z][a-z0-9_]{2,15}$' or length(c)<>12 then return jsonb_build_object('ok',false,'error','invalid'); end if;
  select * into f from account_recovery_fails where login=un;
  if f.n>=5 and f.since>now()-interval '1 hour' then return jsonb_build_object('ok',false,'error','rate'); end if;
  select id into who from auth.users where lower(email)=kc_login_email(un) and coalesce(encrypted_password,'')<>'';
  if who is not null then select code_hash into h from account_recovery where uid=who; end if;
  if h is null or extensions.crypt(c,h)<>h then
    insert into account_recovery_fails(login,n,since) values(un,1,now())
      on conflict(login) do update set n=case when account_recovery_fails.since<now()-interval '1 hour' then 1 else account_recovery_fails.n+1 end,
                                       since=case when account_recovery_fails.since<now()-interval '1 hour' then now() else account_recovery_fails.since end;
    return jsonb_build_object('ok',false,'error','invalid');
  end if;
  delete from account_recovery_fails where login=un;
  delete from account_recovery where uid=who;
  delete from account_pw_fails where uid=who;
  update auth.users set encrypted_password=extensions.crypt(p_new, extensions.gen_salt('bf',10)), updated_at=now() where id=who;
  return jsonb_build_object('ok',true,'login',un);
end $$;
-- ---- question reports: players flag a wrong question after answering; 3 different players hide it until reviewed ----
create table if not exists question_reports(id bigserial primary key, qtext text not null, cat text, diff int, answer text, reason text not null,
  note text, uid uuid not null references auth.users on delete cascade, created_at timestamptz not null default now(), status text not null default 'open');
alter table question_reports enable row level security;
do $$ begin
  alter table question_reports add constraint question_reports_reason check (reason in ('wrong','unclear','typo','other'));
exception when duplicate_object then null; end $$;
do $$ begin
  alter table question_reports add constraint question_reports_status check (status in ('open','accepted','rejected'));
exception when duplicate_object then null; end $$;
create unique index if not exists question_reports_one_per_player on question_reports(uid, md5(qtext));
create index if not exists question_reports_q on question_reports(md5(qtext));
-- players only add reports (no reading or editing): 20 a day each, one per question
create or replace function kc_report_question(p_q text, p_cat text, p_diff int, p_answer text, p_reason text, p_note text) returns jsonb
language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); q text:=left(trim(coalesce(p_q,'')),300);
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if q='' or p_reason is null or p_reason not in ('wrong','unclear','typo','other') then return jsonb_build_object('ok',false,'error','invalid'); end if;
  if (select count(*) from question_reports where uid=me and created_at>now()-interval '1 day')>=20 then return jsonb_build_object('ok',false,'error','limit'); end if;
  insert into question_reports(qtext,cat,diff,answer,reason,note,uid) values(q,left(p_cat,16),p_diff,left(p_answer,200),p_reason,nullif(left(trim(coalesce(p_note,'')),200),''),me)
    on conflict do nothing;
  if not found then return jsonb_build_object('ok',false,'error','already'); end if;
  return jsonb_build_object('ok',true);
end $$;
-- questions that 3+ different players reported (not rejected on review) stop being asked
create or replace function kc_hidden_questions() returns text[] language sql stable security definer set search_path=public as $$
  select coalesce(array_agg(qtext),'{}') from (select min(qtext) qtext from question_reports where status<>'rejected' group by md5(qtext) having count(distinct uid)>=3) x $$;
-- profile save: server-side username rules + uniqueness; a secured account's login follows its username
create or replace function kc_save_profile(p_name text, p_username text, p_av int) returns profiles language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); r profiles; av int:=coalesce(p_av,0); un text:=lower(coalesce(p_username,'')); cur text;
begin
  if me is null then raise exception 'not_authenticated'; end if;
  select username into cur from profiles where uid=me;
  if cur is not null and lower(cur)=un then un:=cur;                       -- unchanged: older usernames keep working as they are
  elsif un !~ '^[a-z][a-z0-9_]{2,15}$' then raise exception 'bad_username' using errcode='22023'; end if;
  if length(trim(coalesce(p_name,'')))<1 then raise exception 'bad_name' using errcode='22023'; end if;
  if exists(select 1 from profiles where lower(username)=un and uid<>me) then raise exception 'duplicate username' using errcode='23505'; end if;
  if av<0 or av>19 or (kc_av_item(av) is not null and not (kc_av_item(av)=any(kc_owned(me)))) then av:=0; end if;
  insert into profiles(uid,name,username,av,seen,season_id) values(me,left(trim(p_name),14),un,av,now(),kc_season())
  on conflict(uid) do update set name=excluded.name, username=excluded.username, av=excluded.av, seen=now()
  returning * into r;
  if kc_is_secured(me) then
    if exists(select 1 from auth.users where lower(email)=kc_login_email(un) and id<>me) then raise exception 'duplicate login' using errcode='23505'; end if;
    update auth.users set email=kc_login_email(un), updated_at=now() where id=me and email is distinct from kc_login_email(un);
  end if;
  return r;
end $$;
revoke execute on function kc_is_secured(uuid) from public, anon, authenticated;
grant execute on function kc_account_state(), kc_account_secure(text), kc_account_password(text,text), kc_save_profile(text,text,int) to authenticated;
grant execute on function kc_username_free(text) to anon, authenticated;
revoke execute on function kc_recovery_new(), kc_recovery_state(), kc_recover(text,text,text) from public;
grant execute on function kc_recovery_new(), kc_recovery_state() to authenticated;
grant execute on function kc_recover(text,text,text) to anon, authenticated;
revoke execute on function kc_report_question(text,text,int,text,text,text), kc_hidden_questions() from public;
grant execute on function kc_report_question(text,text,int,text,text,text) to authenticated;
grant execute on function kc_hidden_questions() to anon, authenticated;

-- ===== free frames (phase 8): owned by every player from the start =====
create or replace function kc_free_items() returns text[] language sql immutable as $$ select array['frame_classic','frame_moon'] $$;
create or replace function kc_owned(p_uid uuid) returns text[] language sql stable security definer set search_path=public as $$
  select kc_free_items() || coalesce((select array_agg(i) from reward_claims c join level_rewards r on r.lv=c.lv, unnest(r.items) i where c.uid=p_uid),'{}') $$;
revoke execute on function kc_owned(uuid) from public, authenticated;

-- ---------- tutorial: a one-time reward for finishing the guided practice match (stage 4) ----------
-- +50 XP once per account. It is not a match: matches, wins, daily XP, weekly XP and rating stay untouched.
create unique index if not exists xp_log_tutorial_once on xp_log(uid) where reason='tutorial';
create or replace function kc_tutorial_reward() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); n int; nx int; bx int; begin
  if me is null or not exists(select 1 from profiles where uid=me) then return jsonb_build_object('ok',false,'error','noprofile'); end if;
  insert into xp_log(uid,amount,reason) values(me,50,'tutorial') on conflict do nothing;
  get diagnostics n = row_count;
  select xp into bx from profiles where uid=me;
  if n=0 then return jsonb_build_object('ok',false,'error','already','xp',bx); end if;
  perform set_config('kc.trusted','1',true);
  update profiles set xp=xp+50 where uid=me returning xp into nx;
  return jsonb_build_object('ok',true,'gain',50,'xp',nx,'before',bx); end $$;
revoke execute on function kc_tutorial_reward() from public;
grant execute on function kc_tutorial_reward() to authenticated;

-- ===================== stage 5 (a): safety =====================
-- ---------- chat word filter: the same list and the same rules as src/js/0901-safety.js (tests/safety_words_test.py checks they match) ----------
-- modes: x = the whole word only; a = also with Arabic prefixes/suffixes or English endings; c = anywhere inside a word
create table if not exists chat_words(w text primary key, mode text not null check (mode in ('x','a','c')));
alter table chat_words add column if not exists by_admin boolean not null default false;   -- added from the admin page
create table if not exists chat_words_off(w text primary key);   -- built-in words the admin switched off
alter table chat_words_off enable row level security;
alter table chat_words enable row level security;   -- no policies: players never read or change it
do $$ declare src text:=
 -- KC_WORDS_BEGIN
 'كس:x كسك:x كسها:x كسمك:x كسختك:x زب:x زبي:x زبك:x زبه:x عير:x نيك:x انيك:x انيكك:x ينيك:x تنيك:x نيكه:x نيكها:x منيوك:a منيوكه:a منايك:a نياك:a متناك:a طيز:a طياز:a قحب:c كحبه:x شرموط:c شراميط:a عاهره:a عاهر:a عواهر:a كواد:a گواد:a كواده:a ديوث:a معرص:a عرص:x لوطي:a مخنث:a مخانيث:a خنيث:a نغل:x خره:x خرا:x سكس:a سكسي:a انعل:x '
 'حقير:a تافه:a وسخ:a قذر:a زباله:a غبي:a اغبياء:a مطي:a زمال:x سرسري:a انچب:a '
 'fuck:c shit:c bitch:c cunt:c nigger:c nigga:c faggot:c whore:c slut:c asshole:c bastard:c porn:c '
 'ass:a dick:a cock:a pussy:a rape:a retard:a retarded:a wanker:a twat:a prick:a dildo:a boobs:a tits:a sex:a sexy:a fag:a';
 -- KC_WORDS_END
begin
  create temp table _w on commit drop as select split_part(x,':',1) w, split_part(x,':',2) mode from unnest(string_to_array(trim(src),' ')) x where x<>'';
  insert into chat_words(w,mode) select w,mode from _w where w not in (select w from chat_words_off) on conflict (w) do update set mode=excluded.mode where not chat_words.by_admin;
  delete from chat_words where not by_admin and (w not in (select w from _w) or w in (select w from chat_words_off));
end $$;
-- one word → its comparison form: lower case, no diacritics/tatweel, unified alef/taa/yaa/waw, look-alike digits (only in Latin words),
-- letters only, repeated Arabic letters once, 3+ repeated Latin letters twice
create or replace function kc_norm(p text) returns text language plpgsql immutable as $$ declare s text:=lower(coalesce(p,'')); begin
  s:=regexp_replace(s,'[ً-ٰٟـ]','','g');
  s:=translate(s,'أإآٱةىؤئکی','ااااهيويكي');
  if s ~ '[a-z]' then s:=translate(s,'013457@$','oieastas'); end if;
  s:=regexp_replace(s,'[^a-zء-يپچگڤ]','','g');
  s:=regexp_replace(s,'([ء-يپچگڤ])\1+','\1','g');
  s:=regexp_replace(s,'([a-z])\1{2,}','\1\1','g');
  return s; end $$;
create or replace function kc_bad(p text) returns boolean language plpgsql stable security definer set search_path=public as $$
declare n text:=kc_norm(p); pre text; suf text; core text; rest text; fl text; begin
  if n='' then return false; end if;
  if exists(select 1 from chat_words where w=n and mode in ('x','a')) then return true; end if;
  if n !~ '[a-z]' then
    foreach pre in array array['','وال','بال','فال','كال','لل','ال','يا','و','ف','ب','ل'] loop
      if left(n,length(pre))=pre then rest:=substr(n,length(pre)+1);
        foreach suf in array array['','هم','ها','كم','كن','نا','ات','ين','ون','ان','ه','ك','ي'] loop
          if length(rest)>length(suf) and right(rest,length(suf))=suf or suf='' then core:=left(rest,length(rest)-length(suf));
            if length(core)>=2 and exists(select 1 from chat_words where w=core and mode='a') then return true; end if; end if;
        end loop; end if; end loop;
  elsif n ~ '^[a-z]+$' then
    foreach suf in array array['s','es','ed','ing','er','ers','y'] loop
      if length(n)>length(suf) and right(n,length(suf))=suf then core:=left(n,length(n)-length(suf));
        if length(core)>=2 and exists(select 1 from chat_words where w=core and mode='a') then return true; end if; end if; end loop;
  end if;
  fl:=regexp_replace(n,'([a-z])\1+','\1','g');
  return exists(select 1 from chat_words where mode='c' and (position(w in n)>0 or (w ~ '^[a-z]+$' and w !~ '(.)\1' and position(w in fl)>0))); end $$;
-- a message → the same text with every blocked word replaced by stars (one per character); spaces and punctuation stay
create or replace function kc_clean(p text) returns text language plpgsql stable security definer set search_path=public as $$
declare m text[]; out text:=''; begin
  if p is null then return null; end if;
  for m in select regexp_matches(p,'([^[:space:].,!?؟،؛:;"''()<>_/|*~+=-]+)|([[:space:].,!?؟،؛:;"''()<>_/|*~+=-]+)','g') loop
    if m[1] is not null then out:=out||case when kc_bad(m[1]) then repeat('*',char_length(m[1])) else m[1] end; else out:=out||m[2]; end if;
  end loop; return out; end $$;
revoke execute on function kc_bad(text), kc_clean(text) from public;
grant execute on function kc_clean(text) to authenticated;
-- ---------- blocking: hides a player's messages and invites from me only ----------
create table if not exists player_blocks(uid uuid not null references auth.users on delete cascade, blocked uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now(), primary key(uid,blocked));
alter table player_blocks enable row level security;
drop policy if exists pb_read on player_blocks; create policy pb_read on player_blocks for select to authenticated using (uid=auth.uid());
drop policy if exists pb_ins on player_blocks; create policy pb_ins on player_blocks for insert to authenticated with check (uid=auth.uid() and blocked<>auth.uid());
drop policy if exists pb_del on player_blocks; create policy pb_del on player_blocks for delete to authenticated using (uid=auth.uid());
drop policy if exists m_read on messages; create policy m_read on messages for select to authenticated using (tribe_id=my_tribe()
  and not exists(select 1 from player_blocks b where b.uid=auth.uid() and b.blocked=messages.uid));
-- ---------- every chat message passes here: real name/avatar, length, word filter, at most 5 messages per 10 seconds ----------
create index if not exists messages_uid_t on messages(uid, created_at desc);
create or replace function kc_msg_guard() returns trigger language plpgsql security definer set search_path=public as $$ declare p profiles; begin
  if (select count(*) from messages where uid=new.uid and created_at>now()-interval '10 seconds')>=5 then
    raise exception 'rate' using errcode='P0001', hint='5 messages per 10 seconds'; end if;
  select * into p from profiles where uid=new.uid; new.name:=p.name; new.av:=p.av; new.created_at:=now();
  if new.type not in ('text','room','sys') then new.type:='text'; end if;
  new.text:=left(new.text,300);
  if new.type='text' then new.text:=kc_clean(new.text); end if;
  return new; end $$;
drop trigger if exists kc_msg_guard_t on messages; create trigger kc_msg_guard_t before insert on messages for each row execute function kc_msg_guard();
-- ---------- reporting a player: kept with their latest messages as evidence (read in the Supabase dashboard) ----------
create table if not exists player_reports(id bigserial primary key, reporter uuid not null, target uuid not null, reason text not null, note text, context text,
  evidence jsonb, status text not null default 'open', created_at timestamptz not null default now());
alter table player_reports enable row level security;   -- no policies: written only by kc_report_player
create index if not exists player_reports_by on player_reports(reporter, created_at desc);
create or replace function kc_report_player(p_target uuid, p_reason text, p_note text default null, p_context text default null) returns jsonb
language plpgsql security definer set search_path=public as $$ declare me uuid:=auth.uid(); ev jsonb; begin perform kc_guard_banned();
  if me is null or not exists(select 1 from profiles where uid=me) then return jsonb_build_object('ok',false,'error','noprofile'); end if;
  if p_target is null or p_target=me or not exists(select 1 from profiles where uid=p_target) then return jsonb_build_object('ok',false,'error','invalid'); end if;
  if p_reason not in ('abuse','cheat','name','spam','other') then return jsonb_build_object('ok',false,'error','invalid'); end if;
  if exists(select 1 from player_reports where reporter=me and target=p_target and created_at>now()-interval '1 day') then return jsonb_build_object('ok',false,'error','already'); end if;
  if (select count(*) from player_reports where reporter=me and created_at>now()-interval '1 day')>=20 then return jsonb_build_object('ok',false,'error','limit'); end if;
  select coalesce(jsonb_agg(jsonb_build_object('at',created_at,'type',type,'text',text,'tribe',tribe_id) order by created_at desc),'[]'::jsonb) into ev
    from (select * from messages where uid=p_target order by created_at desc limit 20) x;
  insert into player_reports(reporter,target,reason,note,context,evidence) values(me,p_target,p_reason,left(p_note,200),left(p_context,40),ev);
  return jsonb_build_object('ok',true); end $$;
revoke execute on function kc_report_player(uuid,text,text,text) from public;
grant execute on function kc_report_player(uuid,text,text,text) to authenticated;
-- ---------- tribes: the leader may change only the name, description, emblem and privacy; members, leader, XP and counts change only in functions ----------
create or replace function lock_profile() returns trigger language plpgsql as $$ begin
  if current_setting('kc.trusted',true) is distinct from '1' then
    new.xp:=old.xp; new.rating:=old.rating; new.ranked_matches:=old.ranked_matches; new.ranked_wins:=old.ranked_wins; new.season_id:=old.season_id;
    new.daily_xp:=old.daily_xp; new.daily_date:=old.daily_date; new.streak:=old.streak; new.last_play:=old.last_play; new.win_day:=old.win_day;
    new.matches:=old.matches; new.wins:=old.wins; new.week_xp:=old.week_xp; new.week_start:=old.week_start; new.country:=old.country; new.country_changed:=old.country_changed;
    new.arkan:=old.arkan; new.equipped:=old.equipped; new.tribe_id:=old.tribe_id; new.role:=old.role;
  end if; return new; end $$;
create or replace function lock_tribe() returns trigger language plpgsql as $$ begin
  if current_setting('kc.trusted',true) is distinct from '1' then
    new.id:=old.id; new.code:=old.code; new.leader:=old.leader; new.matches:=old.matches; new.wins:=old.wins; new.created_at:=old.created_at;
    new.name:=trim(new.name); new.descr:=left(coalesce(new.descr,''),80);
    if char_length(new.name) not between 3 and 20 or new.emblem not between 0 and 5 or new.privacy not in ('open','code') then raise exception 'invalid' using errcode='P0001'; end if;
  end if; return new; end $$;
drop trigger if exists lock_tribe_t on tribes; create trigger lock_tribe_t before update on tribes for each row execute function lock_tribe();
drop policy if exists t_ins on tribes;   -- created only by kc_tribe_create
drop policy if exists t_del on tribes;   -- removed only by kc_tribe_leave (last member)
drop policy if exists t_upd on tribes; create policy t_upd on tribes for update to authenticated using (leader=auth.uid()) with check (leader=auth.uid());
create or replace function kc_match_report(p_win boolean) returns void language plpgsql security definer as $$ begin perform set_config('kc.trusted','1',true);
  update tribes set matches=matches+1, wins=wins+(case when p_win then 1 else 0 end) where id=my_tribe(); end $$;
create or replace function kc_kick(target uuid) returns void language plpgsql security definer as $$ begin
  if exists(select 1 from tribes where id=my_tribe() and leader=auth.uid()) and target<>auth.uid() then perform set_config('kc.trusted','1',true);
    update profiles set tribe_id=null, role=null where uid=target and tribe_id=my_tribe(); end if; end $$;
create or replace function kc_transfer(target uuid) returns void language plpgsql security definer as $$ begin
  if exists(select 1 from tribes where id=my_tribe() and leader=auth.uid()) and exists(select 1 from profiles where uid=target and tribe_id=my_tribe()) then
    perform set_config('kc.trusted','1',true);
    update tribes set leader=target where id=my_tribe(); update profiles set role='member' where uid=auth.uid(); update profiles set role='leader' where uid=target; end if; end $$;
create or replace function kc_tribe_create(p_name text, p_descr text, p_emblem int, p_privacy text) returns jsonb language plpgsql security definer set search_path=public as $$
declare me profiles; t tribes; c text; i int:=0; begin perform kc_guard_banned();
  select * into me from profiles where uid=auth.uid(); if me.uid is null then return jsonb_build_object('error','noprofile'); end if;
  if me.tribe_id is not null then return jsonb_build_object('error','member'); end if;
  p_name:=trim(coalesce(p_name,'')); if char_length(p_name) not between 3 and 20 then return jsonb_build_object('error','invalid'); end if;
  if exists(select 1 from tribes where lower(name)=lower(p_name)) then return jsonb_build_object('error','exists'); end if;
  loop c:=(select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',(1+floor(random()*32))::int,1),'') from generate_series(1,6));
    exit when not exists(select 1 from tribes where code=c); i:=i+1; if i>20 then return jsonb_build_object('error','error'); end if; end loop;
  perform set_config('kc.trusted','1',true);
  insert into tribes(code,name,descr,emblem,privacy,leader) values(c,p_name,left(coalesce(p_descr,''),80),greatest(0,least(5,coalesce(p_emblem,0))),
    case when p_privacy='code' then 'code' else 'open' end,me.uid) returning * into t;
  update profiles set tribe_id=t.id, role='leader' where uid=me.uid;
  return jsonb_build_object('tribe',to_jsonb(t)); end $$;
create or replace function kc_tribe_join(p_id uuid, p_code text) returns jsonb language plpgsql security definer set search_path=public as $$
declare me profiles; t tribes; begin perform kc_guard_banned();
  select * into me from profiles where uid=auth.uid(); if me.uid is null then return jsonb_build_object('error','noprofile'); end if;
  if me.tribe_id is not null then return jsonb_build_object('error','member'); end if;
  if coalesce(p_code,'')<>'' then select * into t from tribes where code=upper(trim(p_code)); else select * into t from tribes where id=p_id; end if;
  if t.id is null then return jsonb_build_object('error','notfound'); end if;
  if coalesce(p_code,'')='' and t.privacy='code' then return jsonb_build_object('error','forbidden'); end if;
  if (select count(*) from profiles where tribe_id=t.id)>=50 then return jsonb_build_object('error','full'); end if;
  perform set_config('kc.trusted','1',true);
  update profiles set tribe_id=t.id, role='member' where uid=me.uid;
  insert into messages(tribe_id,uid,type,text,data) values(t.id,me.uid,'sys','join',jsonb_build_object('name',me.name));
  return jsonb_build_object('tribe',to_jsonb(t)); end $$;
create or replace function kc_tribe_leave() returns jsonb language plpgsql security definer set search_path=public as $$
declare me profiles; t tribes; nl uuid; begin
  select * into me from profiles where uid=auth.uid(); if me.tribe_id is null then return jsonb_build_object('ok',true); end if;
  select * into t from tribes where id=me.tribe_id for update;
  perform set_config('kc.trusted','1',true);
  update profiles set tribe_id=null, role=null where uid=me.uid;
  select uid into nl from profiles where tribe_id=t.id order by xp desc, uid limit 1;
  if nl is null then delete from tribes where id=t.id;
  elsif t.leader=me.uid then update tribes set leader=nl where id=t.id; update profiles set role=case when uid=nl then 'leader' else 'member' end where tribe_id=t.id; end if;
  return jsonb_build_object('ok',true); end $$;
revoke execute on function kc_tribe_create(text,text,int,text), kc_tribe_join(uuid,text), kc_tribe_leave() from public;
grant execute on function kc_tribe_create(text,text,int,text), kc_tribe_join(uuid,text), kc_tribe_leave() to authenticated;

-- ===================== stage 5 (b): friends outside the tribe, direct room invites, rematch =====================
create table if not exists friend_requests(from_uid uuid not null references profiles(uid) on delete cascade, to_uid uuid not null references profiles(uid) on delete cascade,
  created_at timestamptz not null default now(), primary key(from_uid,to_uid));
create table if not exists friends(uid uuid not null references profiles(uid) on delete cascade, friend uuid not null references profiles(uid) on delete cascade,
  created_at timestamptz not null default now(), primary key(uid,friend));   -- two rows per friendship, one for each side
create table if not exists room_invites(code text not null references rooms(code) on delete cascade, uid uuid not null references profiles(uid) on delete cascade,
  inviter uuid not null references profiles(uid) on delete cascade, created_at timestamptz not null default now(), primary key(code,uid));
create index if not exists friend_requests_to on friend_requests(to_uid); create index if not exists room_invites_uid on room_invites(uid);
alter table friend_requests enable row level security; alter table friends enable row level security; alter table room_invites enable row level security;
-- read only (for the live updates); every change goes through the functions below. Requests and invites from players I blocked never show.
drop policy if exists frq_read on friend_requests; create policy frq_read on friend_requests for select to authenticated using (from_uid=auth.uid() or (to_uid=auth.uid()
  and not exists(select 1 from player_blocks b where b.uid=auth.uid() and b.blocked=friend_requests.from_uid)));
drop policy if exists fr_read on friends; create policy fr_read on friends for select to authenticated using (uid=auth.uid());
drop policy if exists ri_read on room_invites; create policy ri_read on room_invites for select to authenticated using (inviter=auth.uid() or (uid=auth.uid()
  and not exists(select 1 from player_blocks b where b.uid=auth.uid() and b.blocked=room_invites.inviter)));
do $$ declare t text; begin foreach t in array array['friend_requests','friends','room_invites'] loop
  begin execute format('alter publication supabase_realtime add table %I',t); exception when duplicate_object then null; end; end loop; end $$;
alter table rooms add column if not exists rematch text;
-- rooms without a tribe (friends' rooms) are allowed; ranked rooms are made only by the matchmaker
drop policy if exists r_ins on rooms; create policy r_ins on rooms for insert to authenticated with check (host=auth.uid()
  and (tribe_id=my_tribe() or (tribe_id is null and coalesce(settings->>'ranked','false')<>'true')));
drop policy if exists r_read on rooms; create policy r_read on rooms for select to authenticated using (tribe_id=my_tribe()
  or exists(select 1 from jsonb_array_elements(players) x where x->>'uid'=auth.uid()::text)
  or exists(select 1 from room_invites i where i.code=rooms.code and i.uid=auth.uid()));
create or replace function kc_blocked_either(a uuid, b uuid) returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from player_blocks where (uid=a and blocked=b) or (uid=b and blocked=a)) $$;
-- ---------- friends ----------
create or replace function kc_friend_request(p_username text) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); tg uuid; begin perform kc_guard_banned();
  if me is null or not exists(select 1 from profiles where uid=me) then return jsonb_build_object('error','noprofile'); end if;
  select uid into tg from profiles where lower(username)=lower(trim(coalesce(p_username,''))) limit 1;
  if tg is null then return jsonb_build_object('error','notfound'); end if;
  if tg=me then return jsonb_build_object('error','self'); end if;
  if exists(select 1 from friends where uid=me and friend=tg) then return jsonb_build_object('error','already'); end if;
  if kc_blocked_either(me,tg) then return jsonb_build_object('error','unavailable'); end if;
  if exists(select 1 from friend_requests where from_uid=tg and to_uid=me) then   -- they asked me first: that is a yes
    delete from friend_requests where (from_uid=tg and to_uid=me) or (from_uid=me and to_uid=tg);
    insert into friends(uid,friend) values(me,tg),(tg,me) on conflict do nothing; return jsonb_build_object('ok',true,'status','friends'); end if;
  if exists(select 1 from friend_requests where from_uid=me and to_uid=tg) then return jsonb_build_object('error','pending'); end if;
  if (select count(*) from friends where uid=me)>=200 or (select count(*) from friend_requests where from_uid=me and created_at>now()-interval '1 day')>=30 then
    return jsonb_build_object('error','limit'); end if;
  insert into friend_requests(from_uid,to_uid) values(me,tg); return jsonb_build_object('ok',true,'status','sent'); end $$;
create or replace function kc_friend_respond(p_from uuid, p_accept boolean) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); n int; begin
  delete from friend_requests where from_uid=p_from and to_uid=me; get diagnostics n=row_count;
  if n=0 then return jsonb_build_object('error','notfound'); end if;
  if p_accept then insert into friends(uid,friend) values(me,p_from),(p_from,me) on conflict do nothing; end if;
  return jsonb_build_object('ok',true); end $$;
create or replace function kc_friend_remove(p_uid uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); begin
  delete from friends where (uid=me and friend=p_uid) or (uid=p_uid and friend=me);
  delete from friend_requests where (from_uid=me and to_uid=p_uid) or (from_uid=p_uid and to_uid=me);
  return jsonb_build_object('ok',true); end $$;
-- my friends (with "online now"), requests to me, and requests I sent
create or replace function kc_friends() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(x order by x->>'kind', (x->>'online')::boolean desc, x->>'name'),'[]'::jsonb) from (
    select jsonb_build_object('uid',p.uid,'name',p.name,'username',p.username,'av',p.av,'kind','friend','online',coalesce(p.seen>now()-interval '40 seconds',false)) x
      from friends f join profiles p on p.uid=f.friend where f.uid=auth.uid()
    union all select jsonb_build_object('uid',p.uid,'name',p.name,'username',p.username,'av',p.av,'kind','in','online',false,'at',r.created_at)
      from friend_requests r join profiles p on p.uid=r.from_uid where r.to_uid=auth.uid() and not exists(select 1 from player_blocks b where b.uid=auth.uid() and b.blocked=r.from_uid)
    union all select jsonb_build_object('uid',p.uid,'name',p.name,'username',p.username,'av',p.av,'kind','out','online',false,'at',r.created_at)
      from friend_requests r join profiles p on p.uid=r.to_uid where r.from_uid=auth.uid()) s $$;
-- ---------- inviting friends into a room ----------
create or replace function kc_room_invite(p_code text, p_uids uuid[]) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); r rooms; u uuid; n int:=0; begin perform kc_guard_banned();
  select * into r from rooms where code=p_code;
  if r.code is null or r.state<>'lobby' or coalesce(r.settings->>'ranked','false')='true' then return jsonb_build_object('error','notfound'); end if;
  if not exists(select 1 from jsonb_array_elements(r.players) x where x->>'uid'=me::text) then return jsonb_build_object('error','forbidden'); end if;
  if (select count(*) from room_invites where inviter=me and created_at>now()-interval '1 minute')>=20 then return jsonb_build_object('error','rate'); end if;
  foreach u in array coalesce(p_uids,'{}') loop
    if exists(select 1 from friends where uid=me and friend=u) and not kc_blocked_either(me,u)
       and not exists(select 1 from jsonb_array_elements(r.players) x where x->>'uid'=u::text) then
      insert into room_invites(code,uid,inviter) values(p_code,u,me) on conflict (code,uid) do update set inviter=me, created_at=now(); n:=n+1; end if;
  end loop; return jsonb_build_object('ok',true,'sent',n); end $$;
-- my invites still worth showing (room waiting, less than an hour old)
create or replace function kc_room_invites() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(jsonb_build_object('code',i.code,'inviter',i.inviter,'name',p.name,'av',p.av,'at',i.created_at,'settings',r.settings,
    'players',jsonb_array_length(r.players),'rematch',coalesce(r.settings->>'rematchOf','')<>'') order by i.created_at desc),'[]'::jsonb)
  from room_invites i join rooms r on r.code=i.code join profiles p on p.uid=i.inviter
  where i.uid=auth.uid() and r.state='lobby' and i.created_at>now()-interval '1 hour'
    and not exists(select 1 from player_blocks b where b.uid=auth.uid() and b.blocked=i.inviter) $$;
create or replace function kc_room_decline(p_code text) returns void language sql security definer set search_path=public as $$
  delete from room_invites where code=p_code and uid=auth.uid() $$;
-- joining: same tribe, or invited, or a friends' room (no tribe, not ranked) by its code
create or replace function kc_room_join(p_code text) returns jsonb language plpgsql security definer set search_path=public as $$ declare r rooms; me profiles; inv boolean; begin perform kc_guard_banned();
  select * into me from profiles where uid=auth.uid(); select * into r from rooms where code=p_code for update;
  if r.code is null then return null; end if;
  if exists(select 1 from jsonb_array_elements(r.players) x where x->>'uid'=auth.uid()::text) then return jsonb_build_object('room',to_jsonb(r)); end if;
  inv:=exists(select 1 from room_invites where code=p_code and uid=auth.uid());
  if not (r.tribe_id is not distinct from me.tribe_id and r.tribe_id is not null) and not inv
     and not (r.tribe_id is null and coalesce(r.settings->>'ranked','false')<>'true') then return jsonb_build_object('error','forbidden'); end if;
  if r.state<>'lobby' then return jsonb_build_object('error','started'); end if;
  if jsonb_array_length(r.players)>=coalesce((r.settings->>'players')::int,4) then return jsonb_build_object('error','full'); end if;
  update rooms set players=players||jsonb_build_array(jsonb_build_object('uid',auth.uid(),'name',me.name,'av',me.av,'ready',coalesce(r.settings->>'rematchOf','')<>'')) where code=p_code returning * into r;
  delete from room_invites where code=p_code and uid=auth.uid();
  return jsonb_build_object('room',to_jsonb(r)); end $$;
-- "Play again": the first player to ask makes a room with the same settings and invites the same players; the others join it
create or replace function kc_room_rematch(p_old text) returns jsonb language plpgsql security definer set search_path=public as $$
declare o rooms; r rooms; me profiles; c text; i int:=0; begin
  select * into me from profiles where uid=auth.uid(); select * into o from rooms where code=p_old for update;
  if o.code is null or coalesce(o.settings->>'ranked','false')='true' then return jsonb_build_object('error','notfound'); end if;
  if not exists(select 1 from jsonb_array_elements(o.players) x where x->>'uid'=me.uid::text) then return jsonb_build_object('error','forbidden'); end if;
  if o.rematch is not null and exists(select 1 from rooms where code=o.rematch and state='lobby') then return kc_room_join(o.rematch); end if;
  loop c:=(select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789',(1+floor(random()*32))::int,1),'') from generate_series(1,5));
    exit when not exists(select 1 from rooms where code=c); i:=i+1; if i>20 then return jsonb_build_object('error','error'); end if; end loop;
  insert into rooms(code,tribe_id,host,settings,state,players) values(c,o.tribe_id,me.uid,
    (o.settings-'rematchOf')||jsonb_build_object('rematchOf',o.code,'invited',(select count(*) from jsonb_array_elements(o.players))),'lobby',
    jsonb_build_array(jsonb_build_object('uid',me.uid,'name',me.name,'av',me.av,'ready',true))) returning * into r;
  update rooms set rematch=c where code=o.code;
  insert into room_invites(code,uid,inviter) select c,(x->>'uid')::uuid,me.uid from jsonb_array_elements(o.players) x
    where x->>'uid'<>me.uid::text and not kc_blocked_either(me.uid,(x->>'uid')::uuid) on conflict do nothing;
  return jsonb_build_object('room',to_jsonb(r),'created',true); end $$;
revoke execute on function kc_friend_request(text), kc_friend_respond(uuid,boolean), kc_friend_remove(uuid), kc_friends(), kc_room_invite(text,uuid[]),
  kc_room_invites(), kc_room_decline(text), kc_room_rematch(text), kc_blocked_either(uuid,uuid) from public;
grant execute on function kc_friend_request(text), kc_friend_respond(uuid,boolean), kc_friend_remove(uuid), kc_friends(), kc_room_invite(text,uuid[]),
  kc_room_invites(), kc_room_decline(text), kc_room_rematch(text) to authenticated;

-- ---------- names: the chat word filter also guards player names, usernames and tribe names (new or changed ones are refused);
-- tribe descriptions are cleaned with stars like chat messages ----------
create or replace function kc_name_bad(p text) returns boolean language sql stable security definer set search_path=public as $$
  select coalesce(kc_clean(p),'') is distinct from coalesce(p,'') $$;
create or replace function kc_profile_names_guard() returns trigger language plpgsql security definer set search_path=public as $$ begin
  if (tg_op='INSERT' or new.name is distinct from old.name) and kc_name_bad(new.name) then raise exception 'badname' using errcode='P0001'; end if;
  if (tg_op='INSERT' or new.username is distinct from old.username) and kc_name_bad(new.username) then raise exception 'badname' using errcode='P0001'; end if;
  return new; end $$;
drop trigger if exists kc_profile_names_t on profiles; create trigger kc_profile_names_t before insert or update on profiles for each row execute function kc_profile_names_guard();
create or replace function kc_tribe_names_guard() returns trigger language plpgsql security definer set search_path=public as $$ begin
  if (tg_op='INSERT' or new.name is distinct from old.name) and kc_name_bad(new.name) then raise exception 'badname' using errcode='P0001'; end if;
  if tg_op='INSERT' or new.descr is distinct from old.descr then new.descr:=kc_clean(new.descr); end if;
  return new; end $$;
drop trigger if exists kc_tribe_names_t on tribes; create trigger kc_tribe_names_t before insert or update on tribes for each row execute function kc_tribe_names_guard();
revoke execute on function kc_name_bad(text) from public;

-- ===================== stage 6: missions, achievements, stats =====================
-- Progress comes only from match reports that carry a valid server ticket (kc_match_begin): one use, a realistic length,
-- friends/ranked tied to a room the player was really in, and at most 15 matches against the computer a day.
create table if not exists match_tickets(id uuid primary key default gen_random_uuid(), uid uuid not null references profiles(uid) on delete cascade,
  mode text not null, room_code text, created_at timestamptz not null default now(), used_at timestamptz);
create unique index if not exists match_tickets_room on match_tickets(uid, room_code) where room_code is not null;
create table if not exists player_stats(uid uuid primary key references profiles(uid) on delete cascade, cats jsonb not null default '{}', modes jsonb not null default '{}',
  lands int not null default 0, duels int not null default 0, castles int not null default 0, best_streak int not null default 0, peak_rating int not null default 0,
  ai_day date, ai_count int not null default 0);
create table if not exists missions(uid uuid not null references profiles(uid) on delete cascade, period text not null check (period in ('d','w')), pstart date not null,
  slot int not null, code text not null, cat text, target int not null, xp int not null, progress int not null default 0, claimed boolean not null default false, last_day date,
  primary key(uid,period,pstart,slot));
create table if not exists mission_bonus(uid uuid not null references profiles(uid) on delete cascade, pstart date not null, primary key(uid,pstart));
create table if not exists achievement_claims(uid uuid not null references profiles(uid) on delete cascade, code text not null, tier int not null check (tier between 1 and 3),
  claimed_at timestamptz not null default now(), primary key(uid,code,tier));
alter table profiles add column if not exists badges text[] not null default '{}';
alter table match_tickets enable row level security; alter table player_stats enable row level security; alter table missions enable row level security;
alter table mission_bonus enable row level security; alter table achievement_claims enable row level security;   -- read through the functions below only
-- badges are set only by kc_set_badges
create or replace function lock_profile() returns trigger language plpgsql as $$ begin
  if current_setting('kc.trusted',true) is distinct from '1' then
    new.xp:=old.xp; new.rating:=old.rating; new.ranked_matches:=old.ranked_matches; new.ranked_wins:=old.ranked_wins; new.season_id:=old.season_id;
    new.daily_xp:=old.daily_xp; new.daily_date:=old.daily_date; new.streak:=old.streak; new.last_play:=old.last_play; new.win_day:=old.win_day;
    new.matches:=old.matches; new.wins:=old.wins; new.week_xp:=old.week_xp; new.week_start:=old.week_start; new.country:=old.country; new.country_changed:=old.country_changed;
    new.arkan:=old.arkan; new.equipped:=old.equipped; new.tribe_id:=old.tribe_id; new.role:=old.role; new.badges:=old.badges;
  end if; return new; end $$;
-- the mission list: code, period, kind, target, XP, needs friends/ranked
create or replace function kc_mission_defs() returns table(code text, period text, kind text, target int, xp int, social boolean) language sql immutable as $$ values
  ('d_play','d','play',3,50,false),('d_win','d','win',2,80,false),('d_correct','d','correct',20,60,false),('d_lands','d','lands',10,60,false),
  ('d_duel','d','duel',1,50,false),('d_friends','d','friends',1,60,true),('d_ranked','d','ranked',1,60,true),('d_cat','d','cat',5,50,false),
  ('w_win','w','win',10,250,false),('w_correct','w','correct',120,200,false),('w_lands','w','lands',60,200,false),('w_castle','w','castle',2,250,false),
  ('w_friends','w','friends',5,200,true),('w_rwin','w','rankwin',3,250,true),('w_duel','w','duel',5,200,false),('w_days','w','days',5,200,false) $$;
-- weeks start on Saturday (Baghdad day)
create or replace function kc_week_start() returns date language sql stable as $$ select kc_today()-((extract(dow from kc_today())::int+1)%7) $$;
-- today's and this week's three missions (picked at random, at most one that needs friends or ranked)
create or replace function kc_missions_ensure(me uuid) returns void language plpgsql security definer set search_path=public as $$
declare p text; ps date; d record; n int; soc boolean; begin
  foreach p in array array['d','w'] loop
    ps:=case when p='d' then kc_today() else kc_week_start() end;
    if exists(select 1 from missions where uid=me and period=p and pstart=ps) then continue; end if;
    n:=0; soc:=false;
    for d in select * from kc_mission_defs() x where x.period=p order by random() loop
      if d.social and soc then continue; end if;
      insert into missions(uid,period,pstart,slot,code,cat,target,xp) values(me,p,ps,n,d.code,
        case when d.kind='cat' then (array['gen','sci','his','geo','rel','spo','art','tec','math','lang'])[1+floor(random()*10)::int] end,d.target,d.xp)
        on conflict do nothing;
      n:=n+1; soc:=soc or d.social; exit when n=3;
    end loop;
  end loop; end $$;
create or replace function kc_missions() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); ws date; begin
  if me is null or not exists(select 1 from profiles where uid=me) then return jsonb_build_object('error','noprofile'); end if;
  perform kc_missions_ensure(me); ws:=kc_week_start();
  return jsonb_build_object(
    'day',(select jsonb_agg(jsonb_build_object('slot',slot,'code',code,'cat',cat,'target',target,'xp',xp,'progress',progress,'claimed',claimed) order by slot) from missions where uid=me and period='d' and pstart=kc_today()),
    'week',(select jsonb_agg(jsonb_build_object('slot',slot,'code',code,'cat',cat,'target',target,'xp',xp,'progress',progress,'claimed',claimed) order by slot) from missions where uid=me and period='w' and pstart=ws),
    'bonus',jsonb_build_object('arkan',2,'claimed',exists(select 1 from mission_bonus where uid=me and pstart=ws)),
    'day_reset',((kc_today()+1)::timestamp at time zone 'Asia/Baghdad'),'week_reset',((ws+7)::timestamp at time zone 'Asia/Baghdad'),'now',now()); end $$;
-- mission and achievement XP goes to the level only (not the daily cap, not the weekly ranking)
create or replace function kc_give(me uuid, p_xp int, p_arkan int, p_reason text) returns void language plpgsql security definer set search_path=public as $$
declare bal int; begin
  perform set_config('kc.trusted','1',true);
  update profiles set xp=xp+greatest(0,p_xp), arkan=arkan+greatest(0,p_arkan) where uid=me returning arkan into bal;
  if p_xp>0 then insert into xp_log(uid,amount,reason) values(me,p_xp,p_reason); end if;
  if p_arkan>0 then insert into arkan_tx(uid,delta,reason,ref,balance) values(me,p_arkan,p_reason,gen_random_uuid(),bal); end if; end $$;
create or replace function kc_mission_claim(p_period text, p_slot int) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); m missions; begin perform kc_guard_banned();
  select * into m from missions where uid=me and period=p_period and slot=p_slot and pstart=(case when p_period='d' then kc_today() else kc_week_start() end) for update;
  if m.uid is null then return jsonb_build_object('error','notfound'); end if;
  if m.claimed then return jsonb_build_object('error','claimed'); end if;
  if m.progress<m.target then return jsonb_build_object('error','notdone'); end if;
  update missions set claimed=true where uid=me and period=m.period and pstart=m.pstart and slot=m.slot;
  perform kc_give(me,m.xp,0,'mission');
  return jsonb_build_object('ok',true,'xp',m.xp,'total',(select xp from profiles where uid=me)); end $$;
create or replace function kc_mission_bonus() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); ws date:=kc_week_start(); n int; begin perform kc_guard_banned();
  select count(*) into n from missions where uid=me and period='w' and pstart=ws and claimed;
  if n<3 then return jsonb_build_object('error','notdone'); end if;
  insert into mission_bonus(uid,pstart) values(me,ws) on conflict do nothing; get diagnostics n=row_count;
  if n=0 then return jsonb_build_object('error','claimed'); end if;
  perform kc_give(me,0,2,'mission_week');
  return jsonb_build_object('ok',true,'arkan',2,'balance',(select arkan from profiles where uid=me)); end $$;
-- a match ticket: asked when the match starts
create or replace function kc_match_begin(p_mode text, p_room text default null) returns uuid language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); r rooms; id uuid; begin perform kc_guard_banned();
  if me is null or not exists(select 1 from profiles where uid=me) then return null; end if;
  p_mode:=case when p_mode in ('ai','friends','ranked') then p_mode else 'ai' end;
  delete from match_tickets where uid=me and used_at is null and created_at<now()-interval '6 hours';
  if p_mode='ai' then insert into match_tickets(uid,mode) values(me,'ai') returning match_tickets.id into id; return id; end if;
  select * into r from rooms where code=p_room;
  if r.code is null or not exists(select 1 from jsonb_array_elements(r.players) x where x->>'uid'=me::text)
     or (p_mode='ranked')<>(coalesce(r.settings->>'ranked','false')='true') then return null; end if;
  insert into match_tickets(uid,mode,room_code) values(me,p_mode,p_room) on conflict (uid,room_code) where room_code is not null do nothing returning match_tickets.id into id;
  if id is null then select t.id into id from match_tickets t where t.uid=me and t.room_code=p_room and t.used_at is null; end if;
  return id; end $$;
-- called from kc_award_match: checks the ticket and the numbers, then moves missions and stats
create or replace function kc_progress_report(p_ticket uuid, p_mode text, p_won boolean, p_correct int, p_caps int, p_duels int, p_castle boolean, p_cats jsonb, p_streak int)
returns void language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); tk match_tickets; ps player_stats; k text; v jsonb; a int; c int; sumc int:=0; cats jsonb:='{}'; today date:=kc_today(); m missions; dlt int; begin
  if p_ticket is null then return; end if;
  select * into tk from match_tickets where id=p_ticket and uid=me and used_at is null and mode=p_mode for update;
  if tk.id is null or tk.created_at>now()-interval '45 seconds' or tk.created_at<now()-interval '4 hours' then return; end if;
  update match_tickets set used_at=now() where id=tk.id;
  insert into player_stats(uid) values(me) on conflict do nothing;
  select * into ps from player_stats where uid=me for update;
  if p_mode='ai' then
    if ps.ai_day is distinct from today then ps.ai_day:=today; ps.ai_count:=0; end if;
    if ps.ai_count>=15 then update player_stats set ai_day=ps.ai_day, ai_count=ps.ai_count where uid=me; return; end if;
    ps.ai_count:=ps.ai_count+1; end if;
  p_correct:=greatest(0,least(coalesce(p_correct,0),80)); p_caps:=greatest(0,least(coalesce(p_caps,0),60)); p_duels:=greatest(0,least(coalesce(p_duels,0),p_caps));
  -- answers per category: [asked, correct], correct never more than asked, all together never more than the match's correct answers
  if jsonb_typeof(p_cats)='object' then
    for k,v in select * from jsonb_each(p_cats) loop
      if k not in ('gen','sci','his','geo','rel','spo','art','tec','math','lang') or jsonb_typeof(v)<>'array' then continue; end if;
      a:=greatest(0,least(coalesce((v->>0)::int,0),40)); c:=greatest(0,least(coalesce((v->>1)::int,0),a)); sumc:=sumc+c; cats:=cats||jsonb_build_object(k,jsonb_build_array(a,c));
    end loop;
    if sumc>p_correct then cats:='{}'; end if;
  end if;
  select coalesce(jsonb_object_agg(x.key,jsonb_build_array(coalesce((ps.cats->x.key->>0)::int,0)+coalesce((cats->x.key->>0)::int,0),coalesce((ps.cats->x.key->>1)::int,0)+coalesce((cats->x.key->>1)::int,0))),'{}')
    into ps.cats from (select jsonb_object_keys(ps.cats||cats) key) x;
  ps.modes:=ps.modes||jsonb_build_object(p_mode,jsonb_build_array(coalesce((ps.modes->p_mode->>0)::int,0)+1,coalesce((ps.modes->p_mode->>1)::int,0)+(case when p_won then 1 else 0 end)));
  update player_stats set cats=ps.cats, modes=ps.modes, lands=lands+p_caps, duels=duels+p_duels, castles=castles+(case when p_castle then 1 else 0 end),
    best_streak=greatest(best_streak,coalesce(p_streak,0)), ai_day=ps.ai_day, ai_count=ps.ai_count where uid=me;
  perform kc_missions_ensure(me);
  for m in select * from missions where uid=me and not claimed and ((period='d' and pstart=today) or (period='w' and pstart=kc_week_start())) loop
    dlt:=case (select kind from kc_mission_defs() d where d.code=m.code)
      when 'play' then 1 when 'win' then (case when p_won then 1 else 0 end) when 'correct' then p_correct when 'lands' then p_caps when 'duel' then p_duels
      when 'friends' then (case when p_mode='friends' then 1 else 0 end) when 'ranked' then (case when p_mode='ranked' then 1 else 0 end)
      when 'rankwin' then (case when p_mode='ranked' and p_won then 1 else 0 end) when 'castle' then (case when p_castle then 1 else 0 end)
      when 'cat' then coalesce((cats->m.cat->>1)::int,0) when 'days' then (case when m.last_day is distinct from today then 1 else 0 end) else 0 end;
    if dlt>0 then update missions set progress=least(target,progress+dlt), last_day=today where uid=me and period=m.period and pstart=m.pstart and slot=m.slot; end if;
  end loop; end $$;
-- achievements: code → three thresholds (bronze, silver, gold)
create or replace function kc_ach_defs() returns table(code text, t1 int, t2 int, t3 int) language sql immutable as $$ values
  ('victor',10,50,200),('castle',1,10,50),('conqueror',100,500,2000),('scholar',100,300,1000),('duelist',10,50,200),('companion',5,25,100),('persistent',3,7,30),('ranked',1,2,3) $$;
create or replace function kc_ach_values(me uuid) returns jsonb language plpgsql security definer set search_path=public as $$
declare p profiles; ps player_stats; pk int; begin
  select * into p from profiles where uid=me; insert into player_stats(uid) values(me) on conflict do nothing; select * into ps from player_stats where uid=me;
  pk:=greatest(ps.peak_rating,case when coalesce(p.ranked_matches,0)>=10 then coalesce(p.rating,0) else 0 end);
  if pk>ps.peak_rating then update player_stats set peak_rating=pk where uid=me; end if;
  return jsonb_build_object('victor',coalesce(p.wins,0),'castle',ps.castles,'conqueror',ps.lands,
    'scholar',coalesce((select max((v->>1)::int) from jsonb_each(ps.cats) x(k,v)),0),'duelist',ps.duels,'companion',coalesce((ps.modes->'friends'->>0)::int,0),
    'persistent',greatest(ps.best_streak,coalesce(p.streak,0)),'ranked',case when pk>=1900 then 3 when pk>=1300 then 2 when pk>=1000 then 1 else 0 end); end $$;
create or replace function kc_achievements() returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); vals jsonb; begin
  if me is null or not exists(select 1 from profiles where uid=me) then return jsonb_build_object('error','noprofile'); end if;
  vals:=kc_ach_values(me);
  return jsonb_build_object('list',(select jsonb_agg(jsonb_build_object('code',d.code,'value',(vals->>d.code)::int,'tiers',jsonb_build_array(d.t1,d.t2,d.t3),
      'claimed',coalesce((select jsonb_agg(tier order by tier) from achievement_claims c where c.uid=me and c.code=d.code),'[]'::jsonb))) from kc_ach_defs() d),
    'badges',to_jsonb((select badges from profiles where uid=me))); end $$;
create or replace function kc_achievement_claim(p_code text, p_tier int) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); d record; v int; n int; begin perform kc_guard_banned();
  select * into d from kc_ach_defs() x where x.code=p_code; if d.code is null or p_tier not between 1 and 3 then return jsonb_build_object('error','invalid'); end if;
  v:=(kc_ach_values(me)->>p_code)::int;
  if v<(array[d.t1,d.t2,d.t3])[p_tier] then return jsonb_build_object('error','notdone'); end if;
  insert into achievement_claims(uid,code,tier) values(me,p_code,p_tier) on conflict do nothing; get diagnostics n=row_count;
  if n=0 then return jsonb_build_object('error','claimed'); end if;
  perform kc_give(me,(array[100,250,500])[p_tier],(array[0,1,2])[p_tier],'achievement');
  return jsonb_build_object('ok',true,'xp',(array[100,250,500])[p_tier],'arkan',(array[0,1,2])[p_tier]); end $$;
create or replace function kc_set_badges(p_codes text[]) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); c text; out text[]:='{}'; begin
  foreach c in array coalesce(p_codes,'{}') loop
    if array_length(out,1)>=3 then exit; end if;
    if exists(select 1 from achievement_claims where uid=me and code=c) and not c=any(out) then out:=out||c; end if;
  end loop;
  perform set_config('kc.trusted','1',true); update profiles set badges=out where uid=me;
  return jsonb_build_object('ok',true,'badges',to_jsonb(out)); end $$;
create or replace function kc_stats() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce((select jsonb_build_object('cats',cats,'modes',modes) from player_stats where uid=auth.uid()),jsonb_build_object('cats','{}'::jsonb,'modes','{}'::jsonb)) $$;
revoke execute on function kc_missions_ensure(uuid), kc_give(uuid,int,int,text), kc_progress_report(uuid,text,boolean,int,int,int,boolean,jsonb,int), kc_ach_values(uuid) from public;
grant execute on function kc_missions(), kc_mission_claim(text,int), kc_mission_bonus(), kc_match_begin(text,text), kc_achievements(), kc_achievement_claim(text,int),
  kc_set_badges(text[]), kc_stats() to authenticated;
-- ================= admin (phase 1): admins, player penalties (warn / mute / ban / rename), admin log, reports review =================
-- Who is an admin lives only here and is set from the Supabase dashboard or the "Grant admin" workflow; no player request can change it.
create table if not exists admins(uid uuid primary key references profiles(uid) on delete cascade, role text not null default 'owner', added_at timestamptz not null default now());
alter table admins enable row level security;   -- no policies: read only through kc_is_admin()
create table if not exists player_penalties(id bigserial primary key, uid uuid not null references profiles(uid) on delete cascade,
  kind text not null check (kind in ('warn','mute','ban','rename')), until timestamptz, reason text not null default '', by_uid uuid,
  created_at timestamptz not null default now(), seen_at timestamptz, lifted_at timestamptz, lifted_by uuid);
create index if not exists player_penalties_uid on player_penalties(uid, created_at desc);
alter table player_penalties enable row level security;   -- no policies: players see their own through kc_my_penalties()
-- the admin log: written only by the admin functions; never updated or deleted (not even by them)
create table if not exists admin_log(id bigserial primary key, admin uuid not null, action text not null, target uuid, target_text text, reason text, data jsonb,
  created_at timestamptz not null default now());
alter table admin_log enable row level security;
create or replace function kc_admin_log_lock() returns trigger language plpgsql as $$ begin raise exception 'admin log is append-only'; end $$;
drop trigger if exists kc_admin_log_lock_t on admin_log; create trigger kc_admin_log_lock_t before update or delete on admin_log for each row execute function kc_admin_log_lock();
alter table player_reports add column if not exists resolved_at timestamptz;
alter table player_reports add column if not exists resolved_by uuid;
alter table player_reports add column if not exists resolution text;

create or replace function kc_is_admin() returns boolean language sql stable security definer set search_path=public as $$
  select exists(select 1 from admins where uid=auth.uid()) $$;
-- active ban: 'infinity' for a permanent one, null when not banned
create or replace function kc_ban_until(u uuid) returns timestamptz language sql stable security definer set search_path=public as $$
  select max(coalesce(until,'infinity'::timestamptz)) from player_penalties where uid=u and kind='ban' and lifted_at is null and (until is null or until>now()) $$;
create or replace function kc_mute_until(u uuid) returns timestamptz language sql stable security definer set search_path=public as $$
  select max(until) from player_penalties where uid=u and kind='mute' and lifted_at is null and until>now() $$;
create or replace function kc_guard_banned() returns void language plpgsql stable security definer set search_path=public as $$ begin
  if auth.uid() is not null and kc_ban_until(auth.uid()) is not null then raise exception 'banned' using errcode='P0001'; end if; end $$;

-- chat: banned or muted players cannot write
create or replace function kc_msg_guard() returns trigger language plpgsql security definer set search_path=public as $$ declare p profiles; begin
  if kc_ban_until(new.uid) is not null then raise exception 'banned' using errcode='P0001'; end if;
  if kc_mute_until(new.uid) is not null then raise exception 'muted' using errcode='P0001'; end if;
  if (select count(*) from messages where uid=new.uid and created_at>now()-interval '10 seconds')>=5 then
    raise exception 'rate' using errcode='P0001', hint='5 messages per 10 seconds'; end if;
  select * into p from profiles where uid=new.uid; new.name:=p.name; new.av:=p.av; new.created_at:=now();
  if new.type not in ('text','room','sys') then new.type:='text'; end if;
  new.text:=left(new.text,300);
  if new.type='text' then new.text:=kc_clean(new.text); end if;
  return new; end $$;
-- banned players cannot open rooms either (the other entry points check kc_guard_banned())
drop policy if exists r_ins on rooms; create policy r_ins on rooms for insert to authenticated with check (host=auth.uid()
  and kc_ban_until(auth.uid()) is null and (tribe_id=my_tribe() or (tribe_id is null and coalesce(settings->>'ranked','false')<>'true')));

-- ---------- the player's side: active ban / mute and notices not seen yet ----------
create or replace function kc_my_penalties() returns jsonb language sql stable security definer set search_path=public as $$
  select jsonb_build_object(
    'ban',(select jsonb_build_object('id',id,'until',until,'reason',reason) from player_penalties where uid=auth.uid() and kind='ban' and lifted_at is null and (until is null or until>now())
           order by until desc nulls first limit 1),
    'mute',(select jsonb_build_object('id',id,'until',until,'reason',reason) from player_penalties where uid=auth.uid() and kind='mute' and lifted_at is null and until>now()
           order by until desc limit 1),
    'notices',coalesce((select jsonb_agg(jsonb_build_object('id',id,'kind',kind,'until',until,'reason',reason,'at',created_at) order by created_at)
           from player_penalties where uid=auth.uid() and seen_at is null and lifted_at is null and kind in ('warn','rename','mute') and (kind<>'mute' or until>now())),'[]'::jsonb)) $$;
create or replace function kc_penalty_seen(p_id bigint) returns jsonb language sql security definer set search_path=public as $$
  update player_penalties set seen_at=now() where id=p_id and uid=auth.uid() and seen_at is null returning jsonb_build_object('ok',true) $$;

-- ---------- admin functions (each one checks the caller) ----------
create or replace function kc_admin_check() returns uuid language plpgsql stable security definer set search_path=public as $$ begin
  if not kc_is_admin() then raise exception 'forbidden' using errcode='P0001'; end if; return auth.uid(); end $$;
create or replace function kc_admin_me() returns jsonb language plpgsql stable security definer set search_path=public as $$ declare p profiles; begin
  if not kc_is_admin() then return jsonb_build_object('admin',false); end if;
  select * into p from profiles where uid=auth.uid();
  return jsonb_build_object('admin',true,'role',(select role from admins where uid=auth.uid()),'name',p.name,'username',p.username,
    'open_reports',(select count(distinct target) from player_reports where status='open'),
    'active_penalties',(select count(*) from player_penalties where lifted_at is null and kind in ('ban','mute') and (until is null or until>now()))); end $$;
create or replace function kc_admin_pen_json(u uuid) returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',x.id,'kind',x.kind,'until',x.until,'reason',x.reason,'at',x.created_at,'lifted',x.lifted_at,
    'active',x.lifted_at is null and (x.kind in ('ban','mute') and (x.until is null or x.until>now())),'by',(select name from profiles where uid=x.by_uid)) order by x.created_at desc),'[]'::jsonb)
  from player_penalties x where x.uid=u $$;
-- reports grouped by the reported player: open ones, or the handled ones
create or replace function kc_admin_reports(p_status text default 'open') returns jsonb language plpgsql stable security definer set search_path=public as $$ begin
  perform kc_admin_check();
  return coalesce((select jsonb_agg(g order by g->>'last' desc) from (
    select jsonb_build_object('target',r.target,'username',p.username,'name',p.name,'tribe',(select name from tribes where id=p.tribe_id),
      'reports',count(*),'reporters',count(distinct r.reporter),'reasons',jsonb_agg(distinct r.reason),'last',max(r.created_at),
      'resolution',(array_agg(r.resolution order by r.resolved_at desc nulls last))[1],
      'ban',kc_ban_until(r.target),'mute',kc_mute_until(r.target)) g
    from player_reports r left join profiles p on p.uid=r.target
    where case when p_status='done' then r.status<>'open' when p_status='all' then true else r.status='open' end
    group by r.target,p.username,p.name,p.tribe_id order by max(r.created_at) desc limit 150) s),'[]'::jsonb); end $$;
create or replace function kc_admin_report_detail(p_target uuid) returns jsonb language plpgsql stable security definer set search_path=public as $$ declare p profiles; begin
  perform kc_admin_check(); select * into p from profiles where uid=p_target;
  if p.uid is null then return jsonb_build_object('error','notfound'); end if;
  return jsonb_build_object('profile',jsonb_build_object('uid',p.uid,'username',p.username,'name',p.name,'xp',p.xp,'tribe',(select name from tribes where id=p.tribe_id),
      'matches',p.matches,'wins',p.wins,'rating',p.rating,'seen',p.seen,'admin',exists(select 1 from admins where uid=p.uid)),
    'reports',coalesce((select jsonb_agg(jsonb_build_object('id',r.id,'reason',r.reason,'note',r.note,'context',r.context,'evidence',r.evidence,'status',r.status,'at',r.created_at,
       'resolution',r.resolution,'reporter',q.name,'reporter_user',q.username) order by r.created_at desc)
       from player_reports r left join profiles q on q.uid=r.reporter where r.target=p_target),'[]'::jsonb),
    'penalties',kc_admin_pen_json(p_target),'ban',kc_ban_until(p_target),'mute',kc_mute_until(p_target)); end $$;
-- act on a reported player: dismiss | warn | mute (24 h) | ban7 | ban (permanent) | rename; closes the given open reports and writes the log
create or replace function kc_admin_act(p_target uuid, p_action text, p_reason text default '', p_report_ids bigint[] default null) returns jsonb
language plpgsql security definer set search_path=public as $$ declare me uuid:=kc_admin_check(); p profiles; pid bigint; rs text:=left(trim(coalesce(p_reason,'')),200); nn text; begin
  if p_action not in ('dismiss','warn','mute','ban7','ban','rename') then return jsonb_build_object('ok',false,'error','invalid'); end if;
  select * into p from profiles where uid=p_target; if p.uid is null then return jsonb_build_object('ok',false,'error','notfound'); end if;
  if p_target=me or exists(select 1 from admins where uid=p_target) then return jsonb_build_object('ok',false,'error','admin'); end if;
  if p_action<>'dismiss' and rs='' then return jsonb_build_object('ok',false,'error','reason'); end if;
  if p_action='warn' then insert into player_penalties(uid,kind,reason,by_uid) values(p_target,'warn',rs,me) returning id into pid;
  elsif p_action='mute' then insert into player_penalties(uid,kind,until,reason,by_uid) values(p_target,'mute',now()+interval '24 hours',rs,me) returning id into pid;
  elsif p_action='ban7' then insert into player_penalties(uid,kind,until,reason,by_uid) values(p_target,'ban',now()+interval '7 days',rs,me) returning id into pid;
  elsif p_action='ban' then insert into player_penalties(uid,kind,until,reason,by_uid) values(p_target,'ban',null,rs,me) returning id into pid;
  elsif p_action='rename' then nn:='لاعب '||lpad((floor(random()*9000)+1000)::int::text,4,'0');
    perform set_config('kc.trusted','1',true); update profiles set name=nn where uid=p_target;
    update messages set name=nn where uid=p_target and created_at>now()-interval '7 days';
    insert into player_penalties(uid,kind,reason,by_uid) values(p_target,'rename',rs,me) returning id into pid; end if;
  if p_action in ('ban7','ban') then delete from ranked_queue where uid=p_target; end if;
  update player_reports set status=case when p_action='dismiss' then 'dismissed' else 'actioned' end, resolved_at=now(), resolved_by=me, resolution=p_action
    where target=p_target and status='open' and (p_report_ids is null or id=any(p_report_ids));
  insert into admin_log(admin,action,target,target_text,reason,data) values(me,p_action,p_target,p.username,rs,
    jsonb_build_object('penalty',pid,'reports',p_report_ids,'old_name',case when p_action='rename' then p.name end,'new_name',nn));
  return jsonb_build_object('ok',true,'penalty',pid,'name',nn); end $$;
create or replace function kc_admin_lift(p_id bigint, p_reason text default '') returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=kc_admin_check(); x player_penalties; begin
  update player_penalties set lifted_at=now(), lifted_by=me where id=p_id and lifted_at is null returning * into x;
  if x.id is null then return jsonb_build_object('ok',false,'error','notfound'); end if;
  insert into admin_log(admin,action,target,target_text,reason,data) values(me,'lift',x.uid,(select username from profiles where uid=x.uid),left(trim(coalesce(p_reason,'')),200),
    jsonb_build_object('penalty',x.id,'kind',x.kind,'until',x.until));
  return jsonb_build_object('ok',true); end $$;
create or replace function kc_admin_penalties() returns jsonb language plpgsql stable security definer set search_path=public as $$ begin
  perform kc_admin_check();
  return coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'uid',x.uid,'username',p.username,'name',p.name,'kind',x.kind,'until',x.until,'reason',x.reason,'at',x.created_at,
     'by',(select name from profiles where uid=x.by_uid)) order by x.created_at desc)
    from player_penalties x left join profiles p on p.uid=x.uid where x.lifted_at is null and x.kind in ('ban','mute') and (x.until is null or x.until>now())),'[]'::jsonb); end $$;
create or replace function kc_admin_log(p_limit int default 200) returns jsonb language plpgsql stable security definer set search_path=public as $$ begin
  perform kc_admin_check();
  return coalesce((select jsonb_agg(jsonb_build_object('id',l.id,'at',l.created_at,'admin',p.name,'action',l.action,'target',l.target_text,'reason',l.reason,'data',l.data) order by l.id desc)
    from (select * from admin_log order by id desc limit least(greatest(coalesce(p_limit,200),1),500)) l left join profiles p on p.uid=l.admin),'[]'::jsonb); end $$;
revoke execute on function kc_admin_pen_json(uuid) from public, anon, authenticated;
grant execute on function kc_is_admin(), kc_my_penalties(), kc_penalty_seen(bigint), kc_admin_me(), kc_admin_reports(text), kc_admin_report_detail(uuid),
  kc_admin_act(uuid,text,text,bigint[]), kc_admin_lift(bigint,text), kc_admin_penalties(), kc_admin_log(int) to authenticated;
-- ================= admin (phase 2): overview numbers and the player page =================
-- one row per finished match from now on (who, mode, result, answers, length): for the player page and the match-length figure
create table if not exists match_log(id bigserial primary key, uid uuid not null references profiles(uid) on delete cascade, mode text not null, won boolean, correct int,
  tiles int, place int, players int, xp int, secs int, created_at timestamptz not null default now());
create index if not exists match_log_uid on match_log(uid, created_at desc);
create index if not exists match_log_at on match_log(created_at);
alter table match_log enable row level security;   -- no policies: read only through the admin functions
create index if not exists xp_log_at on xp_log(created_at);
create or replace function kc_match_log_add(me uuid, p_mode text, p_won boolean, p_correct int, p_tiles int, p_place int, p_players int, p_xp int, p_ticket uuid)
returns void language plpgsql security definer set search_path=public as $$ declare s int; begin
  select extract(epoch from now()-created_at)::int into s from match_tickets where id=p_ticket and uid=me and created_at>now()-interval '4 hours';
  insert into match_log(uid,mode,won,correct,tiles,place,players,xp,secs) values(me,left(p_mode,10),p_won,least(greatest(coalesce(p_correct,0),0),200),
    least(greatest(coalesce(p_tiles,0),0),200),p_place,p_players,p_xp,s); end $$;
revoke execute on function kc_match_log_add(uuid,text,boolean,int,int,int,int,int,uuid) from public, anon, authenticated;

-- the overview: KPIs for the chosen range (1, 7 or 30 days) and the one before it, daily players, modes, peak hours (Baghdad), missions, categories
create or replace function kc_admin_overview(p_days int default 7) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare d int:=case when p_days in (1,7,30) then p_days else 7 end; t0 timestamptz; t1 timestamptz; p0 timestamptz; nd int; begin
  perform kc_admin_check();
  t1:=now(); t0:=(kc_today()-(d-1))::timestamp at time zone 'Asia/Baghdad'; p0:=t0-(t1-t0); nd:=greatest(d,14);
  return jsonb_build_object('days',d,
   'online',(select count(*) from profiles where seen>now()-interval '2 minutes'),
   'active_today',(select count(*) from profiles where seen>=kc_today()::timestamp at time zone 'Asia/Baghdad'),
   'players',(select count(distinct uid) from xp_log where reason in ('ai','friends','ranked') and created_at>=t0),
   'players_prev',(select count(distinct uid) from xp_log where reason in ('ai','friends','ranked') and created_at>=p0 and created_at<t0),
   'new',(select count(*) from profiles p join auth.users u on u.id=p.uid where u.created_at>=t0),
   'new_prev',(select count(*) from profiles p join auth.users u on u.id=p.uid where u.created_at>=p0 and u.created_at<t0),
   'matches',(select count(*) from xp_log where reason in ('ai','friends','ranked') and created_at>=t0),
   'matches_prev',(select count(*) from xp_log where reason in ('ai','friends','ranked') and created_at>=p0 and created_at<t0),
   -- of the players who joined 7–14 days ago, how many played in the last 7 days
   'd7',(select case when count(*)=0 then null else round(100.0*count(*) filter (where exists(select 1 from xp_log x where x.uid=p.uid and x.reason in ('ai','friends','ranked') and x.created_at>now()-interval '7 days'))/count(*)) end
          from profiles p join auth.users u on u.id=p.uid where u.created_at between now()-interval '14 days' and now()-interval '7 days'),
   'open_reports',(select count(distinct target) from player_reports where status='open'),
   'daily',(select jsonb_agg(jsonb_build_object('day',dd,'players',(select count(distinct uid) from xp_log where reason in ('ai','friends','ranked') and (created_at at time zone 'Asia/Baghdad')::date=dd),
        'new',(select count(*) from profiles p join auth.users u on u.id=p.uid where (u.created_at at time zone 'Asia/Baghdad')::date=dd)) order by dd)
      from generate_series(kc_today()-(nd-1),kc_today(),interval '1 day') g(x), lateral (select x::date dd) z),
   'modes',(select coalesce(jsonb_object_agg(reason,n),'{}'::jsonb) from (select reason,count(*) n from xp_log where reason in ('ai','friends','ranked') and created_at>=t0 group by reason) m),
   'avg_secs',(select round(avg(secs)) from match_log where created_at>=t0 and secs between 30 and 14400),
   'tutorial',(select case when count(*)=0 then null else round(100.0*count(*) filter (where exists(select 1 from xp_log x where x.uid=p.uid and x.reason='tutorial'))/count(*)) end
          from profiles p join auth.users u on u.id=p.uid where u.created_at>=t0),
   'hours',(select jsonb_agg(coalesce(n,0) order by h) from generate_series(0,23) h left join
      (select extract(hour from created_at at time zone 'Asia/Baghdad')::int hh,count(*) n from xp_log where reason in ('ai','friends','ranked') and created_at>=t0 group by 1) c on c.hh=h),
   'missions',(select jsonb_build_object(
      'daily',(select case when count(*)=0 then null else round(100.0*count(*) filter (where progress>=target)/count(*)) end from missions where period='d' and pstart>=kc_today()-(d-1)),
      'weekly',(select case when count(*)=0 then null else round(100.0*count(*) filter (where progress>=target)/count(*)) end from missions where period='w' and pstart>=kc_week_start()-(case when d=30 then 28 else 0 end)),
      'hardest',(select jsonb_build_object('code',code,'pct',round(100.0*count(*) filter (where progress>=target)/count(*))) from missions where pstart>=kc_today()-(greatest(d,7)-1)
         group by code having count(*)>=5 order by count(*) filter (where progress>=target)::numeric/count(*) asc, code limit 1))),
   'cats',(select coalesce(jsonb_agg(jsonb_build_object('cat',k,'answered',a,'correct',c) order by c::numeric/nullif(a,0)),'[]'::jsonb) from
      (select k,sum((v->>0)::int) a,sum((v->>1)::int) c from player_stats, jsonb_each(cats) e(k,v) group by k having sum((v->>0)::int)>0) s)); end $$;

-- the player page: search, then everything about one player
create or replace function kc_admin_players(p_q text) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare q text:=lower(trim(coalesce(p_q,''))); begin
  perform kc_admin_check(); if length(q)<1 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('uid',uid,'username',username,'name',name,'level',kc_level(xp),'seen',seen,'online',seen>now()-interval '40 seconds',
     'ban',kc_ban_until(uid),'admin',exists(select 1 from admins a where a.uid=p.uid)) order by (lower(username)=q) desc, lower(username) like q||'%' desc, seen desc nulls last)
    from (select * from profiles where lower(username) like '%'||replace(replace(q,'%',''),'_','\_')||'%' or lower(name) like '%'||replace(q,'%','')||'%' order by seen desc nulls last limit 30) p),'[]'::jsonb); end $$;
create or replace function kc_admin_player(p_uid uuid) returns jsonb language plpgsql stable security definer set search_path=public as $$ declare p profiles; s player_stats; begin
  perform kc_admin_check(); select * into p from profiles where uid=p_uid; if p.uid is null then return jsonb_build_object('error','notfound'); end if;
  select * into s from player_stats where uid=p_uid;
  return jsonb_build_object('profile',jsonb_build_object('uid',p.uid,'username',p.username,'name',p.name,'av',p.av,'xp',p.xp,'level',kc_level(p.xp),'rating',p.rating,'tier',kc_tier(coalesce(p.rating,1000)),
      'ranked',p.ranked_matches,'matches',p.matches,'wins',p.wins,'arkan',p.arkan,'badges',coalesce(array_length(p.badges,1),0),'streak',p.streak,'country',p.country,
      'tribe',(select name from tribes where id=p.tribe_id),'seen',p.seen,'online',p.seen>now()-interval '40 seconds',
      'joined',(select created_at from auth.users where id=p.uid),'admin',exists(select 1 from admins where uid=p.uid)),
    'reports_against',(select count(*) from player_reports where target=p_uid),'reports_open',(select count(*) from player_reports where target=p_uid and status='open'),
    'reports_by',(select count(*) from player_reports where reporter=p_uid),
    'signals',jsonb_build_object(
      'reports_30d',(select count(distinct reporter) from player_reports where target=p_uid and created_at>now()-interval '30 days'),
      'matches_24h',(select count(*) from xp_log where uid=p_uid and reason in ('ai','friends','ranked') and created_at>now()-interval '24 hours'),
      'rating_24h',(select coalesce(sum(delta),0) from rating_history where uid=p_uid and created_at>now()-interval '24 hours'),
      'ai_today',case when s.ai_day=kc_today() then s.ai_count else 0 end,
      'fast_matches_7d',(select count(*) from match_log where uid=p_uid and created_at>now()-interval '7 days' and secs<60 and won)),
    'matches_list',coalesce((select jsonb_agg(jsonb_build_object('mode',mode,'won',won,'correct',correct,'tiles',tiles,'place',place,'players',players,'xp',xp,'secs',secs,'at',created_at) order by id desc)
       from (select * from match_log where uid=p_uid order by id desc limit 10) m),'[]'::jsonb),
    'arkan_tx',coalesce((select jsonb_agg(jsonb_build_object('delta',delta,'reason',reason,'tool',tool,'balance',balance,'at',created_at) order by id desc)
       from (select * from arkan_tx where uid=p_uid order by id desc limit 8) a),'[]'::jsonb),
    'penalties',kc_admin_pen_json(p_uid),'ban',kc_ban_until(p_uid),'mute',kc_mute_until(p_uid)); end $$;
-- give or take ARKAN (−100…100, never below zero), with a reason; logged
create or replace function kc_admin_arkan(p_target uuid, p_delta int, p_reason text) returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=kc_admin_check(); p profiles; rs text:=left(trim(coalesce(p_reason,'')),200); bal int; begin
  if p_delta is null or p_delta=0 or p_delta not between -100 and 100 then return jsonb_build_object('ok',false,'error','invalid'); end if;
  if rs='' then return jsonb_build_object('ok',false,'error','reason'); end if;
  select * into p from profiles where uid=p_target for update; if p.uid is null then return jsonb_build_object('ok',false,'error','notfound'); end if;
  if coalesce(p.arkan,0)+p_delta<0 then return jsonb_build_object('ok',false,'error','negative','balance',coalesce(p.arkan,0)); end if;
  perform set_config('kc.trusted','1',true);
  update profiles set arkan=coalesce(arkan,0)+p_delta where uid=p_target returning arkan into bal;
  insert into arkan_tx(uid,delta,reason,ref,balance) values(p_target,p_delta,'admin',gen_random_uuid(),bal);
  insert into admin_log(admin,action,target,target_text,reason,data) values(me,'arkan',p_target,p.username,rs,jsonb_build_object('delta',p_delta,'balance',bal));
  return jsonb_build_object('ok',true,'balance',bal); end $$;
grant execute on function kc_admin_overview(int), kc_admin_players(text), kc_admin_player(uuid), kc_admin_arkan(uuid,int,text) to authenticated;
-- ================= admin (phase 3): questions (live fixes + answer stats), economy, chat words, tribes =================
-- ---------- questions ----------
alter table question_reports add column if not exists opts text[];
drop function if exists kc_report_question(text,text,int,text,text,text);
create or replace function kc_report_question(p_q text, p_cat text, p_diff int, p_answer text, p_reason text, p_note text, p_opts text[] default null) returns jsonb
language plpgsql security definer set search_path=public as $$
declare me uuid:=auth.uid(); q text:=left(trim(coalesce(p_q,'')),300);
begin perform kc_guard_banned();
  if me is null then raise exception 'not_authenticated'; end if;
  if q='' or p_reason is null or p_reason not in ('wrong','unclear','typo','other') then return jsonb_build_object('ok',false,'error','invalid'); end if;
  if (select count(*) from question_reports where uid=me and created_at>now()-interval '1 day')>=20 then return jsonb_build_object('ok',false,'error','limit'); end if;
  insert into question_reports(qtext,cat,diff,answer,reason,note,uid,opts) values(q,left(p_cat,16),p_diff,left(p_answer,200),p_reason,nullif(left(trim(coalesce(p_note,'')),200),''),me,
    (select array_agg(left(o,200)) from unnest(p_opts[1:4]) o))
    on conflict do nothing;
  if not found then return jsonb_build_object('ok',false,'error','already'); end if;
  return jsonb_build_object('ok',true);
end $$;
-- a fix replaces a question for every player at once (text, right answer, and the wrong answers if given) or removes it
create table if not exists question_fixes(qh text primary key, qtext text not null, new_q text, answer text, wrongs text[], deleted boolean not null default false,
  by_uid uuid, at timestamptz not null default now());
alter table question_fixes enable row level security;   -- read through kc_question_fixes()
create or replace function kc_question_fixes() returns jsonb language sql stable security definer set search_path=public as $$
  select coalesce(jsonb_agg(jsonb_build_object('q',qtext,'nq',new_q,'a',answer,'w',wrongs,'del',deleted)),'[]'::jsonb) from question_fixes $$;
-- fixed questions are no longer hidden by their old reports
create or replace function kc_hidden_questions() returns text[] language sql stable security definer set search_path=public as $$
  select coalesce(array_agg(qtext),'{}') from (select min(qtext) qtext from question_reports r where status<>'rejected' and not exists(select 1 from question_fixes f where f.qh=md5(r.qtext))
    group by md5(qtext) having count(distinct uid)>=3) x $$;
-- how often each question is answered and answered right (from counted matches only)
create table if not exists question_stats(qh text primary key, qtext text not null, cat text, asked int not null default 0, correct int not null default 0, at timestamptz not null default now());
alter table question_stats enable row level security;
create or replace function kc_qstats_add(me uuid, p_ticket uuid, p_qs jsonb) returns void language plpgsql security definer set search_path=public as $$ begin
  if p_ticket is null or p_qs is null or jsonb_typeof(p_qs)<>'array' then return; end if;
  -- only a match the server has just counted (its ticket was used by this report)
  if not exists(select 1 from match_tickets where id=p_ticket and uid=me and used_at>now()-interval '1 minute') then return; end if;
  insert into question_stats as s(qh,qtext,cat,asked,correct)
    select md5(q),q,c,1,k from (select distinct on (md5(left(e->>0,300))) left(e->>0,300) q,left(e->>2,16) c,case when (e->>1) in ('1','true') then 1 else 0 end k
      from jsonb_array_elements(p_qs) with ordinality a(e,i) where i<=60 and jsonb_typeof(e)='array' and coalesce(trim(e->>0),'')<>'' order by md5(left(e->>0,300))) z
    on conflict (qh) do update set asked=s.asked+1, correct=s.correct+excluded.correct, at=now(); end $$;
revoke execute on function kc_qstats_add(uuid,uuid,jsonb) from public, anon, authenticated;
-- admin: reported questions grouped, the hardest ones, the fixes
create or replace function kc_admin_questions(p_view text default 'open') returns jsonb language plpgsql stable security definer set search_path=public as $$ begin
  perform kc_admin_check();
  if p_view='hard' then
    return coalesce((select jsonb_agg(jsonb_build_object('qh',qh,'q',qtext,'cat',cat,'asked',asked,'correct',correct,'fixed',exists(select 1 from question_fixes f where f.qh=s.qh)) order by correct::numeric/asked, asked desc)
      from (select * from question_stats where asked>=10 order by correct::numeric/asked limit 60) s),'[]'::jsonb);
  elsif p_view='fixes' then
    return coalesce((select jsonb_agg(jsonb_build_object('qh',f.qh,'q',f.qtext,'nq',f.new_q,'a',f.answer,'w',f.wrongs,'del',f.deleted,'at',f.at,'by',(select name from profiles where uid=f.by_uid)) order by f.at desc) from question_fixes f),'[]'::jsonb);
  end if;
  return coalesce((select jsonb_agg(g order by (g->>'players')::int desc, g->>'last' desc) from (
    select jsonb_build_object('qh',md5(r.qtext),'q',min(r.qtext),'cat',min(r.cat),'diff',min(r.diff),'answer',(array_agg(r.answer order by r.created_at desc))[1],
      'opts',(array_agg(to_jsonb(r.opts) order by r.opts is null, r.created_at desc))[1],
      'players',count(distinct r.uid),'reasons',jsonb_agg(distinct r.reason),'notes',coalesce(jsonb_agg(jsonb_build_object('n',r.note,'at',r.created_at)) filter (where r.note is not null),'[]'::jsonb),
      'last',max(r.created_at),'hidden',count(distinct r.uid)>=3,'ids',jsonb_agg(r.id),
      'asked',(select asked from question_stats s where s.qh=md5(min(r.qtext))),'right',(select correct from question_stats s where s.qh=md5(min(r.qtext)))) g
    from question_reports r where r.status='open' group by md5(r.qtext) limit 200) z),'[]'::jsonb); end $$;
-- fix | keep | delete a reported (or any) question; unfix removes a fix
create or replace function kc_admin_qfix(p_q text, p_action text, p_new_q text default null, p_answer text default null, p_wrongs text[] default null) returns jsonb
language plpgsql security definer set search_path=public as $$ declare me uuid:=kc_admin_check(); q text:=left(trim(coalesce(p_q,'')),300); h text; nq text; a text; w text[]; begin
  if q='' or p_action not in ('fix','keep','delete','unfix') then return jsonb_build_object('ok',false,'error','invalid'); end if; h:=md5(q);
  if p_action='fix' then
    nq:=nullif(left(trim(coalesce(p_new_q,'')),300),''); a:=nullif(left(trim(coalesce(p_answer,'')),200),'');
    select array_agg(x) into w from (select left(trim(x),200) x from unnest(coalesce(p_wrongs,'{}')) x where trim(x)<>'') z;
    if a is null then return jsonb_build_object('ok',false,'error','answer'); end if;
    if w is not null and (array_length(w,1)<>3 or a=any(w) or (select count(distinct x) from unnest(w) x)<>3) then return jsonb_build_object('ok',false,'error','wrongs'); end if;
    insert into question_fixes(qh,qtext,new_q,answer,wrongs,deleted,by_uid) values(h,q,case when nq=q then null else nq end,a,w,false,me)
      on conflict (qh) do update set new_q=excluded.new_q, answer=excluded.answer, wrongs=excluded.wrongs, deleted=false, by_uid=me, at=now();
    update question_reports set status='accepted' where md5(qtext)=h and status='open';
  elsif p_action='delete' then
    insert into question_fixes(qh,qtext,deleted,by_uid) values(h,q,true,me) on conflict (qh) do update set deleted=true, by_uid=me, at=now();
    update question_reports set status='accepted' where md5(qtext)=h and status='open';
  elsif p_action='keep' then update question_reports set status='rejected' where md5(qtext)=h and status='open';
  else delete from question_fixes where qh=h; end if;
  insert into admin_log(admin,action,target_text,reason,data) values(me,'q'||p_action,left(q,120),null,
    jsonb_build_object('new_q',nq,'answer',a,'wrongs',w));
  return jsonb_build_object('ok',true); end $$;

-- ---------- economy ----------
create or replace function kc_admin_economy(p_days int default 7) returns jsonb language plpgsql stable security definer set search_path=public as $$
declare d int:=case when p_days in (1,7,30) then p_days else 7 end; t0 timestamptz; begin
  perform kc_admin_check(); t0:=(kc_today()-(d-1))::timestamp at time zone 'Asia/Baghdad';
  return jsonb_build_object('days',d,
    'given',(select coalesce(sum(delta),0) from arkan_tx where delta>0 and created_at>=t0),
    'spent',(select coalesce(-sum(delta),0) from arkan_tx where delta<0 and reason<>'admin' and created_at>=t0),
    'taken',(select coalesce(-sum(delta),0) from arkan_tx where delta<0 and reason='admin' and created_at>=t0),
    'avg_balance',(select round(avg(coalesce(arkan,0)),1) from profiles where seen>now()-interval '30 days'),
    'total_balance',(select coalesce(sum(arkan),0) from profiles),
    'xp_given',(select coalesce(sum(amount),0) from xp_log where amount>0 and created_at>=t0),
    'sources',(select coalesce(jsonb_agg(jsonb_build_object('k',reason,'n',n) order by n desc),'[]'::jsonb) from (select reason,sum(delta) n from arkan_tx where delta>0 and created_at>=t0 group by reason) s),
    'spends',(select coalesce(jsonb_agg(jsonb_build_object('k',k,'n',n) order by n desc),'[]'::jsonb) from (select coalesce(tool,reason) k,-sum(delta) n from arkan_tx where delta<0 and reason<>'admin' and created_at>=t0 group by 1) s),
    'top',(select coalesce(jsonb_agg(jsonb_build_object('uid',uid,'username',username,'name',name,'arkan',arkan) order by arkan desc),'[]'::jsonb) from (select uid,username,name,arkan from profiles where coalesce(arkan,0)>0 order by arkan desc limit 5) t)); end $$;

-- ---------- chat words (the list in the code stays; the admin adds words or switches built-in ones off, and deploys keep that) ----------
create or replace function kc_admin_words() returns jsonb language plpgsql stable security definer set search_path=public as $$ begin
  perform kc_admin_check();
  return jsonb_build_object('words',coalesce((select jsonb_agg(jsonb_build_object('w',w,'mode',mode,'admin',by_admin) order by by_admin desc, w) from chat_words),'[]'::jsonb),
    'off',coalesce((select jsonb_agg(w order by w) from chat_words_off),'[]'::jsonb)); end $$;
create or replace function kc_admin_word(p_w text, p_action text, p_mode text default 'a') returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=kc_admin_check(); ww text:=lower(trim(coalesce(p_w,''))); was_admin boolean; begin
  if ww='' or length(ww)>30 or ww ~ '\s' or p_action not in ('add','remove','restore') then return jsonb_build_object('ok',false,'error','invalid'); end if;
  if p_action='add' then
    if p_mode not in ('x','a','c') then return jsonb_build_object('ok',false,'error','invalid'); end if;
    delete from chat_words_off o where o.w=ww;
    insert into chat_words as c(w,mode,by_admin) values(ww,p_mode,true) on conflict (w) do update set mode=excluded.mode, by_admin=true;
  elsif p_action='remove' then
    delete from chat_words c where c.w=ww returning c.by_admin into was_admin;
    if was_admin is null then return jsonb_build_object('ok',false,'error','notfound'); end if;
    if not was_admin then insert into chat_words_off(w) values(ww) on conflict do nothing; end if;
  else delete from chat_words_off o where o.w=ww;   -- a switched-off built-in word comes back with the next deploy
  end if;
  insert into admin_log(admin,action,target_text,data) values(me,'word_'||p_action,ww,jsonb_build_object('mode',p_mode));
  return jsonb_build_object('ok',true); end $$;
create or replace function kc_admin_word_test(p_text text) returns jsonb language plpgsql stable security definer set search_path=public as $$ begin
  perform kc_admin_check(); return jsonb_build_object('clean',kc_clean(left(coalesce(p_text,''),300)),'name_bad',kc_name_bad(left(coalesce(p_text,''),60))); end $$;

-- ---------- tribes ----------
create or replace function kc_admin_tribes(p_q text default '') returns jsonb language plpgsql stable security definer set search_path=public as $$
declare q text:=lower(trim(coalesce(p_q,''))); begin
  perform kc_admin_check();
  return coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'code',t.code,'name',t.name,'descr',t.descr,'privacy',t.privacy,'members',(select count(*) from profiles p where p.tribe_id=t.id),
      'leader',(select name from profiles p where p.uid=t.leader),'leader_user',(select username from profiles p where p.uid=t.leader),'matches',t.matches,'wins',t.wins,'created',t.created_at,
      'bad',kc_name_bad(t.name) or kc_bad(coalesce(t.descr,'')),'last_msg',(select max(created_at) from messages m where m.tribe_id=t.id),
      'reports',(select count(distinct r.reporter) from player_reports r join profiles p on p.uid=r.target where p.tribe_id=t.id and r.status='open'))
     order by kc_name_bad(t.name) or kc_bad(coalesce(t.descr,'')) desc, t.created_at desc)
    from (select * from tribes where q='' or lower(name) like '%'||replace(q,'%','')||'%' or lower(code)=q order by created_at desc limit 100) t),'[]'::jsonb); end $$;
-- rename (to «قبيلة ####»), clear the description, or dissolve (members leave; its chat and rooms go)
create or replace function kc_admin_tribe(p_id uuid, p_action text, p_reason text default '') returns jsonb language plpgsql security definer set search_path=public as $$
declare me uuid:=kc_admin_check(); t tribes; rs text:=left(trim(coalesce(p_reason,'')),200); nn text; n int; begin
  if p_action not in ('rename','cleardesc','dissolve') then return jsonb_build_object('ok',false,'error','invalid'); end if;
  if rs='' then return jsonb_build_object('ok',false,'error','reason'); end if;
  select * into t from tribes where id=p_id for update; if t.id is null then return jsonb_build_object('ok',false,'error','notfound'); end if;
  perform set_config('kc.trusted','1',true);
  if p_action='rename' then
    loop nn:='قبيلة '||lpad((floor(random()*9000)+1000)::int::text,4,'0'); exit when not exists(select 1 from tribes where name=nn); end loop;
    update tribes set name=nn where id=p_id;
    insert into messages(tribe_id,uid,name,av,type,text) values(p_id,null,'',0,'sys','غيّرت الإدارة اسم القبيلة إلى «'||nn||'»');
  elsif p_action='cleardesc' then update tribes set descr='' where id=p_id;
  else
    select count(*) into n from profiles where tribe_id=p_id;
    update profiles set tribe_id=null, role=null where tribe_id=p_id;
    delete from tribes where id=p_id;
  end if;
  insert into admin_log(admin,action,target_text,reason,data) values(me,'tribe_'||p_action,t.name,rs,jsonb_build_object('tribe',t.id,'old_name',t.name,'new_name',nn,'members',n));
  return jsonb_build_object('ok',true,'name',nn); end $$;
grant execute on function kc_question_fixes(), kc_report_question(text,text,int,text,text,text,text[]), kc_admin_questions(text), kc_admin_qfix(text,text,text,text,text[]),
  kc_admin_economy(int), kc_admin_words(), kc_admin_word(text,text,text), kc_admin_word_test(text), kc_admin_tribes(text), kc_admin_tribe(uuid,text,text) to authenticated;
-- the admin's counters now include reported questions
create or replace function kc_admin_me() returns jsonb language plpgsql stable security definer set search_path=public as $$ declare p profiles; begin
  if not kc_is_admin() then return jsonb_build_object('admin',false); end if;
  select * into p from profiles where uid=auth.uid();
  return jsonb_build_object('admin',true,'role',(select role from admins where uid=auth.uid()),'name',p.name,'username',p.username,
    'open_reports',(select count(distinct target) from player_reports where status='open'),
    'open_questions',(select count(distinct md5(qtext)) from question_reports where status='open'),
    'active_penalties',(select count(*) from player_penalties where lifted_at is null and kind in ('ban','mute') and (until is null or until>now()))); end $$;
