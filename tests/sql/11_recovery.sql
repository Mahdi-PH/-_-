\set ON_ERROR_STOP 1
-- password recovery code: only for secured accounts, shown once (hash stored), recover without a session, wrong-code throttle, code is spent after use
insert into auth.users(id,is_anonymous) values('aaaaaaaa-0000-0000-0000-00000000d001',true),('aaaaaaaa-0000-0000-0000-00000000d002',true) on conflict do nothing;
create temp table rout(step text, r jsonb); grant all on rout to authenticated, anon;
create temp table rcode(c text); grant all on rcode to authenticated, anon;
-- a guest (no password yet) cannot make a code
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000d001',true) \g /dev/null
select kc_save_profile('لاعب','rec_one',0) \g /dev/null
insert into rout select 'guest: new code',kc_recovery_new();
insert into rout select 'secure',kc_account_secure('Secret-123');
insert into rout select 'state before',kc_recovery_state()-'at';
insert into rcode select kc_recovery_new()->>'code';
insert into rout select 'state after',kc_recovery_state()-'at';
commit;
insert into rout select 'code format',to_jsonb(c ~ '^KC-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$') from rcode;
insert into rout select 'stored as bcrypt only',to_jsonb(code_hash like '$2a$%' and position(replace(substr((select c from rcode),4),'-','') in code_hash)=0) from account_recovery where uid='aaaaaaaa-0000-0000-0000-00000000d001';
-- table is not readable by players
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000d001',true) \g /dev/null
insert into rout select 'player reads table',to_jsonb((select count(*) from account_recovery));
commit;
-- recover without a session (anon)
begin; set local role anon;
insert into rout select 'weak new pw',kc_recover('rec_one',(select c from rcode),'x');
insert into rout select 'unknown user',kc_recover('nobody_here','KC-AAAA-BBBB-CCCC','Fresh-pass-1');
insert into rout select 'wrong code',kc_recover('rec_one','KC-AAAA-BBBB-CCCC','Fresh-pass-1');
insert into rout select 'right code, lowercase, no dashes',kc_recover('REC_ONE',lower(replace((select c from rcode),'-','')),'Fresh-pass-1');
insert into rout select 'same code again (spent)',kc_recover('rec_one',(select c from rcode),'Other-pass-2');
commit;
insert into rout select 'new pw stored',to_jsonb(extensions.crypt('Fresh-pass-1',encrypted_password)=encrypted_password) from auth.users where id='aaaaaaaa-0000-0000-0000-00000000d001';
insert into rout select 'code removed after use',to_jsonb(not exists(select 1 from account_recovery where uid='aaaaaaaa-0000-0000-0000-00000000d001'));
-- throttle: 5 wrong tries per username per hour, then even the right code is refused
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000d001',true) \g /dev/null
truncate rcode; insert into rcode select kc_recovery_new()->>'code';
commit;
begin; set local role anon;
insert into rout select 'w1',kc_recover('rec_one','KC-AAAA-AAAA-AAA2','Fresh-pass-9');insert into rout select 'w2',kc_recover('rec_one','KC-AAAA-AAAA-AAA3','Fresh-pass-9');
insert into rout select 'w3',kc_recover('rec_one','KC-AAAA-AAAA-AAA4','Fresh-pass-9');insert into rout select 'w4',kc_recover('rec_one','KC-AAAA-AAAA-AAA5','Fresh-pass-9');
insert into rout select 'w5',kc_recover('rec_one','KC-AAAA-AAAA-AAA6','Fresh-pass-9');
insert into rout select 'right code but throttled',kc_recover('rec_one',(select c from rcode),'Fresh-pass-9');
commit;
-- a new code replaces the old one
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000d001',true) \g /dev/null
insert into rout select 'regenerate',to_jsonb((kc_recovery_new()->>'code')<>(select c from rcode));
commit;
select step, r from rout;
-- expected (in order):
-- guest: new code {"ok":false,"error":"notsecured"} | secure ok | state before {"has":false} | state after {"has":true}
-- code format true | stored as bcrypt only true | player reads table 0
-- weak new pw weak | unknown user invalid | wrong code invalid | right code ok | same code again invalid
-- new pw stored true | code removed after use true | w1..w4 invalid, w5 rate (the spent-code try above was the 1st of 5 wrong tries) | right code but throttled rate | regenerate true
