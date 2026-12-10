\set ON_ERROR_STOP 1
-- admin phase 3: question fixes (fix / keep / delete / unfix) reach the players' list, fixed questions are no longer hidden,
-- answers per question counted from counted matches only; economy figures; chat words added / switched off (and kept over a
-- re-run of the word sync); tribe rename / clear description / dissolve (members freed); all refused to players; all logged
insert into auth.users(id,is_anonymous) values('aaaaaaaa-0000-0000-0000-0000000ac001',true),('aaaaaaaa-0000-0000-0000-0000000ac002',true),('aaaaaaaa-0000-0000-0000-0000000ac003',true),('aaaaaaaa-0000-0000-0000-0000000ac004',true) on conflict do nothing;
create temp table co(n serial, step text, r jsonb); create temp table tk(id uuid); grant all on tk to authenticated; grant all on co to authenticated; grant usage on sequence co_n_seq to authenticated;
create or replace function pg_temp.as_(u text) returns void language sql as $$ select set_config('request.jwt.claim.sub',u,true) $$;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ac001') \g /dev/null
select kc_save_profile('المدير','ct_boss',0) \g /dev/null
commit;
-- three players report the same question (with its options) → hidden
do $$ declare u text; i int:=1; begin foreach u in array array['aaaaaaaa-0000-0000-0000-0000000ac002','aaaaaaaa-0000-0000-0000-0000000ac003','aaaaaaaa-0000-0000-0000-0000000ac004'] loop
  perform set_config('request.jwt.claim.sub',u,true); set local role authenticated;
  perform kc_save_profile('لاعب '||i,'ct_p'||i,0);
  perform kc_report_question('ما عاصمة أستراليا؟','geo',1,'سيدني','wrong',case when i=1 then 'العاصمة كانبرا' end,array['سيدني','كانبرا','ملبورن','بيرث']);
  reset role; i:=i+1; end loop; end $$;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ac002') \g /dev/null
insert into co(step,r) select 'hidden after 3 reports', to_jsonb(kc_hidden_questions());
insert into co(step,r) select 'player: fixes list (empty)', kc_question_fixes();
insert into co(step,r) select 'player: tribe created', to_jsonb(kc_tribe_create('نسور الفرات','وصف عادي',0,'open')->'tribe' is not null);
commit;
do $$ begin set local role authenticated; perform set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-0000000ac002',true);
  begin perform kc_admin_questions('open'); insert into co(step,r) values('player: questions','"allowed"'); exception when others then insert into co(step,r) values('player: questions refused',to_jsonb(sqlerrm)); end;
  begin perform kc_admin_qfix('ما عاصمة أستراليا؟','delete'); insert into co(step,r) values('player: qfix','"allowed"'); exception when others then insert into co(step,r) values('player: qfix refused',to_jsonb(sqlerrm)); end;
  begin perform kc_admin_word('كلمة','add','a'); insert into co(step,r) values('player: word','"allowed"'); exception when others then insert into co(step,r) values('player: word refused',to_jsonb(sqlerrm)); end;
  begin perform kc_admin_tribe(my_tribe(),'dissolve','x'); insert into co(step,r) values('player: tribe','"allowed"'); exception when others then insert into co(step,r) values('player: tribe refused',to_jsonb(sqlerrm)); end;
  begin perform kc_admin_economy(7); insert into co(step,r) values('player: economy','"allowed"'); exception when others then insert into co(step,r) values('player: economy refused',to_jsonb(sqlerrm)); end; end $$;
insert into admins(uid) values('aaaaaaaa-0000-0000-0000-0000000ac001');
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ac001') \g /dev/null
insert into co(step,r) select 'open question reports', (select jsonb_agg(jsonb_build_object('q',x->>'q','players',x->'players','opts',x->'opts','hidden',x->'hidden','notes',jsonb_array_length(x->'notes'))) from jsonb_array_elements(kc_admin_questions('open')) x);
insert into co(step,r) select 'fix needs the right answer', kc_admin_qfix('ما عاصمة أستراليا؟','fix','ما عاصمة أستراليا؟','',null);
insert into co(step,r) select 'wrong answers must be 3 and differ from the right one', kc_admin_qfix('ما عاصمة أستراليا؟','fix',null,'كانبرا',array['كانبرا','سيدني','بيرث']);
insert into co(step,r) select 'fix: answer كانبرا', kc_admin_qfix('ما عاصمة أستراليا؟','fix','ما عاصمة أستراليا؟','كانبرا',null);
commit;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ac003') \g /dev/null
insert into co(step,r) select 'players get the fix', kc_question_fixes();
insert into co(step,r) select 'fixed → no longer hidden', to_jsonb(kc_hidden_questions());
commit;
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ac001') \g /dev/null
insert into co(step,r) select 'reports closed', kc_admin_questions('open');
insert into co(step,r) select 'delete another question', kc_admin_qfix('سؤال سيئ؟','delete');
insert into co(step,r) select 'fixes view', (select jsonb_agg(jsonb_build_object('q',x->>'q','del',x->'del','a',x->'a') order by x->>'q') from jsonb_array_elements(kc_admin_questions('fixes')) x);
insert into co(step,r) select 'unfix', kc_admin_qfix('سؤال سيئ؟','unfix');
insert into co(step,r) select 'fixes after unfix', (select jsonb_agg(x->>'q') from jsonb_array_elements(kc_question_fixes()) x);
commit;
-- answers per question: only from a match the server counted
update match_tickets set created_at=now()-interval '2 minutes';
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ac003') \g /dev/null
select kc_award_match('ai',2,3,1,2,true,false,null,0,0,false,null,'[["س1",1,"geo"],["س2",0,"geo"]]') \g /dev/null
commit;
insert into co(step,r) select 'no ticket → no answer stats', to_jsonb((select count(*) from question_stats));
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ac003') \g /dev/null
insert into tk select kc_match_begin('ai',null);
insert into co(step,r) select 'ticket', to_jsonb((select id from tk) is not null);
commit;
update match_tickets set created_at=now()-interval '2 minutes';
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ac003') \g /dev/null
select kc_award_match('ai',2,3,1,2,true,false,(select id from tk),0,0,false,'{"geo":[2,1]}','[["س1",1,"geo"],["س2",0,"geo"],["س1",1,"geo"],"bad",["",1]]') \g /dev/null
commit;
insert into co(step,r) select 'counted match → answers counted once per question', (select jsonb_agg(jsonb_build_object('q',qtext,'asked',asked,'correct',correct) order by qtext) from question_stats);
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ac001') \g /dev/null
insert into co(step,r) select 'hardest list needs 10 answers', kc_admin_questions('hard');
-- economy
insert into co(step,r) select 'economy', (select jsonb_build_object('days',e->'days','keys',(select jsonb_agg(k order by k) from jsonb_object_keys(e) k)) from (select kc_admin_economy(30) e) z);
-- words
insert into co(step,r) select 'add a word', kc_admin_word('خرنگعيم','add','a');
insert into co(step,r) select 'the new word is cleaned', kc_admin_word_test('انت خرنگعيم');
insert into co(step,r) select 'switch a built-in word off', kc_admin_word('غبي','remove');
insert into co(step,r) select 'switched off → not cleaned', kc_admin_word_test('انت غبي');
commit;
-- the word sync of the next deploy keeps both
do $$ declare src text:='غبي:a كلب:a'; begin
  create temp table _w on commit drop as select split_part(x,':',1) w, split_part(x,':',2) mode from unnest(string_to_array(trim(src),' ')) x where x<>'';
  insert into chat_words(w,mode) select w,mode from _w where w not in (select w from chat_words_off) on conflict (w) do update set mode=excluded.mode where not chat_words.by_admin;
  delete from chat_words where not by_admin and (w not in (select w from _w) or w in (select w from chat_words_off)); end $$;
insert into co(step,r) select 'after a deploy: added word kept, switched-off word still off', to_jsonb((select array_agg(w order by w) from chat_words where w in ('غبي','خرنگعيم','كلب')));
begin; set local role authenticated; select pg_temp.as_('aaaaaaaa-0000-0000-0000-0000000ac001') \g /dev/null
insert into co(step,r) select 'restore the built-in word (back with the next deploy)', kc_admin_word('غبي','restore');
-- tribes
insert into co(step,r) select 'tribes list', (select jsonb_agg(jsonb_build_object('name',x->>'name','members',x->'members','leader',x->>'leader_user','bad',x->'bad')) from jsonb_array_elements(kc_admin_tribes('')) x);
insert into co(step,r) select 'tribe action needs a reason', kc_admin_tribe((select (x->>'id')::uuid from jsonb_array_elements(kc_admin_tribes('نسور')) x),'rename','');
insert into co(step,r) select 'rename tribe', (select jsonb_build_object('ok',r->'ok','name',(r->>'name') ~ '^قبيلة [0-9]{4}$') from (select kc_admin_tribe((select (x->>'id')::uuid from jsonb_array_elements(kc_admin_tribes('نسور')) x),'rename','اسم مخالف') r) z);
insert into co(step,r) select 'clear description', kc_admin_tribe((select (x->>'id')::uuid from jsonb_array_elements(kc_admin_tribes('قبيلة')) x),'cleardesc','وصف مخالف');
insert into co(step,r) select 'dissolve', kc_admin_tribe((select (x->>'id')::uuid from jsonb_array_elements(kc_admin_tribes('قبيلة')) x),'dissolve','قبيلة مسيئة') - 'name';
insert into co(step,r) select 'log', (select jsonb_agg(x->>'action' order by (x->>'id')::int) from jsonb_array_elements(kc_admin_log(50)) x);
commit;
insert into co(step,r) select 'member freed, tribe gone, its chat gone', to_jsonb(array[(select tribe_id is null from profiles where username='ct_p1'),not exists(select 1 from tribes),not exists(select 1 from messages)]);
select n||' '||step||': '||r::text from co order by n;
