\set ON_ERROR_STOP 1
-- question reports: insert-only for players, one per player per question, 20 a day, hidden at 3 distinct reporters, rejected reports stop counting
insert into auth.users(id,is_anonymous) values('aaaaaaaa-0000-0000-0000-00000000e001',false),('aaaaaaaa-0000-0000-0000-00000000e002',false),('aaaaaaaa-0000-0000-0000-00000000e003',false) on conflict do nothing;
create temp table qout(step text, r jsonb); grant all on qout to authenticated, anon;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e001',true) \g /dev/null
insert into qout select 'bad reason',kc_report_question('س1؟','geo',1,'أ','nonsense',null);
insert into qout select 'report 1',kc_report_question('س1؟','geo',1,'أ','wrong','الإجابة الصحيحة ب');
insert into qout select 'same player again',kc_report_question('س1؟','geo',1,'أ','typo',null);
insert into qout select 'player reads reports',to_jsonb((select count(*) from question_reports));
commit;
\set ON_ERROR_STOP 0
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e001',true) \g /dev/null
update question_reports set status='rejected'; insert into question_reports(qtext,reason,uid) values('x','wrong','aaaaaaaa-0000-0000-0000-00000000e001');
rollback;
\set ON_ERROR_STOP 1
insert into qout select 'direct writes blocked',to_jsonb((select count(*) from question_reports where status='open' and qtext='س1؟'));
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e002',true) \g /dev/null
insert into qout select 'report 2',kc_report_question('س1؟','geo',1,'أ','wrong',null);
insert into qout select 'hidden after 2',to_jsonb(kc_hidden_questions());
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e003',true) \g /dev/null
insert into qout select 'report 3',kc_report_question('س1؟','geo',1,'أ','unclear',null);
commit;
begin; set local role anon; insert into qout select 'hidden after 3 (anon)',to_jsonb(kc_hidden_questions()); commit;
update question_reports set status='rejected' where qtext='س1؟' and uid='aaaaaaaa-0000-0000-0000-00000000e003';
insert into qout select 'one rejected → back',to_jsonb(kc_hidden_questions());
-- daily limit
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e002',true) \g /dev/null
select kc_report_question('حد '||g||'؟','geo',1,'أ','typo',null) from generate_series(1,19) g \g /dev/null
insert into qout select '21st report today',kc_report_question('حد 99؟','geo',1,'أ','typo',null);
commit;
select step, r from qout;
-- expected: bad reason invalid | report 1 ok | same player again already | player reads reports 0 | direct writes blocked 1 | report 2 ok
-- hidden after 2 [] | report 3 ok | hidden after 3 ["س1؟"] | one rejected → back [] | 21st report today limit
