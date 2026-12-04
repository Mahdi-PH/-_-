# Stage 5b on the published game with two new real accounts (no tribe), driven through the UI:
# friend request → bell → accept → invite from the friends list → join from the bell → match → "Play again" → rematch starts.
# Prints PASS/FAIL lines and exits 1 on any failure. Accounts are named probe_s*; the workflow removes them.
import asyncio,random,sys,re
from playwright.async_api import async_playwright
URL='https://mahdi-ph.github.io/-_-/?v=%d'%random.randint(1,10**9);FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n,flush=True);(None if c else FAIL.append(n))
async def until(pg,js,ms=20000):
  try:await pg.wait_for_function(js,timeout=ms);return True
  except Exception:return False
async def boot(b,name,user):
  ctx=await b.new_context(viewport={'width':851,'height':393});pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.add_init_script('window.__kcNoAuto=1');await pg.goto(URL);await pg.wait_for_timeout(2500)
  try: await pg.click('#ktw',timeout=3000)
  except Exception: pass
  await pg.wait_for_timeout(1500);await pg.fill('#auName',name);await pg.fill('#auUser',user);await pg.fill('#auPass','Probe-pass-1');await pg.wait_for_timeout(1500)
  await pg.click('#auGo')
  # the recovery code comes after a server call: wait for it and acknowledge it
  if await until(pg,"!!$('#rcOk')&&!$('#rcOk').hidden",25000):await pg.click('#rcOk');await pg.wait_for_timeout(800)
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);trInit()");await pg.wait_for_timeout(2000);return pg,errs
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch(channel='chrome');n=random.randint(1000,9999)
    A,ea=await boot(b,'اختبار أ','probe_sa%d'%n);B,eb=await boot(b,'اختبار ب','probe_sb%d'%n)
    ck('both on the server, no tribe',await A.evaluate("NB.kind==='supabase'&&!TR.tribe")and await B.evaluate("NB.kind==='supabase'&&!TR.tribe"))
    await A.click('#mPlay');await A.wait_for_timeout(800);await A.evaluate("setMode('fr')");await A.wait_for_timeout(2000)
    await A.click('#frAddB');await A.fill('#frUser','probe_sb%d'%n);await A.click('#frAddGo')
    ck('A: request sent',await until(A,"FR.list.some(f=>f.kind==='out')"))
    ck('B: request in the bell (live)',await until(B,"ntCollect().some(x=>x.k==='freq')",30000))
    await B.click('#mBell');await B.wait_for_timeout(500);await B.click('#ntPanel [data-nti^="freq-"]');await B.wait_for_timeout(2500)
    await B.click('#frPane [data-fa=accept]')
    ck('friends on both sides',await until(B,"FR.list.some(f=>f.kind==='friend')")and await until(A,"(frLoad(),FR.list.some(f=>f.kind==='friend'))",30000))
    ck('A sees B online now',await until(A,"(frLoad(),FR.list.some(f=>f.kind==='friend'&&f.online))",40000))
    await A.evaluate("frPaint()");await A.wait_for_timeout(1500);await A.click('#frPane [data-fa=invite]');await A.wait_for_timeout(800)
    await A.click('#rFoot [data-r=create]')
    ck('A: friends room without a tribe',await until(A,"TR.rview==='lobby'&&TR.room&&!TR.room.tribeId"))
    await B.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#setup',0);show('#menu',1);renderMenu()")
    ck('B: invite in the bell with "Join"',await until(B,"ntCollect().some(x=>x.k==='finv')",30000))
    await B.click('#mBell');await B.wait_for_timeout(500);await B.click('#ntPanel [data-nti^="finv-"]')
    ck('B joined from the bell',await until(B,"TR.rview==='lobby'&&TR.room&&TR.room.players.length===2"))
    await B.click('#rFoot [data-r=ready]');await until(A,"TR.room&&TR.room.players.every(p=>p.ready)");await A.click('#rFoot [data-r=start]')
    ck('match started',await until(A,"!!ONLINE&&G&&!G.demo")and await until(B,"!!ONLINE&&G&&!G.demo"))
    old=await A.evaluate("ONLINE.code")
    for pg in (A,B):await pg.evaluate("G.over=true;endGame()")
    await until(A,"!$('#endModal').hidden");await A.wait_for_timeout(1500)
    ck('end screen: «مباراة ثانية»',await A.evaluate("$('#endAgain').textContent.trim()==='مباراة ثانية'"))
    await A.click('#endAgain')
    ck('A: rematch room',await until(A,"TR.rview==='lobby'&&TR.room&&TR.room.settings.rematchOf===%r"%old))
    ck('B: «انضم للمباراة الثانية»',await until(B,"$('#endAgain').textContent.trim()==='انضم للمباراة الثانية'",30000))
    await B.click('#endAgain')
    ck('rematch starts by itself',await until(A,"!!ONLINE&&ONLINE.code!==%r"%old,30000)and await until(B,"!!ONLINE&&ONLINE.code!==%r"%old,30000))
    bad=[e for e in ea+eb if 'favicon' not in e];ck('no page errors %s'%bad[:3],not bad)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
