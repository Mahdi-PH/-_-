-- part 2 of 7 (run in order)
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

select 'part 2 of 7 OK' as result;
