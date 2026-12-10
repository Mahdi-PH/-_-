#!/usr/bin/env bash
# Admin phase 1 on the real project.
# Part 1 (through the public API, like the game): a player cannot reach the admin functions, cannot make himself admin, cannot read
#   the penalties table or the admin log.
# Part 2 (straight in the database, inside ONE transaction that is rolled back at the end, so no probe admin, penalty or admin-log line
#   is ever kept): the deployed functions with the same roles the API uses — the admin sees the report with its evidence, warns, mutes
#   (chat refused), bans 7 days (match XP, tickets, ranked and new rooms refused), lifts it, renames; acting on an admin is refused; the
#   player sees his notices; the log holds every action and cannot be edited.
# Needs $DB (the workflow's database address). Test users are probe_ad*; the workflow removes them afterwards.
set -u
URL=$(grep -o "KC_SUPA_URL='[^']*'" src/js/079-config.js | cut -d"'" -f2)
KEY=$(grep -o "KC_SUPA_KEY='[^']*'" src/js/079-config.js | cut -d"'" -f2)
H=(-H "apikey: $KEY" -H "Content-Type: application/json")
FAIL=0; ck(){ if [ "$2" = "$3" ]; then echo "PASS $1"; else echo "FAIL $1: got [$2] want [$3]"; FAIL=1; fi; }
rpc(){ curl -s -X POST "$URL/rest/v1/rpc/$2" "${H[@]}" -H "Authorization: Bearer $1" -d "$3"; }
rest(){ curl -s -X "$2" "$URL/rest/v1/$3" "${H[@]}" -H "Authorization: Bearer $1" -H "Prefer: return=representation" ${4:+-d "$4"}; }
new(){ local S; S=$(curl -s -X POST "$URL/auth/v1/signup" "${H[@]}" -d '{}'); echo "$(jq -r .access_token <<<"$S") $(jq -r .user.id <<<"$S")"; }
msg(){ jq -r 'if type=="object" and has("message") then .message else "ok" end' 2>/dev/null; }
read TA UA <<<"$(new)"; read TB UB <<<"$(new)"; read TC UC <<<"$(new)"; N=$RANDOM
rpc "$TA" kc_save_profile "{\"p_name\":\"اختبار مدير\",\"p_username\":\"probe_ada$N\",\"p_av\":0}" >/dev/null
rpc "$TB" kc_save_profile "{\"p_name\":\"اختبار مزعج\",\"p_username\":\"probe_adb$N\",\"p_av\":0}" >/dev/null
rpc "$TC" kc_save_profile "{\"p_name\":\"اختبار مبلغ\",\"p_username\":\"probe_adc$N\",\"p_av\":0}" >/dev/null
T=$(rpc "$TB" kc_tribe_create "{\"p_name\":\"اختبار $N\",\"p_descr\":\"\",\"p_emblem\":0,\"p_privacy\":\"open\"}"); TID=$(jq -r .tribe.id <<<"$T")
rest "$TB" POST messages "{\"tribe_id\":\"$TID\",\"uid\":\"$UB\",\"type\":\"text\",\"text\":\"انت غبي\"}" >/dev/null
ck "C reports B" "$(rpc "$TC" kc_report_player "{\"p_target\":\"$UB\",\"p_reason\":\"abuse\",\"p_note\":\"يسب\",\"p_context\":\"chat\"}" | jq -r .ok)" "true"
# ---- part 1: a plain player, through the API ----
ck "player: not an admin" "$(rpc "$TA" kc_admin_me '{}' | jq -r .admin)" "false"
ck "player: reports refused" "$(rpc "$TA" kc_admin_reports '{"p_status":"open"}' | msg)" "forbidden"
ck "player: cannot act" "$(rpc "$TA" kc_admin_act "{\"p_target\":\"$UB\",\"p_action\":\"ban\",\"p_reason\":\"x\"}" | msg)" "forbidden"
ck "player: overview refused" "$(rpc "$TA" kc_admin_overview '{"p_days":7}' | msg)" "forbidden"
ck "player: player search refused" "$(rpc "$TA" kc_admin_players '{"p_q":"probe"}' | msg)" "forbidden"
ck "player: ARKAN to himself refused" "$(rpc "$TA" kc_admin_arkan "{\"p_target\":\"$UA\",\"p_delta\":50,\"p_reason\":\"x\"}" | msg)" "forbidden"
ck "player: cannot read match_log" "$(rest "$TA" GET "match_log?select=id" | jq -r 'if type=="array" then length else "refused" end')" "0"
ck "player: questions refused" "$(rpc "$TA" kc_admin_questions '{"p_view":"open"}' | msg)" "forbidden"
ck "player: words refused" "$(rpc "$TA" kc_admin_word '{"p_w":"xx","p_action":"add","p_mode":"a"}' | msg)" "forbidden"
ck "player: tribes refused" "$(rpc "$TA" kc_admin_tribes '{"p_q":""}' | msg)" "forbidden"
ck "player: reads the question fixes list" "$(rpc "$TA" kc_question_fixes '{}' | jq -r 'type')" "array"
ck "player: question report with its options" "$(rpc "$TC" kc_report_question '{"p_q":"سؤال اختبار المسبار؟","p_cat":"geo","p_diff":1,"p_answer":"أ","p_reason":"wrong","p_note":null,"p_opts":["أ","ب","ج","د"]}' | jq -r .ok)" "true"
ck "player: admin log refused" "$(rpc "$TA" kc_admin_log '{"p_limit":5}' | msg)" "forbidden"
ck "player: cannot make himself admin" "$(rest "$TA" POST admins "{\"uid\":\"$UA\"}" | jq -r 'if type=="array" then "WRITTEN" else "refused" end')" "refused"
ck "player: cannot read the penalties table" "$(rest "$TB" GET "player_penalties?select=id" | jq -r 'if type=="array" then length else "refused" end')" "0"
ck "player: cannot read the admin log" "$(rest "$TB" GET "admin_log?select=id" | jq -r 'if type=="array" then length else "refused" end')" "0"
ck "player: own penalties: none" "$(rpc "$TB" kc_my_penalties '{}' | jq -c '[.ban,.mute,(.notices|length)]')" "[null,null,0]"
# ---- part 2: admin actions in one transaction, rolled back ----
OUT=$(psql "$DB" -X -q -tA -v ON_ERROR_STOP=1 -v A="$UA" -v B="$UB" -v T="$TID" <<'SQL' 2>&1
begin;
create temp table pr(n serial, step text, got text, want text) on commit drop;
grant all on pr to authenticated; grant usage on sequence pr_n_seq to authenticated;
select set_config('kc.a',:'A',true), set_config('kc.b',:'B',true), set_config('kc.t',:'T',true) \g /dev/null
insert into admins(uid) values(current_setting('kc.a')::uuid);
create function pg_temp.who(u text) returns void language sql as $$
  select set_config('request.jwt.claim.sub',u,true), set_config('request.jwt.claims',json_build_object('sub',u,'role','authenticated')::text,true) $$;
set local role authenticated;
select pg_temp.who(current_setting('kc.a')) \g /dev/null
insert into pr(step,got,want) select 'admin: kc_admin_me', kc_admin_me()->>'admin', 'true';
insert into pr(step,got,want) select 'admin: B in open reports', (select x->>'reports' from jsonb_array_elements(kc_admin_reports('open')) x where x->>'target'=current_setting('kc.b')), '1';
insert into pr(step,got,want) select 'admin: evidence (cleaned)', kc_admin_report_detail(current_setting('kc.b')::uuid)->'reports'->0->'evidence'->0->>'text', 'انت ***';
insert into pr(step,got,want) select 'acting on an admin refused', kc_admin_act(current_setting('kc.a')::uuid,'warn','x',null)->>'error', 'admin';
insert into pr(step,got,want) select 'penalty needs a reason', kc_admin_act(current_setting('kc.b')::uuid,'warn',' ',null)->>'error', 'reason';
insert into pr(step,got,want) select 'warn', kc_admin_act(current_setting('kc.b')::uuid,'warn','شتم في الدردشة',null)->>'ok', 'true';
insert into pr(step,got,want) select 'report closed', coalesce((select x->>'reports' from jsonb_array_elements(kc_admin_reports('open')) x where x->>'target'=current_setting('kc.b')),'none'), 'none';
insert into pr(step,got,want) select 'mute 24 h', kc_admin_act(current_setting('kc.b')::uuid,'mute','شتم متكرر',null)->>'ok', 'true';
select pg_temp.who(current_setting('kc.b')) \g /dev/null
insert into pr(step,got,want) select 'B sees warn + mute', (select string_agg(n->>'kind',',' order by n->>'kind') from jsonb_array_elements(kc_my_penalties()->'notices') n), 'mute,warn';
do $$ begin begin insert into messages(tribe_id,uid,type,text) values(current_setting('kc.t')::uuid,current_setting('kc.b')::uuid,'text','مرحبا');
  insert into pr(step,got,want) values('muted: chat refused','sent','muted'); exception when others then insert into pr(step,got,want) values('muted: chat refused',sqlerrm,'muted'); end; end $$;
select pg_temp.who(current_setting('kc.a')) \g /dev/null
insert into pr(step,got,want) select 'ban 7 days', kc_admin_act(current_setting('kc.b')::uuid,'ban7','غش',null)->>'ok', 'true';
select pg_temp.who(current_setting('kc.b')) \g /dev/null
do $$ declare f text; begin foreach f in array array['select kc_award_match(''ai'',5,3,1,2,true,false)','select kc_match_begin(''ai'',null)','select kc_ranked_join()',
   'insert into rooms(code,host,settings,players) values(''PBX'||floor(random()*1e6)::text||''','''||current_setting('kc.b')||''',''{}'',''[]'')'] loop
  begin execute f; insert into pr(step,got,want) values('banned: '||left(f,32),'allowed','refused');
  exception when others then insert into pr(step,got,want) values('banned: '||left(f,32),case when sqlerrm in ('banned') or sqlerrm like '%row-level security%' then 'refused' else sqlerrm end,'refused'); end; end loop; end $$;
insert into pr(step,got,want) select 'B sees the ban', kc_my_penalties()->'ban'->>'reason', 'غش';
select pg_temp.who(current_setting('kc.a')) \g /dev/null
insert into pr(step,got,want) select 'lift the ban', kc_admin_lift((select (x->>'id')::bigint from jsonb_array_elements(kc_admin_penalties()) x where x->>'uid'=current_setting('kc.b') and x->>'kind'='ban'),'')->>'ok', 'true';
select pg_temp.who(current_setting('kc.b')) \g /dev/null
insert into pr(step,got,want) select 'lifted: plays for XP again', (kc_award_match('ai',5,3,1,2,true,false) ? 'gain')::text, 'true';
select pg_temp.who(current_setting('kc.a')) \g /dev/null
select pg_temp.who(current_setting('kc.a')) \g /dev/null
insert into pr(step,got,want) select 'overview answers (7 days)', (select (o->>'days')||' '||jsonb_array_length(o->'hours')||' '||jsonb_array_length(o->'daily')||' '||((o->>'matches')::int>=1) from (select kc_admin_overview(7) o) z), '7 24 14 true';
insert into pr(step,got,want) select 'search finds B', (select count(*) from jsonb_array_elements(kc_admin_players('probe_adb')) x where x->>'uid'=current_setting('kc.b'))::text, '1';
insert into pr(step,got,want) select 'player page: last match', kc_admin_player(current_setting('kc.b')::uuid)->'matches_list'->0->>'mode', 'ai';
insert into pr(step,got,want) select 'ARKAN +5', kc_admin_arkan(current_setting('kc.b')::uuid,5,'تعويض')->>'ok', 'true';
insert into pr(step,got,want) select 'ARKAN below zero refused', kc_admin_arkan(current_setting('kc.b')::uuid,-100,'x')->>'error', 'negative';
insert into pr(step,got,want) select 'the probe question is in the open list with its options', (select x->'opts'->>1 from jsonb_array_elements(kc_admin_questions('open')) x where x->>'q'='سؤال اختبار المسبار؟'), 'ب';
insert into pr(step,got,want) select 'fix the question', kc_admin_qfix('سؤال اختبار المسبار؟','fix',null,'ب',null)->>'ok', 'true';
insert into pr(step,got,want) select 'players get the fix', (select x->>'a' from jsonb_array_elements(kc_question_fixes()) x where x->>'q'='سؤال اختبار المسبار؟'), 'ب';
insert into pr(step,got,want) select 'economy answers', (kc_admin_economy(7) ? 'sources')::text, 'true';
insert into pr(step,got,want) select 'add a chat word', kc_admin_word('مسبارتجريبي','add','a')->>'ok', 'true';
insert into pr(step,got,want) select 'the word is cleaned', kc_admin_word_test('هذا مسبارتجريبي')->>'clean', 'هذا ***********';
insert into pr(step,got,want) select 'tribe listed', (select x->>'members' from jsonb_array_elements(kc_admin_tribes('اختبار')) x where x->>'id'=current_setting('kc.t')), '1';
insert into pr(step,got,want) select 'tribe renamed', (kc_admin_tribe(current_setting('kc.t')::uuid,'rename','اسم مخالف')->>'name') ~ '^قبيلة [0-9]{4}$', 'true';
insert into pr(step,got,want) select 'rename', (kc_admin_act(current_setting('kc.b')::uuid,'rename','اسم مسيء',null)->>'name') ~ '^لاعب [0-9]{4}$', 'true';
insert into pr(step,got,want) select 'log holds every action', (select string_agg(x->>'action',',' order by (x->>'id')::bigint) from jsonb_array_elements(kc_admin_log(50)) x where x->>'target' like 'probe_adb%'), 'warn,mute,ban7,lift,arkan,rename';
insert into pr(step,got,want) select 'log holds the question, word and tribe actions', (select string_agg(x->>'action',',' order by (x->>'id')::bigint) from jsonb_array_elements(kc_admin_log(80)) x where x->>'action' in ('qfix','word_add','tribe_rename') and (x->>'target' like 'سؤال اختبار المسبار%' or x->>'target'='مسبارتجريبي' or x->>'target' like 'اختبار %')), 'qfix,word_add,tribe_rename';
reset role;
do $$ begin begin update admin_log set reason='x' where id=(select max(id) from admin_log); insert into pr(step,got,want) values('log cannot be edited','edited','refused');
  exception when others then insert into pr(step,got,want) values('log cannot be edited',case when sqlerrm like '%append-only%' then 'refused' else sqlerrm end,'refused'); end; end $$;
select (case when got is not distinct from want then 'PASS ' else 'FAIL ' end)||step||coalesce(case when got is distinct from want then ': got ['||coalesce(got,'null')||'] want ['||want||']' end,'') from pr order by n;
rollback;
SQL
)
echo "$OUT"; grep -q "^FAIL\|ERROR" <<<"$OUT" && FAIL=1
[ "$(grep -c '^PASS' <<<"$OUT")" -ge 34 ] || { echo "FAIL admin part did not run fully"; FAIL=1; }
ck "nothing kept from the admin part" "$(psql "$DB" -X -tAc "select (select count(*) from admins where uid='$UA')+(select count(*) from player_penalties where uid='$UB')+(select count(*) from admin_log where target='$UB' or target_text in ('مسبارتجريبي','سؤال اختبار المسبار؟'))+(select count(*) from chat_words where w='مسبارتجريبي')+(select count(*) from question_fixes where qtext='سؤال اختبار المسبار؟')")" "0"
psql "$DB" -X -qc "delete from question_reports where qtext='سؤال اختبار المسبار؟'" || true
exit $FAIL
