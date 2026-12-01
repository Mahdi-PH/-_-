\set A '''aaaaaaaa-0000-0000-0000-000000000001'''
\set B '''aaaaaaaa-0000-0000-0000-000000000002'''
\set C '''aaaaaaaa-0000-0000-0000-000000000003'''
insert into auth.users values(:A),(:B),(:C);
grant all on all tables in schema public to authenticated; grant all on all sequences in schema public to authenticated; grant execute on all functions in schema public to authenticated;
set role authenticated;
select set_config('request.jwt.claim.sub',:A,false);
insert into profiles(uid,name,username,av) values(:A,'A','a_user',0);
select set_config('request.jwt.claim.sub',:B,false); insert into profiles(uid,name,username,av) values(:B,'B','b_user',1);
select set_config('request.jwt.claim.sub',:C,false); insert into profiles(uid,name,username,av) values(:C,'C','c_user',2);
-- client cannot cheat xp/rating directly
select set_config('request.jwt.claim.sub',:A,false);
update profiles set xp=99999, rating=3000, country='IQ' where uid=:A;
select 'cheat-blocked', xp, rating, country from profiles where uid=:A;
-- XP award: first match of the day, win, ranked mult
select 'award1', kc_award_match('ranked',5,6,1,4,true,false);
select 'award2', kc_award_match('ranked',5,6,2,4,false,false);
select 'level(0,149,150,5740)', kc_level(0), kc_level(149), kc_level(150), kc_level(5740);
select 'level cap', kc_level(10000000);
-- friends hourly cap (5 earning matches) then 0
select 'friends', (kc_award_match('friends',1,1,4,4,false,false))->>'gain' from generate_series(1,7);
