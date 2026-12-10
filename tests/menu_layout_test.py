# Main menu layout (Dec 2026): ARKAN is a gold book under the settings button, the top controls share one height, the missions
# button is a parchment scroll with today's count, the button column sits below the ARKAN book without touching it, nothing runs
# off the screen; ARKAN still opens the daily reward and missions still open their window; Arabic and English.
# Stage 8: English keeps exactly the Arabic positions; with «continue the game» shown the column still starts clearly below the
# ARKAN book (and its ribbon) and stays on the screen
import asyncio,os,json,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
R="(s=>{const r=$(s).getBoundingClientRect();return{l:r.left,t:r.top,r:r.right,b:r.bottom,h:r.height,w:r.width}})"
async def run(b,w,h,lang):
  ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid='ml%d%s';try{localStorage.setItem('kc-tut-ml%d',JSON.stringify({s:'done'}))}catch(e){}"%(w,lang,w))
  await pg.goto(URL);await pg.wait_for_timeout(700);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
  if await pg.is_visible('#auName'):
    await pg.fill('#auName','مهدي');await pg.fill('#auUser','ml%d'%w);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1500)
    if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
  if lang=='en':await pg.evaluate("ST.lang='en';applyAll();saveST()")
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#menu',1);renderMenu()");await pg.wait_for_timeout(1500)
  tag='%d%s'%(w,lang);g=lambda s:pg.evaluate(R+"(%s)"%json.dumps(s))
  st,ak,pl,mis,lb,bell=await g('#mSetTop'),await g('#mArk'),await g('#mPlay'),await g('#mMis'),await g('#mLb'),await g('#mBell')
  edge=abs(ak['l']-st['l'])<=3   # under settings, on the left, in both languages
  ck('%s: ARKAN is in its own place under the settings button'%tag,await pg.evaluate("$('#mArk').parentNode.id==='akDock'") and st['b']+2<=ak['t']<=st['b']+16 and edge)
  ck('%s: ARKAN book does not touch the Play button (%.0f < %.0f)'%(tag,ak['b']+8,pl['t']),ak['b']+8<pl['t'] or ak['r']<pl['l'] or ak['l']>pl['r'])
  ck('%s: top controls share one height %s'%(tag,[round(x['h']) for x in (st,bell,lb,mis,ak)]),max(x['h'] for x in (st,bell,lb,mis,ak))-min(x['h'] for x in (st,bell,lb,mis,ak))<=1.5)
  ck('%s: missions next to the trophy, with today\'s count'%tag,await pg.evaluate("$('#mMis').previousElementSibling===$('#mLb')&&!$('#mMis .m6cnt').hidden&&/^\\d\\/3$/.test($('#mMis .m6cnt').textContent)"))
  ck('%s: Play is the tallest button, the others smaller'%tag,await pg.evaluate("$('#mPlay').offsetHeight>$('#mTribes').offsetHeight&&$('#mTribes').offsetHeight===$('#mHelp').offsetHeight"))
  sub,tg=await g('#bankInfo'),await g('.tagline')
  ck('%s: the column clears the tagline (%.0f ≤ %.0f)'%(tag,sub['b'],tg['t']),sub['b']<=tg['t']+1 or sub['r']<tg['l'] or sub['l']>tg['r'])
  ck('%s: nothing below the screen edge'%tag,await pg.evaluate("[...document.querySelectorAll('#menu .menubtns,#menu .stats,#menu #bankInfo')].every(e=>e.getBoundingClientRect().bottom<=innerHeight+1)"))
  await pg.screenshot(path=O+'menu_%s.png'%tag)
  POS[tag]={k:await g(k) for k in KEYS}
  # «continue the game» shown: the column moves clear of the book and its ribbon, nothing leaves the screen
  await pg.evaluate("$('#mResume').hidden=false");await pg.wait_for_timeout(300)
  rs,ak=await g('#mResume'),await g('#mArk');rib=ak['b']+ak['h']*.36
  ck('%s: with «continue» the column starts clear of the ARKAN book (%.0f ≥ %.0f)'%(tag,rs['t'],rib+8),rs['t']>=rib+8)
  ck('%s: with «continue» nothing below the screen edge'%tag,await pg.evaluate("[...document.querySelectorAll('#menu .menubtns,#menu .stats,#menu #bankInfo')].every(e=>e.getBoundingClientRect().bottom<=innerHeight+1)"))
  ck('%s: with «continue» the column clears the tagline'%tag,await pg.evaluate("(()=>{const a=$('#bankInfo').getBoundingClientRect(),b=$('.tagline').getBoundingClientRect();return a.bottom<=b.top+1||a.right<b.left||a.left>b.right})()"))
  await pg.screenshot(path=O+'menu_%s_resume.png'%tag)
  await pg.evaluate("$('#mResume').hidden=true");await pg.wait_for_timeout(200)
  await pg.click('#mArk');await pg.wait_for_timeout(500)
  ck('%s: ARKAN still opens the daily reward'%tag,await pg.evaluate("[...document.querySelectorAll('.modal')].some(m=>!m.hidden)"))
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true)")
  await pg.click('#mMis');await pg.wait_for_timeout(500)
  ck('%s: missions still open their window'%tag,await pg.evaluate("!$('#misModal').hidden"))
  ck('%s: no page errors %s'%(tag,errs[:2]),not errs)
  await ctx.close()
POS={};KEYS=['#mProfile','#mSetTop','#mSound','#mBell','#mLb','#mMis','#mArk','#mPlay','#mTribes','#mHelp','#mStats','#bankInfo','.tagline']
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h,lang in [(851,393,'ar'),(740,360,'ar'),(1180,820,'ar'),(851,393,'en'),(740,360,'en'),(1180,820,'en')]:await run(b,w,h,lang)
    await b.close()
  for w in (851,740,1180):   # English: every control in the same place as Arabic (the missions pill may differ in width: its word is longer)
    a,e=POS['%dar'%w],POS['%den'%w];bad=[]
    for k in KEYS:
      if k=='#mMis':same=abs(a[k]['r']-e[k]['r'])<=2 and abs(a[k]['t']-e[k]['t'])<=2
      elif k=='.tagline':same=abs(a[k]['r']-e[k]['r'])<=2 and abs(a[k]['b']-e[k]['b'])<=2
      else:same=all(abs(a[k][z]-e[k][z])<=2 for z in ('l','t','r','b'))
      if not same:bad.append(k)
    ck('%d: English keeps the Arabic positions %s'%(w,bad),not bad)
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
