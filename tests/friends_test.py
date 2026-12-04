# Stage 5b in the game (local store, two players, no tribe): friend request → bell → accept, online now, invite from the friends list,
# the invite reaches the bell with "Join", a friends' match without a tribe, "Play again" → same players, starts by itself; remove; blocked invites hidden
import asyncio,os,json,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
async def boot(ctx,uid,name,user,w,h):
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid=%s"%json.dumps(uid))
  await pg.goto(URL);await pg.wait_for_timeout(700);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
  if await pg.is_visible('#auName'):
    await pg.fill('#auName',name);await pg.fill('#auUser',user);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1500)
    if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
  else:
    await pg.evaluate("Profile.data.name=%s;Profile.data.user=%s;trSyncProfile()"%(json.dumps(name),json.dumps(user)));await pg.wait_for_timeout(600)
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);trInit()");await pg.wait_for_timeout(300);return pg,errs
async def until(pg,js,ms=8000):
  try:await pg.wait_for_function(js,timeout=ms);return True
  except Exception:return False
async def menu(pg):await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#setup',0);show('#menu',1);renderMenu()");await pg.wait_for_timeout(300)
async def run(b,w,h,full):
  ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True)
  A,ea=await boot(ctx,'fa%d'%w,'مهدي','mahdi%d'%w,w,h);B,eb=await boot(ctx,'fb%d'%w,'علي','ali%d'%w,w,h)
  ck('%d: neither player is in a tribe'%w,await A.evaluate("!TR.tribe")and await B.evaluate("!TR.tribe"))
  # A adds B by username from Start playing → With friends
  await A.click('#mPlay');await A.wait_for_timeout(400);await A.evaluate("setMode('fr')");await A.wait_for_timeout(700)
  await A.click('#frAddB');await A.fill('#frUser','ali%d'%w);await A.click('#frAddGo');await A.wait_for_timeout(700)
  ck('%d: request shows as waiting'%w,await A.evaluate("FR.list.some(f=>f.kind==='out')&&!!document.querySelector('#frPane .frr.out')"))
  await A.click('#frAddB');await A.fill('#frUser','nobody_x');await A.click('#frAddGo');await A.wait_for_timeout(500)
  ck('%d: unknown username → clear message'%w,await A.evaluate("$('#toast').textContent.includes('لا يوجد')||$('#toast').textContent.length>0"))
  # B: the request reaches the bell
  await menu(B);ok=await until(B,"ntCollect().some(x=>x.k==='freq')")
  ck('%d: friend request in B\'s bell'%w,ok)
  await B.click('#mBell');await B.wait_for_timeout(400);await B.screenshot(path=O+'fr_%d_bell_req.png'%w)
  await B.click('#ntPanel [data-nti^="freq-"]');await B.wait_for_timeout(900)
  ck('%d: "View" opens the friends list'%w,await B.evaluate("!$('#setup').hidden&&$('#setup').classList.contains('fr')&&!!document.querySelector('#frPane .frr.in')"))
  await B.screenshot(path=O+'fr_%d_list_in.png'%w)
  await B.click('#frPane [data-fa=accept]');await B.wait_for_timeout(800)
  ck('%d: accepted → friends on both sides'%w,await B.evaluate("FR.list.some(f=>f.kind==='friend')")and await until(A,"FR.list.some(f=>f.kind==='friend')"))
  ck('%d: A shows online now'%w,await B.evaluate("FR.list.find(f=>f.kind==='friend').online===true"))
  await A.evaluate("frPaint()");await A.wait_for_timeout(500);await A.screenshot(path=O+'fr_%d_list.png'%w)
  # A invites B straight from the list: room settings → create → invite goes out; works without a tribe
  await A.click('#frPane [data-fa=invite]');await A.wait_for_timeout(500)
  ck('%d: "Invite" opens room settings'%w,await A.evaluate("TR.rview==='cfg'"))
  await A.click('#rFoot [data-r=create]');await A.wait_for_timeout(900)
  ck('%d: room made without a tribe, lobby open'%w,await A.evaluate("TR.rview==='lobby'&&TR.room&&!TR.room.tribeId"))
  await A.screenshot(path=O+'fr_%d_lobby.png'%w)
  await menu(B);ok=await until(B,"ntCollect().some(x=>x.k==='finv')")
  ck('%d: invite in B\'s bell with "Join"'%w,ok)
  await B.click('#mBell');await B.wait_for_timeout(400);await B.screenshot(path=O+'fr_%d_bell_inv.png'%w)
  await B.click('#ntPanel [data-nti^="finv-"]');await B.wait_for_timeout(900)
  ck('%d: B joined the room from the bell'%w,await B.evaluate("TR.rview==='lobby'&&TR.room.players.length===2"))
  # A's picker shows B in the room
  await A.wait_for_timeout(500);await A.click('#rFoot [data-r=finv]');await A.wait_for_timeout(400);await A.screenshot(path=O+'fr_%d_picker.png'%w)
  ck('%d: picker: B already in the room'%w,await A.evaluate("!!$('#puPop .frok')"));await A.evaluate("puClose()")
  if not full:
    ck('%d: no page errors %s %s'%(w,ea[:2],eb[:2]),not ea and not eb);await ctx.close();return
  # play: B ready, A starts; then end the match quickly on both
  await B.click('#rFoot [data-r=ready]');await A.wait_for_timeout(700);await A.click('#rFoot [data-r=start]')
  ok=await until(A,"!!ONLINE&&G&&!G.demo")and await until(B,"!!ONLINE&&G&&!G.demo")
  ck('friends match started without a tribe',ok)
  old=await A.evaluate("ONLINE.code")
  for pg in (A,B):await pg.evaluate("G.over=true;endGame()")
  await until(A,"!$('#endModal').hidden",9000);await A.wait_for_timeout(1200)
  ck('end screen: «مباراة ثانية»',await A.evaluate("$('#endAgain').textContent.trim()==='مباراة ثانية'"))
  await A.screenshot(path=O+'fr_%d_end.png'%w)
  await A.click('#endAgain');await A.wait_for_timeout(900)
  nr=await A.evaluate("TR.room&&TR.room.code")
  ck('A: rematch room with the same settings',bool(nr) and nr!=old and await A.evaluate("TR.room.settings.rematchOf===%s&&TR.room.settings.rounds===(JSON.parse(localStorage.getItem('kc-db')).rooms[%s].settings.rounds)"%(json.dumps(old),json.dumps(old))))
  await A.screenshot(path=O+'fr_%d_rematch_lobby.png'%w)
  ok=await until(B,"$('#endAgain').textContent.trim()==='انضم للمباراة الثانية'",9000)
  ck('B: end button turns into «انضم للمباراة الثانية»',ok);await B.screenshot(path=O+'fr_%d_end_join.png'%w)
  await B.click('#endAgain')
  ok=await until(A,"!!ONLINE&&ONLINE.code===%s"%json.dumps(nr),10000)and await until(B,"!!ONLINE&&ONLINE.code===%s"%json.dumps(nr),10000)
  ck('everyone in → the rematch starts by itself',ok)
  for pg in (A,B):await pg.evaluate("toMenu()")
  await A.wait_for_timeout(500)
  # B blocks A: A's next invite never shows; remove friend
  await B.evaluate("(async()=>{await NB.block('fa%d');KCB.set.add('fa%d');})()"%(w,w))
  await A.evaluate("(async()=>{const r=await NB.roomCreate(null,{players:2,rounds:6,timer:20,turnTime:30,cats:ST.cats.slice()});window.__r=r.code;await NB.roomInvite(r.code,['fb%d']);})()"%w);await B.wait_for_timeout(800)
  await B.evaluate("frLoad()");await B.wait_for_timeout(500)
  ck('blocked: invite hidden from B',await B.evaluate("!FR.inv.some(i=>i.inviter==='fa%d')&&!ntCollect().some(x=>x.k==='finv')"%w))
  await B.evaluate("(async()=>{await NB.unblock('fa%d');KCB.set.delete('fa%d');})()"%(w,w))
  await A.evaluate("roomAct('leave')");await A.wait_for_timeout(300)
  await A.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#menu',0);show('#setup',1);setMode('fr')");await A.wait_for_timeout(800)
  await A.click('#frPane [data-fa=arm]');await A.wait_for_timeout(200);await A.screenshot(path=O+'fr_%d_remove.png'%w)
  await A.click('#frPane [data-fa=remove]');await A.wait_for_timeout(800)
  ck('remove friend (two taps) → gone on both sides',await A.evaluate("!FR.list.length")and await until(B,"(frLoad(),!FR.list.some(f=>f.kind==='friend'))"))
  ck('%d: no page errors %s %s'%(w,ea[:2],eb[:2]),not ea and not eb)
  await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h,full in [(851,393,True),(740,360,False),(1180,820,False)]:await run(b,w,h,full)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
