\set ON_ERROR_STOP 1
-- stage 6: missions renew on the Baghdad day / Saturday week, progress only from ticketed reports (no forged reports, no reuse,
-- no too-fast matches, AI daily limit), claims once, weekly bonus once, mission XP not in the weekly ranking, achievements + badges, stats
insert into auth.users(id,is_anonymous) values('aaaaaaaa-0000-0000-0000-00000000b601',true) on conflict do nothing;
create temp table mo(n serial, step text, r jsonb); grant all on mo to authenticated; grant usage on sequence mo_n_seq to authenticated;
create temp table tk(k text primary key, id uuid); grant all on tk to authenticated;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b601',true) \g /dev/null
select kc_save_profile('مهامي','mis_one',0) \g /dev/null
insert into mo(step,r) select 'lists',(select jsonb_build_object('day',jsonb_array_length(x->'day'),'week',jsonb_array_length(x->'week'),
  'day_reset_midnight_baghdad',((x->>'day_reset')::timestamptz at time zone 'Asia/Baghdad')::time='00:00','week_reset_saturday',extract(dow from ((x->>'week_reset')::timestamptz at time zone 'Asia/Baghdad'))=6)
  from (select kc_missions() x) s);
commit;
insert into mo(step,r) select 'at most one social per period',to_jsonb((select bool_and(c<=1) from (select m.period,count(*) filter (where d.social) c from missions m join kc_mission_defs() d on d.code=m.code
  where m.uid='aaaaaaaa-0000-0000-0000-00000000b601' group by m.period) z));
-- known missions for the rest of the test
delete from missions where uid='aaaaaaaa-0000-0000-0000-00000000b601';
insert into missions(uid,period,pstart,slot,code,cat,target,xp) values
 ('aaaaaaaa-0000-0000-0000-00000000b601','d',kc_today(),0,'d_play',null,3,50),('aaaaaaaa-0000-0000-0000-00000000b601','d',kc_today(),1,'d_win',null,2,80),
 ('aaaaaaaa-0000-0000-0000-00000000b601','d',kc_today(),2,'d_cat','geo',5,50),('aaaaaaaa-0000-0000-0000-00000000b601','w',kc_week_start(),0,'w_win',null,10,250),
 ('aaaaaaaa-0000-0000-0000-00000000b601','w',kc_week_start(),1,'w_days',null,5,200),('aaaaaaaa-0000-0000-0000-00000000b601','w',kc_week_start(),2,'w_castle',null,2,250);
create or replace function pg_temp.prog() returns jsonb language sql as $$ select jsonb_object_agg(code,progress) from missions where uid='aaaaaaaa-0000-0000-0000-00000000b601' $$;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b601',true) \g /dev/null
-- a report with no ticket gives XP as before but moves nothing
select kc_award_match('ai',10,8,1,2,true,false) \g /dev/null
insert into tk select 'fresh',kc_match_begin('ai',null);
insert into tk select 'old',kc_match_begin('ai',null);
insert into tk select 'friends_no_room',kc_match_begin('friends','NOPE1');
commit;
insert into mo(step,r) select 'no ticket → nothing',pg_temp.prog();
insert into mo(step,r) select 'friends ticket without a real room',to_jsonb((select id from tk where k='friends_no_room') is null);
update match_tickets set created_at=now()-interval '3 minutes' where id=(select id from tk where k='old');
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b601',true) \g /dev/null
select kc_award_match('ai',9,7,1,2,true,false,(select id from tk where k='fresh'),5,1,false,'{"geo":[4,3]}') \g /dev/null
commit;
insert into mo(step,r) select 'ticket younger than 45 s → nothing',pg_temp.prog();
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b601',true) \g /dev/null
select kc_award_match('ai',9,7,1,2,true,false,(select id from tk where k='old'),5,1,true,'{"geo":[4,3],"his":[3,2]}') \g /dev/null
select kc_award_match('ai',9,7,1,2,true,false,(select id from tk where k='old'),5,1,true,'{"geo":[4,3]}') \g /dev/null
commit;
insert into mo(step,r) select 'valid ticket (used twice) → counted once',pg_temp.prog();
-- forged category numbers (more correct than the match had) are dropped
insert into tk select 'forge',id from (select gen_random_uuid() id) x;
insert into match_tickets(id,uid,mode,created_at) values((select id from tk where k='forge'),'aaaaaaaa-0000-0000-0000-00000000b601','ai',now()-interval '2 minutes');
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b601',true) \g /dev/null
select kc_award_match('ai',2,1,2,2,false,false,(select id from tk where k='forge'),1,0,false,'{"geo":[40,40]}') \g /dev/null
commit;
insert into mo(step,r) select 'forged categories ignored',jsonb_build_object('prog',pg_temp.prog(),'geo',(select cats->'geo' from player_stats where uid='aaaaaaaa-0000-0000-0000-00000000b601'));
-- the computer: at most 15 counted a day
update player_stats set ai_count=15, ai_day=kc_today() where uid='aaaaaaaa-0000-0000-0000-00000000b601';
insert into tk select 'lim',id from (select gen_random_uuid() id) x;
insert into match_tickets(id,uid,mode,created_at) values((select id from tk where k='lim'),'aaaaaaaa-0000-0000-0000-00000000b601','ai',now()-interval '2 minutes');
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b601',true) \g /dev/null
select kc_award_match('ai',9,7,1,2,true,false,(select id from tk where k='lim'),5,1,false,null) \g /dev/null
commit;
insert into mo(step,r) select 'after 15 AI matches today → nothing',pg_temp.prog();
-- claims; mission XP goes to the level only
update missions set progress=target where uid='aaaaaaaa-0000-0000-0000-00000000b601' and code in ('d_play','w_win','w_days','w_castle');
create temp table snap as select xp,week_xp,daily_xp from profiles where uid='aaaaaaaa-0000-0000-0000-00000000b601'; grant select on snap to authenticated;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b601',true) \g /dev/null
insert into mo(step,r) select 'claim not done',kc_mission_claim('d',1);
insert into mo(step,r) select 'claim done',kc_mission_claim('d',0)-'total';
insert into mo(step,r) select 'claim again',kc_mission_claim('d',0);
insert into mo(step,r) select 'weekly bonus before all 3',kc_mission_bonus();
select kc_mission_claim('w',0) \g /dev/null
select kc_mission_claim('w',1) \g /dev/null
select kc_mission_claim('w',2) \g /dev/null
insert into mo(step,r) select 'weekly bonus',kc_mission_bonus()-'balance';
insert into mo(step,r) select 'weekly bonus again',kc_mission_bonus();
do $$ begin insert into missions(uid,period,pstart,slot,code,target,xp,progress) values(auth.uid(),'d',kc_today()+1,0,'d_play',1,9999,1); insert into mo(step,r) values('player writes missions','"allowed"');
  exception when others then insert into mo(step,r) values('player writes missions','"denied"'); end $$;
commit;
insert into mo(step,r) select 'XP from claims: level only',(select jsonb_build_object('xp_gain',p.xp-s.xp,'week_xp_same',p.week_xp=s.week_xp,'daily_xp_same',p.daily_xp=s.daily_xp) from profiles p, snap s where p.uid='aaaaaaaa-0000-0000-0000-00000000b601');
-- the next day: a new set, starting from zero (yesterday's stay as they were)
update missions set pstart=pstart-1 where uid='aaaaaaaa-0000-0000-0000-00000000b601' and period='d';
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b601',true) \g /dev/null
insert into mo(step,r) select 'new day',(select jsonb_build_object('n',jsonb_array_length(x->'day'),'progress',(select sum((e->>'progress')::int) from jsonb_array_elements(x->'day') e),'claimed',(select bool_or((e->>'claimed')::boolean) from jsonb_array_elements(x->'day') e)) from (select kc_missions() x) s);
commit;
-- achievements and badges
update player_stats set castles=1, lands=120 where uid='aaaaaaaa-0000-0000-0000-00000000b601';
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b601',true) \g /dev/null
insert into mo(step,r) select 'values',(select jsonb_object_agg(e->>'code',e->'value') from jsonb_array_elements(kc_achievements()->'list') e where e->>'code' in ('castle','conqueror','scholar','companion'));
insert into mo(step,r) select 'castle bronze',kc_achievement_claim('castle',1);
insert into mo(step,r) select 'castle silver (not yet)',kc_achievement_claim('castle',2);
insert into mo(step,r) select 'castle bronze again',kc_achievement_claim('castle',1);
insert into mo(step,r) select 'conqueror bronze',kc_achievement_claim('conqueror',1);
insert into mo(step,r) select 'badges (one not earned)',kc_set_badges(array['castle','victor','conqueror','castle']);
insert into mo(step,r) select 'stats',kc_stats();
commit;
-- a direct write in its own request (as the app would send it) cannot set badges
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b601',true) \g /dev/null
update profiles set badges=array['victor','ranked','scholar'] where uid=auth.uid();
insert into mo(step,r) select 'badges after a direct write',to_jsonb(badges) from profiles where uid=auth.uid();
commit;
select step||' '||r::text from mo order by n;
-- expected: lists {day 3, week 3, midnight true, saturday true} | one social true | no ticket → all 0 | friends ticket without room true
-- too young → all 0 | valid once → d_play 1, d_win 1, d_cat 3, w_win 1, w_days 1, w_castle 1 | forged → d_play 2 others same, geo [8,6]
-- (forged: the match still counts, its category numbers do not: d_play 2, geo stays [4,3])
-- AI limit → same as before | claim not done notdone | claim done {ok, xp 50} | again claimed | bonus before notdone | bonus {ok, arkan 2} | again claimed
-- player writes denied | XP gain 50+250+200+250=750, week/daily same | new day {3, 0, false}
-- values castle 1 conqueror 120 scholar 3 companion 0 | castle bronze ok | silver notdone | again claimed | conqueror ok
-- badges ["castle","conqueror"] | stats cats geo [4,3], his [3,2]; modes ai [2,1] | after a direct write still ["castle","conqueror"]
