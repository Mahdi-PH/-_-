#!/usr/bin/env bash
# Stage 6 on the real project: missions renew at midnight Baghdad (weekly on Saturday), progress only from a match ticket
# (none without one, none from a ticket younger than 45 s, none from a reused ticket, forged categories ignored),
# players cannot write missions or badges themselves, claim → XP to the level only, achievements and badges, stats,
# and the daily ARKAN gift resets at midnight Baghdad. Takes about a minute (it waits for the 45-second ticket age).
# Exits 1 if any check fails. The test user is named probe_mi*; the workflow removes it afterwards.
set -u
URL=$(grep -o "KC_SUPA_URL='[^']*'" src/js/079-config.js | cut -d"'" -f2)
KEY=$(grep -o "KC_SUPA_KEY='[^']*'" src/js/079-config.js | cut -d"'" -f2)
H=(-H "apikey: $KEY" -H "Content-Type: application/json")
FAIL=0; ck(){ if [ "$2" = "$3" ]; then echo "PASS $1"; else echo "FAIL $1: got [$2] want [$3]"; FAIL=1; fi; }
rpc(){ curl -s -X POST "$URL/rest/v1/rpc/$2" "${H[@]}" -H "Authorization: Bearer $1" -d "$3"; }
rest(){ curl -s -X "$2" "$URL/rest/v1/$3" "${H[@]}" -H "Authorization: Bearer $1" -H "Prefer: return=representation" ${4:+-d "$4"}; }
new(){ local S; S=$(curl -s -X POST "$URL/auth/v1/signup" "${H[@]}" -d '{}'); echo "$(jq -r .access_token <<<"$S") $(jq -r .user.id <<<"$S")"; }
read TA UA <<<"$(new)"; N=$RANDOM
rpc "$TA" kc_save_profile "{\"p_name\":\"اختبار مهام\",\"p_username\":\"probe_mi$N\",\"p_av\":0}" >/dev/null
M=$(rpc "$TA" kc_missions '{}')
ck "3 daily and 3 weekly missions" "$(jq -r '"\(.day|length) \(.week|length)"' <<<"$M")" "3 3"
ck "at most one social mission per period" "$(jq -r '[(.day|map(select(.code|test("friends|ranked|rwin")))|length<=1),(.week|map(select(.code|test("friends|ranked|rwin")))|length<=1)]|all' <<<"$M")" "true"
ck "daily missions renew at midnight Baghdad (21:00 UTC)" "$(jq -r '.day_reset' <<<"$M" | xargs -I{} date -u -d {} +%H:%M)" "21:00"
BG(){ date -u -d "@$(( $(date -d "$1" +%s) + 10800 ))" +%u-%H:%M; }
ck "weekly missions renew on Saturday at midnight Baghdad" "$(BG "$(jq -r '.week_reset' <<<"$M")")" "6-00:00"
ck "weekly bonus is 2 ARKAN; no daily bonus" "$(jq -r '"\(.bonus.arkan) \(has("day_bonus"))"' <<<"$M")" "2 false"
ck "daily ARKAN gift resets at midnight Baghdad too" "$(rpc "$TA" kc_wallet '{}' | jq -r '.daily.reset_at' | xargs -I{} date -u -d {} +%H:%M)" "21:00"
AW(){ rpc "$TA" kc_award_match "{\"p_mode\":\"ai\",\"p_correct\":$1,\"p_tiles\":5,\"p_place\":1,\"p_players\":2,\"p_won\":true,\"p_abandoned\":false$2}" >/dev/null; }
SUM(){ rpc "$TA" kc_missions '{}' | jq -r '[.day[].progress,.week[].progress]|add'; }
# no ticket → nothing
AW 25 ""
ck "a match report without a ticket moves nothing" "$(SUM)" "0"
ck "players cannot write their missions" "$(rest "$TA" PATCH "missions?uid=eq.$UA" '{"progress":999}' | jq -r 'if type=="array" and length>0 then "WRITTEN" else "ok" end')$(SUM)" "ok0"
CATS='{"gen":[3,2],"sci":[3,2],"his":[3,2],"geo":[3,2],"rel":[3,2],"spo":[3,2],"art":[3,2],"tec":[3,2],"math":[3,2],"lang":[3,2]}'
T1=$(rpc "$TA" kc_match_begin '{"p_mode":"ai"}' | jq -r .); T2=$(rpc "$TA" kc_match_begin '{"p_mode":"ai"}' | jq -r .); T3=$(rpc "$TA" kc_match_begin '{"p_mode":"ai"}' | jq -r .)
T4=$(rpc "$TA" kc_match_begin '{"p_mode":"ai"}' | jq -r .)
ck "AI match tickets issued" "$(echo "$T1 $T4" | grep -cE '^[0-9a-f-]{36} [0-9a-f-]{36}$')" "1"
ck "friends ticket for a room that does not exist → none" "$(rpc "$TA" kc_match_begin '{"p_mode":"friends","p_room":"NOPE1"}')" "null"
EX(){ echo ",\"p_ticket\":\"$1\",\"p_caps\":12,\"p_duels\":3,\"p_castle\":true,\"p_cats\":$2"; }
AW 25 "$(EX "$T1" "$CATS")"
ck "a ticket younger than 45 seconds moves nothing" "$(SUM)" "0"
echo "waiting 46 s for the tickets to age…"; sleep 46
AW 25 "$(EX "$T1" "$CATS")"; S1=$(SUM)
ck "the same ticket after 45 seconds counts" "$([ "$S1" -gt 0 ] && echo yes)" "yes"
AW 25 "$(EX "$T1" "$CATS")"
ck "a used ticket never counts again" "$(SUM)" "$S1"
AW 2 "$(EX "$T4" '{"his":[30,30]}')"
ck "forged categories (more than the correct answers) are ignored" "$(rpc "$TA" kc_stats '{}' | jq -r '.cats.his[1]')" "2"
AW 25 "$(EX "$T2" "$CATS")"; AW 25 "$(EX "$T3" "$CATS")"
ck "stats: 4 AI matches counted" "$(rpc "$TA" kc_stats '{}' | jq -r '.modes.ai[0]')" "4"
ck "lands from the 4 counted matches: 48" "$(rpc "$TA" kc_achievements '{}' | jq -r '.list[]|select(.code=="conqueror").value')" "48"
# claim a finished daily mission → XP to the level only
M=$(rpc "$TA" kc_missions '{}'); SL=$(jq -r '[.day[]|select(.progress>=.target and (.claimed|not))][0].slot' <<<"$M"); XPM=$(jq -r --argjson s "$SL" '.day[]|select(.slot==$s).xp' <<<"$M")
NS=$(jq -r '[.day[]|select(.progress<.target)][0].slot // empty' <<<"$M")
[ -n "$NS" ] && ck "unfinished mission cannot be claimed" "$(rpc "$TA" kc_mission_claim "{\"p_period\":\"d\",\"p_slot\":$NS}" | jq -r .error)" "notdone"
P0=$(rest "$TA" GET "profiles?uid=eq.$UA&select=xp,week_xp,daily_xp")
ck "finished mission → claimed" "$(rpc "$TA" kc_mission_claim "{\"p_period\":\"d\",\"p_slot\":$SL}" | jq -r .ok)" "true"
P1=$(rest "$TA" GET "profiles?uid=eq.$UA&select=xp,week_xp,daily_xp")
ck "XP goes to the level only (not the weekly ranking or the daily cap)" "$(jq -r --argjson a "$P0" --argjson m "$XPM" '.[0] as $b|$a[0] as $o|"\($b.xp-$o.xp==$m) \($b.week_xp==$o.week_xp) \($b.daily_xp==$o.daily_xp)"' <<<"$P1")" "true true true"
ck "the same mission twice → refused" "$(rpc "$TA" kc_mission_claim "{\"p_period\":\"d\",\"p_slot\":$SL}" | jq -r .error)" "claimed"
ck "weekly bonus before the three weekly ones → refused" "$(rpc "$TA" kc_mission_bonus '{}' | jq -r .error)" "notdone"
# achievements and badges
A=$(rpc "$TA" kc_achievements '{}')
ck "8 achievements with 3 tiers each" "$(jq -r '"\(.list|length) \([.list[].tiers|length]|unique)"' <<<"$A")" "8 [3]"
ck "Castle lord bronze (1 castle) is ready" "$(jq -r '.list[]|select(.code=="castle").value>=1' <<<"$A")" "true"
ck "an achievement not reached → refused" "$(rpc "$TA" kc_achievement_claim '{"p_code":"victor","p_tier":2}' | jq -r .error)" "notdone"
ck "badge of an unclaimed achievement is not shown" "$(rpc "$TA" kc_set_badges '{"p_codes":["castle"]}' | jq -r '.badges|length')" "0"
ck "claim Castle lord bronze → +100 XP" "$(rpc "$TA" kc_achievement_claim '{"p_code":"castle","p_tier":1}' | jq -r '"\(.ok) \(.xp) \(.arkan)"')" "true 100 0"
ck "now it can show on the profile" "$(rpc "$TA" kc_set_badges '{"p_codes":["castle","victor","castle"]}' | jq -r '.badges|join(",")')" "castle"
rest "$TA" PATCH "profiles?uid=eq.$UA" '{"badges":["victor","ranked","scholar"]}' >/dev/null
ck "players cannot write badges directly" "$(rest "$TA" GET "profiles?uid=eq.$UA&select=badges" | jq -r '.[0].badges|join(",")')" "castle"
exit $FAIL
