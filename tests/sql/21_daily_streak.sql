-- Daily ARKAN streak (stage 8): 7 days in a row; a missed Baghdad day starts again from day 1; days missed before
-- kc_streak_since() do not count; day 7 gives 3 then a new cycle; the client cannot change its own day.
-- Time passing is simulated as superuser by moving last_date back (same as 07_arkan.sql).
\set ON_ERROR_STOP 1
insert into auth.users values('aaaaaaaa-0000-0000-0000-00000000b001') on conflict do nothing;
delete from profiles where uid='aaaaaaaa-0000-0000-0000-00000000b001';
create temp table st(step text, r jsonb); grant all on st to authenticated;
create or replace function pg_temp.as_me() returns void language sql as $$ select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000b001',false) $$;
create or replace function pg_temp.ago(n int) returns void language sql as $$ update daily_claims set last_date=kc_today()-n where uid='aaaaaaaa-0000-0000-0000-00000000b001' $$;
create or replace function pg_temp.check(name text, ok boolean) returns void language plpgsql as $$ begin raise notice '% %',case when ok then 'PASS' else 'FAIL' end,name; end $$;
select pg_temp.as_me() \g /dev/null
begin; set local role authenticated;
select kc_save_profile('سلسلة','streak_test',0) \g /dev/null
commit;

-- 1) the rule is live (since = long ago): 3 days in a row, miss one, day 5 starts again from day 1
create or replace function kc_streak_since() returns date language sql stable as $$ select date '2000-01-01' $$;
insert into st select 'd1',kc_claim_daily(gen_random_uuid());
select pg_temp.ago(1) \g /dev/null
insert into st select 'd2',kc_claim_daily(gen_random_uuid());
select pg_temp.ago(1) \g /dev/null
insert into st select 'd3',kc_claim_daily(gen_random_uuid());
select pg_temp.ago(2) \g /dev/null
-- day 4 missed
insert into st select 'w_broken',kc_wallet();
insert into st select 'd5_restart',kc_claim_daily(gen_random_uuid());
insert into st select 'w_after',kc_wallet();
select pg_temp.check('3 days in a row reach day 3',(select (r->>'day')::int from st where step='d3')=3);
select pg_temp.check('wallet after a missed day: broken, lost 3, back to day 0, next is day 1',
  (select r->'daily'->>'broken'='true' and (r->'daily'->>'lost')::int=3 and (r->'daily'->>'day')::int=0 and (r->'daily'->>'next')::int=1 and (r->'daily'->>'reward')::int=1 from st where step='w_broken'));
select pg_temp.check('claim after a missed day: day 1, reward 1, reset flag',
  (select (r->>'day')::int=1 and (r->>'reward')::int=1 and r->>'reset'='true' from st where step='d5_restart'));
select pg_temp.check('wallet after the restart claim: no broken notice',(select r->'daily'->>'broken'='false' and (r->'daily'->>'day')::int=1 from st where step='w_after'));

-- 2) 7 days in a row: day 7 pays 3, then a new cycle starts at day 1 without a reset flag
do $$ declare i int; begin for i in 2..8 loop perform pg_temp.ago(1); insert into st select 'c'||i,kc_claim_daily(gen_random_uuid()); end loop; end $$;
select pg_temp.check('day 7 pays 3 ARKAN',(select (r->>'day')::int=7 and (r->>'reward')::int=3 from st where step='c7'));
select pg_temp.check('the day after day 7 is a new day 1, not a break',(select (r->>'day')::int=1 and (r->>'reward')::int=1 and r->>'reset'='false' from st where step='c8'));

-- 3) after a finished cycle a missed day shows no break (the next day is day 1 anyway)
do $$ begin for i in 1..6 loop perform pg_temp.ago(1); perform kc_claim_daily(gen_random_uuid()); end loop; end $$;
select pg_temp.ago(3) \g /dev/null
insert into st select 'w_after7',kc_wallet();
select pg_temp.check('missed days after day 7: no break notice, next is day 1',(select r->'daily'->>'broken'='false' and (r->'daily'->>'next')::int=1 from st where step='w_after7'));

-- 4) update day: days missed before kc_streak_since() do not count, so the player continues from their day
create or replace function kc_streak_since() returns date language sql stable as $$ select kc_today() $$;
update daily_claims set day=4 where uid='aaaaaaaa-0000-0000-0000-00000000b001';
select pg_temp.ago(5) \g /dev/null
insert into st select 'w_grace',kc_wallet(); insert into st select 'grace',kc_claim_daily(gen_random_uuid());
select pg_temp.check('on the update day a player who missed days keeps their place (day 4 → day 5)',
  (select r->'daily'->>'broken'='false' and (r->'daily'->>'next')::int=5 from st where step='w_grace') and (select (r->>'day')::int=5 and r->>'reset'='false' from st where step='grace'));
create or replace function kc_streak_since() returns date language sql stable as $$ select kc_today()-1 $$;
select pg_temp.ago(2) \g /dev/null
insert into st select 'w_day_after',kc_wallet();
select pg_temp.check('the day after the update, a missed update day breaks the streak',(select r->'daily'->>'broken'='true' and (r->'daily'->>'next')::int=1 from st where step='w_day_after'));

-- 5) the client cannot set its own day or date
begin; set local role authenticated;
do $$ begin update daily_claims set day=6,last_date=kc_today()-1 where uid=auth.uid(); exception when insufficient_privilege then null; end $$;
do $$ begin insert into daily_claims(uid,day,last_date) values(auth.uid(),6,kc_today()-1) on conflict(uid) do update set day=6; exception when insufficient_privilege then null; end $$;
commit;
select pg_temp.check('the client cannot change its streak day or date',
  (select day=5 and last_date=kc_today()-2 from daily_claims where uid='aaaaaaaa-0000-0000-0000-00000000b001'));
select pg_temp.check('ARKAN ledger matches the balance',(select sum(delta) from arkan_tx where uid='aaaaaaaa-0000-0000-0000-00000000b001')=(select arkan from profiles where uid='aaaaaaaa-0000-0000-0000-00000000b001'));

-- restore the real rule date
create or replace function kc_streak_since() returns date language sql stable as $$ select date '2026-12-11' $$;
