\set ON_ERROR_STOP 1
-- admin phase 2: overview numbers (players, new accounts, matches by mode, hours, daily rows, categories), player search and page,
-- ARKAN adjust (limits, reason, never below zero, logged); a player reaches none of it and cannot read match_log
insert into auth.users(id,is_anonymous) values('aaaaaaaa-0000-0000-0000-0000000af001',true),('aaaaaaaa-0000-0000-0000-0000000af002',true),('aaaaaaaa-0000-0000-0000-0000000af003',true) on conflict do nothing;
create temp table so(n serial, step text, r jsonb); grant all on so to authenticated; grant usage on sequence so_n_seq to authenticated;
create or replace function pg_temp.as_(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,true) $$;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000af001') \g /dev/null
select kc_save_profile('المدير','st_boss',0) \g /dev/null
commit;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000af002') \g /dev/null
select kc_save_profile('لاعب نشيط','st_active',0) \g /dev/null
select kc_award_match('ai',12,6,1,2,true,false,kc_match_begin('ai',null),6,1,false,'{"geo":[10,4],"sci":[8,7]}') \g /dev/null
select kc_award_match('ai',8,4,2,2,false,false) \g /dev/null
insert into so(step,r) select 'player: overview refused','"allowed"' where false;
commit;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000af003') \g /dev/null
select kc_save_profile('لاعب ثاني','st_second',0) \g /dev/null
select kc_award_match('friends',5,3,2,3,false,false) \g /dev/null
commit;
do $$ begin set local role authenticated; perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-0000000af003',true);
  begin perform kc_admin_overview(7); insert into so(step,r) values('player: overview','"allowed"'); exception when others then insert into so(step,r) values('player: overview refused',to_jsonb(sqlerrm)); end;
  begin perform kc_admin_players('st'); insert into so(step,r) values('player: search','"allowed"'); exception when others then insert into so(step,r) values('player: search refused',to_jsonb(sqlerrm)); end;
  begin perform kc_admin_arkan('aaaaaaaa-0000-0000-0000-0000000af003',50,'x'); insert into so(step,r) values('player: arkan','"allowed"'); exception when others then insert into so(step,r) values('player: arkan to himself refused',to_jsonb(sqlerrm)); end;
  insert into so(step,r) values('player reads match_log rows',to_jsonb((select count(*) from match_log))); end $$;
insert into admins(uid) values('aaaaaaaa-0000-0000-0000-0000000af001');
-- category totals as the server keeps them after real (45 s+) matches
insert into player_stats(uid,cats) values('aaaaaaaa-0000-0000-0000-0000000af002','{"geo":[10,4],"sci":[8,7]}') on conflict(uid) do update set cats=excluded.cats;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000af001') \g /dev/null
insert into so(step,r) select 'overview 7 days', (select jsonb_build_object('players',o->'players','new',o->'new','matches',o->'matches','modes',o->'modes','hours',jsonb_array_length(o->'hours'),
   'hours_sum',(select sum(v::int) from jsonb_array_elements_text(o->'hours') v),'daily_rows',jsonb_array_length(o->'daily'),'today_players',o->'daily'->-1->'players','today_new',o->'daily'->-1->'new',
   'active_today',o->'active_today','weakest_cat',o->'cats'->0->>'cat','days',o->'days') from (select kc_admin_overview(7) o) z);
insert into so(step,r) select 'overview 30 days has 30 daily rows', to_jsonb(jsonb_array_length(kc_admin_overview(30)->'daily'));
insert into so(step,r) select 'overview: odd range → 7', kc_admin_overview(5)->'days';
insert into so(step,r) select 'search by part of the username', (select jsonb_agg(x->>'username' order by x->>'username') from jsonb_array_elements(kc_admin_players('st_')) x);
insert into so(step,r) select 'search by name', (select jsonb_agg(x->>'username') from jsonb_array_elements(kc_admin_players('نشيط')) x);
insert into so(step,r) select 'empty search', kc_admin_players('  ');
insert into so(step,r) select 'player page', (select jsonb_build_object('user',d->'profile'->>'username','level',d->'profile'->'level','matches',jsonb_array_length(d->'matches_list'),
   'first_match',(d->'matches_list'->-1)-'at'-'secs','has_secs',(d->'matches_list'->-1->'secs') is not null,'matches_24h',d->'signals'->'matches_24h','joined',(d->'profile'->>'joined') is not null)
   from (select kc_admin_player('aaaaaaaa-0000-0000-0000-0000000af002') d) z);
insert into so(step,r) select 'arkan: zero refused', kc_admin_arkan('aaaaaaaa-0000-0000-0000-0000000af002',0,'x');
insert into so(step,r) select 'arkan: over 100 refused', kc_admin_arkan('aaaaaaaa-0000-0000-0000-0000000af002',500,'x');
insert into so(step,r) select 'arkan: reason needed', kc_admin_arkan('aaaaaaaa-0000-0000-0000-0000000af002',10,' ');
insert into so(step,r) select 'arkan: +10', kc_admin_arkan('aaaaaaaa-0000-0000-0000-0000000af002',10,'تعويض عن خلل');
insert into so(step,r) select 'arkan: below zero refused', kc_admin_arkan('aaaaaaaa-0000-0000-0000-0000000af002',-100,'خطأ');
insert into so(step,r) select 'arkan: -4', kc_admin_arkan('aaaaaaaa-0000-0000-0000-0000000af002',-4,'تصحيح');
insert into so(step,r) select 'arkan history on the page', (select jsonb_agg(jsonb_build_object('d',x->'delta','r',x->>'reason')) from jsonb_array_elements(kc_admin_player('aaaaaaaa-0000-0000-0000-0000000af002')->'arkan_tx') x where x->>'reason'='admin');
insert into so(step,r) select 'log', (select jsonb_agg(jsonb_build_object('a',x->>'action','d',x->'data'->'delta') order by (x->>'id')::int) from jsonb_array_elements(kc_admin_log(20)) x);
commit;
select n||' '||step||': '||r::text from so order by n;
