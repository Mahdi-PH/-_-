\set ON_ERROR_STOP 1
-- tutorial reward: +50 XP once per account; it does not count as a match (matches, wins, weekly XP untouched)
insert into auth.users(id,is_anonymous) values('aaaaaaaa-0000-0000-0000-00000000e001',true) on conflict do nothing;
create temp table tout(step text, r jsonb); grant all on tout to authenticated, anon;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e001',true) \g /dev/null
insert into tout select 'no profile',kc_tutorial_reward();
select kc_save_profile('متعلم','tut_one',0) \g /dev/null
insert into tout select 'first',kc_tutorial_reward()-'before';
insert into tout select 'second',kc_tutorial_reward();
commit;
insert into tout select 'profile',jsonb_build_object('xp',xp,'matches',coalesce(matches,0),'wins',coalesce(wins,0),'week_xp',coalesce(week_xp,0)) from profiles where uid='aaaaaaaa-0000-0000-0000-00000000e001';
insert into tout select 'log rows',to_jsonb((select count(*) from xp_log where uid='aaaaaaaa-0000-0000-0000-00000000e001' and reason='tutorial'));
select step||' '||r::text from tout;
-- expected (in order):
-- no profile {"ok":false,"error":"noprofile"} | first {"ok":true,"xp":50,"gain":50} | second {"ok":false,"xp":50,"error":"already"}
-- profile {"xp":50,"wins":0,"week_xp":0,"matches":0} | log rows 1
