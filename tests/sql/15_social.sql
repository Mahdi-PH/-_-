\set ON_ERROR_STOP 1
-- stage 5b: friend requests (accept / decline / remove), online now, direct room invites (friends only, not from blocked players),
-- joining a friends' room without a tribe, and "Play again" (one shared rematch room, players join ready)
insert into auth.users(id,is_anonymous) values('aaaaaaaa-0000-0000-0000-00000000f201',true),('aaaaaaaa-0000-0000-0000-00000000f202',true),('aaaaaaaa-0000-0000-0000-00000000f203',true) on conflict do nothing;
create temp table fo(n serial, step text, r jsonb); grant all on fo to authenticated; grant usage on sequence fo_n_seq to authenticated;
create temp table fc(k text primary key, v text); grant all on fc to authenticated;
create or replace function pg_temp.as_(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000'||u,true) $$;
begin; set local role authenticated; select pg_temp.as_('f201') \g /dev/null
select kc_save_profile('أحمد','soc_a',0) \g /dev/null
commit;
begin; set local role authenticated; select pg_temp.as_('f202') \g /dev/null
select kc_save_profile('بلال','soc_b',0) \g /dev/null
commit;
begin; set local role authenticated; select pg_temp.as_('f203') \g /dev/null
select kc_save_profile('جمال','soc_c',0) \g /dev/null
commit;
-- A asks B and C; errors
begin; set local role authenticated; select pg_temp.as_('f201') \g /dev/null
insert into fo(step,r) select 'A→B',kc_friend_request('SOC_B');
insert into fo(step,r) select 'A→B again',kc_friend_request('soc_b');
insert into fo(step,r) select 'A→self',kc_friend_request('soc_a');
insert into fo(step,r) select 'A→nobody',kc_friend_request('nobody_here');
insert into fo(step,r) select 'A→C',kc_friend_request('soc_c');
do $$ begin insert into friends(uid,friend) values(auth.uid(),'aaaaaaaa-0000-0000-0000-00000000f203'); insert into fo(step,r) values('A writes friends directly','"allowed"');
  exception when others then insert into fo(step,r) values('A writes friends directly','"denied"'); end $$;
commit;
-- B sees the request and accepts; C declines
begin; set local role authenticated; select pg_temp.as_('f202') \g /dev/null
insert into fo(step,r) select 'B list before',(select jsonb_agg(x->>'kind') from jsonb_array_elements(kc_friends()) x);
insert into fo(step,r) select 'B accepts',kc_friend_respond('aaaaaaaa-0000-0000-0000-00000000f201',true);
update profiles set seen=now() where uid=auth.uid();
commit;
begin; set local role authenticated; select pg_temp.as_('f203') \g /dev/null
insert into fo(step,r) select 'C declines',kc_friend_respond('aaaaaaaa-0000-0000-0000-00000000f201',false);
commit;
begin; set local role authenticated; select pg_temp.as_('f201') \g /dev/null
insert into fo(step,r) select 'A list',(select jsonb_agg(jsonb_build_object('name',x->>'name','kind',x->>'kind','online',x->'online')) from jsonb_array_elements(kc_friends()) x);
-- A makes a friends' room (no tribe) and invites B (friend) and C (not a friend)
insert into rooms(code,tribe_id,host,settings,state,players) values('SOC01',null,auth.uid(),'{"players":3,"rounds":8,"timer":20,"turnTime":30}','lobby','[{"uid":"aaaaaaaa-0000-0000-0000-00000000f201","name":"أحمد","av":0,"ready":true}]');
insert into fo(step,r) select 'invite B and C',kc_room_invite('SOC01',array['aaaaaaaa-0000-0000-0000-00000000f202','aaaaaaaa-0000-0000-0000-00000000f203']::uuid[]);
do $$ begin insert into rooms(code,tribe_id,host,settings) values('SOC02',null,auth.uid(),'{"ranked":true,"players":2}'); insert into fo(step,r) values('A makes a ranked room','"allowed"');
  exception when others then insert into fo(step,r) values('A makes a ranked room','"denied"'); end $$;
commit;
begin; set local role authenticated; select pg_temp.as_('f202') \g /dev/null
insert into fo(step,r) select 'B invites',(select jsonb_agg(jsonb_build_object('code',x->>'code','name',x->>'name')) from jsonb_array_elements(kc_room_invites()) x);
insert into fo(step,r) select 'B can read the room',to_jsonb(exists(select 1 from rooms where code='SOC01'));
insert into fo(step,r) select 'B joins',to_jsonb(jsonb_array_length(kc_room_join('SOC01')->'room'->'players'));
insert into fo(step,r) select 'B invite gone',to_jsonb(jsonb_array_length(kc_room_invites()));
commit;
begin; set local role authenticated; select pg_temp.as_('f203') \g /dev/null
insert into fo(step,r) select 'C (no invite) joins by code',to_jsonb(jsonb_array_length(kc_room_join('SOC01')->'room'->'players'));
commit;
-- the match ends; B asks for a rematch first, then A asks too → same room, A joins ready
update rooms set state='done' where code='SOC01';
begin; set local role authenticated; select pg_temp.as_('f202') \g /dev/null
insert into fc select 'rm',(kc_room_rematch('SOC01')->'room'->>'code');
commit;
insert into fo(step,r) select 'rematch room',(select jsonb_build_object('host_is_B',host='aaaaaaaa-0000-0000-0000-00000000f202','rounds',settings->'rounds','rematchOf',settings->'rematchOf','invited',settings->'invited','tribe',tribe_id) from rooms where code=(select v from fc where k='rm'));
insert into fo(step,r) select 'rematch invites',(select jsonb_agg(p.name order by p.name) from room_invites i join profiles p on p.uid=i.uid where i.code=(select v from fc where k='rm'));
begin; set local role authenticated; select pg_temp.as_('f201') \g /dev/null
insert into fo(step,r) select 'A rematch → same room',to_jsonb((kc_room_rematch('SOC01')->'room'->>'code')=(select v from fc where k='rm'));
commit;
insert into fo(step,r) select 'rematch players',(select jsonb_agg(jsonb_build_object('n',x->>'name','ready',x->'ready')) from rooms, jsonb_array_elements(players) x where code=(select v from fc where k='rm'));
-- blocking: B blocks A → A's invite never shows to B, and A can no longer invite B
begin; set local role authenticated; select pg_temp.as_('f202') \g /dev/null
insert into player_blocks(uid,blocked) values(auth.uid(),'aaaaaaaa-0000-0000-0000-00000000f201');
commit;
begin; set local role authenticated; select pg_temp.as_('f201') \g /dev/null
insert into rooms(code,tribe_id,host,settings,state,players) values('SOC03',null,auth.uid(),'{"players":2,"rounds":8}','lobby','[{"uid":"aaaaaaaa-0000-0000-0000-00000000f201","name":"أحمد","av":0,"ready":true}]');
insert into fo(step,r) select 'A invites B after block',kc_room_invite('SOC03',array['aaaaaaaa-0000-0000-0000-00000000f202']::uuid[]);
commit;
begin; set local role authenticated; select pg_temp.as_('f202') \g /dev/null
insert into fo(step,r) select 'B sees invites from A',to_jsonb((select count(*) from jsonb_array_elements(kc_room_invites()) x where x->>'inviter'='aaaaaaaa-0000-0000-0000-00000000f201'));
delete from player_blocks where uid=auth.uid();
insert into fo(step,r) select 'B removes A',kc_friend_remove('aaaaaaaa-0000-0000-0000-00000000f201');
commit;
insert into fo(step,r) select 'friend rows left',to_jsonb((select count(*) from friends where uid in ('aaaaaaaa-0000-0000-0000-00000000f201','aaaaaaaa-0000-0000-0000-00000000f202')));
select step||' '||r::text from fo order by n;
-- expected (in order):
-- A→B {"ok": true, "status": "sent"} | A→B again pending | A→self self | A→nobody notfound | A→C sent | A writes friends directly "denied"
-- B list before ["in"] | B accepts ok | C declines ok | A list [{بلال, friend, online true}] (C's request is gone)
-- invite B and C {"ok": true, "sent": 1} | A makes a ranked room "denied" | B invites [{SOC01, أحمد}] | B can read the room true | B joins 2 | B invite gone 0
-- C (no invite) joins by code 3 | rematch room {host_is_B true, rounds 8, rematchOf SOC01, invited 3, tribe null} | rematch invites [أحمد, جمال]
-- A rematch → same room true | rematch players [بلال ready, أحمد ready] | A invites B after block {"ok": true, "sent": 0} | B sees invites from A 0
-- B removes A ok | friend rows left 0
