-- قلاع المعرفة — Supabase schema. Run once in Supabase → SQL Editor.
-- Enable: Authentication → Providers → Anonymous sign-ins = ON.
create table if not exists profiles(uid uuid primary key references auth.users on delete cascade, username text unique, name text, av int default 0, xp int default 0, tribe_id uuid, role text, seen timestamptz default now());
create table if not exists tribes(id uuid primary key default gen_random_uuid(), code text unique not null, name text unique not null, descr text default '', emblem int default 0, privacy text default 'open', leader uuid, matches int default 0, wins int default 0, created_at timestamptz default now());
create table if not exists messages(id uuid primary key default gen_random_uuid(), tribe_id uuid not null references tribes on delete cascade, uid uuid, name text, av int, type text default 'text', text text, data jsonb, created_at timestamptz default now());
create table if not exists rooms(code text primary key, tribe_id uuid not null references tribes on delete cascade, host uuid, settings jsonb, state text default 'lobby', players jsonb default '[]', created_at timestamptz default now());
alter table profiles enable row level security; alter table tribes enable row level security; alter table messages enable row level security; alter table rooms enable row level security;
create or replace function my_tribe() returns uuid language sql stable security definer as $$ select tribe_id from profiles where uid=auth.uid() $$;
-- profiles: everyone signed in can read; you can only write your own row (xp/tribe/role only through functions below)
create policy p_read on profiles for select to authenticated using (true);
create policy p_ins on profiles for insert to authenticated with check (uid=auth.uid() and xp=0 and tribe_id is null);
create policy p_upd on profiles for update to authenticated using (uid=auth.uid()) with check (uid=auth.uid());
create or replace function lock_profile() returns trigger language plpgsql as $$ begin
  if new.xp is distinct from old.xp and current_setting('kc.trusted',true) is distinct from '1' then new.xp:=old.xp; end if; return new; end $$;
drop trigger if exists lock_profile_t on profiles; create trigger lock_profile_t before update on profiles for each row execute function lock_profile();
create policy t_read on tribes for select to authenticated using (true);
create policy t_ins on tribes for insert to authenticated with check (leader=auth.uid());
create policy t_upd on tribes for update to authenticated using (leader=auth.uid());
create policy t_del on tribes for delete to authenticated using (true);
create policy m_read on messages for select to authenticated using (tribe_id=my_tribe());
create policy m_ins on messages for insert to authenticated with check (tribe_id=my_tribe() and uid=auth.uid());
create policy r_read on rooms for select to authenticated using (tribe_id=my_tribe());
create policy r_ins on rooms for insert to authenticated with check (tribe_id=my_tribe() and host=auth.uid());
create policy r_upd on rooms for update to authenticated using (host=auth.uid());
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
alter publication supabase_realtime add table profiles, tribes, messages, rooms;
