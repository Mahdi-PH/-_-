#!/usr/bin/env bash
# Checks the project's auth settings and the guest -> username/password -> second-device login flow.
set -u
U=$(grep -o "https://[a-z0-9]*\.supabase\.co" src/js/079-config.js | head -1)
K=$(grep -o "sb_publishable_[A-Za-z0-9_-]*" src/js/079-config.js | head -1)
H=(-H "apikey: $K" -H "Content-Type: application/json")
echo "== settings"; curl -s "$U/auth/v1/settings" "${H[@]}" | python3 -c "import json,sys;d=json.load(sys.stdin);print({k:d.get(k) for k in ['mailer_autoconfirm','phone_autoconfirm','disable_signup']},'anon:',d['external'].get('anonymous_users'),'email:',d['external'].get('email'))"
R=$RANDOM$RANDOM
for dom in players.qalaa.app kc.invalid gmail.com; do
  echo "== guest -> secure with @$dom"
  T=$(curl -s -X POST "$U/auth/v1/signup" "${H[@]}" -d '{}' | python3 -c "import json,sys;d=json.load(sys.stdin);print(d.get('access_token',''))")
  [ -z "$T" ] && { echo "anon signup failed"; continue; }
  E="probeauth${R}x${dom%%.*}@$dom"
  curl -s -X PUT "$U/auth/v1/user" "${H[@]}" -H "Authorization: Bearer $T" -d "{\"email\":\"$E\",\"password\":\"Kc-test-9931\"}" | python3 -c "import json,sys;d=json.load(sys.stdin);print('update:',{k:d.get(k) for k in ['email','new_email','email_confirmed_at','is_anonymous','code','error_code','msg','message']})"
  curl -s -X POST "$U/auth/v1/token?grant_type=password" "${H[@]}" -d "{\"email\":\"$E\",\"password\":\"Kc-test-9931\"}" | python3 -c "import json,sys;d=json.load(sys.stdin);print('login:', 'OK uid='+d['user']['id'][:8] if d.get('access_token') else d)"
done
echo "== direct signup with password"
curl -s -X POST "$U/auth/v1/signup" "${H[@]}" -d "{\"email\":\"probeauth${R}d@players.qalaa.app\",\"password\":\"Kc-test-9931\"}" | python3 -c "import json,sys;d=json.load(sys.stdin);print('signup:', 'session' if d.get('access_token') else {k:d.get(k) for k in ['id','email','confirmation_sent_at','code','error_code','msg']})"
