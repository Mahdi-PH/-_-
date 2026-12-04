\set ON_ERROR_STOP 1
-- stage 5a: word filter on the server, 5 messages per 10 s, blocking, reporting, and tribes locked down
-- (a plain member cannot change the tribe; the leader can change only name/description/emblem/privacy; members and leader move only through functions)
insert into auth.users(id,is_anonymous) values('aaaaaaaa-0000-0000-0000-00000000e101',true),('aaaaaaaa-0000-0000-0000-00000000e102',true),('aaaaaaaa-0000-0000-0000-00000000e103',true) on conflict do nothing;
create temp table sout(n serial, step text, r jsonb); grant all on sout to authenticated, anon; grant usage on sequence sout_n_seq to authenticated, anon;
create temp table stid(id uuid, code text); grant all on stid to authenticated;
-- L creates a tribe, M joins it, O stays outside
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e101',true) \g /dev/null
select kc_save_profile('القائد','sf_leader',0) \g /dev/null
insert into stid select (r->'tribe'->>'id')::uuid, r->'tribe'->>'code' from (select kc_tribe_create('حراس الأمان','',0,'open') r) x;
insert into sout(step,r) select 'leader role',to_jsonb(role) from profiles where uid=auth.uid();
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e102',true) \g /dev/null
select kc_save_profile('العضو','sf_member',0) \g /dev/null
insert into sout(step,r) select 'join',to_jsonb((kc_tribe_join(null,(select code from stid)))->'tribe' is not null);
commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e103',true) \g /dev/null
select kc_save_profile('الغريب','sf_out',0) \g /dev/null
commit;
-- a plain member tries to change the tribe directly
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e102',true) \g /dev/null
do $$ declare n int; begin
  update tribes set name='مخترق' where id=(select id from stid); get diagnostics n=row_count; insert into sout(step,r) values('member: rename rows',to_jsonb(n));
  update tribes set leader=auth.uid(), matches=99, wins=99 where id=(select id from stid); get diagnostics n=row_count; insert into sout(step,r) values('member: leader/xp rows',to_jsonb(n));
  delete from tribes where id=(select id from stid); get diagnostics n=row_count; insert into sout(step,r) values('member: delete rows',to_jsonb(n));
  begin insert into tribes(code,name,leader) values('HACK01','قبيلة مزيفة',auth.uid()); insert into sout(step,r) values('member: insert tribe','"allowed"');
  exception when others then insert into sout(step,r) values('member: insert tribe','"denied"'); end;
  update profiles set role='leader' where uid=auth.uid(); update profiles set tribe_id=null where uid=auth.uid();
end $$;
insert into sout(step,r) select 'member: own role/tribe after edits',jsonb_build_object('role',role,'in_tribe',tribe_id=(select id from stid)) from profiles where uid=auth.uid();
-- filter: a message sent straight to the table, with a fake name
insert into messages(tribe_id,uid,name,av,type,text) values((select id from stid),auth.uid(),'مزيف',7,'text','انت غبي fuck');
insert into sout(step,r) select 'direct insert: stored as',jsonb_build_object('text',text,'name',name) from messages where uid=auth.uid() and type='text' order by created_at desc limit 1;
-- 5 per 10 seconds (the join message and the one above already count)
do $$ declare ok int:=0; begin
  for i in 1..10 loop begin insert into messages(tribe_id,uid,type,text) values((select id from stid),auth.uid(),'text','رسالة '||i); ok:=ok+1;
    exception when others then insert into sout(step,r) values('rate: error after '||ok||' more',to_jsonb(sqlerrm)); exit; end; end loop; end $$;
insert into sout(step,r) select 'rate: messages in 10 s',to_jsonb(count(*)) from messages where uid=auth.uid();
commit;
insert into sout(step,r) select 'tribe after member edits',jsonb_build_object('name',name,'leader_is_L',leader='aaaaaaaa-0000-0000-0000-00000000e101','matches',matches,'wins',wins) from tribes where id=(select id from stid);
-- an outsider
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e103',true) \g /dev/null
update profiles set tribe_id=(select id from stid), role='leader' where uid=auth.uid();
insert into sout(step,r) select 'outsider: tribe after self-assign',to_jsonb(tribe_id is null) from profiles where uid=auth.uid();
do $$ begin insert into messages(tribe_id,uid,type,text) values((select id from stid),auth.uid(),'text','hi'); insert into sout(step,r) values('outsider: post','"allowed"');
  exception when others then insert into sout(step,r) values('outsider: post','"denied"'); end $$;
insert into sout(step,r) select 'outsider: reads',to_jsonb(count(*)) from messages where tribe_id=(select id from stid);
commit;
-- the leader: only name / description / emblem / privacy change
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e101',true) \g /dev/null
update tribes set name='الحراس الجدد', descr='وصف', emblem=2, privacy='code', matches=500, wins=9, leader='aaaaaaaa-0000-0000-0000-00000000e102', code='HACKED' where id=(select id from stid);
do $$ begin update tribes set name='ab' where id=(select id from stid); insert into sout(step,r) values('leader: 2-letter name','"allowed"');
  exception when others then insert into sout(step,r) values('leader: 2-letter name',to_jsonb(sqlerrm)); end $$;
-- blocking: L stops seeing M
insert into sout(step,r) select 'L sees M before block',to_jsonb(count(*)>0) from messages where uid='aaaaaaaa-0000-0000-0000-00000000e102';
insert into player_blocks(uid,blocked) values(auth.uid(),'aaaaaaaa-0000-0000-0000-00000000e102');
insert into sout(step,r) select 'L sees M after block',to_jsonb(count(*)) from messages where uid='aaaaaaaa-0000-0000-0000-00000000e102';
do $$ begin insert into player_blocks(uid,blocked) values('aaaaaaaa-0000-0000-0000-00000000e103','aaaaaaaa-0000-0000-0000-00000000e102'); insert into sout(step,r) values('block for someone else','"allowed"');
  exception when others then insert into sout(step,r) values('block for someone else','"denied"'); end $$;
-- reporting
insert into sout(step,r) select 'report',kc_report_player('aaaaaaaa-0000-0000-0000-00000000e102','abuse','شتم','chat');
insert into sout(step,r) select 'report again',kc_report_player('aaaaaaaa-0000-0000-0000-00000000e102','spam',null,'chat');
insert into sout(step,r) select 'report self',kc_report_player(auth.uid(),'abuse',null,null);
insert into sout(step,r) select 'report bad reason',kc_report_player('aaaaaaaa-0000-0000-0000-00000000e103','hate',null,null);
insert into sout(step,r) select 'players read reports',to_jsonb(count(*)) from player_reports;
commit;
insert into sout(step,r) select 'tribe after leader edits',jsonb_build_object('name',name,'descr',descr,'emblem',emblem,'privacy',privacy,'matches',matches,'wins',wins,'leader_is_L',leader='aaaaaaaa-0000-0000-0000-00000000e101','code_kept',code<>'HACKED') from tribes where id=(select id from stid);
insert into sout(step,r) select 'report evidence (M''s latest messages)',jsonb_build_object('n',jsonb_array_length(evidence),'has_text',evidence::text like '%*** ****%') from player_reports where target='aaaaaaaa-0000-0000-0000-00000000e102';
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e102',true) \g /dev/null
insert into sout(step,r) select 'M still sees own messages',to_jsonb(count(*)>0) from messages where uid=auth.uid();
commit;
-- the same sentences as tests/safety_test.py
insert into sout(step,r) select 'clean: '||s,to_jsonb(kc_clean(s)) from unnest(array['يا كلب، انت غبي!!','والطيز fuuuuck you','SH1T ass class 455 Nigeria','بعير عيره كس عكس بكس زمالة',
  'الغبيات قحبة شرمووووطة','نايك بنيك الكواد گواد غـــبـــيّ','مرحبا يا أبطال، السؤال صعب','assets dickens peacock grape classic','you idiot, stupid crap']) s;
-- leaving: the leader's place passes on; the last member's leaving removes the tribe
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e101',true) \g /dev/null
select kc_tribe_leave() \g /dev/null
commit;
insert into sout(step,r) select 'after L leaves',jsonb_build_object('leader_is_M',leader='aaaaaaaa-0000-0000-0000-00000000e102','M_role',(select role from profiles where uid='aaaaaaaa-0000-0000-0000-00000000e102')) from tribes where id=(select id from stid);
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000e102',true) \g /dev/null
select kc_tribe_leave() \g /dev/null
commit;
insert into sout(step,r) select 'after M leaves: tribe gone',to_jsonb(not exists(select 1 from tribes where id=(select id from stid)));
select step||' '||r::text from sout order by n;
-- expected (in order):
-- leader role "leader" | join true | member: rename rows 0 | member: leader/xp rows 0 | member: delete rows 0 | member: insert tribe "denied"
-- member: own role/tribe after edits {"role": "member", "in_tribe": true} | direct insert: stored as {"name": "العضو", "text": "انت *** ****"}
-- rate: error after 3 more "rate" | rate: messages in 10 s 5 | tribe after member edits {name حراس الأمان, leader_is_L true, matches 0, wins 0}
-- outsider: tribe after self-assign true | outsider: post "denied" | outsider: reads 0 | leader: 2-letter name "invalid"
-- L sees M before block true | L sees M after block 0 | block for someone else "denied"
-- report {"ok": true} | report again already | report self invalid | report bad reason invalid | players read reports 0
-- tribe after leader edits {name الحراس الجدد, descr وصف, emblem 2, privacy code, matches 0, wins 0, leader_is_L true, code_kept true}
-- report evidence {"n": 5, "has_text": true} | M still sees own messages true | clean: … (same results as tests/safety_test.py)
-- after L leaves {"leader_is_M": true, "M_role": "leader"} | after M leaves: tribe gone true
