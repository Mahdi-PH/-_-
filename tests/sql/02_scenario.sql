\set A '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B '''aaaaaaaa-0000-0000-0000-000000000002'''
\set C '''aaaaaaaa-0000-0000-0000-000000000003'''
reset role; update profiles set ranked_matches=20 where uid in (:A,:B,:C);  -- skip calibration K=40
set role authenticated;
select set_config('request.jwt.claim.sub',:A,false); select 'joinA', kc_ranked_join();
select set_config('request.jwt.claim.sub',:B,false); select 'joinB', kc_ranked_join();
select 'pollB (2 players, <45s)', kc_ranked_poll()->>'status';
reset role; update ranked_queue set joined=now()-interval '50 seconds'; set role authenticated;
select set_config('request.jwt.claim.sub',:B,false);
select 'pollB (after 50s)', kc_ranked_poll()->>'status' as st;
select set_config('request.jwt.claim.sub',:A,false);
select 'pollA', kc_ranked_poll()->>'status', (kc_ranked_poll()->'room'->>'code');
