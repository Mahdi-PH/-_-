\set ON_ERROR_STOP 1
-- names: a bad word in a player name, a username or a tribe name is refused (through the functions and through direct table writes);
-- a tribe description is cleaned with stars; clean names pass
insert into auth.users(id,is_anonymous) values('aaaaaaaa-0000-0000-0000-00000000a301',true) on conflict do nothing;
create temp table nout(n serial, step text, r jsonb); grant all on nout to authenticated; grant usage on sequence nout_n_seq to authenticated;
create temp table ntid(id uuid); grant all on ntid to authenticated;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000a301',true) \g /dev/null
do $$ begin perform kc_save_profile('انت غبي','nm_one',0); insert into nout(step,r) values('new profile, bad name','"allowed"');
  exception when others then insert into nout(step,r) values('new profile, bad name',to_jsonb(sqlerrm)); end $$;
do $$ begin perform kc_save_profile('لاعب','fuck_123',0); insert into nout(step,r) values('new profile, bad username','"allowed"');
  exception when others then insert into nout(step,r) values('new profile, bad username',to_jsonb(sqlerrm)); end $$;
select kc_save_profile('لاعب نظيف','nm_one',0) \g /dev/null
insert into nout(step,r) select 'clean profile saved',to_jsonb(name) from profiles where uid=auth.uid();
do $$ begin update profiles set name='شرموطة' where uid=auth.uid(); insert into nout(step,r) values('direct rename to a bad word','"allowed"');
  exception when others then insert into nout(step,r) values('direct rename to a bad word',to_jsonb(sqlerrm)); end $$;
do $$ begin perform kc_tribe_create('قبيلة الكواد','',0,'open'); insert into nout(step,r) values('tribe with a bad name','"allowed"');
  exception when others then insert into nout(step,r) values('tribe with a bad name',to_jsonb(sqlerrm)); end $$;
insert into ntid select (kc_tribe_create('النسور','وصف فيه كلمة غبي هنا',0,'open')->'tribe'->>'id')::uuid;
insert into nout(step,r) select 'clean tribe, description cleaned',jsonb_build_object('name',name,'descr',descr) from tribes where id=(select id from ntid);
do $$ begin update tribes set name='fuck you' where id=(select id from ntid); insert into nout(step,r) values('leader renames tribe to a bad word','"allowed"');
  exception when others then insert into nout(step,r) values('leader renames tribe to a bad word',to_jsonb(sqlerrm)); end $$;
update tribes set name='النسور الذهبية' where id=(select id from ntid);
insert into nout(step,r) select 'clean rename ok',to_jsonb(name) from tribes where id=(select id from ntid);
commit;
select step||' '||r::text from nout order by n;
-- expected: bad name "badname" | bad username "badname" | clean profile saved "لاعب نظيف" | direct rename "badname" | tribe bad name "badname"
-- clean tribe {"name": "النسور", "descr": "وصف فيه كلمة *** هنا"} | leader rename "badname" | clean rename ok "النسور الذهبية"
