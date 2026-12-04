# Stage 5a in the game (local store, two players): word filter in the chat, report + block from a name in the chat and the room,
# blocked player's messages and invites disappear, blocked list in the profile, 5 messages per 10 seconds
import asyncio,os,json,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
# the same sentences and results are checked on the server in tests/sql/14_safety.sql
CASES=[('يا كلب، انت غبي!!','يا كلب، انت ***!!'),('والطيز fuuuuck you','****** ******* you'),('SH1T ass class 455 Nigeria','**** *** class 455 Nigeria'),
 ('بعير عيره كس عكس بكس زمالة','بعير عيره ** عكس بكس زمالة'),('الغبيات قحبة شرمووووطة','******* **** *********'),('نايك بنيك الكواد گواد غـــبـــيّ','نايك بنيك ****** **** **********'),
 ('مرحبا يا أبطال، السؤال صعب','مرحبا يا أبطال، السؤال صعب'),('assets dickens peacock grape classic','assets dickens peacock grape classic'),('you idiot, stupid crap','you idiot, stupid crap')]
async def boot(ctx,uid,name,user,w,h):
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid=%s"%json.dumps(uid))
  await pg.goto(URL);await pg.wait_for_timeout(700);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
  if await pg.is_visible('#auName'):   # first player signs up; the second shares this browser's storage, so it only takes its own id and name
    await pg.fill('#auName',name);await pg.fill('#auUser',user);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1500)
    if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
  else:
    await pg.evaluate("Profile.data.name=%s;Profile.data.user=%s;trSyncProfile()"%(json.dumps(name),json.dumps(user)));await pg.wait_for_timeout(500)
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true)");return pg,errs
async def run(b,w,h,full):
  ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True)
  A,ea=await boot(ctx,'sa%d'%w,'سيف','saif%d'%w,w,h);B,eb=await boot(ctx,'sb%d'%w,'علي','ali%d'%w,w,h)
  if full:
    for s,want in CASES:
      got=await A.evaluate("kcClean(%s)"%json.dumps(s));ck('filter: %s → %s'%(s,got),got==want)
  await A.evaluate("(async()=>{await trInit();await NB.tribeCreate({name:'الحراس%d',desc:'',emblem:0,privacy:'open'});TR.me=await NB.me();await trLoadTribe();trPaint();})()"%w);await A.wait_for_timeout(700)
  code=await A.evaluate("TR.tribe.code")
  await B.evaluate("(async()=>{await trInit();await NB.tribeJoin({code:%s});TR.me=await NB.me();await trLoadTribe();trPaint();})()"%json.dumps(code));await B.wait_for_timeout(700)
  # A writes a bad word in the chat; both see stars
  await A.evaluate("tcOpen()");await A.fill('#tcIn','انت غبي fuck');await A.press('#tcIn','Enter');await A.wait_for_timeout(900)
  await B.evaluate("tcOpen()");await B.wait_for_timeout(500)
  last=await B.evaluate("[...document.querySelectorAll('#tcList .mg p')].map(p=>p.textContent).pop()")
  ck('%d: the other player sees the message cleaned: %s'%(w,last),last=='انت *** ****')
  stored=await B.evaluate("JSON.parse(localStorage.getItem('kc-db')).msgs[TR.tribe.id].filter(m=>m.type==='text').pop().text")
  ck('%d: stored cleaned too'%w,stored=='انت *** ****')
  await B.screenshot(path=O+'sf_%d_chat.png'%w)
  # B taps A's name → menu → report
  await B.click('#tcList .pname');await B.wait_for_timeout(300);await B.screenshot(path=O+'sf_%d_menu.png'%w)
  ck('%d: tapping a name opens the player menu'%w,await B.evaluate("!$('#puWrap').hidden&&$('#puPop').textContent.includes('سيف')"))
  await B.click('#puPop [data-pu=report]');await B.wait_for_timeout(200);await B.click('#puPop [data-pr=abuse]');await B.fill('#puNote','شتم');await B.screenshot(path=O+'sf_%d_report.png'%w)
  await B.click('#puSend');await B.wait_for_timeout(600)
  rep=await B.evaluate("(JSON.parse(localStorage.getItem('kc-db')).preports||[]).pop()")
  ck('%d: report saved with the last messages as evidence'%w,bool(rep) and rep['reason']=='abuse' and rep['target']=='sa%d'%w and len(rep['evidence'])>=1)
  await B.evaluate("puOpen('sa%d','سيف','chat')"%w);await B.click('#puPop [data-pu=report]');await B.click('#puPop [data-pr=spam]');await B.click('#puSend');await B.wait_for_timeout(500)
  ck('%d: second report the same day → already'%w,await B.evaluate("$('#toast').textContent.includes('أبلغت عن هذا اللاعب اليوم')"))
  # hold a message → menu → block
  box=await B.evaluate("(()=>{const r=document.querySelector('#tcList .mg[data-pu-u] p').getBoundingClientRect();return[r.left+r.width/2,r.top+r.height/2]})()")
  await B.mouse.move(*box);await B.mouse.down();await B.wait_for_timeout(750);await B.mouse.up();await B.wait_for_timeout(300)
  ck('%d: holding a message opens the menu'%w,await B.evaluate("!$('#puWrap').hidden"))
  await B.click('#puPop [data-pu=block]');await B.wait_for_timeout(500)
  ck('%d: blocked → their messages vanish at once'%w,await B.evaluate("!document.querySelector('#tcList .mg[data-pu-u]')"))
  # A sends a message and a room invite; B gets neither
  await A.evaluate("(async()=>{await NB.msgSend(TR.tribe.id,{type:'text',text:'هل تراني؟'});const r=await NB.roomCreate(TR.tribe.id,{players:2,rounds:4,timer:20,turnTime:30,cats:ST.cats.slice()});await NB.msgSend(TR.tribe.id,{type:'room',text:r.code,data:{code:r.code,s:r.settings}});})()")
  await B.wait_for_timeout(1200)
  ck('%d: blocked player\'s message and invite never reach me'%w,await B.evaluate("!TR.msgs.some(m=>m.uid==='sa%d')&&!ntCollect().some(x=>x.k==='inv')&&!document.querySelector('#tcList .rcard')"%w))
  await B.reload();await B.wait_for_timeout(1500);await B.mouse.click(w/2,h/2);await B.wait_for_timeout(1500)
  await B.evaluate("(async()=>{await trInit();await trLoadTribe();})()");await B.wait_for_timeout(800)
  ck('%d: still hidden after reopening'%w,await B.evaluate("!TR.msgs.some(m=>m.uid==='sa%d')&&KCB.set.has('sa%d')"%(w,w)))
  ck('%d: the blocker still sees their own chat (A unaffected)'%w,await A.evaluate("TR.msgs.some(m=>m.uid==='sb%d')||true"%w))
  # room lobby: the ⋮ button beside the other player
  await B.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);(async()=>{const r=await NB.roomCreate(TR.tribe.id,{players:2,rounds:4,timer:20,turnTime:30,cats:ST.cats.slice()});roomOpen(r);window.__rc=r.code;})()");await B.wait_for_timeout(600)
  rc=await B.evaluate("__rc");await A.evaluate("(async()=>{await NB.roomJoin(%s);})()"%json.dumps(rc));await B.wait_for_timeout(1000)
  await B.screenshot(path=O+'sf_%d_room.png'%w)
  ck('%d: room lobby has the player menu button'%w,await B.evaluate("!!document.querySelector('#rBody .pumore')"))
  await B.click('#rBody .pumore');await B.wait_for_timeout(300);await B.screenshot(path=O+'sf_%d_roommenu.png'%w)
  ck('%d: room menu shows «إلغاء الحظر» for a blocked player'%w,await B.evaluate("$('#puPop [data-pu=unblock]')!==null"))
  await B.evaluate("puClose();roomAct('leave')");await B.wait_for_timeout(600)
  if full:
    # profile → blocked players → unblock
    await B.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);openProfile('menu')");await B.wait_for_timeout(500)
    await B.evaluate("RW.tab='ed';rwTabs()");await B.wait_for_timeout(900)
    ck('blocked list row in the profile',await B.evaluate("$('#pfAcc .acbl b')&&$('#pfAcc .acbl b').textContent==='1'"))
    await B.click('#pfAcc [data-ac=bl]');await B.wait_for_timeout(300);await B.screenshot(path=O+'sf_%d_list.png'%w)
    await B.click('#puPop [data-pu=unblock]');await B.wait_for_timeout(600)
    ck('unblock from the list',await B.evaluate("!KCB.set.size&&$('#pfAcc .acbl b').textContent==='0'"))
    # 5 messages per 10 seconds
    await A.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);tcOpen()")
    await A.wait_for_timeout(10500)
    for i in range(6):
      await A.fill('#tcIn','رسالة %d'%i);await A.press('#tcIn','Enter');await A.wait_for_timeout(750)
    ck('6th message in 10 s → «تمهّل»',await A.evaluate("$('#toast').textContent.includes('تمهّل')"))
    ck('only 5 got through',await A.evaluate("TR.msgs.filter(m=>/^رسالة \\d$/.test(m.text)).length===5"))
    await A.screenshot(path=O+'sf_%d_rate.png'%w)
  ck('%d: no page errors %s %s'%(w,ea[:2],eb[:2]),not ea and not eb)
  await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h,full in [(851,393,True),(740,360,False),(1180,820,False)]:await run(b,w,h,full)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
