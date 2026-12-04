# Tutorial (stage 4): shown once to new accounts only, every step by touch, the spotlight sits on the right land at phone and iPad sizes,
# leave → continue, skip, replay from How to play, one-time +50 XP that is not a match (no stats, no save)
import asyncio,os,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
# answers the open question correctly (preset tutorial questions or the easy sums) by tapping the option
ANS="""(()=>{const tx=$('#qtext').textContent,op=[...$('#qopts').children];let k=-1;
 if(/=/.test(tx)){const e=tx.split('=')[0].replace(/−/g,'-').replace(/×/g,'*').replace(/[^0-9+\\-* ]/g,'');const v=String(Function('return '+e)());k=op.findIndex(b=>b.querySelector('span').textContent.trim()===v);}
 else{const A=new Set(TUT_Q.map(r=>LANG==='en'?r[5]:r[2]));k=op.findIndex(b=>A.has(b.querySelector('span').textContent.trim()));}
 const r=op[k].getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2];})()"""
async def tap(pg,x,y):await pg.touchscreen.tap(x,y)
async def answer(pg,shot=None):
  await pg.wait_for_function("G&&G.mode==='q'&&$('#qopts').children.length===4",timeout=20000);await pg.wait_for_timeout(500)
  if shot:await pg.screenshot(path=shot)
  x,y=await pg.evaluate(ANS);await tap(pg,x,y);await pg.wait_for_timeout(250)
  if await pg.evaluate("!$('#qConfirm').hidden"):await pg.click('#qConfirm')
  await pg.wait_for_function("!$('#qNext').hidden",timeout=5000);await pg.click('#qNext')
async def step(pg,n,t=25000):await pg.wait_for_function("TUT.cur&&TUT.cur.n===%d&&!$('#tut').hidden"%n,timeout=t);await pg.wait_for_timeout(450)
async def hole_tap(pg):
  # the centre of the lit hole must be the lit land itself (canvas hit-test), then a real touch there
  r=await pg.evaluate("(()=>{const h=TUT.cur.holes()[0];const cx=h.x+h.w/2,cy=h.y+h.h/2;return{cx,cy,hit:tileAt(cx,cy),sel:[...G.selectable],inview:h.x>=-4&&h.y>=-50&&h.x+h.w<=innerWidth+4&&h.y+h.h<=innerHeight+4}})()")
  await tap(pg,r['cx'],r['cy']);return r
async def signup(pg,user,w,h):
  await pg.goto(URL);await pg.wait_for_timeout(900);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
  await pg.fill('#auName','مهدي');await pg.fill('#auUser',user);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1600)
  if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
async def full(b,w,h,tag,lang='ar'):
  ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=w<1000)
  await ctx.add_init_script("window.__kcLocal=1;"+("try{localStorage.setItem('qk-lang','en')}catch(e){}" if lang=='en' else ''))
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await signup(pg,'tu'+tag,w,h)
  if lang=='en':await pg.evaluate("LANG='en';applyLang()")
  await pg.wait_for_function("TUT.cur&&TUT.cur.wel",timeout=8000);await pg.wait_for_timeout(300)
  ck(tag+': welcome card shown automatically after sign-up (before the daily gift)',await pg.evaluate("!$('#tut').hidden&&(!$('#akModal')||$('#akModal').hidden)"))
  await pg.screenshot(path=O+'tut_%s_0.png'%tag)
  xp0=await pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('kc-db'));return Object.values(d.users)[0].xp||0})()")
  await pg.click('#tut [data-tut=next]')
  await step(pg,1);await pg.screenshot(path=O+'tut_%s_1.png'%tag)
  ck(tag+': practice match: 1 Rookie opponent, never saved',await pg.evaluate("G.tut&&G.players.length===2&&G.players[1].name===t('tut_bot')&&!localStorage.getItem('qk-save')"))
  r=await hole_tap(pg);ck(tag+': step 1 spotlight sits on the only lit land %s'%r,r['hit'] in r['sel'] and len(r['sel'])==1 and r['inview'])
  await step(pg,2);await pg.screenshot(path=O+'tut_%s_2.png'%tag)
  ck(tag+': step 2 over the claim question',await pg.evaluate("G.mode==='q'&&TUT.cur.strip===true"))
  await answer(pg)
  await step(pg,3);await pg.screenshot(path=O+'tut_%s_3.png'%tag)
  ck(tag+': step 3 after taking the land (score panel lit)',await pg.evaluate("G.map.tiles.filter(t=>t.owner===0).length===2&&!!TUT.cur.holes()[0]"))
  await pg.click('#tut [data-tut=next]')
  await step(pg,4);await pg.screenshot(path=O+'tut_%s_4.png'%tag)
  r=await hole_tap(pg);ck(tag+': step 4 spotlight on the Rookie\'s land %s'%r,r['hit'] in r['sel'] and len(r['sel'])==1 and r['inview'] and await pg.evaluate("G.map.tiles[%d].owner===1"%r['hit']))
  await step(pg,5);await pg.screenshot(path=O+'tut_%s_5.png'%tag)
  ck(tag+': step 5 duel question paused, calculator shown',await pg.evaluate("G.paused===true&&!$('#qCalc').hidden&&TUT.cur.holes().filter(Boolean).length===2"))
  await pg.click('#tut [data-tut=next]');ck(tag+': timer runs again after Next',await pg.evaluate("G.paused===false"))
  await answer(pg)
  await step(pg,6);await pg.screenshot(path=O+'tut_%s_6.png'%tag)
  ck(tag+': step 6 lights the Green Castle',await pg.evaluate("(()=>{const h=TUT.cur.holes()[0];return G.map.tiles[tileAt(h.x+h.w/2,h.y+h.h/2)].kind==='center'})()"))
  await pg.click('#tut [data-tut=next]')
  for _ in range(40):  # free play to the end
    st=await pg.evaluate("G.mode==='end'?'end':G.mode==='q'?'q':(G.mode==='pick'&&G.turn===0)?'pick':''")
    if st=='end':break
    if st=='q':await answer(pg)
    elif st=='pick':await pg.evaluate("onTileTap([...G.selectable][0])")
    await pg.wait_for_timeout(600)
  await step(pg,7);await pg.screenshot(path=O+'tut_%s_7.png'%tag)
  ck(tag+': step 7 on the win screen with +50 XP',await pg.evaluate("TUT.cur.strip&&$('#tut .trw')&&$('#tut .trw').textContent.trim()==='+50 XP'&&!$('#endModal').hidden"))
  ck(tag+': not a match: no stats, no save',await pg.evaluate("loadStats().games===0&&!localStorage.getItem('qk-save')"))
  xp1=await pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('kc-db'));const u=Object.values(d.users)[0];return [u.xp||0,u.matches||0]})()")
  ck(tag+': +50 XP once, matches unchanged %s→%s'%(xp0,xp1),xp1[0]==xp0+50 and xp1[1]==0)
  await pg.click('#tut [data-tut=next]')
  await pg.wait_for_function("TUT.cur&&TUT.cur.modal&&TUT.cur.n===7",timeout=8000);await pg.wait_for_timeout(500);await pg.screenshot(path=O+'tut_%s_8.png'%tag)
  ck(tag+': back to the menu, «ابدأ اللعب» lit',await pg.evaluate("(()=>{const h=TUT.cur.holes()[0],r=$('#mPlay').getBoundingClientRect();return !$('#menu').hidden&&h.x<=r.left&&h.x+h.w>=r.right})()"))
  await pg.click('#tut [data-tut=next]');await pg.wait_for_timeout(400)
  ck(tag+': state done',await pg.evaluate("tutLoad().s==='done'&&$('#tut').hidden"))
  if tag=='851':
    # replay from How to play: starts again, Skip cancels, the reward does not repeat
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true)")
    await pg.click('#mHelp');await pg.wait_for_timeout(500);await pg.screenshot(path=O+'tut_help.png')
    ck('replay button in How to play',await pg.evaluate("!$('#helpTut').hidden&&$('#helpTut').textContent.trim()==='أعد الشرح'"))
    await pg.click('#helpTut');await step(pg,1)
    ck('replay starts the practice match at step 1',await pg.evaluate("!!G.tut"))
    await pg.click('#tut [data-tut=skip]');await pg.wait_for_timeout(1200)
    ck('skip → menu, tutorial cancelled',await pg.evaluate("!inGame()&&!$('#menu').hidden&&$('#tut').hidden&&tutLoad().s==='skip'"))
    r=await pg.evaluate("pgBackend().then(b=>b.tutorialReward())");ck('reward does not repeat %s'%r,r.get('error')=='already')
    await pg.reload();await pg.wait_for_timeout(1500);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(3000)
    ck('not shown again after reload',await pg.evaluate("$('#tut')?$('#tut').hidden:true"))
  ck(tag+': no page errors %s'%errs[:3],not errs)
  await ctx.close()
async def resume(b):
  w,h=851,393;ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True,is_mobile=True)
  await ctx.add_init_script("window.__kcLocal=1");pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await signup(pg,'tures',w,h);await pg.wait_for_function("TUT.cur&&TUT.cur.wel",timeout=8000);await pg.click('#tut [data-tut=next]')
  await step(pg,1);await hole_tap(pg);await step(pg,2);await answer(pg);await step(pg,3);await pg.click('#tut [data-tut=next]');await step(pg,4)
  # leave the app in the middle → menu offers to continue → continues at step 4 with the board it needs
  await pg.reload();await pg.wait_for_timeout(1500);await pg.mouse.click(w/2,h/2)
  await pg.wait_for_function("TUT.cur&&TUT.cur.wel",timeout=10000);await pg.wait_for_timeout(300);await pg.screenshot(path=O+'tut_resume.png')
  ck('after leaving: menu offers «تابع»',await pg.evaluate("$('#tut .tnx').textContent.trim()==='تابع'"))
  await pg.click('#tut [data-tut=next]');await step(pg,4)
  ck('continues at step 4 (own land + Rookie land ready)',await pg.evaluate("G.map.tiles.filter(t=>t.owner===0).length===2&&G.map.tiles.some(t=>t.owner===1&&t.kind==='land')"))
  # back to the menu from inside the match also pauses it
  await pg.evaluate("toMenu()");await pg.wait_for_function("TUT.cur&&TUT.cur.wel",timeout=8000)
  ck('menu during the match → paused, offered again',await pg.evaluate("tutLoad().s==='active'"))
  await pg.click('#tut [data-tut=skip]');await pg.wait_for_timeout(500)
  ck('skip on the card cancels it',await pg.evaluate("tutLoad().s==='skip'&&$('#tut').hidden"))
  # an older account (no tutorial mark) never gets it
  await pg.evaluate("localStorage.removeItem(tutKey())");await pg.reload();await pg.wait_for_timeout(1500);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(3500)
  ck('older accounts: not shown',await pg.evaluate("$('#tut')?$('#tut').hidden:true"))
  ck('resume: no page errors %s'%errs[:3],not errs);await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    only=sys.argv[1:]
    for w,h,tag,lang in [(851,393,'851','ar'),(740,360,'740','ar'),(1180,820,'1180','ar'),(851,393,'851en','en')]:
      if not only or tag in only:await full(b,w,h,tag,lang)
    if not only or 'resume' in only:await resume(b)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
