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
