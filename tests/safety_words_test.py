# The chat word list must be the same in the game (src/js/0901-safety.js) and on the server (supabase/schema.sql)
import re,sys
def words(path):
  s=open(path,encoding='utf-8').read();m=re.search(r'KC_WORDS_BEGIN(.*?)KC_WORDS_END',s,re.S)
  return re.findall(r"[^\s'+:]+:[xac]",m.group(1))
js=words('src/js/0901-safety.js');sql=words('supabase/schema.sql')
print('game',len(js),'server',len(sql))
ok=js==sql and len(js)>50 and len(set(w.split(':')[0] for w in js))==len(js)
if not ok:print('only game:',sorted(set(js)-set(sql)),'only server:',sorted(set(sql)-set(js)))
print('ALL PASS' if ok else 'FAIL');sys.exit(0 if ok else 1)
