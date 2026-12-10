\set ON_ERROR_STOP 1
-- admin phase 1: only admins reach the admin functions; reports grouped and closed; warn / mute / ban 7 days / permanent ban / rename;
-- a muted player cannot chat, a banned one cannot chat, play for XP, open or join rooms, queue for ranked; lifting a penalty;
-- the player sees their own penalties and notices; the admin log is append-only; players cannot read penalties or the log directly
insert into auth.users(id,is_anonymous) values('aaaaaaaa-0000-0000-0000-0000000ad001',true),('aaaaaaaa-0000-0000-0000-0000000ad002',true),
  ('aaaaaaaa-0000-0000-0000-0000000ad003',true) on conflict do nothing;
create temp table ao(n serial, step text, r jsonb); grant all on ao to authenticated; grant usage on sequence ao_n_seq to authenticated;
create or replace function pg_temp.as_(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,true) $$;
-- three players: the admin (d001), a troublemaker (d002), a reporter (d003)
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad001') \g /dev/null
select kc_save_profile('المدير','adm_boss',0) \g /dev/null
commit;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad002') \g /dev/null
select kc_save_profile('مزعج','adm_bad',0) \g /dev/null
select kc_tribe_create('قبيلة الاختبار','',0,'open') \g /dev/null
commit;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad003') \g /dev/null
select kc_save_profile('مبلّغ','adm_rep',0) \g /dev/null
insert into ao(step,r) select 'report sent',kc_report_player('aaaaaaaa-0000-0000-0000-0000000ad002','abuse','يسب','chat');
-- not an admin yet: admin functions refuse, kc_admin_me says no
insert into ao(step,r) select 'non-admin: me',kc_admin_me(); commit;
do $$ begin set local role authenticated; perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-0000000ad003',true);
  begin perform kc_admin_reports('open'); insert into ao(step,r) values('non-admin: reports','"allowed"');
  exception when others then insert into ao(step,r) values('non-admin: reports refused',to_jsonb(sqlerrm)); end;
  begin perform kc_admin_act('aaaaaaaa-0000-0000-0000-0000000ad002','ban','x',null); insert into ao(step,r) values('non-admin: act','"allowed"');
  exception when others then insert into ao(step,r) values('non-admin: act refused',to_jsonb(sqlerrm)); end;
  begin insert into admins(uid) values('aaaaaaaa-0000-0000-0000-0000000ad003'); insert into ao(step,r) values('player makes himself admin','"allowed"');
  exception when others then insert into ao(step,r) values('player cannot make himself admin',to_jsonb(sqlerrm)); end; end $$;
-- the owner is added from the dashboard (here: as the database owner)
insert into admins(uid) values('aaaaaaaa-0000-0000-0000-0000000ad001');
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad001') \g /dev/null
insert into ao(step,r) select 'admin: me',kc_admin_me() - 'name' - 'username';
insert into ao(step,r) select 'admin: open reports',(select jsonb_agg(jsonb_build_object('user',x->>'username','reports',x->'reports','reasons',x->'reasons')) from jsonb_array_elements(kc_admin_reports('open')) x);
insert into ao(step,r) select 'admin: detail',(select jsonb_build_object('user',d->'profile'->>'username','reports',jsonb_array_length(d->'reports'),'reporter',d->'reports'->0->>'reporter_user','evidence',d->'reports'->0 ? 'evidence') from (select kc_admin_report_detail('aaaaaaaa-0000-0000-0000-0000000ad002') d) z);
insert into ao(step,r) select 'admin cannot act on himself',kc_admin_act('aaaaaaaa-0000-0000-0000-0000000ad001','ban','x',null);
insert into ao(step,r) select 'a penalty needs a reason',kc_admin_act('aaaaaaaa-0000-0000-0000-0000000ad002','warn','  ',null);
insert into ao(step,r) select 'warn',kc_admin_act('aaaaaaaa-0000-0000-0000-0000000ad002','warn','شتم في الدردشة',null) - 'penalty';
insert into ao(step,r) select 'report closed by the action',(select jsonb_agg((x->>'status')||':'||(x->>'resolution')) from jsonb_array_elements(kc_admin_report_detail('aaaaaaaa-0000-0000-0000-0000000ad002')->'reports') x);
insert into ao(step,r) select 'mute 24 h',kc_admin_act('aaaaaaaa-0000-0000-0000-0000000ad002','mute','شتم متكرر',null) - 'penalty';
commit;
-- the muted player: notices, cannot chat
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad002') \g /dev/null
insert into ao(step,r) select 'player sees warn + mute',(select jsonb_build_object('mute',x->'mute' is not null and x->'mute'<>'null','ban',x->'ban','notices',(select jsonb_agg(n->>'kind') from jsonb_array_elements(x->'notices') n)) from (select kc_my_penalties() x) z);
insert into ao(step,r) select 'mark warn seen',kc_penalty_seen((select (n->>'id')::bigint from jsonb_array_elements(kc_my_penalties()->'notices') n where n->>'kind'='warn'));
insert into ao(step,r) select 'notices after seen',(select jsonb_agg(n->>'kind') from jsonb_array_elements(kc_my_penalties()->'notices') n);
commit;
do $$ begin set local role authenticated; perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-0000000ad002',true);
  begin insert into messages(tribe_id,uid,type,text) values(my_tribe(),'aaaaaaaa-0000-0000-0000-0000000ad002','text','مرحبا'); insert into ao(step,r) values('muted: chat','"allowed"');
  exception when others then insert into ao(step,r) values('muted: chat refused',to_jsonb(sqlerrm)); end;
  begin perform 1 from player_penalties; insert into ao(step,r) values('player reads penalties table rows',to_jsonb((select count(*) from player_penalties)));
  exception when others then insert into ao(step,r) values('player reads penalties table',to_jsonb(sqlerrm)); end;
  begin insert into ao(step,r) values('player reads admin log rows',to_jsonb((select count(*) from admin_log)));
  exception when others then insert into ao(step,r) values('player reads admin log',to_jsonb(sqlerrm)); end; end $$;
-- ban 7 days → nothing works; then lift it
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad001') \g /dev/null
insert into ao(step,r) select 'ban 7 days',kc_admin_act('aaaaaaaa-0000-0000-0000-0000000ad002','ban7','غش',null) - 'penalty';
insert into ao(step,r) select 'active penalties',(select jsonb_agg(x->>'kind' order by x->>'kind') from jsonb_array_elements(kc_admin_penalties()) x);
commit;
do $$ declare f text; begin set local role authenticated; perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-0000000ad002',true);
  foreach f in array array['select kc_award_match(''ai'',10,8,1,2,true,false)','select kc_match_begin(''ai'',null)','select kc_ranked_join()','select kc_claim_daily(gen_random_uuid())',
     'select kc_friend_request(''adm_rep'')','insert into rooms(code,host,settings,players) values(''BANX1'',''aaaaaaaa-0000-0000-0000-0000000ad002'',''{}'',''[]'')',
     'select kc_report_player(''aaaaaaaa-0000-0000-0000-0000000ad003'',''spam'','''',''chat'')'] loop
    begin execute f; insert into ao(step,r) values('banned: '||left(f,40),'"allowed"');
    exception when others then insert into ao(step,r) values('banned refused: '||left(f,40),to_jsonb(sqlerrm)); end; end loop; end $$;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad002') \g /dev/null
insert into ao(step,r) select 'banned player sees the ban',(select jsonb_build_object('ban',x->'ban'->>'reason','until_in_7d',((x->'ban'->>'until')::timestamptz-now()) between interval '6 days 23 hours' and interval '7 days') from (select kc_my_penalties() x) z);
commit;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad001') \g /dev/null
insert into ao(step,r) select 'lift the ban',kc_admin_lift((select (x->>'id')::bigint from jsonb_array_elements(kc_admin_penalties()) x where x->>'kind'='ban'),'خطأ');
insert into ao(step,r) select 'permanent ban',kc_admin_act('aaaaaaaa-0000-0000-0000-0000000ad002','ban','شتم',null) - 'penalty';
commit;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad002') \g /dev/null
insert into ao(step,r) select 'permanent ban has no end date',(select jsonb_build_object('ban',x->'ban' is not null,'until',x->'ban'->'until') from (select kc_my_penalties() x) z);
commit;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad001') \g /dev/null
select kc_admin_lift((select (x->>'id')::bigint from jsonb_array_elements(kc_admin_penalties()) x where x->>'kind'='ban'),'') \g /dev/null
select kc_admin_lift((select (x->>'id')::bigint from jsonb_array_elements(kc_admin_penalties()) x where x->>'kind'='mute'),'') \g /dev/null
commit;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad002') \g /dev/null
insert into ao(step,r) select 'lifted → plays again',to_jsonb(kc_award_match('ai',10,8,1,2,true,false) ? 'gain');
insert into messages(tribe_id,uid,type,text) values(my_tribe(),'aaaaaaaa-0000-0000-0000-0000000ad002','text','عدت');
insert into ao(step,r) select 'lifted → chats again','true'::jsonb;
insert into rooms(code,host,settings,players) values('BANX2','aaaaaaaa-0000-0000-0000-0000000ad002','{}','[]');
insert into ao(step,r) select 'lifted → opens a room again','true'::jsonb; commit;
-- rename: name replaced, old name kept in the log
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ad001') \g /dev/null
insert into ao(step,r) select 'rename',(select jsonb_build_object('ok',x->'ok','new',x->>'name' ~ '^لاعب [0-9]{4}$') from (select kc_admin_act('aaaaaaaa-0000-0000-0000-0000000ad002','rename','اسم مسيء',null) x) z);
insert into ao(step,r) select 'renamed in profile',to_jsonb((select name ~ '^لاعب [0-9]{4}$' from profiles where uid='aaaaaaaa-0000-0000-0000-0000000ad002'));
insert into ao(step,r) select 'log',(select jsonb_agg(x->>'action' order by (x->>'id')::int) from jsonb_array_elements(kc_admin_log(50)) x);
insert into ao(step,r) select 'log keeps the old name',(select to_jsonb(x->'data'->>'old_name') from jsonb_array_elements(kc_admin_log(50)) x where x->>'action'='rename');
insert into ao(step,r) select 'handled reports',(select jsonb_agg(x->>'resolution') from jsonb_array_elements(kc_admin_reports('done')) x);
commit;
do $$ begin begin update admin_log set reason='x'; insert into ao(step,r) values('log edited','"allowed"');
  exception when others then insert into ao(step,r) values('log cannot be edited even by the owner',to_jsonb(sqlerrm)); end;
  begin delete from admin_log; insert into ao(step,r) values('log deleted','"allowed"');
  exception when others then insert into ao(step,r) values('log cannot be deleted',to_jsonb(sqlerrm)); end; end $$;
select n||' '||step||': '||r::text from ao order by n;
