\set A '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B '''aaaaaaaa-0000-0000-0000-000000000002'''
\set C '''aaaaaaaa-0000-0000-0000-000000000003'''
\set D '''aaaaaaaa-0000-0000-0000-000000000004'''
reset role; insert into auth.users values(:D); 
select set_config('kc.trusted','1',false); update profiles set rating=1100, season_id=6 where uid=:C; select set_config('kc.trusted','',false);
set role authenticated; select set_config('request.jwt.claim.sub',:D,false); insert into profiles(uid,name,username,av) values(:D,'D','d_user',3);
reset role; select set_config('kc.trusted','1',false); update profiles set rating=1250, season_id=6 where uid=:D; update profiles set season_id=6 where uid in (:A,:B); select set_config('kc.trusted','',false);
set role authenticated;
select set_config('request.jwt.claim.sub',:A,false); select kc_ranked_join()->>'status';
select set_config('request.jwt.claim.sub',:B,false); select kc_ranked_join()->>'status';
select set_config('request.jwt.claim.sub',:C,false); select kc_ranked_join()->>'status';
select set_config('request.jwt.claim.sub',:D,false); select kc_ranked_join()->>'status';
reset role; update ranked_queue set joined=now()-interval '40 seconds'; set role authenticated;
select 'p4', kc_ranked_poll()->>'status';
reset role; select code as rc from rooms where settings->>'ranked'='true' and state='playing' order by created_at desc limit 1 \gset
select 'room players', string_agg(x->>'name', ',') from rooms, jsonb_array_elements(players) x where code=:'rc';
select 'before', string_agg(name||':'||rating||'/'||ranked_matches, ' ' order by name) from profiles;
set role authenticated;
-- reports: order D,A,C,B by A, B, D; C reports a different (wrong) order -> majority still wins
select set_config('request.jwt.claim.sub',:A,false); select kc_ranked_submit_result(:'rc', jsonb_build_array(:D::text,:A::text,:C::text,:B::text))->>'status';
select set_config('request.jwt.claim.sub',:B,false); select kc_ranked_submit_result(:'rc', jsonb_build_array(:D::text,:A::text,:C::text,:B::text))->>'status';
select set_config('request.jwt.claim.sub',:C,false); select kc_ranked_submit_result(:'rc', jsonb_build_array(:C::text,:A::text,:D::text,:B::text))->>'status';
select set_config('request.jwt.claim.sub',:D,false); select 'D final', kc_ranked_submit_result(:'rc', jsonb_build_array(:D::text,:A::text,:C::text,:B::text));
reset role; select 'after', string_agg(name||':'||rating||'/'||ranked_matches, ' ' order by name) from profiles;
select 'history', string_agg(p.name||' place '||h.place||' d'||h.delta, ', ' order by h.place) from rating_history h join profiles p on p.uid=h.uid where room_code=:'rc';
