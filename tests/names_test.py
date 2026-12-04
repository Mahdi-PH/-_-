# Names: the chat word filter also guards the display name and username (new account and profile edit) and tribe names;
# tribe descriptions are cleaned with stars
import asyncio,os,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
async def run(b,w,h):
  ctx=await b.new_context(viewport={'width':w,'height':h});await ctx.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1")
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.goto(URL);await pg.wait_for_timeout(700);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
  await pg.fill('#auName','انت غبي');await pg.fill('#auUser','fuck_12');await pg.fill('#auPass','secret12');await pg.wait_for_timeout(700)
  await pg.screenshot(path=O+'nm_%d_auth.png'%w)
  ck('%d: bad display name → note'%w,await pg.evaluate("$('#auNameMsg').textContent==='الاسم فيه كلمة غير لائقة'"))
  ck('%d: bad username → note'%w,await pg.evaluate("$('#auUserMsg').textContent==='اسم المستخدم فيه كلمة غير لائقة'"))
  await pg.click('#auGo');await pg.wait_for_timeout(800)
  ck('%d: no account made'%w,await pg.evaluate("!Profile.exists()&&!$('#auth').hidden"))
  await pg.fill('#auName','مهدي');await pg.fill('#auUser','mahdi%d'%w);await pg.wait_for_timeout(700);await pg.click('#auGo');await pg.wait_for_timeout(1500)
  if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
  ck('%d: clean names → account made'%w,await pg.evaluate("Profile.exists()"))
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);openProfile('menu');RW.tab='ed';rwTabs()");await pg.wait_for_timeout(800)
  await pg.fill('#pfName','شرموطة');await pg.wait_for_timeout(400);await pg.screenshot(path=O+'nm_%d_profile.png'%w)
  ck('%d: profile edit: bad name blocked'%w,await pg.evaluate("$('#pfSave').disabled&&$('#pfNameMsg').textContent==='الاسم فيه كلمة غير لائقة'"))
  await pg.evaluate("$('#pfBack').click()");await pg.wait_for_timeout(400)
  r=await pg.evaluate("(async()=>{await trInit();try{await NB.tribeCreate({name:'قبيلة الكواد',desc:'',emblem:0,privacy:'open'});return 'made'}catch(e){return e.code}})()")
  ck('%d: tribe with a bad name refused (%s)'%(w,r),r=='badname')
  d=await pg.evaluate("(async()=>{const t=await NB.tribeCreate({name:'النسور',desc:'وصف فيه كلمة غبي هنا',emblem:0,privacy:'open'});return t.desc})()")
  ck('%d: tribe description cleaned: %s'%(w,d),d=='وصف فيه كلمة *** هنا')
  ck('%d: no page errors %s'%(w,errs[:2]),not errs);await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h in [(851,393),(740,360),(1180,820)]:await run(b,w,h)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
