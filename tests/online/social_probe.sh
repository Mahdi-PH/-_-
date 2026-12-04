#!/usr/bin/env bash
# Stage 5b on the real project with two players and no tribe: friend request → accept → online now; a friends' room without a tribe;
# direct invite → join; "Play again" → one shared room, the second player joins ready; blocked invites hidden; remove friend.
# Exits 1 if any check fails. Test users are named probe_so*; the workflow removes them afterwards.
set -u
URL=$(grep -o "KC_SUPA_URL='[^']*'" src/js/079-config.js | cut -d"'" -f2)
KEY=$(grep -o "KC_SUPA_KEY='[^']*'" src/js/079-config.js | cut -d"'" -f2)
H=(-H "apikey: $KEY" -H "Content-Type: application/json")
FAIL=0; ck(){ if [ "$2" = "$3" ]; then echo "PASS $1"; else echo "FAIL $1: got [$2] want [$3]"; FAIL=1; fi; }
rpc(){ curl -s -X POST "$URL/rest/v1/rpc/$2" "${H[@]}" -H "Authorization: Bearer $1" -d "$3"; }
rest(){ curl -s -X "$2" "$URL/rest/v1/$3" "${H[@]}" -H "Authorization: Bearer $1" -H "Prefer: return=representation" ${4:+-d "$4"}; }
new(){ local S; S=$(curl -s -X POST "$URL/auth/v1/signup" "${H[@]}" -d '{}'); echo "$(jq -r .access_token <<<"$S") $(jq -r .user.id <<<"$S")"; }
read TA UA <<<"$(new)"; read TB UB <<<"$(new)"; N=$RANDOM
rpc "$TA" kc_save_profile "{\"p_name\":\"اختبار أ\",\"p_username\":\"probe_soa$N\",\"p_av\":0}" >/dev/null
rpc "$TB" kc_save_profile "{\"p_name\":\"اختبار ب\",\"p_username\":\"probe_sob$N\",\"p_av\":0}" >/dev/null
ck "A sends B a friend request" "$(rpc "$TA" kc_friend_request "{\"p_username\":\"probe_sob$N\"}" | jq -r .status)" "sent"
ck "B sees it" "$(rpc "$TB" kc_friends '{}' | jq -r '[.[]|select(.kind=="in")|.uid]|first')" "$UA"
ck "B accepts" "$(rpc "$TB" kc_friend_respond "{\"p_from\":\"$UA\",\"p_accept\":true}" | jq -r .ok)" "true"
rest "$TB" PATCH "profiles?uid=eq.$UB" "{\"seen\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\"}" >/dev/null
ck "A sees B as a friend, online now" "$(rpc "$TA" kc_friends '{}' | jq -r '[.[]|select(.kind=="friend")][0]|"\(.uid) \(.online)"')" "$UB true"
# a friends' room with no tribe, invite B, B joins from the invite
CODE=P$((RANDOM%9000+1000))
R=$(rest "$TA" POST rooms "{\"code\":\"$CODE\",\"tribe_id\":null,\"host\":\"$UA\",\"settings\":{\"players\":2,\"rounds\":6,\"timer\":20,\"turnTime\":30},\"state\":\"lobby\",\"players\":[{\"uid\":\"$UA\",\"name\":\"اختبار أ\",\"av\":0,\"ready\":true}]}")
ck "room without a tribe" "$(jq -r '.[0].code' <<<"$R")" "$CODE"
ck "A invites B" "$(rpc "$TA" kc_room_invite "{\"p_code\":\"$CODE\",\"p_uids\":[\"$UB\"]}" | jq -r .sent)" "1"
ck "B has the invite" "$(rpc "$TB" kc_room_invites '{}' | jq -r '.[0].code')" "$CODE"
ck "B joins" "$(rpc "$TB" kc_room_join "{\"p_code\":\"$CODE\"}" | jq -r '.room.players|length')" "2"
# the match ends; A asks for "Play again"; B asks too and lands in the same room, ready
rest "$TA" PATCH "rooms?code=eq.$CODE" '{"state":"done"}' >/dev/null
RM=$(rpc "$TA" kc_room_rematch "{\"p_old\":\"$CODE\"}"); NC=$(jq -r .room.code <<<"$RM")
ck "rematch room keeps the settings" "$(jq -r '.room.settings|"\(.rounds) \(.rematchOf)"' <<<"$RM")" "6 $CODE"
ck "B is invited to it" "$(rpc "$TB" kc_room_invites '{}' | jq -r --arg c "$NC" '[.[]|select(.code==$c)]|length')" "1"
ck "B's Play again joins the same room, ready" "$(rpc "$TB" kc_room_rematch "{\"p_old\":\"$CODE\"}" | jq -r '"\(.room.code) \(.room.players[1].ready)"')" "$NC true"
ck "host starts it" "$(rpc "$TA" kc_room_start "{\"p_code\":\"$NC\"}" | jq -r '.room.state')" "playing"
# blocked players' invites never show; remove friend
rest "$TB" POST player_blocks "{\"uid\":\"$UB\",\"blocked\":\"$UA\"}" >/dev/null
C2=Q$((RANDOM%9000+1000))
rest "$TA" POST rooms "{\"code\":\"$C2\",\"tribe_id\":null,\"host\":\"$UA\",\"settings\":{\"players\":2,\"rounds\":6},\"state\":\"lobby\",\"players\":[{\"uid\":\"$UA\",\"name\":\"x\",\"av\":0,\"ready\":true}]}" >/dev/null
rpc "$TA" kc_room_invite "{\"p_code\":\"$C2\",\"p_uids\":[\"$UB\"]}" >/dev/null
ck "blocked: B gets no invite from A" "$(rpc "$TB" kc_room_invites '{}' | jq -r --arg c "$C2" '[.[]|select(.code==$c)]|length')" "0"
rest "$TB" DELETE "player_blocks?uid=eq.$UB&blocked=eq.$UA" >/dev/null
rpc "$TB" kc_friend_remove "{\"p_uid\":\"$UA\"}" >/dev/null
ck "friend removed on both sides" "$(rpc "$TA" kc_friends '{}' | jq -r length)" "0"
for c in "$CODE" "$NC" "$C2"; do rpc "$TA" kc_room_leave "{\"p_code\":\"$c\"}" >/dev/null; rpc "$TB" kc_room_leave "{\"p_code\":\"$c\"}" >/dev/null; done
exit $FAIL
