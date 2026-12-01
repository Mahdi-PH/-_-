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
create or replace function lock_profile() returns trigger language plpgsql as $$ begin
  if current_setting('kc.trusted',true) is distinct from '1' then
    new.xp:=old.xp; new.rating:=old.rating; new.ranked_matches:=old.ranked_matches; new.ranked_wins:=old.ranked_wins; new.season_id:=old.season_id;
    new.daily_xp:=old.daily_xp; new.daily_date:=old.daily_date; new.streak:=old.streak; new.last_play:=old.last_play; new.win_day:=old.win_day;
    new.matches:=old.matches; new.wins:=old.wins; new.week_xp:=old.week_xp; new.week_start:=old.week_start; new.country:=old.country; new.country_changed:=old.country_changed;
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
