\set ON_ERROR_STOP 1
insert into auth.users values('aaaaaaaa-0000-0000-0000-00000000a002') on conflict do nothing;
delete from profiles where uid='aaaaaaaa-0000-0000-0000-00000000a002';
create temp table out(step text, r jsonb); grant all on out to authenticated;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000a002',true) \g /dev/null
select kc_save_profile('م','ark_m',0) \g /dev/null
commit;
select set_config('kc.trusted','1',false) \g /dev/null
update profiles set arkan=20 where uid='aaaaaaaa-0000-0000-0000-00000000a002';
select set_config('kc.trusted','',false) \g /dev/null
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000a002',true) \g /dev/null
insert into out select 'm1 fifty #1 -> 1',kc_use_tool('fifty',gen_random_uuid(),'00000000-0000-0000-0000-000000000001',1);
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000a002',true) \g /dev/null
insert into out select 'm1 fifty #2 -> 2',kc_use_tool('fifty',gen_random_uuid(),'00000000-0000-0000-0000-000000000001',2);
insert into out select 'm1 fifty #3 wrong expect',kc_use_tool('fifty',gen_random_uuid(),'00000000-0000-0000-0000-000000000001',2);
insert into out select 'm1 fifty #3 -> 4',kc_use_tool('fifty',gen_random_uuid(),'00000000-0000-0000-0000-000000000001',4);
insert into out select 'm1 skip #1 -> 1 (independent)',kc_use_tool('skip',gen_random_uuid(),'00000000-0000-0000-0000-000000000001',1);
insert into out select 'm2 fifty #1 -> 1 (new match resets)',kc_use_tool('fifty',gen_random_uuid(),'00000000-0000-0000-0000-000000000002',1);
insert into out select 'm1 fifty #4 -> 8 (bal 11)',kc_use_tool('fifty',gen_random_uuid(),'00000000-0000-0000-0000-000000000001',8);
insert into out select 'm1 fifty #5 -> 16 insufficient',kc_use_tool('fifty',gen_random_uuid(),'00000000-0000-0000-0000-000000000001',16);
commit;
select step,r::text from out;
-- rate limit: 8 distinct matches per hour
do $$ declare i int; r jsonb; begin perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000a002',false);
 for i in 3..9 loop r:=kc_use_tool('time',gen_random_uuid(),gen_random_uuid(),null); raise notice 'match % -> %',i,r; end loop; end $$;
