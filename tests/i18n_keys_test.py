# Each text key is defined in one file only (a second definition silently replaces the first one's text elsewhere in the game).
# The few keys below are deliberate overrides of the original wording.
import re,glob,collections,sys
ALLOWED={'ai_names','mapFixed','mode_attack','mode_def','skip','st_pick','xp_gain'}
defs=collections.defaultdict(set)
for f in sorted(glob.glob('src/js/*.js')):
  s=open(f,encoding='utf-8').read()
  for m in re.finditer(r"(?:Object\.assign\(I18N\.(?:ar|en),\{|I18N\.(?:ar|en)=\{|(?:ar|en):\{)(.*?)\}\);?",s,re.S):
    for k in re.findall(r"(?:^|[,{\s])([a-zA-Z_][a-zA-Z0-9_]*):'",m.group(1)):defs[k].add(f.split('/')[-1])
bad={k:sorted(v) for k,v in defs.items() if len(v)>1 and k not in ALLOWED}
for k,v in sorted(bad.items()):print('FAIL key defined twice:',k,v)
print('keys',len(defs));print('ALL PASS' if not bad else 'FAILED');sys.exit(1 if bad else 0)
