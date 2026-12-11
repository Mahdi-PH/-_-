# Back and forward (Dec 2026): every screen and window has exactly one way back, a round arrow at the top on the reading-start
# side (right in Arabic, left in English), pointing that way; no old «Back» bar, ✕, ‹ or «Cancel» button is left showing; the
# arrow goes back (closes the window / returns to the screen before); in tribes it goes a page back first, then closes; the
# forward button (the screen's main action) has no arrow, is relatively small and sits in the bottom reading-end corner.
# Also the account recovery page, the goodbye screen and the small player / invite popup.
# Arabic and English at 851x393, 740x360 and 1180x820.
import asyncio,os,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
# screen, how to open it, what must be hidden after going back, its panel, forward button (or None)
S=[('modes',"mdOpen()",'#modes','#modes .setsheet',None),
   ('setup',"mdOpen();setTimeout(()=>mdPick('ai'),900)",'#setup','#setup .setsheet','#sGo'),
   ('settings',"openSet()",'#setModal','#setModal .sheet','#setSave'),
   ('help',"openHelp()",'#helpModal','#helpModal .sheet','#helpClose'),
   ('stats',"openStats()",'#statsModal','#statsModal .sheet',None),
   ('profile',"openProfile()",'#profile','#profile .setsheet',None),
   ('tribes',"trOpen()",'#tribeModal','#tribeModal .sheet',None),
   ('leaderboard',"lbOpen()",'#lbModal','#lbModal .sheet',None),
   ('rewards',"akOpen()",'#akModal','#akModal .sheet',None)]
INFO="""(([panel,fw])=>{const vis=e=>e&&!e.hidden&&e.offsetParent!==null&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden';
 const p=document.querySelector(panel),pr=p.getBoundingClientRect();
 const bk=[...p.parentElement.querySelectorAll('.nvBk')].filter(vis);
 const old=[...p.querySelectorAll('button')].filter(vis).filter(b=>!b.classList.contains('nvBk')&&/^(✕|‹|رجوع|Back|إلغاء|Cancel|فهمت.?|Got it)$/.test(b.textContent.trim())&&b.id!=='helpClose').map(b=>b.id||b.textContent.trim());
 const r=bk[0]&&bk[0].getBoundingClientRect(),svg=bk[0]&&bk[0].querySelector('svg');
 const f=fw&&document.querySelector(fw),fr=f&&vis(f)&&f.getBoundingClientRect();
 return{n:bk.length,old,top:r?(r.top-pr.top)/pr.height:null,inView:r?r.top>=0&&r.bottom<=innerHeight&&r.left>=0&&r.right<=innerWidth:false,
  side:r?(r.left+r.width/2-pr.left)/pr.width:null,flip:svg?getComputedStyle(svg).transform:'',
  fw:fr?{x:(fr.left+fr.width/2-pr.left)/pr.width,y:(fr.top+fr.height/2-pr.top)/pr.height,w:fr.width/pr.width,h:fr.height,arrow:!!f.querySelector('.nvArw'),inView:fr.bottom<=innerHeight+1&&fr.right<=innerWidth+1&&fr.left>=-1}:null}})"""
async def run(b,w,h,lang):
  pg=await b.new_page(viewport={'width':w,'height':h});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  u='bn%d%s'%(w,lang)
  await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid='%s';try{localStorage.setItem('kc-tut-%s',JSON.stringify({s:'done'}))}catch(e){}"%(u,u))
  await pg.goto(URL);await pg.wait_for_timeout(700);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
  if await pg.is_visible('#auName'):
    await pg.fill('#auName','مهدي');await pg.fill('#auUser',u);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1500)
    if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
  if lang=='en':await pg.evaluate("ST.lang='en';applyAll();saveST()")
  tag='%d%s'%(w,lang)
  for name,js,root,panel,fw in S:
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);['#modes','#setup','#profile'].forEach(s=>{const e=document.querySelector(s);if(e)e.hidden=true});show('#menu',1);renderMenu()");await pg.wait_for_timeout(300)
    await pg.evaluate(js);await pg.wait_for_timeout(1900)
    i=await pg.evaluate(INFO,[panel,fw])
    ck('%s %s: one back arrow, no old back / close button %s'%(tag,name,i['old']),i['n']==1 and not i['old'])
    start=(i['side'] or 0)>.8 if lang=='ar' else (i['side'] or 1)<.2
    ck('%s %s: arrow at the top, reading-start side, on screen (top %.2f side %.2f)'%(tag,name,i['top'] or -1,i['side'] or -1),i['top'] is not None and i['top']<.2 and start and i['inView'])
    ck('%s %s: arrow points %s'%(tag,name,'right' if lang=='ar' else 'left'),(i['flip']!='none')==(lang=='ar'))
    if fw:
      f=i['fw'];end=f and (f['x']<.5 if lang=='ar' else f['x']>.5)
      ck('%s %s: forward button bottom reading-end corner, small, no arrow %s'%(tag,name,f),bool(f) and end and f['y']>.75 and f['w']<.4 and f['h']<=50 and not f['arrow'] and f['inView'])
    if name=='tribes':
      await pg.evaluate("trView('create')");await pg.wait_for_timeout(500)
      await pg.click('#tribeModal .nvBk');await pg.wait_for_timeout(500)
      ck('%s tribes: the arrow goes a page back first'%tag,await pg.evaluate("!$('#tribeModal').hidden&&TR.view==='home'"))
    await pg.click(panel.split(' ')[0]+' .nvBk' if root not in ('#modes','#setup','#profile') else root+' .nvBk');await pg.wait_for_timeout(900)
    ck('%s %s: the arrow goes back'%(tag,name),await pg.evaluate("$(%r).hidden"%root))
  # the account screen's recovery page, the goodbye screen and the small player / invite popup
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);auOpen('login');AU.tab='rec';auPaint()");await pg.wait_for_timeout(900)
  i=await pg.evaluate(INFO,['#auth .setsheet',None])
  st=(i['side'] or 0)>.8 if lang=='ar' else (i['side'] or 1)<.2
  ck('%s recovery: one back arrow at the top reading-start side, no old link %s'%(tag,i['old']),i['n']==1 and not i['old'] and i['top'] is not None and i['top']<.2 and st and i['inView'] and not await pg.evaluate("!!document.querySelector('.aurecb button')"))
  await pg.click('#auRecBack');await pg.wait_for_timeout(400)
  ck('%s recovery: the arrow goes back to sign-in, and hides there'%tag,await pg.evaluate("AU.tab==='login'&&$('#auRecBack').hidden&&!$('#auth').hidden"))
  await pg.evaluate("show('#auth',0);show('#exitScr',1)");await pg.wait_for_timeout(400)
  e=await pg.evaluate("(()=>{const b=$('#exBack'),r=b.getBoundingClientRect();return[b.classList.contains('nvBk'),r.top<innerHeight*.2,(r.left+r.width/2)/innerWidth,!![...document.querySelectorAll('#exitScr button')].find(x=>x!==b&&x.offsetParent)]})()")
  ck('%s goodbye screen: the back arrow in the top reading-start corner, no other button %s'%(tag,e),e[0] and e[1] and (e[2]>.8 if lang=='ar' else e[2]<.2) and not e[3])
  await pg.click('#exBack');await pg.wait_for_timeout(400)
  ck('%s goodbye screen: the arrow goes back to the game'%tag,await pg.evaluate("$('#exitScr').hidden"))
  await pg.evaluate("['#tap','#exitScr'].forEach(s=>show(s,0));show('#menu',1);renderMenu();puOpen('someone','Sara')");await pg.wait_for_timeout(500)
  u=await pg.evaluate("(()=>{const b=document.querySelector('#puPop .nvBk'),p=$('#puPop').getBoundingClientRect(),r=b&&b.getBoundingClientRect();return r?[(r.left+r.width/2-p.left)/p.width,(r.top-p.top)/p.height,[...document.querySelectorAll('#puPop button')].filter(x=>x.textContent.trim()==='✕').length,getComputedStyle(b.querySelector('svg')).transform]:null})()")
  ck('%s popup: the ✕ is the back arrow, top reading-start side %s'%(tag,u),bool(u) and (u[0]>.8 if lang=='ar' else u[0]<.2) and u[1]<.3 and u[2]==0 and ((u[3]!='none')==(lang=='ar')))
  await pg.click('#puPop .nvBk');await pg.wait_for_timeout(300)
  ck('%s popup: the arrow closes it'%tag,await pg.evaluate("$('#puWrap').hidden"))
  ck('%s: no page errors %s'%(tag,errs[:2]),not errs)
  await pg.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h in [(851,393),(740,360),(1180,820)]:
      for lang in ['ar','en']:await run(b,w,h,lang)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
