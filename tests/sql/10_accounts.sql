\set ON_ERROR_STOP 1
-- accounts: secure a guest with a password, uniqueness, username change moves the login, password change + throttle
insert into auth.users(id,is_anonymous) values('aaaaaaaa-0000-0000-0000-00000000c001',true),('aaaaaaaa-0000-0000-0000-00000000c002',true) on conflict do nothing;
create temp table out(step text, r jsonb); grant all on out to authenticated, anon;
begin; set local role anon; insert into out select 'anon: username free (new)',to_jsonb(kc_username_free('acc_one')); insert into out select 'anon: bad username',to_jsonb(kc_username_free('1x')); commit;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000c001',true) \g /dev/null
select kc_save_profile('لاعب','acc_one',0) \g /dev/null
insert into out select 'state before',kc_account_state();
insert into out select 'secure weak',kc_account_secure('123');
insert into out select 'secure ok',kc_account_secure('Secret-123');
insert into out select 'secure again',kc_account_secure('Other-999');
insert into out select 'state after',kc_account_state();
commit;
insert into out select 'auth row',jsonb_build_object('email',email,'anon',is_anonymous,'confirmed',email_confirmed_at is not null,'bcrypt',encrypted_password like '$2a$%','pw ok',extensions.crypt('Secret-123',encrypted_password)=encrypted_password,'tokens',confirmation_token='' and recovery_token='') from auth.users where id='aaaaaaaa-0000-0000-0000-00000000c001';
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000c002',true) \g /dev/null
insert into out select 'other: username taken?',to_jsonb(kc_username_free('ACC_ONE'));
insert into out select 'other: own free',to_jsonb(kc_username_free('acc_two'));
commit;
\set ON_ERROR_STOP 0
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000c002',true) \g /dev/null
select kc_save_profile('ثاني','Acc_One',0);
rollback;
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000c002',true) \g /dev/null
select kc_save_profile('ثاني','bad name!',0);
rollback;
\set ON_ERROR_STOP 1
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000c001',true) \g /dev/null
select kc_save_profile('لاعب','acc_renamed',0) \g /dev/null
commit;
insert into out select 'login follows rename',to_jsonb(email) from auth.users where id='aaaaaaaa-0000-0000-0000-00000000c001';
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000c001',true) \g /dev/null
insert into out select 'change: wrong old',kc_account_password('nope','New-pass-1');
insert into out select 'change: weak new',kc_account_password('Secret-123','x');
insert into out select 'change: ok',kc_account_password('Secret-123','New-pass-1');
insert into out select 'w2',kc_account_password('a','New-pass-2');insert into out select 'w3',kc_account_password('b','New-pass-2');
insert into out select 'w4',kc_account_password('c','New-pass-2');insert into out select 'w5',kc_account_password('d','New-pass-2');
insert into out select 'w6',kc_account_password('e','New-pass-2');
insert into out select 'change: right pw but throttled',kc_account_password('New-pass-1','New-pass-2');
commit;
insert into out select 'new pw stored',to_jsonb(extensions.crypt('New-pass-1',encrypted_password)=encrypted_password) from auth.users where id='aaaaaaaa-0000-0000-0000-00000000c001';
begin; set local role authenticated; select set_config('request.jwt.claim.sub','aaaaaaaa-0000-0000-0000-00000000c002',true) \g /dev/null
insert into out select 'guest change pw',kc_account_password('x','New-pass-1');
commit;
\set ON_ERROR_STOP 0
begin; set local role authenticated; select kc_is_secured('aaaaaaaa-0000-0000-0000-00000000c001'); rollback;
\set ON_ERROR_STOP 1
select step, r from out;
