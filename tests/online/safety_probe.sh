#!/usr/bin/env bash
# Stage 5a on the real project with two players: a bad word sent straight to the database (not through the game) arrives as stars;
# 5 messages per 10 s; a blocked player's messages and invites never reach the blocker; a plain member cannot change the tribe.
# Exits 1 if any check fails. Test users are named probe_sf*; the workflow removes them afterwards.
set -u
URL=$(grep -o "KC_SUPA_URL='[^']*'" src/js/079-config.js | cut -d"'" -f2)
KEY=$(grep -o "KC_SUPA_KEY='[^']*'" src/js/079-config.js | cut -d"'" -f2)
H=(-H "apikey: $KEY" -H "Content-Type: application/json")
FAIL=0; ck(){ if [ "$2" = "$3" ]; then echo "PASS $1"; else echo "FAIL $1: got [$2] want [$3]"; FAIL=1; fi; }
rpc(){ curl -s -X POST "$URL/rest/v1/rpc/$2" "${H[@]}" -H "Authorization: Bearer $1" -d "$3"; }
rest(){ curl -s -X "$2" "$URL/rest/v1/$3" "${H[@]}" -H "Authorization: Bearer $1" -H "Prefer: return=representation" ${4:+-d "$4"}; }
new(){ local S; S=$(curl -s -X POST "$URL/auth/v1/signup" "${H[@]}" -d '{}'); echo "$(jq -r .access_token <<<"$S") $(jq -r .user.id <<<"$S")"; }
read TA UA <<<"$(new)"; read TB UB <<<"$(new)"
rpc "$TA" kc_save_profile "{\"p_name\":\"اختبار أ\",\"p_username\":\"probe_sfa$RANDOM\",\"p_av\":0}" >/dev/null
rpc "$TB" kc_save_profile "{\"p_name\":\"اختبار ب\",\"p_username\":\"probe_sfb$RANDOM\",\"p_av\":0}" >/dev/null
T=$(rpc "$TA" kc_tribe_create "{\"p_name\":\"اختبار $RANDOM\",\"p_descr\":\"\",\"p_emblem\":0,\"p_privacy\":\"open\"}"); TID=$(jq -r .tribe.id <<<"$T"); CODE=$(jq -r .tribe.code <<<"$T")
ck "A creates a tribe" "$([ -n "$TID" ] && [ "$TID" != null ] && echo ok)" ok
ck "B joins it" "$(rpc "$TB" kc_tribe_join "{\"p_id\":null,\"p_code\":\"$CODE\"}" | jq -r '.tribe.id')" "$TID"
# a bad word sent straight to the table (no game), with a fake name
rest "$TA" POST messages "{\"tribe_id\":\"$TID\",\"uid\":\"$UA\",\"name\":\"مزيف\",\"av\":0,\"type\":\"text\",\"text\":\"انت غبي fuck\"}" >/dev/null
GOT=$(rest "$TB" GET "messages?tribe_id=eq.$TID&uid=eq.$UA&type=eq.text&select=text,name&order=created_at.desc&limit=1")
ck "B reads A's direct message cleaned" "$(jq -r '.[0].text' <<<"$GOT")" "انت *** ****"
ck "real name, not the fake one" "$(jq -r '.[0].name' <<<"$GOT")" "اختبار أ"
# a plain member cannot change the tribe
rest "$TB" PATCH "tribes?id=eq.$TID" '{"name":"مخترق","leader":"'"$UB"'","matches":99}' >/dev/null
TR=$(rest "$TA" GET "tribes?id=eq.$TID&select=name,leader,matches")
ck "member edit ignored (leader stays A)" "$(jq -r '.[0].leader' <<<"$TR")" "$UA"
ck "member edit ignored (matches)" "$(jq -r '.[0].matches' <<<"$TR")" "0"
rest "$TB" DELETE "tribes?id=eq.$TID" >/dev/null
ck "member cannot delete the tribe" "$(rest "$TA" GET "tribes?id=eq.$TID&select=id" | jq -r '.[0].id')" "$TID"
rest "$TB" PATCH "profiles?uid=eq.$UB" '{"role":"leader"}' >/dev/null
ck "member cannot make himself leader" "$(rest "$TB" GET "profiles?uid=eq.$UB&select=role" | jq -r '.[0].role')" "member"
# B blocks A: A's message and room invite never reach B
rest "$TB" POST player_blocks "{\"uid\":\"$UB\",\"blocked\":\"$UA\"}" >/dev/null
rest "$TA" POST messages "{\"tribe_id\":\"$TID\",\"uid\":\"$UA\",\"type\":\"text\",\"text\":\"هل تراني؟\"}" >/dev/null
rest "$TA" POST messages "{\"tribe_id\":\"$TID\",\"uid\":\"$UA\",\"type\":\"room\",\"text\":\"ROOM1\",\"data\":{\"code\":\"ROOM1\"}}" >/dev/null
ck "B sees nothing from A after blocking" "$(rest "$TB" GET "messages?tribe_id=eq.$TID&uid=eq.$UA&select=id" | jq length)" "0"
ck "A still sees own messages" "$([ "$(rest "$TA" GET "messages?tribe_id=eq.$TID&uid=eq.$UA&select=id" | jq length)" -ge 3 ] && echo yes)" yes
ck "B reports A" "$(rpc "$TB" kc_report_player "{\"p_target\":\"$UA\",\"p_reason\":\"abuse\",\"p_note\":\"probe\",\"p_context\":\"chat\"}" | jq -c .)" '{"ok":true}'
# 5 per 10 seconds: A has sent 3; two more pass, the next is refused
for i in 1 2; do rest "$TA" POST messages "{\"tribe_id\":\"$TID\",\"uid\":\"$UA\",\"type\":\"text\",\"text\":\"r$i\"}" >/dev/null; done
ck "6th message in 10 s refused" "$(rest "$TA" POST messages "{\"tribe_id\":\"$TID\",\"uid\":\"$UA\",\"type\":\"text\",\"text\":\"r3\"}" | jq -r '.message')" "rate"
rpc "$TB" kc_tribe_leave '{}' >/dev/null; rpc "$TA" kc_tribe_leave '{}' >/dev/null
ck "tribe removed after both leave" "$(rest "$TA" GET "tribes?id=eq.$TID&select=id" | jq length)" "0"
exit $FAIL
