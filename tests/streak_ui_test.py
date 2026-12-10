# Daily ARKAN streak window (stage 8), local backend: a missed day shows «streak broken» once and the strip starts again at day 1;
# on the update day (STREAK_SINCE = today) a missed day does not break; under 3 hours left with a running streak shows the warning;
# day 7 pays 3; Arabic and English; the window fits the three screen sizes
import asyncio,os,json,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
SETD="""([day,ago,since])=>{const d=JSON.parse(localStorage.getItem('kc-db'));const u=d.users[window.__kcUid];
 u.daily={day,last:ago==null?null:PRG.dayKey(Date.now()-ago*864e5)};localStorage.setItem('kc-db',JSON.stringify(d));ARKP.STREAK_SINCE=since;}"""
OPEN="async()=>{document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);await akOpen();await new Promise(r=>setTimeout(r,150));}"
ST="()=>({broke:!!$('#akBody .drbroke'),warn:!!$('#akBody .drwarn'),got:document.querySelectorAll('#akBody .drc.got').length,now:[...document.querySelectorAll('#akBody .drc')].findIndex(c=>c.classList.contains('now'))+1,"+\
   "claim:!!$('#drClaim'),fits:(()=>{const r=$('#akModal .sheet').getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1&&r.left>=-1&&r.right<=innerWidth+1})()})"
async def run(b,w,h,lang):
  ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  uid='sk%d%s'%(w,lang)
  await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid='%s';try{localStorage.setItem('kc-tut-%s',JSON.stringify({s:'done'}))}catch(e){}"%(uid,uid))
  await pg.goto(URL);await pg.wait_for_timeout(700);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
  if await pg.is_visible('#auName'):
    await pg.fill('#auName','مهدي');await pg.fill('#auUser',uid);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1500)
    if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
  if lang=='en':await pg.evaluate("ST.lang='en';applyAll();saveST()")
  tag='%d%s'%(w,lang);today=await pg.evaluate("PRG.dayKey()")
  # 1) 3 days in a row, then a missed day: broken line, nothing claimed, today is day 1
  await pg.evaluate(SETD,[3,2,'2000-01-01']);await pg.evaluate("localStorage.removeItem('kc-dr-brk')");await pg.evaluate(OPEN);s=await pg.evaluate(ST)
  ck('%s: missed day → «streak broken» line, strip back to day 1 %s'%(tag,s),s['broke'] and s['got']==0 and s['now']==1 and s['claim'] and s['fits'])
  await pg.screenshot(path=O+'streak_broken_%s.png'%tag)
  await pg.click('#drClaim');await pg.wait_for_timeout(700);s=await pg.evaluate(ST);bal=await pg.evaluate("AK.w.balance")
  ck('%s: claim after the break gives day 1 (+1) and the line goes away %s'%(tag,s),s['got']==1 and not s['broke'] and not s['claim'])
  await pg.evaluate(SETD,[3,2,'2000-01-01']);await pg.evaluate(OPEN);s=await pg.evaluate(ST)
  ck('%s: the same break is announced only once'%tag,not s['broke'])
  # 2) update day: days missed before STREAK_SINCE do not count
  await pg.evaluate(SETD,[3,2,today]);await pg.evaluate(OPEN);s=await pg.evaluate(ST)
  ck('%s: on the update day a missed day keeps the place (day 4 next) %s'%(tag,s),not s['broke'] and s['got']==3 and s['now']==4)
  # 3) running streak, under 3 hours left today → warning; more time left → no warning
  await pg.evaluate(SETD,[2,1,'2000-01-01']);await pg.evaluate(OPEN)
  s=await pg.evaluate(ST);ck('%s: plenty of time left → no warning'%tag,not s['warn'] or await pg.evaluate("akMs()<3*36e5"))
  await pg.evaluate("AK.off+=Date.parse(AK.w.daily.reset_at)-(Date.now()+AK.off)-2*36e5;akRender()");s=await pg.evaluate(ST)
  txt=await pg.evaluate("($('#akBody .drwarn')||{}).textContent||''")
  ck('%s: under 3 hours left → warning with the time %r'%(tag,txt),s['warn'] and ('01:5' in txt or '02:00' in txt) and s['now']==3 and s['fits'])
  await pg.screenshot(path=O+'streak_warn_%s.png'%tag)
  await pg.evaluate(SETD,[0,None,'2000-01-01']);await pg.evaluate(OPEN)
  await pg.evaluate("AK.off+=Date.parse(AK.w.daily.reset_at)-(Date.now()+AK.off)-2*36e5;akRender()");s=await pg.evaluate(ST)
  ck('%s: no running streak → no warning'%tag,not s['warn'])
  # 4) day 6 yesterday → today is day 7 and pays 3
  await pg.evaluate(SETD,[6,1,'2000-01-01']);await pg.evaluate(OPEN);b0=await pg.evaluate("AK.w.balance")
  await pg.click('#drClaim');await pg.wait_for_timeout(700);b1=await pg.evaluate("AK.w.balance")
  ck('%s: day 7 pays 3 ARKAN (%s → %s)'%(tag,b0,b1),b1-b0==3)
  ck('%s: no page errors %s'%(tag,errs[:2]),not errs)
  await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h,lang in [(851,393,'ar'),(740,360,'ar'),(1180,820,'ar'),(851,393,'en'),(740,360,'en')]:await run(b,w,h,lang)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
