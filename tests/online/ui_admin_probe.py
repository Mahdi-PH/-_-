# The live admin page with a real account: a new player signs up in the game, then signs in on /admin/ with the same username
# (typed in capitals) and password → «غير مسموح» (signed in, but not an admin); a wrong password → the wrong-password message.
# Prints the page's message, console errors and failed requests if anything goes wrong. The account is probe_ui*; the workflow removes it.
import asyncio,random,sys
from playwright.async_api import async_playwright
R=random.randint(1,10**9);GAME='https://mahdi-ph.github.io/-_-/?v=%d'%R;ADMIN='https://mahdi-ph.github.io/-_-/admin/?v=%d'%R;FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n,flush=True);(None if c else FAIL.append(n))
async def until(pg,js,ms=20000):
  try:await pg.wait_for_function(js,timeout=ms);return True
  except Exception:return False
async def main():
  user='probe_ui%d'%random.randint(10000,99999);pw='Probe@pass#1'
  async with async_playwright() as p:
    b=await p.chromium.launch(channel='chrome')
    ctx=await b.new_context(viewport={'width':851,'height':393});pg=await ctx.new_page()
    await pg.add_init_script('window.__kcNoAuto=1');await pg.goto(GAME);await pg.wait_for_timeout(2500)
    try: await pg.click('#ktw',timeout=3000)
    except Exception: pass
    await pg.wait_for_timeout(1500);await pg.fill('#auName','اختبار لوحة');await pg.fill('#auUser',user);await pg.fill('#auPass',pw);await pg.wait_for_timeout(1500);await pg.click('#auGo')
    ck('game account made',await until(pg,"!!$('#rcOk')&&!$('#rcOk').hidden",25000));await ctx.close()
    ctx=await b.new_context(viewport={'width':851,'height':393});pg=await ctx.new_page();cons=[];bad=[]
    pg.on('console',lambda m:m.type=='error' and cons.append(m.text));pg.on('requestfailed',lambda r:bad.append(r.url[:80]+' '+str(r.failure)))
    pg.on('response',lambda r:r.status>=400 and bad.append('%d %s'%(r.status,r.url[:80])))
    await pg.goto(ADMIN);await pg.wait_for_timeout(2000)
    ck('admin page shows the login form',await pg.is_visible('#lf'))
    await pg.fill('#lu',user.upper());await pg.fill('#lp','wrong-pass');await pg.click('#lgo');await pg.wait_for_timeout(4000)
    e1=await pg.evaluate("($('#le')||{}).textContent||''");ck('wrong password → wrong-password message (%s)'%e1,'غير صحيحة' in e1)
    await pg.fill('#lp',pw);await pg.click('#lgo')
    ok=await until(pg,"$('#gate').textContent.includes('غير مسموح')",20000)
    ck('right password → signed in, not an admin → «غير مسموح» (%s)'%(await pg.evaluate("($('#le')||{}).textContent||$('#gate').textContent.slice(0,60)")),ok)
    await pg.screenshot(path='shots/admin_live.png')
    if FAIL:print('console:',cons[:5]);print('requests:',bad[:8])
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
