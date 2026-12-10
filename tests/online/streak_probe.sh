#!/usr/bin/env bash
# Stage 8 on the real project: the daily ARKAN gift is a streak of consecutive days. A new player starts at day 1, the player
# cannot write their own day or date, consecutive days go on (day 2), and a missed day starts again from day 1 once the rule
# is live (kc_streak_since; on the update day itself a missed day still keeps the place). Passing days are simulated with
# the database owner (DB). Exits 1 if any check fails. The test user is named probe_sk*; the workflow removes it afterwards.
set -u
URL=$(grep -o "KC_SUPA_URL='[^']*'" src/js/079-config.js | cut -d"'" -f2)
KEY=$(grep -o "KC_SUPA_KEY='[^']*'" src/js/079-config.js | cut -d"'" -f2)
H=(-H "apikey: $KEY" -H "Content-Type: application/json")
FAIL=0; ck(){ if [ "$2" = "$3" ]; then echo "PASS $1"; else echo "FAIL $1: got [$2] want [$3]"; FAIL=1; fi; }
rpc(){ curl -s -X POST "$URL/rest/v1/rpc/$2" "${H[@]}" -H "Authorization: Bearer $1" -d "$3"; }
rest(){ curl -s -X "$2" "$URL/rest/v1/$3" "${H[@]}" -H "Authorization: Bearer $1" -H "Prefer: return=representation" ${4:+-d "$4"}; }
S=$(curl -s -X POST "$URL/auth/v1/signup" "${H[@]}" -d '{}'); T=$(jq -r .access_token <<<"$S"); U=$(jq -r .user.id <<<"$S"); N=$RANDOM
rpc "$T" kc_save_profile "{\"p_name\":\"اختبار سلسلة\",\"p_username\":\"probe_sk$N\",\"p_av\":0}" >/dev/null
UU(){ cat /proc/sys/kernel/random/uuid; }
ck "new player: day 0, next day 1, no break" "$(rpc "$T" kc_wallet '{}' | jq -r '.daily|"\(.day) \(.next) \(.broken)"')" "0 1 false"
ck "first claim is day 1 (+1)" "$(rpc "$T" kc_claim_daily "{\"p_ref\":\"$(UU)\"}" | jq -r '"\(.day) \(.reward)"')" "1 1"
W=$(rest "$T" PATCH "daily_claims?uid=eq.$U" '{"day":6,"last_date":"2000-01-01"}' | jq -r 'if type=="array" and length>0 then "WRITTEN" else "ok" end')
ck "the player cannot write their own streak day or date" "$W $(rpc "$T" kc_wallet '{}' | jq -r '.daily.day')" "ok 1"
if [ -z "${DB:-}" ]; then echo "(no DB: passing days not simulated)"; exit $FAIL; fi
psql "$DB" -qc "update daily_claims set last_date=kc_today()-1 where uid='$U'" >/dev/null
ck "next day in a row: day 2" "$(rpc "$T" kc_claim_daily "{\"p_ref\":\"$(UU)\"}" | jq -r '.day')" "2"
psql "$DB" -qc "update daily_claims set last_date=kc_today()-2 where uid='$U'" >/dev/null
LIVE=$(psql "$DB" -tAc "select kc_today()-1>=kc_streak_since()")
if [ "$LIVE" = "t" ]; then
  ck "a missed day: wallet shows the break and day 1 next" "$(rpc "$T" kc_wallet '{}' | jq -r '.daily|"\(.broken) \(.lost) \(.day) \(.next)"')" "true 2 0 1"
  ck "a missed day: the claim starts again at day 1" "$(rpc "$T" kc_claim_daily "{\"p_ref\":\"$(UU)\"}" | jq -r '"\(.day) \(.reward) \(.reset)"')" "1 1 true"
else
  echo "(update day: kc_streak_since() is today, a missed day keeps the place)"
  ck "update day: a missed day keeps the place (day 3 next)" "$(rpc "$T" kc_wallet '{}' | jq -r '.daily|"\(.broken) \(.next)"')" "false 3"
  ck "update day: the claim goes on to day 3" "$(rpc "$T" kc_claim_daily "{\"p_ref\":\"$(UU)\"}" | jq -r '"\(.day) \(.reset)"')" "3 false"
fi
exit $FAIL
