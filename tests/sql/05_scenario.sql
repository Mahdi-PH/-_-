\set A '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B '''aaaaaaaa-0000-0000-0000-000000000002'''
\set C '''aaaaaaaa-0000-0000-0000-000000000003'''
reset role;
insert into rooms(code,tribe_id,host,settings,state,players) select 'RF1',null,:A,'{"ranked":true,"players":3}','playing', jsonb_build_array(jsonb_build_object('uid',:A,'name','A'),jsonb_build_object('uid',:B,'name','B'),jsonb_build_object('uid',:C,'name','C'));
insert into rooms(code,tribe_id,host,settings,state,players) select 'RT1',null,:A,'{"ranked":true,"players":3}','playing', players from rooms where code='RF1';
insert into rooms(code,tribe_id,host,settings,state,players) select 'RV1',null,:A,'{"ranked":true,"players":3}','playing', players from rooms where code='RF1';
set role authenticated;
-- forfeit: C leaves; A and B report with C winning (cheating forfeiter) -> C still last
select set_config('request.jwt.claim.sub',:C,false); select 'C forfeits', kc_ranked_forfeit('RF1')->>'status';
select set_config('request.jwt.claim.sub',:A,false); select 'A', kc_ranked_submit_result('RF1', jsonb_build_array(:A::text,:B::text,:C::text))->>'status';
select set_config('request.jwt.claim.sub',:B,false); select 'B', kc_ranked_submit_result('RF1', jsonb_build_array(:A::text,:B::text,:C::text))->>'status';
reset role; select 'RF1 history', string_agg(right(uid::text,1)||' place '||place||' d'||delta, '; ' order by place) from rating_history where room_code='RF1';
-- timeout: only A reports, 61s pass
set role authenticated; select set_config('request.jwt.claim.sub',:A,false); select 'T-A', kc_ranked_submit_result('RT1', jsonb_build_array(:A::text,:B::text,:C::text))->>'status';
reset role; update ranked_results set created_at=now()-interval '61 seconds' where room_code='RT1'; set role authenticated;
select 'T-after', kc_ranked_result('RT1')->>'status';
-- void: three different orders
select set_config('request.jwt.claim.sub',:A,false); select kc_ranked_submit_result('RV1', jsonb_build_array(:A::text,:B::text,:C::text))->>'status';
select set_config('request.jwt.claim.sub',:B,false); select kc_ranked_submit_result('RV1', jsonb_build_array(:B::text,:A::text,:C::text))->>'status';
select set_config('request.jwt.claim.sub',:C,false); select 'V', kc_ranked_submit_result('RV1', jsonb_build_array(:C::text,:A::text,:B::text))->>'status';
reset role; select 'void no history', count(*) from rating_history where room_code='RV1';
