\set A '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B '''aaaaaaaa-0000-0000-0000-000000000002'''
\set C '''aaaaaaaa-0000-0000-0000-000000000003'''
\set D '''aaaaaaaa-0000-0000-0000-000000000004'''
reset role; select set_config('kc.trusted','1',false);
update profiles set ranked_matches=12, country='IQ', rating=1500 where uid=:A; update profiles set ranked_matches=15, country='IQ', rating=1700 where uid=:B; update profiles set ranked_matches=3, country='SA', rating=2400 where uid=:C; update profiles set ranked_matches=40, country='SA', rating=1650 where uid=:D;
select set_config('kc.trusted','',false); grant execute on all functions in schema public to authenticated; set role authenticated;
select set_config('request.jwt.claim.sub',:A,false);
select 'global (C uncalibrated hidden)', string_agg(r->>'name'||':'||(r->>'rating'), ' ' order by (r->>'rank')::int) from jsonb_array_elements(kc_leaderboard('global')->'rows') r;
select 'my global rank', kc_leaderboard('global')->'me';
select 'country IQ (default mine)', string_agg(r->>'name', ' ' order by (r->>'rank')::int) from jsonb_array_elements(kc_leaderboard('country')->'rows') r;
select 'country SA explicit', string_agg(r->>'name', ' ' order by (r->>'rank')::int) from jsonb_array_elements(kc_leaderboard('country','sa')->'rows') r;
select 'weekly', string_agg(r->>'name'||':'||(r->>'wxp'), ' ' order by (r->>'rank')::int) from jsonb_array_elements(kc_leaderboard('weekly')->'rows') r;
select 'tribes (none)', kc_leaderboard('tribes')->'rows';
select 'friends (no tribe)', kc_leaderboard('friends')->'rows';
select 'set country locked?', kc_set_country('IQ'), kc_set_country('xx1');
select 'change country first time (had one)', kc_set_country('EG');
select 'second change within 30d', kc_set_country('JO')->>'error';
