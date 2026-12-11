# Performance (Dec 2026): the built web site (dist/site, what the phone app loads) is served locally and driven as a touch phone
# (851x393) with the processor slowed 4x, like a mid-range phone. Checks, with room for a slow test machine:
#  - on the menu and in the windows nothing keeps drawing: no frame requests at all, almost no work (the map's loop sleeps
#    outside a match; the sliding tab pill no longer re-checks itself 30 times a second);
#  - every move between menus and windows settles quickly, and the battle setup and modes come within 200 ms;
#  - closing a window does not replay the main menu's entrance;
#  - opening and closing every window twice leaves the page the same size (no build-up of elements or listeners);
#  - starting a match does not freeze the screen for long (the map is prepared while the player is on the battle setup),
#    the map draws during the match, and stops again back on the menu.
import asyncio,os,sys,subprocess,time
from playwright.async_api import async_playwright
SITE=os.path.abspath('dist/site');PORT=8781;FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
REC="""window.__pf={on:false,fr:[],t0:0};{const r=window.requestAnimationFrame.bind(window);window.__pfR=r;window.__pfRaf=0;window.requestAnimationFrame=f=>{__pfRaf++;return r(f);};}
window.__pfL=function(t){if(!__pf.on)return;const run=document.getAnimations().some(a=>a.playState==='running'&&a.effect&&a.effect.getTiming().iterations!==Infinity);__pf.fr.push([t,run?1:0,__pf.vis()?1:0]);__pfR(__pfL);};"""
async def metrics(cdp):
  m=await cdp.send('Performance.getMetrics');return {x['name']:x['value'] for x in m['metrics']}
async def step(pg,click,target,show=True,wait=1400):
  vis="(()=>{const e=document.querySelector(%r);return e&&%s})"%(target,"!e.hidden&&e.getClientRects().length>0" if show else "(e.hidden||!e.getClientRects().length)")
  await pg.evaluate("v=>{__pf.vis=eval(v);__pf.fr=[];}",vis)
  ok=await pg.evaluate("sel=>{const e=document.querySelector(sel);if(!e)return false;__pf.on=true;__pfR(__pfL);__pf.t0=performance.now();e.click();return true;}",click)
  await pg.wait_for_timeout(wait)
  r=await pg.evaluate("(()=>{__pf.on=false;return{t0:__pf.t0,fr:__pf.fr}})()")
  fr=r['fr'];t0=r['t0']
  if not ok or not fr:return None
  shown=next((f[0]-t0 for f in fr if f[2]),9999);last=max([f[0] for f in fr if f[1]]+[fr[0][0]])
  gaps=[fr[i][0]-fr[i-1][0] for i in range(1,len(fr))]
  return {'shown':round(shown),'settle':round(last-t0),'maxGap':round(max(gaps) if gaps else 0)}
async def idle(pg,cdp,secs=2):
  await pg.wait_for_timeout(500);r0=await pg.evaluate('__pfRaf');m0=await metrics(cdp);await pg.wait_for_timeout(secs*1000);m1=await metrics(cdp);r1=await pg.evaluate('__pfRaf')
  return round((m1['TaskDuration']-m0['TaskDuration'])/secs*100,1),round((r1-r0)/secs,1)
async def main():
  srv=subprocess.Popen([sys.executable,'-m','http.server',str(PORT),'--bind','127.0.0.1','--directory',SITE],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL);time.sleep(1)
  try:
   async with async_playwright() as p:
    b=await p.chromium.launch()
    ctx=await b.new_context(viewport={'width':851,'height':393},device_scale_factor=2,has_touch=True,is_mobile=True)
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    cdp=await ctx.new_cdp_session(pg);await cdp.send('Performance.enable');await cdp.send('Emulation.setCPUThrottlingRate',{'rate':4})
    u='perf%d'%(int(time.time())%100000)
    await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid='%s';try{localStorage.setItem('kc-tut-%s',JSON.stringify({s:'done'}))}catch(e){}"%(u,u)+REC)
    await pg.goto('http://127.0.0.1:%d/'%PORT);await pg.wait_for_function('window.__kcReady===1',timeout=60000);await pg.wait_for_timeout(1500)
    await pg.mouse.click(425,200);await pg.wait_for_timeout(2500)
    if await pg.is_visible('#auName'):
      await pg.fill('#auName','مهدي');await pg.fill('#auUser',u);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(3000)
      if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk');await pg.wait_for_timeout(800)
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);['#auth','#profile','#tap'].forEach(s=>{if(document.querySelector(s))show(s,0)});show('#menu',1);renderMenu()");await pg.wait_for_timeout(1500)
    bz,rf=await idle(pg,cdp);ck('menu at rest: no frames asked for, almost no work (%s%% busy, %s frames/s)'%(bz,rf),rf==0 and bz<5)
    for o,x,m in [('#mSetTop','#setX','#setModal'),('#mLb','#lbX','#lbModal'),('#mHelp','#helpX','#helpModal')]:
      await pg.click(o);await pg.wait_for_timeout(900);bz,rf=await idle(pg,cdp)
      ck('%s at rest: no endless re-checks (%s%% busy, %s frames/s)'%(m,bz,rf),rf<3 and bz<6);await pg.click(x);await pg.wait_for_timeout(500)
    # moves between the main menu, the game modes and the battle setup
    for name,c,tg,lim in [('menu → modes','#mPlay','#modes',900),('modes → AI setup','#mdGrid .md-ai','#setup',750),('setup → modes','#sBack','#modes',750),('modes → menu','#mdBack','#menu',850)]:
      r=await step(pg,c,tg);ck('%s: shown %sms, settled %sms (limit %sms, 4x slower processor)'%(name,r and r['shown'],r and r['settle'],lim),bool(r) and r['settle']<=lim and r['shown']<=(120 if name=='menu → modes' else 250))
    m0=await metrics(cdp)
    for rnd in range(2):
      for o,x,m in [('#mSetTop','#setX','#setModal'),('#mHelp','#helpX','#helpModal'),('#mTribes','#tX','#tribeModal'),('#mLb','#lbX','#lbModal'),('#mArk','#akX','#akModal'),('#mMis','#misX','#misModal')]:
        r=await step(pg,o,m);ck('open %s: settled %sms'%(m,r and r['settle']),bool(r) and r['settle']<=480 and r['shown']<=120)
        r=await step(pg,x,m,False,700);kent=await pg.evaluate("$('#menu').classList.contains('kenter')")
        ck('close %s: back in %sms, settled %sms, menu entrance not replayed'%(m,r and r['shown'],r and r['settle']),bool(r) and r['shown']<=120 and r['settle']<=250 and not kent)
      if rnd==0:
        await cdp.send('HeapProfiler.enable');await cdp.send('HeapProfiler.collectGarbage');m0=await metrics(cdp)
    await cdp.send('HeapProfiler.collectGarbage');m1=await metrics(cdp)
    ck('opening every window again adds no elements or listeners (%d → %d elements, %d → %d listeners)'%(m0['Nodes'],m1['Nodes'],m0['JSEventListeners'],m1['JSEventListeners']),m1['Nodes']-m0['Nodes']<40 and m1['JSEventListeners']-m0['JSEventListeners']<5)
    # a match
    await pg.click('#mPlay');await pg.wait_for_timeout(1300);await pg.click('#mdGrid .md-ai');await pg.wait_for_timeout(2600)
    ck('the match map is made ready on the battle setup',await pg.evaluate("!!FEA"))
    r=await step(pg,'#sGo','#hudTop',True,2600)
    ck('starting a match: longest freeze %sms (limit 650ms at 4x slower)'%(r and r['maxGap']),bool(r) and r['maxGap']<=650)
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>{if(m.id!=='qmodal')m.hidden=true})")
    d0=await pg.evaluate('PERF.draws');await pg.wait_for_timeout(2000);d1=await pg.evaluate('PERF.draws')
    ck('the map draws during the match (%d draws in 2 s)'%(d1-d0),d1-d0>=8)
    await pg.evaluate("toMenu()");await pg.wait_for_timeout(1200);bz,rf=await idle(pg,cdp)
    ck('back on the menu the map stops drawing (%s frames/s, %s%% busy)'%(rf,bz),rf==0 and bz<5)
    ck('no page errors %s'%errs[:2],not errs)
    await b.close()
  finally:srv.terminate()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
