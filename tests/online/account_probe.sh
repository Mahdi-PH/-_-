#!/usr/bin/env bash
# Accounts on the real project: guest -> profile -> password (kc_account_secure) -> password login from a second "device",
# username check, password change + throttle, username change moves the login.  Test users are named probe_acc*.
set -u
URL=$(grep -o "KC_SUPA_URL='[^']*'" src/js/079-config.js | cut -d"'" -f2)
KEY=$(grep -o "KC_SUPA_KEY='[^']*'" src/js/079-config.js | cut -d"'" -f2)
H=(-H "apikey: $KEY" -H "Content-Type: application/json")
rpc(){ curl -s -X POST "$URL/rest/v1/rpc/$1" "${H[@]}" ${TOK:+-H "Authorization: Bearer $TOK"} -d "$2"; }
login(){ curl -s -X POST "$URL/auth/v1/token?grant_type=password" "${H[@]}" -d "{\"email\":\"$1@players.invalid\",\"password\":\"$2\"}"; }
N="probe_acc$RANDOM"
TOK=""; echo "username free (no session):  $(rpc kc_username_free "{\"p_username\":\"$N\"}")"
S=$(curl -s -X POST "$URL/auth/v1/signup" "${H[@]}" -d '{}'); TOK=$(jq -r .access_token <<<"$S"); U1=$(jq -r .user.id <<<"$S")
echo "save profile:                $(rpc kc_save_profile "{\"p_name\":\"اختبار\",\"p_username\":\"$N\",\"p_av\":0}" | jq -c '{username,name}')"
echo "tutorial reward (once):    $(rpc kc_tutorial_reward '{}' | jq -c '{ok,gain,xp,error}')  again: $(rpc kc_tutorial_reward '{}' | jq -c '{ok,xp,error}')"
echo "bad username rejected:       $(rpc kc_save_profile '{"p_name":"اختبار","p_username":"Bad Name!","p_av":0}' | jq -c '.message // .')"
echo "state before:                $(rpc kc_account_state '{}')"
echo "secure weak:                 $(rpc kc_account_secure '{"p_password":"123"}')"
echo "secure:                      $(rpc kc_account_secure '{"p_password":"Probe-pass-1"}')"
echo "secure again:                $(rpc kc_account_secure '{"p_password":"Other-pass-9"}')"
echo "state after:                 $(rpc kc_account_state '{}')"
L=$(login "$N" "Probe-pass-1"); echo "login (2nd device) same uid: $([ "$(jq -r .user.id <<<"$L")" = "$U1" ] && echo yes || echo "NO $L")"
echo "login wrong password:        $(login "$N" "nope-nope" | jq -r '.error_code // .msg')"
TOK=$(jq -r .access_token <<<"$L")
echo "wallet via 2nd device:       $(rpc kc_wallet '{}' | jq -c '{balance}')"
echo "taken for others:            $(TOK= rpc kc_username_free "{\"p_username\":\"$N\"}")  own: $(rpc kc_username_free "{\"p_username\":\"$N\"}")"
echo "change wrong old:            $(rpc kc_account_password '{"p_old":"x","p_new":"Probe-pass-2"}')"
echo "change ok:                   $(rpc kc_account_password '{"p_old":"Probe-pass-1","p_new":"Probe-pass-2"}')"
echo "old password now:            $(login "$N" "Probe-pass-1" | jq -r '.error_code // "LOGGED IN (BAD)"')"
echo "new password:                $(login "$N" "Probe-pass-2" | jq -r 'if .access_token then "ok" else . end')"
N2="${N}r"; echo "rename:                      $(rpc kc_save_profile "{\"p_name\":\"اختبار\",\"p_username\":\"$N2\",\"p_av\":0}" | jq -c '{username}')"
echo "login with new username:     $(login "$N2" "Probe-pass-2" | jq -r 'if .user.id=="'$U1'" then "ok same uid" else . end')"
echo "login with old username:     $(login "$N" "Probe-pass-2" | jq -r '.error_code // "LOGGED IN (BAD)"')"
# recovery code: made while signed in, used signed out (anon key only), spent after use
RC=$(rpc kc_recovery_new '{}' | jq -r '.code // empty'); echo "recovery code made:          $([[ "$RC" =~ ^KC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$ ]] && echo ok || echo "NO $RC")"
echo "recovery state:              $(rpc kc_recovery_state '{}' | jq -c '{has}')"
TOK= ; echo "recover wrong code:          $(rpc kc_recover "{\"p_username\":\"$N2\",\"p_code\":\"KC-AAAA-BBBB-CCCC\",\"p_new\":\"Probe-pass-3\"}")"
echo "recover right code:          $(rpc kc_recover "{\"p_username\":\"$N2\",\"p_code\":\"$RC\",\"p_new\":\"Probe-pass-3\"}")"
echo "same code again (spent):     $(rpc kc_recover "{\"p_username\":\"$N2\",\"p_code\":\"$RC\",\"p_new\":\"Probe-pass-4\"}")"
L=$(login "$N2" "Probe-pass-3"); echo "login with recovered pw:     $(jq -r 'if .user.id=="'$U1'" then "ok same uid" else . end' <<<"$L")"
TOK=$(jq -r .access_token <<<"$L")
# question report: one per player per question; players cannot read reports
echo "report question:             $(rpc kc_report_question '{"p_q":"سؤال فحص الخادم؟","p_cat":"geo","p_diff":1,"p_answer":"أ","p_reason":"typo","p_note":null}')"
echo "report again:                $(rpc kc_report_question '{"p_q":"سؤال فحص الخادم؟","p_cat":"geo","p_diff":1,"p_answer":"أ","p_reason":"typo","p_note":null}')"
echo "players read reports:        $(curl -s "$URL/rest/v1/question_reports?select=id" "${H[@]}" -H "Authorization: Bearer $TOK")"
echo "hidden list (anon):          $(TOK= rpc kc_hidden_questions '{}' | jq -c 'type')"
