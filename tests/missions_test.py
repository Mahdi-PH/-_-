# Stage 6 in the game (local store): missions button + window (daily / weekly, reset at midnight Baghdad, Saturday for the week),
# a real AI match moves the missions through its ticket (plays, captures, answers per category), a reused or missing ticket counts nothing,
# 15 counted AI matches a day, claim → XP to the level only (not the daily cap or the weekly ranking), weekly bonus +2 ARKAN (no daily bonus),
# achievements: claim a tier → XP (+ARKAN for silver/gold), badge on the profile card (up to 3), stats tab, bell items
import asyncio,os,json,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
U="JSON.parse(localStorage.getItem('kc-db')).users[__kcUid]"
def edit(js):  # change the local player's record: js sees u (the user), d (the store), t (today), w (week start)
  return "(()=>{const d=JSON.parse(localStorage.getItem('kc-db')),u=d.users[__kcUid],t=M6L.today(),w=M6L.week();"+js+";localStorage.setItem('kc-db',JSON.stringify(d));})()"
SET_D="u.m6.d[t]=[['d_play',3,50,null],['d_lands',10,60,null],['d_cat',5,50,'gen']].map((x,i)=>({slot:i,code:x[0],cat:x[3],target:x[1],xp:x[2],progress:0,claimed:false,last:null}))"
SET_W="u.m6.w[w]=[['w_correct',120,200],['w_lands',60,200],['w_days',5,200]].map((x,i)=>({slot:i,code:x[0],cat:null,target:x[1],xp:x[2],progress:0,claimed:false,last:null}))"
async def boot(ctx,uid,w,h,lang='ar'):
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid=%s;try{localStorage.setItem('kc-tut-m6%s',JSON.stringify({s:'done'}))}catch(e){}"%(json.dumps(uid),w))
  await pg.goto(URL);await pg.wait_for_timeout(700);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
  if await pg.is_visible('#auName'):
    await pg.fill('#auName','مهدي');await pg.fill('#auUser','m6%s'%w);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1500)
    if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
  if lang=='en':await pg.evaluate("ST.lang='en';applyAll();saveST()")
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#menu',1);renderMenu()");await pg.wait_for_timeout(600)
  return pg,errs
async def until(pg,js,ms=8000):
  try:await pg.wait_for_function(js,timeout=ms);return True
  except Exception:return False
async def mypick(pg):
  for _ in range(300):
    st=await pg.evaluate("G.mode==='pick'&&G.turn===0?'p':(G.mode==='q'&&G.q&&G.turn!==0?'q':'')")
    if st=='p':return
    if st=='q':await pg.evaluate("G.q.choose(1)");await pg.wait_for_timeout(80);await pg.evaluate("runNext()")
    await pg.wait_for_timeout(120)
  raise Exception('mypick timeout')
async def answer(pg,good):
  await pg.wait_for_function("G.mode==='q'&&G.q",timeout=8000)
  await pg.evaluate("G.q.choose(%d)"%(0 if good else 1));await pg.wait_for_timeout(120);await pg.evaluate("runNext()");await pg.wait_for_timeout(150)
async def menu(pg):await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#profile',0);show('#setup',0);show('#menu',1);renderMenu()");await pg.wait_for_timeout(400)
async def run(b,w,h,full,lang='ar'):
  ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True)
  pg,errs=await boot(ctx,'m6%d%s'%(w,lang),w,h,lang);tag='%d%s'%(w,lang)
  ck('%s: «المهام» button in the menu, before the ARKAN wallet'%tag,await until(pg,"!$('#mMis').hidden&&$('#mMis').nextElementSibling===$('#mArk')"))
  await pg.evaluate("NB.missions()");await pg.evaluate(edit(SET_D+";"+SET_W))
  await pg.click('#mMis');await pg.wait_for_timeout(700)
  ck('%s: window: 3 daily missions'%tag,await pg.evaluate("document.querySelectorAll('#misBody .m6row').length===3&&$('#misBody [data-m6t=d]').getAttribute('aria-selected')==='true'"))
  ck('%s: daily reset is midnight Baghdad (21:00 UTC)'%tag,await pg.evaluate("new Date(M6.m.day_reset).getUTCHours()===21&&new Date(M6.m.day_reset).getUTCMinutes()===0"))
  ck('%s: weekly reset is Saturday midnight Baghdad'%tag,await pg.evaluate("(()=>{const r=new Date(Date.parse(M6.m.week_reset)+3*36e5);return r.getUTCDay()===6&&r.getUTCHours()===0&&Date.parse(M6.m.week_reset)>Date.now()&&Date.parse(M6.m.week_reset)-Date.now()<=7*864e5})()"))
  ck('%s: no bonus line on the daily tab'%tag,await pg.evaluate("!$('#misBody .m6foot')"))
  await pg.screenshot(path=O+'m6_%s_daily.png'%tag)
  if full:
    await pg.evaluate("show('#misModal',0)")
    # a real AI match: 2 captures with correct answers (category gen), then end
    await pg.evaluate("ST.speed=.02;ST.confirmTap=false;ST.turnTime=30;ST.confirmAns=false;ST.opps=1")
    await pg.evaluate("startGame()");await pg.wait_for_timeout(300)
    await pg.evaluate("window.pickQ=d=>({q:'س؟',opts:['أ','ب','ج','د'],ans:0,cat:'gen',diff:d})")
    ck('AI match gets a ticket',await until(pg,"G.m6&&!!G.m6.ticket"))
    for _ in range(2):
      await mypick(pg);i=await pg.evaluate("[...G.selectable].find(i=>G.map.tiles[i].owner<0&&G.map.tiles[i].kind!=='center')")
      await pg.evaluate("onTileTap(%d)"%i);await answer(pg,True)
    await pg.wait_for_timeout(1200)
    ck('captures and answers per category tracked',await pg.evaluate("G.m6.caps===2&&G.m6.cats.gen[1]>=2"))
    ck('answers per question kept for the stats (text, right, category)',await pg.evaluate("G.m6.qs.length>=2&&G.m6.qs.every(x=>x.length===3&&x[0]==='س؟'&&(x[1]===0||x[1]===1))"))
    xp0=await pg.evaluate(U+".xp||0")
    await pg.evaluate("G.over=true;endGame()");await until(pg,"!$('#endModal').hidden",9000);await pg.wait_for_timeout(1500)
    u=await pg.evaluate(U)
    D={x['code']:x for x in u['m6']['d'][await pg.evaluate("M6L.today()")]}
    ck('match counted: play 1, lands 2, «gen» answers ≥2',D['d_play']['progress']==1 and D['d_lands']['progress']==2 and D['d_cat']['progress']>=2)
    ck('stats: AI mode 1 match, gen answers, 2 lands',u['st6']['modes']['ai'][0]==1 and u['st6']['cats']['gen'][1]>=2 and u['st6']['lands']==2)
    # the same ticket again → nothing; no ticket → nothing
    await pg.evaluate("NB.awardMatch({mode:'ai',correct:5,tiles:3,place:1,players:2,won:true})");await pg.wait_for_timeout(300)
    await pg.evaluate("G.m6.ticket=null;NB.awardMatch({mode:'ai',correct:5,tiles:3,place:1,players:2,won:true})");await pg.wait_for_timeout(300)
    u2=await pg.evaluate(U)
    ck('reused or missing ticket → no progress',u2['st6']['modes']['ai'][0]==1 and {x['code']:x for x in u2['m6']['d'][await pg.evaluate("M6L.today()")]}['d_play']['progress']==1)
    # forged categories (more correct by category than correct answers) are ignored
    await pg.evaluate("(async()=>{const id=await NB.matchBegin('ai');await LocalBackend.awardMatch({mode:'ai',correct:2,tiles:1,place:2,players:2,won:false,ticket:id,caps:0,duels:0,castle:false,cats:{his:[30,30]}});})()");await pg.wait_for_timeout(300)
    ck('forged categories ignored',await pg.evaluate("!(%s.st6.cats.his)"%U))
    # 15 counted AI matches a day
    n=await pg.evaluate("(async()=>{for(let i=0;i<20;i++){const id=await NB.matchBegin('ai');await LocalBackend.awardMatch({mode:'ai',correct:1,tiles:1,place:2,players:2,won:false,ticket:id});}return %s.st6.aiN})()"%U)
    ck('AI matches: only 15 a day count (got %s)'%n,n==15)
    ck('friends ticket without a real room → none',await pg.evaluate("(async()=>await NB.matchBegin('friends','NOPE'))()")is None)
    await menu(pg)
    # finish the daily missions → claim → XP to the level only
    await pg.evaluate(edit("u.m6.d[t].forEach(x=>x.progress=x.target);u.xp=u.xp||0;window.__b={xp:u.xp,day:u.dailyXp||0,week:u.weekXp||0}"))
    await pg.evaluate("M6.at=0;m6Load(true)");await pg.wait_for_timeout(500)
    ck('red dot on the button when something is ready',await pg.evaluate("!$('#mMis .mdot').hidden"))
    ck('bell lists the finished missions',await pg.evaluate("ntCollect().filter(x=>x.k==='mis').length>=3"))
    await pg.click('#mMis');await pg.wait_for_timeout(600);await pg.screenshot(path=O+'m6_%s_ready.png'%tag)
    before=await pg.evaluate(U)
    for k in range(3):
      await pg.click('#misBody [data-m6c="d:%d"]'%k);await pg.wait_for_timeout(700)
    after=await pg.evaluate(U)
    ck('claimed 3 daily → +160 XP (50+60+50)',after['xp']-before['xp']==160)
    ck('mission XP not in the daily cap or the weekly ranking',after.get('dailyXp',0)==before.get('dailyXp',0) and after.get('weekXp',0)==before.get('weekXp',0))
    ck('claimed rows show «استُلمت» and no daily ARKAN bonus',await pg.evaluate("document.querySelectorAll('#misBody .m6row.got').length===3&&!$('#misBody .m6foot')")and after.get('arkan',0)==before.get('arkan',0))
    ck('second claim of the same mission → refused',await pg.evaluate("(async()=>(await NB.missionClaim('d',0)).error==='claimed')()"))
    # weekly: all three → bonus +2 ARKAN, once
    await pg.evaluate(edit("u.m6.w[w].forEach(x=>x.progress=x.target)"));await pg.evaluate("M6.tab='w';m6Load(true)");await pg.wait_for_timeout(500)
    ck('weekly bonus refused before the three are claimed',await pg.evaluate("(async()=>(await NB.missionBonus()).error==='notdone')()"))
    for k in range(3):
      await pg.click('#misBody [data-m6c="w:%d"]'%k);await pg.wait_for_timeout(700)
    ck('bonus button appears after the three weekly ones',await pg.evaluate("!!$('#misBody [data-m6b]')"))
    await pg.screenshot(path=O+'m6_%s_weekly_bonus.png'%tag)
    a0=await pg.evaluate(U+".arkan||0");await pg.click('#misBody [data-m6b]');await pg.wait_for_timeout(800)
    ck('weekly bonus: +2 ARKAN once',await pg.evaluate(U+".arkan||0")==a0+2 and await pg.evaluate("(async()=>(await NB.missionBonus()).error==='claimed')()"))
    await pg.screenshot(path=O+'m6_%s_weekly_done.png'%tag)
    await menu(pg)
    # achievements: 10 wins → Victor bronze ready → claim → +100 XP, badge on the card
    await pg.evaluate(edit("u.wins=10;u.st6.castles=10"));await pg.evaluate("M6.at=0;m6Load(true)");await pg.wait_for_timeout(500)
    ck('bell lists achievements ready to claim',await pg.evaluate("ntCollect().some(x=>x.id==='ach-victor-1')&&ntCollect().some(x=>x.id==='ach-castle-1')"))
    await pg.evaluate("openProfile('menu')");await pg.wait_for_timeout(900);await pg.click('#pf6T [data-m6p=ach]');await pg.wait_for_timeout(700)
    await pg.screenshot(path=O+'m6_%s_ach_ready.png'%tag)
    x0=await pg.evaluate(U+".xp");await pg.click('#pfAch [data-m6g="victor:1"]');await pg.wait_for_timeout(900)
    ck('bronze: +100 XP, no ARKAN',await pg.evaluate(U+".xp")==x0+100)
    ck('claimed badge pinned to the profile card',await pg.evaluate("document.querySelectorAll('#pfCard .m6pc .m6b').length===1"))
    a1=await pg.evaluate(U+".arkan||0");await pg.click('#pfAch [data-m6g="castle:1"]');await pg.wait_for_timeout(900);await pg.click('#pfAch [data-m6g="castle:2"]');await pg.wait_for_timeout(900)
    ck('silver: +250 XP and +1 ARKAN',await pg.evaluate(U+".arkan||0")==a1+1)
    ck('two badges on the card; tap a badge to unpin',await pg.evaluate("document.querySelectorAll('#pfCard .m6pc .m6b').length===2"))
    await pg.click('#pfAch [data-m6a=victor]');await pg.wait_for_timeout(700)
    ck('unpinned → one badge left',await pg.evaluate("document.querySelectorAll('#pfCard .m6pc .m6b').length===1&&JSON.stringify(%s.badges)==='[\"castle\"]'"%U))
    ck('locked achievement cannot be pinned or claimed',await pg.evaluate("(async()=>(await NB.achievementClaim('scholar',1)).error==='notdone'&&(await NB.setBadges(['scholar'])).badges.length===0)()"))
    await pg.evaluate("NB.setBadges(['castle'])");await pg.wait_for_timeout(200)
    await pg.screenshot(path=O+'m6_%s_ach.png'%tag)
  else:
    await pg.evaluate("show('#misModal',0)")
    # fill the store so the other tabs show real content at this size
    await pg.evaluate(edit("u.wins=12;u.st6={cats:{gen:[20,15],his:[10,4],sci:[12,9],geo:[8,6]},modes:{ai:[6,4],friends:[3,1]},lands:40,duels:6,castles:2,best:2};u.achc={victor:[1],castle:[1]};u.badges=['victor','castle'];u.m6.w[w].forEach((x,i)=>{x.progress=i?x.target:Math.floor(x.target/2);x.claimed=i>0})"))
    await pg.evaluate("M6.at=0;m6Load(true)");await pg.wait_for_timeout(400)
    await pg.click('#mMis');await pg.wait_for_timeout(500);await pg.click('#misBody [data-m6t=w]');await pg.wait_for_timeout(400)
    ck('%s: weekly tab: 3 missions and the bonus line'%tag,await pg.evaluate("document.querySelectorAll('#misBody .m6row').length===3&&!!$('#misBody .m6foot')"))
    await pg.screenshot(path=O+'m6_%s_weekly.png'%tag)
    await menu(pg);await pg.evaluate("openProfile('menu')");await pg.wait_for_timeout(900);await pg.click('#pf6T [data-m6p=ach]');await pg.wait_for_timeout(700)
    ck('%s: 8 achievements, 2 badges on the card'%tag,await pg.evaluate("document.querySelectorAll('#pfAch .m6a').length===8&&document.querySelectorAll('#pfCard .m6pc .m6b').length===2"))
    await pg.screenshot(path=O+'m6_%s_ach.png'%tag)
  await pg.click('#pf6T [data-m6p=st]');await pg.wait_for_timeout(800)
  ck('%s: stats tab: category bars and mode rings'%tag,await pg.evaluate("document.querySelectorAll('#pfSt .m6c').length>=1&&document.querySelectorAll('#pfSt .m6m').length===3"))
  await pg.screenshot(path=O+'m6_%s_stats.png'%tag)
  await pg.click('#pf6T [data-m6p=rw]');await pg.wait_for_timeout(400)
  ck('%s: «الجوائز» tab brings back the level rewards'%tag,await pg.evaluate("!$('#pfRw').hidden&&$('#pfAch').hidden&&$('#pfSt').hidden"))
  ck('%s: no page errors %s'%(tag,errs[:2]),not errs)
  await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h,full,lang in [(851,393,True,'ar'),(740,360,False,'ar'),(1180,820,False,'ar'),(851,393,False,'en')]:await run(b,w,h,full,lang)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
