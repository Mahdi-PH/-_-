#!/usr/bin/env python3
"""Builds dist/index.html (single self-contained file) from src/."""
import glob, os
root=os.path.dirname(os.path.abspath(__file__))
tpl=open(os.path.join(root,'src','template.html'),encoding='utf-8').read()
import base64
img='data:image/jpeg;base64,'+base64.b64encode(open(os.path.join(root,'assets','kingdom-map.jpg'),'rb').read()).decode()
plate='data:image/jpeg;base64,'+base64.b64encode(open(os.path.join(root,'assets','plate.jpg'),'rb').read()).decode()
import json
title='data:image/jpeg;base64,'+base64.b64encode(open(os.path.join(root,'assets','title','title.jpg'),'rb').read()).decode()
qdata=open(os.path.join(root,'assets','qmerged','questions.json'),encoding='utf-8').read()
vl=json.load(open(os.path.join(root,'assets','voices','voices.json'),encoding='utf-8'))
for v in vl:v['src']='data:audio/mpeg;base64,'+base64.b64encode(open(os.path.join(root,'assets','voices',v.pop('file')),'rb').read()).decode()
voicelib=json.dumps(vl,ensure_ascii=False)
js=''.join(open(f,encoding='utf-8').read()+'\n' for f in sorted(glob.glob(os.path.join(root,'src','js','*.js'))))
os.makedirs(os.path.join(root,'dist'),exist_ok=True)
out=os.path.join(root,'dist','index.html')
import re as _re
for _f in sorted(glob.glob(os.path.join(root,'assets','rw_*.webp'))):
    js=js.replace('__ASSET_'+os.path.basename(_f)[:-5]+'__','data:image/webp;base64,'+base64.b64encode(open(_f,'rb').read()).decode())
open(out,'w',encoding='utf-8').write(tpl.replace('__TITLE_DATA_URI__',title)+'<script>\n'+js.replace('__MAP_DATA_URI__',img).replace('__PLATE_DATA_URI__',plate).replace('__MENU_DATA_URI__','data:image/jpeg;base64,'+base64.b64encode(open(os.path.join(root,'assets','menu-bg.jpg'),'rb').read()).decode()).replace('__VOICE_LIB__',voicelib).replace('__QDATA__',qdata).replace('__ARKAN_DATA_URI__','data:image/png;base64,'+base64.b64encode(open(os.path.join(root,'assets','arkan128.png'),'rb').read()).decode())+'</script>\n')
print('built',out,os.path.getsize(out),'bytes')

# ---- landscape-only shell: embeds the game in a blob iframe, rotated 90deg on portrait screens ----
game=open(out,encoding='utf-8').read()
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
