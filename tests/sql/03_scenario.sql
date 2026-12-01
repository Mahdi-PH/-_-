\set A '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B '''aaaaaaaa-0000-0000-0000-000000000002'''
\set C '''aaaaaaaa-0000-0000-0000-000000000003'''
reset role; select code as rc from rooms where settings->>'ranked'='true' limit 1 \gset
set role authenticated;
-- A reports A first, B not yet -> pending
select set_config('request.jwt.claim.sub',:A,false);
select 'A submits', kc_ranked_submit_result(:'rc', jsonb_build_array(:A::text,:B::text));
select set_config('request.jwt.claim.sub',:B,false);
select 'B submits (agree)', kc_ranked_submit_result(:'rc', jsonb_build_array(:A::text,:B::text));
select set_config('request.jwt.claim.sub',:A,false);
select 'A status', kc_ranked_result(:'rc');
select 'ratings', (select rating||'/'||ranked_matches||'/'||ranked_wins from profiles where uid=:A), (select rating||'/'||ranked_matches from profiles where uid=:B);
select 'resubmit idempotent', kc_ranked_submit_result(:'rc', jsonb_build_array(:B::text,:A::text))->>'status';
select 'ratings unchanged', (select rating from profiles where uid=:A);
-- cheat: outsider C cannot submit to this room
select set_config('request.jwt.claim.sub',:C,false);
select 'outsider', kc_ranked_submit_result(:'rc', jsonb_build_array(:C::text));
