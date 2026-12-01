-- ARKAN wallet / tool pricing / daily rewards scenario (run after schema on the stub DB)
\set ON_ERROR_STOP 1
insert into auth.users values('aaaaaaaa-0000-0000-0000-00000000a001') on conflict do nothing;
delete from profiles where uid='aaaaaaaa-0000-0000-0000-00000000a001';
create temp table out(step text, r jsonb); grant all on out to authenticated;
begin;
set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000a001',true) \g /dev/null
select kc_save_profile('أركان','ark_test',0) \g /dev/null
insert into out select 'wallet0',kc_wallet();
insert into out select 'fifty#1 free',kc_use_tool('fifty','11111111-0000-0000-0000-000000000001');
insert into out select 'fifty#1 replay',kc_use_tool('fifty','11111111-0000-0000-0000-000000000001');
insert into out select 'fifty#2 no money',kc_use_tool('fifty','11111111-0000-0000-0000-000000000002');
insert into out select 'time#1 free (independent)',kc_use_tool('time','11111111-0000-0000-0000-000000000003');
insert into out select 'claim day1',kc_claim_daily('22222222-0000-0000-0000-000000000001');
insert into out select 'claim again same day',kc_claim_daily('22222222-0000-0000-0000-000000000002');
insert into out select 'claim replay same ref',kc_claim_daily('22222222-0000-0000-0000-000000000001');
insert into out select 'fifty#2 paid 1',kc_use_tool('fifty','11111111-0000-0000-0000-000000000004');
insert into out select 'bad tool',kc_use_tool('hack','11111111-0000-0000-0000-000000000005');
-- client tries to forge balance directly
update profiles set arkan=9999 where uid='aaaaaaaa-0000-0000-0000-00000000a001';
insert into out select 'after forged update',jsonb_build_object('balance',(select arkan from profiles where uid=auth.uid()));
commit;
-- simulate days 2..8 by moving last_date back (superuser = server clock passing)
do $$ declare i int; begin for i in 2..8 loop
  update daily_claims set last_date=last_date-1 where uid='aaaaaaaa-0000-0000-0000-00000000a001';
  perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000a001',false);
  insert into out select 'claim day'||i, kc_claim_daily(gen_random_uuid());
end loop; end $$;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000a001',true) \g /dev/null
insert into out select 'fifty#3 paid 2',kc_use_tool('fifty',gen_random_uuid());
insert into out select 'fifty#4 paid 4',kc_use_tool('fifty',gen_random_uuid());
insert into out select 'fifty#5 needs 8',kc_use_tool('fifty',gen_random_uuid());
insert into out select 'wallet end',kc_wallet();
commit;
select step, r::text from out;
select 'tx sum ok' where (select sum(delta) from arkan_tx where uid='aaaaaaaa-0000-0000-0000-00000000a001')=(select arkan from profiles where uid='aaaaaaaa-0000-0000-0000-00000000a001');
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000a009',true) \g /dev/null
insert into profiles(uid,name,username,arkan) values('aaaaaaaa-0000-0000-0000-00000000a009','x','x_forge',500);
rollback;
