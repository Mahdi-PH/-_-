#!/usr/bin/env python3
"""Builds the game from src/.
dist/index.html : one self-contained file, every picture/voice inlined (Android offline copy, tests, preview).
dist/site/      : the web site. index.html holds code + questions only; pictures and voices are separate files in
                  site/a/ with a content hash in the name (cached for good, a changed file gets a new name);
                  sw.js keeps repeat opens fast and offline-capable while always asking the server for the newest index.html."""
import glob, os, json, base64, hashlib, re
root=os.path.dirname(os.path.abspath(__file__))
R=lambda *p:os.path.join(root,*p)
MIME={'webp':'image/webp','jpg':'image/jpeg','png':'image/png','mp3':'audio/mpeg'}
def build(site):
    used=[]
    def A(path):
        b=open(path,'rb').read();ext=path.rsplit('.',1)[1]
        if not site:return 'data:%s;base64,%s'%(MIME[ext],base64.b64encode(b).decode())
        name='%s.%s.%s'%(os.path.basename(path).rsplit('.',1)[0],hashlib.sha256(b).hexdigest()[:10],ext)
        out=R('dist','site','a',name)
        if not os.path.exists(out):open(out,'wb').write(b)
        used.append(name);return 'a/'+name
    tpl=open(R('src','template.html'),encoding='utf-8').read()
    qdata=open(R('assets','qmerged','questions.json'),encoding='utf-8').read()
    vl=json.load(open(R('assets','voices','voices.json'),encoding='utf-8'))
    for v in vl:v['src']=A(R('assets','voices',v.pop('file')))
    js=''.join(open(f,encoding='utf-8').read()+'\n' for f in sorted(glob.glob(R('src','js','*.js'))))
    for f in sorted(glob.glob(R('assets','rw_*.webp'))):
        k='__ASSET_'+os.path.basename(f)[:-5]+'__'
        if k in js:js=js.replace(k,A(f))
    title=A(R('assets','title','title.webp'));menu=A(R('assets','menu-bg.webp'))
    js=(js.replace('__MAP_DATA_URI__',A(R('assets','kingdom-map.webp'))).replace('__ISLAND_DATA_URI__',A(R('assets','kingdom-map-island.webp'))).replace('__PLATE_DATA_URI__',A(R('assets','plate.webp')))
          .replace('__MENU_DATA_URI__',menu).replace('__VOICE_LIB__',json.dumps(vl,ensure_ascii=False)).replace('__QDATA__',qdata).replace('__QDATA_EN__',open(R('assets','qmerged','questions_en.json'),encoding='utf-8').read())
          .replace('__ARKAN_DATA_URI__',A(R('assets','arkan128.png'))))
    left=sorted(set(re.findall(r'__[A-Z_]+_DATA_URI__|__ASSET_[a-z0-9_]+__',js)))
    if left:raise SystemExit('unfilled placeholders: %s'%left)
    head=''
    if site:head=('<link rel="preload" as="image" href="%s" fetchpriority="high">'%title+
                  '<script>window.__kcSite=1;window.__kcAssets=%s</script>'%json.dumps(sorted(set(used))))
    html=tpl.replace('__HEAD_EXTRA__',head).replace('__TITLE_DATA_URI__',title)+'<script>\n'+js+'</script>\n'
    out=R('dist','site','index.html') if site else R('dist','index.html')
    open(out,'w',encoding='utf-8').write(html);print('built',os.path.relpath(out,root),os.path.getsize(out),'bytes')
    return html,sorted(set(used))
os.makedirs(R('dist','site','a'),exist_ok=True)
game,_=build(False)
_,used=build(True)
# keep the previous build's files one more release: a page cached by a browser for a few minutes still finds its pictures
man=R('dist','site','assets.json');prev=[]
try:prev=json.load(open(man))['current']
except Exception:pass
keep=set(used)|set(prev)
for f in os.listdir(R('dist','site','a')):
    if f not in keep:os.remove(R('dist','site','a',f))
json.dump({'current':used,'previous':[x for x in prev if x not in used]},open(man,'w'),indent=0)
import shutil;shutil.copyfile(R('assets','share.jpg'),R('dist','site','share.jpg'))   # the picture shown when the link is shared (og:image)
open(R('dist','site','sw.js'),'w',encoding='utf-8').write(open(R('src','sw.js'),encoding='utf-8').read())
# ---- the admin page: a separate page at /admin/ (never loaded by the game), same Supabase project ----
cfg=open(R('src','js','079-config.js'),encoding='utf-8').read()
import re as _re
_u=_re.search(r"KC_SUPA_URL='([^']*)'",cfg).group(1);_k=_re.search(r"KC_SUPA_KEY='([^']*)'",cfg).group(1)
os.makedirs(R('dist','site','admin'),exist_ok=True)
open(R('dist','site','admin','index.html'),'w',encoding='utf-8').write(open(R('src','admin','index.html'),encoding='utf-8').read().replace('__SUPA_URL__',_u).replace('__SUPA_KEY__',_k))
print('admin page',os.path.getsize(R('dist','site','admin','index.html')))
print('site files',len(used),'(+%d kept from the previous build)'%len(keep-set(used)),'size',sum(os.path.getsize(R('dist','site','a',f)) for f in used))

# ---- landscape-only shell: embeds the game in a blob iframe, rotated 90deg on portrait screens ----
# (the shell embeds the self-contained build)
shell='''<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>قلاع المعرفة</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">
<style>html,body{margin:0;height:100%;background:#050d24;overflow:hidden;overscroll-behavior:none}
#kcf{position:fixed;border:0;background:#050d24;transform-origin:0 0}</style></head><body>
<script>
(function(){
var H=__GAME__,f=document.createElement('iframe');f.id='kcf';f.setAttribute('allow','autoplay;fullscreen');
function fit(){var W=innerWidth,h=innerHeight,s=f.style;
 if(h>W){s.left=W+'px';s.top='0';s.width=h+'px';s.height=W+'px';s.transform='rotate(90deg)';}
 else{s.left='0';s.top='0';s.width=W+'px';s.height=h+'px';s.transform='none';}}
fit();addEventListener('resize',fit);addEventListener('orientationchange',function(){setTimeout(fit,120)});
try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(function(){})}catch(e){}
document.body.appendChild(f);
try{f.src=URL.createObjectURL(new Blob([H],{type:'text/html;charset=utf-8'}))}catch(e){f.srcdoc=H}
})();
</script></body></html>'''.replace('__GAME__',json.dumps(game,ensure_ascii=False).replace('</','<\\/'))
open(os.path.join(root,'dist','shell.html'),'w',encoding='utf-8').write(shell)
print('shell',os.path.getsize(os.path.join(root,'dist','shell.html')))
