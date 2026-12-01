-- part 1 of 7 (run in order)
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

select 'part 1 of 7 OK' as result;
