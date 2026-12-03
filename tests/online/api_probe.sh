#!/usr/bin/env bash
# Probes the real Supabase project with an anonymous test user and prints every response.
set -u
URL=$(grep -o "KC_SUPA_URL='[^']*'" src/js/079-config.js | cut -d"'" -f2)
KEY=$(grep -o "KC_SUPA_KEY='[^']*'" src/js/079-config.js | cut -d"'" -f2)
H=(-H "apikey: $KEY" -H "Content-Type: application/json")
call(){ # name method path body
  echo "=== $1"; local out code
  out=$(curl -s -w '\n%{http_code}' -X "$2" "$URL$3" "${H[@]}" -H "Authorization: Bearer $TOK" -H "Prefer: return=representation" ${4:+-d "$4"})
  code=$(tail -n1 <<<"$out"); echo "HTTP $code"; head -n -1 <<<"$out" | cut -c1-900; echo; }
echo "=== signup (anonymous)"
S=$(curl -s -X POST "$URL/auth/v1/signup" "${H[@]}" -d '{"data":{}}'); echo "$S" | cut -c1-300; echo
TOK=$(jq -r '.access_token // empty' <<<"$S"); UID_=$(jq -r '.user.id // empty' <<<"$S")
[ -z "$TOK" ] && { echo "NO TOKEN"; exit 0; }
echo "uid=$UID_"; echo "jwt claims: $(cut -d. -f2 <<<"$TOK" | tr '_-' '/+' | base64 -d 2>/dev/null | cut -c1-400)"; echo
N="probe$RANDOM"
call save_profile POST /rest/v1/rpc/kc_save_profile "{\"p_name\":\"اختبار\",\"p_username\":\"$N\",\"p_av\":0}"
call me GET "/rest/v1/profiles?uid=eq.$UID_&select=*"
R1=$(cat /proc/sys/kernel/random/uuid); R2=$(cat /proc/sys/kernel/random/uuid); R3=$(cat /proc/sys/kernel/random/uuid)
call ak_wallet POST /rest/v1/rpc/kc_wallet '{}'
M=$(cat /proc/sys/kernel/random/uuid)
call ak_fifty_insufficient POST /rest/v1/rpc/kc_use_tool "{\"p_tool\":\"fifty\",\"p_ref\":\"$R1\",\"p_match\":\"$M\",\"p_expect\":1}"
call ak_claim POST /rest/v1/rpc/kc_claim_daily "{\"p_ref\":\"$R3\"}"
call ak_claim_again POST /rest/v1/rpc/kc_claim_daily "{\"p_ref\":\"$(cat /proc/sys/kernel/random/uuid)\"}"
call ak_fifty_paid1 POST /rest/v1/rpc/kc_use_tool "{\"p_tool\":\"fifty\",\"p_ref\":\"$R2\",\"p_match\":\"$M\",\"p_expect\":1}"
call ak_fifty_paid1_replay POST /rest/v1/rpc/kc_use_tool "{\"p_tool\":\"fifty\",\"p_ref\":\"$R2\",\"p_match\":\"$M\",\"p_expect\":1}"
call ak_forge_balance PATCH "/rest/v1/profiles?uid=eq.$UID_" '{"arkan":9999}'
call ak_wallet_end POST /rest/v1/rpc/kc_wallet '{}'
call ak_forge_insert POST /rest/v1/profiles "{\"uid\":\"$UID_\",\"name\":\"x\",\"username\":\"forge$RANDOM\",\"arkan\":500}"
# ---- level reward track ----
call rw_state0 POST /rest/v1/rpc/kc_rewards_state '{}'
call rw_claim5_locked POST /rest/v1/rpc/kc_claim_level_reward "{\"p_lv\":5,\"p_ref\":\"$(cat /proc/sys/kernel/random/uuid)\"}"
if [ -n "${DB:-}" ]; then psql "$DB" -qc "select set_config('kc.trusted','1',false); update profiles set xp=(select sum(round(150*power(n,0.85))) from generate_series(1,11) n) where uid='$UID_'" >/dev/null && echo "(xp set to level 12 via DB)"; fi
RW5=$(cat /proc/sys/kernel/random/uuid)
call rw_claim5 POST /rest/v1/rpc/kc_claim_level_reward "{\"p_lv\":5,\"p_ref\":\"$RW5\"}"
call rw_claim5_replay POST /rest/v1/rpc/kc_claim_level_reward "{\"p_lv\":5,\"p_ref\":\"$RW5\"}"
call rw_claim5_again POST /rest/v1/rpc/kc_claim_level_reward "{\"p_lv\":5,\"p_ref\":\"$(cat /proc/sys/kernel/random/uuid)\"}"
call rw_claim10 POST /rest/v1/rpc/kc_claim_level_reward "{\"p_lv\":10,\"p_ref\":\"$(cat /proc/sys/kernel/random/uuid)\"}"
call rw_claim15_locked POST /rest/v1/rpc/kc_claim_level_reward "{\"p_lv\":15,\"p_ref\":\"$(cat /proc/sys/kernel/random/uuid)\"}"
call rw_equip_owned POST /rest/v1/rpc/kc_equip '{"p_slot":"frame","p_item":"frame_bronze"}'
call rw_equip_not_owned POST /rest/v1/rpc/kc_equip '{"p_slot":"frame","p_item":"frame_gold"}'
call rw_equip_free POST /rest/v1/rpc/kc_equip '{"p_slot":"frame","p_item":"frame_royal"}'
call rw_forge_equipped PATCH "/rest/v1/profiles?uid=eq.$UID_" '{"equipped":{"frame":"frame_legend"}}'
call rw_cosmetics POST /rest/v1/rpc/kc_cosmetics "{\"p_uids\":[\"$UID_\"]}"
TRK=$(curl -s -X POST "$URL/rest/v1/rpc/kc_rewards_state" "${H[@]}" -H "Authorization: Bearer $TOK" -d '{}' | jq -c '[.track[]|[.lv,.items]]')
JS=$(node -e "const vm=require('vm'),fs=require('fs'),c={};vm.createContext(c);vm.runInContext(fs.readFileSync('src/js/078-progress.js','utf8')+';this.P=PRG',c);console.log(JSON.stringify(c.P.TRACK))")
[ "$TRK" = "$JS" ] && echo "TRACK MATCH server==client" || { echo "TRACK MISMATCH"; echo "$TRK"; echo "$JS"; }
call set_country POST /rest/v1/rpc/kc_set_country '{"p_code":"IQ"}'
call me_after_country GET "/rest/v1/profiles?uid=eq.$UID_&select=uid,username,country,rating,season_id"
call beat PATCH "/rest/v1/profiles?uid=eq.$UID_" "{\"seen\":\"$(date -u +%FT%TZ)\"}"
for k in global country tribes friends weekly; do call "lb_$k" POST /rest/v1/rpc/kc_leaderboard "{\"p_kind\":\"$k\",\"p_country\":null,\"p_limit\":100}"; done
call award POST /rest/v1/rpc/kc_award_match '{"p_mode":"ai","p_correct":3,"p_tiles":2,"p_place":1,"p_players":2,"p_won":true,"p_abandoned":false}'
call ranked_join POST /rest/v1/rpc/kc_ranked_join '{}'
call ranked_poll POST /rest/v1/rpc/kc_ranked_poll '{}'
call ranked_leave POST /rest/v1/rpc/kc_ranked_leave '{}'
call season_hist GET "/rest/v1/season_history?uid=eq.$UID_&select=*"
TC=$(tr -dc A-Z0-9 </dev/urandom | head -c6)
call tribe_insert POST /rest/v1/tribes "{\"code\":\"$TC\",\"name\":\"اختبار $TC\",\"descr\":\"\",\"emblem\":0,\"privacy\":\"open\",\"leader\":\"$UID_\"}"
TID=$(curl -s "$URL/rest/v1/tribes?code=eq.$TC&select=id" "${H[@]}" -H "Authorization: Bearer $TOK" | jq -r '.[0].id // empty')
[ -n "$TID" ] && call profile_set_tribe PATCH "/rest/v1/profiles?uid=eq.$UID_" "{\"tribe_id\":\"$TID\",\"role\":\"leader\"}"
[ -n "$TID" ] && call msg_insert POST /rest/v1/messages "{\"tribe_id\":\"$TID\",\"uid\":\"$UID_\",\"name\":\"x\",\"av\":0,\"type\":\"text\",\"text\":\"probe\"}"
[ -n "$TID" ] && call profile_leave PATCH "/rest/v1/profiles?uid=eq.$UID_" '{"tribe_id":null,"role":null}'
[ -n "$TID" ] && call tribe_delete DELETE "/rest/v1/tribes?id=eq.$TID"
echo "=== done"
