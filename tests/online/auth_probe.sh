#!/usr/bin/env bash
# Guest account -> password set server-side (bcrypt, synthetic login id) -> password login from a "second device".
set -u
U=$(grep -o "https://[a-z0-9]*\.supabase\.co" src/js/079-config.js | head -1)
K=$(grep -o "sb_publishable_[A-Za-z0-9_-]*" src/js/079-config.js | head -1)
H=(-H "apikey: $K" -H "Content-Type: application/json")
R=$RANDOM$RANDOM
for dom in players.invalid players.qalaa.app; do
  echo "== domain $dom"
  J=$(curl -s -X POST "$U/auth/v1/signup" "${H[@]}" -d '{}'); ID=$(echo "$J" | python3 -c "import json,sys;print(json.load(sys.stdin)['user']['id'])")
  E="probeauth${R}${dom%%.*}@$dom"
  psql "$DB" -qtAc "update auth.users set email='$E', encrypted_password=extensions.crypt('Kc-test-9931', extensions.gen_salt('bf',10)), email_confirmed_at=coalesce(email_confirmed_at,now()), is_anonymous=false, confirmation_token=coalesce(confirmation_token,''), recovery_token=coalesce(recovery_token,''), email_change_token_new=coalesce(email_change_token_new,''), email_change=coalesce(email_change,'') where id='$ID'" && echo "server-side password set"
  L=$(curl -s -X POST "$U/auth/v1/token?grant_type=password" "${H[@]}" -d "{\"email\":\"$E\",\"password\":\"Kc-test-9931\"}")
  echo "$L" | python3 -c "import json,sys;d=json.load(sys.stdin);print('login:', ('OK same uid=' + str(d['user']['id']=='$ID') + ' anon=' + str(d['user'].get('is_anonymous'))) if d.get('access_token') else d)"
  RT=$(echo "$L" | python3 -c "import json,sys;print(json.load(sys.stdin).get('refresh_token',''))")
  [ -n "$RT" ] && curl -s -X POST "$U/auth/v1/token?grant_type=refresh_token" "${H[@]}" -d "{\"refresh_token\":\"$RT\"}" | python3 -c "import json,sys;d=json.load(sys.stdin);print('refresh:', 'OK' if d.get('access_token') else d)"
  curl -s -X POST "$U/auth/v1/token?grant_type=password" "${H[@]}" -d "{\"email\":\"$E\",\"password\":\"wrong-pass\"}" | python3 -c "import json,sys;d=json.load(sys.stdin);print('wrong password:', d.get('error_code') or 'UNEXPECTED SUCCESS')"
done
