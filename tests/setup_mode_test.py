# Battle setup modes (Dec 2026): a slow ranked paint must never land on the friends setup (it did the first time after visiting
# ranked: the friends screen turned into the ranked one, the second visit was right), and a slow friends paint never lands on
# the ranked setup. Room settings: no bottom «Back» button; one small «Create room» button in the bottom reading-end corner,
# in the player's language; the top arrow returns to where the window was opened from (the friends setup).
# Arabic and English at 851x393, 740x360 and 1180x820.
import asyncio,os,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
PANE="(()=>{const s=$('#setup'),p=$('#frPane');return [s.classList.contains('fr')?'fr':s.classList.contains('rk')?'rk':'ai',p?(p.querySelector('.rkcard')?'ranked':p.querySelector('#frCode,.frf,#frTribes')?'friends':'other'):'none']})()"
SLOW="""(()=>{const slow=(o,k)=>{const f=o&&o[k];if(typeof f!=='function')return;o[k]=async function(){await new Promise(r=>setTimeout(r,900));return f.apply(this,arguments)}};
 ['roomList','rankedHistory'].forEach(k=>{slow(NB,k);slow(window.LocalBackend,k)});const pr=pgRefresh;pgRefresh=async function(){await new Promise(r=>setTimeout(r,900));return pr.apply(this,arguments)};
 const ti=trInit;trInit=async function(){await new Promise(r=>setTimeout(r,300));return ti.apply(this,arguments)};})()"""
async def run(b,w,h,lang):
  pg=await b.new_page(viewport={'width':w,'height':h});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  u='sm%d%s'%(w,lang)
  await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid='%s';try{localStorage.setItem('kc-tut-%s',JSON.stringify({s:'done'}))}catch(e){}"%(u,u))
  await pg.goto(URL);await pg.wait_for_timeout(700);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
  if await pg.is_visible('#auName'):
    await pg.fill('#auName','مهدي');await pg.fill('#auUser',u);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1500)
    if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);['#auth','#profile','#tap'].forEach(s=>{if(document.querySelector(s))show(s,0)});show('#menu',1);renderMenu();trDom()");await pg.wait_for_timeout(600)
  if lang=='en':await pg.evaluate("ST.lang='en';applyAll();saveST()")
  tag='%d%s'%(w,lang)
  await pg.evaluate(SLOW)
  await pg.click('#mPlay');await pg.wait_for_timeout(700);await pg.click('#mdGrid .md-rk');await pg.wait_for_timeout(500)
  await pg.click('#sBack');await pg.wait_for_timeout(500);await pg.click('#mdGrid .md-fr');await pg.wait_for_timeout(3200)
  p=await pg.evaluate(PANE);ck('%s: friends after a quick look at ranked stays friends %s'%(tag,p),p==['fr','friends'])
  await pg.click('#sBack');await pg.wait_for_timeout(500);await pg.click('#mdGrid .md-rk');await pg.wait_for_timeout(3200)
  p=await pg.evaluate(PANE);ck('%s: ranked after a quick look at friends stays ranked %s'%(tag,p),p==['rk','ranked'])
  await pg.click('#sBack');await pg.wait_for_timeout(500);await pg.click('#mdGrid .md-fr');await pg.wait_for_timeout(2600)
  await pg.click('#frMk');await pg.wait_for_timeout(700)
  i=await pg.evaluate("""(()=>{const s=$('#roomModal .sheet').getBoundingClientRect(),btns=[...document.querySelectorAll('#rFoot button')].filter(b=>b.offsetParent),c=btns[0]&&btns[0].getBoundingClientRect();
   return{n:btns.length,txt:btns.map(b=>b.textContent.trim()),x:c?(c.left+c.width/2-s.left)/s.width:-1,y:c?(c.top+c.height/2-s.top)/s.height:-1,w:c?c.width/s.width:1,h:c?c.height:99,inView:!!c&&c.bottom<=innerHeight+1&&c.right<=innerWidth+1,arrows:document.querySelectorAll('#roomModal .nvBk').length}})()""")
  want=await pg.evaluate("t('rm_do')")
  end=i['x']<.35 if lang=='ar' else i['x']>.65
  ck('%s: room settings has one small «%s» button, bottom reading-end corner, no bottom Back %s'%(tag,want,i),i['n']==1 and i['txt']==[want] and end and i['y']>.8 and i['w']<.3 and i['h']<=48 and i['inView'] and i['arrows']==1)
  await pg.click('#roomModal .nvBk');await pg.wait_for_timeout(600)
  ck('%s: the arrow goes back to the friends setup'%tag,await pg.evaluate("$('#roomModal').hidden&&!$('#setup').hidden&&$('#setup').classList.contains('fr')"))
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
