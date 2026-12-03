\set ON_ERROR_STOP 1
insert into auth.users values('aaaaaaaa-0000-0000-0000-00000000b001') on conflict do nothing;
delete from profiles where uid='aaaaaaaa-0000-0000-0000-00000000b001';
create temp table out(step text, r jsonb); grant all on out to authenticated;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b001',true) \g /dev/null
select kc_save_profile('م','lv_test',0) \g /dev/null
insert into out select 'state L1',kc_rewards_state()-'track';
insert into out select 'claim 5 at L1 (locked)',kc_claim_level_reward(5,'33333333-0000-0000-0000-000000000001');
insert into out select 'save locked avatar 12 -> forced 0',jsonb_build_object('av',(kc_save_profile('م','lv_test',12)).av);
commit;
select set_config('kc.trusted','1',false) \g /dev/null
update profiles set xp=(select sum(round(150*power(n,0.85))) from generate_series(1,11) n) where uid='aaaaaaaa-0000-0000-0000-00000000b001';
select set_config('kc.trusted','',false) \g /dev/null
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b001',true) \g /dev/null
insert into out select 'level now',jsonb_build_object('level',(kc_rewards_state()->'level'));
insert into out select 'claim 5',kc_claim_level_reward(5,'33333333-0000-0000-0000-000000000001');
insert into out select 'claim 5 replay same ref',kc_claim_level_reward(5,'33333333-0000-0000-0000-000000000001');
insert into out select 'claim 5 again new ref',kc_claim_level_reward(5,'33333333-0000-0000-0000-000000000002');
insert into out select 'claim 10',kc_claim_level_reward(10,'33333333-0000-0000-0000-000000000003');
insert into out select 'claim 15 (L12 locked)',kc_claim_level_reward(15,'33333333-0000-0000-0000-000000000004');
insert into out select 'claim 7 (not a reward)',kc_claim_level_reward(7,'33333333-0000-0000-0000-000000000005');
insert into out select 'equip owned frame',kc_equip('frame','frame_bronze');
insert into out select 'equip not owned',kc_equip('frame','frame_gold');
insert into out select 'equip free frame',kc_equip('frame','frame_royal');
insert into out select 'equip wrong slot',kc_equip('bg','frame_bronze');
insert into out select 'save unlocked avatar 12',jsonb_build_object('av',(kc_save_profile('م','lv_test',12)).av);
update profiles set equipped='{"frame":"frame_legend"}' where uid=auth.uid();
insert into out select 'equipped after forge',jsonb_build_object('eq',(select equipped from profiles where uid=auth.uid()));
insert into out select 'cosmetics of uid',kc_cosmetics(array['aaaaaaaa-0000-0000-0000-00000000b001'::uuid]);
insert into out select 'unequip',kc_equip('frame',null);
commit;
select step,r::text from out;
