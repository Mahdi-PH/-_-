# Room settings + lobby: every label translated (no raw keys / Latin words in the Arabic UI), turn-time label in both languages
import asyncio,os,re
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':851,'height':393})
    await ctx.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1")
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(900);await pg.mouse.click(400,200);await pg.wait_for_timeout(1300)
    await pg.fill('#auName','مهدي');await pg.fill('#auUser','rt1');await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1800)
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true)")
    await pg.evaluate("(async()=>{await trInit();await NB.tribeCreate({name:'الملوك',desc:'',emblem:0,privacy:'open'});TR.me=await NB.me();await trLoadTribe();})()");await pg.wait_for_timeout(700)
    await pg.evaluate("roomCfg()");await pg.wait_for_timeout(500)
    txt=await pg.inner_text('#roomModal')
    lat=re.findall(r'[A-Za-z]{2,}',txt);print('  latin in cfg:',lat)
    ck('room settings: no Latin words in Arabic UI',not lat)
    ck('turn-time label is «وقت الدور»','وقت الدور' in txt)
    await pg.click('#rFoot [data-r="create"]');await pg.wait_for_timeout(1000)
    code=await pg.evaluate("TR.room.code");txt=(await pg.inner_text('#roomModal')).replace(code,'');lat=re.findall(r'[A-Za-z]+',txt);print('  room code',code,'latin in lobby:',lat)
    ck('room lobby: no Latin units or words (room code aside)',not lat)
    await pg.evaluate("roomClose();LANG='en';applyLang();roomCfg()");await pg.wait_for_timeout(500)
    ck('English label «Turn time»','Turn time' in await pg.inner_text('#roomModal'))
    ck('settings window uses the same name',await pg.evaluate("t('s_turnTime')")=='Turn time')
    print('errs',errs);ck('no page errors',not errs);print('FAILS',FAIL)
    await b.close()
asyncio.run(main())
