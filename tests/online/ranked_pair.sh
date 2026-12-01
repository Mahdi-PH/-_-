#!/usr/bin/env bash
# Two anonymous users join ranked; queue entries are aged via SQL so the 45 s rule fires; both must land in the same room.
set -u
URL=$(grep -o "KC_SUPA_URL='[^']*'" src/js/079-config.js | cut -d"'" -f2); KEY=$(grep -o "KC_SUPA_KEY='[^']*'" src/js/079-config.js | cut -d"'" -f2)
H=(-H "apikey: $KEY" -H "Content-Type: application/json")
tok(){ curl -s -X POST "$URL/auth/v1/signup" "${H[@]}" -d '{"data":{}}' | jq -r .access_token; }
rpc(){ curl -s -X POST "$URL/rest/v1/rpc/$2" "${H[@]}" -H "Authorization: Bearer $1" -d "${3:-{\}}"; }
A=$(tok); B=$(tok)
rpc "$A" kc_save_profile "{\"p_name\":\"اختبار1\",\"p_username\":\"probe$RANDOM\",\"p_av\":1}" >/dev/null
rpc "$B" kc_save_profile "{\"p_name\":\"اختبار2\",\"p_username\":\"probe$RANDOM\",\"p_av\":2}" >/dev/null
echo "A join: $(rpc "$A" kc_ranked_join)"; echo "B join: $(rpc "$B" kc_ranked_join)"
psql "$DB" -qc "update ranked_queue set joined=joined-interval '50 seconds' where room_code is null"
PA=$(rpc "$A" kc_ranked_poll); PB=$(rpc "$B" kc_ranked_poll)
CA=$(jq -r '.room.code // empty' <<<"$PA"); CB=$(jq -r '.room.code // empty' <<<"$PB")
if [ -n "$CA" ] && [ "$CA" = "$CB" ]; then echo "RANKED PAIR OK room=$CA"; else echo "RANKED PAIR FAILED ($CA/$CB)"; fi
if [ -n "$CA" ]; then
  O=$(jq -c '[.room.players[].uid]' <<<"$PA")
  echo "submit A: $(rpc "$A" kc_ranked_submit_result "{\"p_code\":\"$CA\",\"p_order\":$O}" | cut -c1-200)"
  echo "submit B: $(rpc "$B" kc_ranked_submit_result "{\"p_code\":\"$CA\",\"p_order\":$O}" | cut -c1-200)"
  echo "result A: $(rpc "$A" kc_ranked_result "{\"p_code\":\"$CA\"}" | cut -c1-300)"
fi
true
