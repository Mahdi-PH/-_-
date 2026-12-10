# back-navigation flows: setup→friends→room settings/lobby, tribe→room, tribe→chat; never a blank screen
import asyncio,os,json
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/')
FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
VIS="(()=>{const v=s=>{const e=document.querySelector(s);return!!e&&!e.hidden};return ['#menu','#setup','#tribeModal','#roomModal','#tchat'].filter(v).join(',')+(!document.querySelector('#setup').hidden&&document.querySelector('#setup').classList.contains('fr')?' [fr]':'')})()"
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':851,'height':393})
    await ctx.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1")
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(900);await pg.mouse.click(400,200);await pg.wait_for_timeout(1300)
    await pg.fill('#auName','مهدي');await pg.fill('#auUser','nav1');await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(2000)
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true)")
    await pg.evaluate("(async()=>{await trInit();await NB.tribeCreate({name:'الملوك',desc:'',emblem:0,privacy:'open'});TR.me=await NB.me();await trLoadTribe();trPaint();})()");await pg.wait_for_timeout(800)
    v=lambda:pg.evaluate(VIS)
    async def clk(sel,w=500):
        await pg.click(sel);await pg.wait_for_timeout(w)
    # 1) Start → friends → create room → back
    await clk('#mPlay',900);await clk('#mdGrid .md-fr',900)
    ck('setup friends pane shown',await v()=='#setup [fr]')
    await clk('#frMk');ck('room settings open',(await v()).startswith('#roomModal'))
    await clk('#rFoot [data-r="cancel"]',800);s=await v();print('  after back:',s);ck('back from room settings → setup (friends)',s=='#setup [fr]')
    # 2) settings X
    await clk('#frMk');await clk('#rX',800);s=await v();print('  after X:',s);ck('X on room settings → setup (friends)',s=='#setup [fr]')
    # 3) create room → lobby → leave
    await clk('#frMk');await clk('#rFoot [data-r="create"]',1200);ck('lobby open',(await v()).startswith('#roomModal'))
    await clk('#rFoot [data-r="leave"]',1200);s=await v();print('  after leave:',s);ck('leave lobby → setup (friends)',s=='#setup [fr]')
    # 4) lobby X
    await clk('#frMk');await clk('#rFoot [data-r="create"]',1200);await clk('#rX',1200);s=await v();ck('X on lobby → setup (friends)',s=='#setup [fr]')
    # 5) setup back → game modes panel → menu (one step each)
    await clk('#sBack',900);ck('setup back → game modes',await pg.evaluate("!$('#modes').hidden&&$('#setup').hidden&&$('#menu').hidden"))
    await clk('#mdBack',700);ck('game modes back → menu',await v()=='#menu')
    # 6) menu → tribe → create room → back → tribe → X → menu
    await pg.evaluate("trOpen('tribe')");await pg.wait_for_timeout(600);ck('tribe open over menu',await v()=='#menu,#tribeModal')
    await clk('#tFoot [data-a="room"]');ck('room settings from tribe',(await v()).find('#roomModal')>=0)
    await clk('#rFoot [data-r="cancel"]',800);s=await v();print('  after back:',s);ck('back from room settings → tribe',s=='#menu,#tribeModal')
    await clk('#tX');ck('tribe X → menu',await v()=='#menu')
    # 7) tribe → chat → X → tribe → X → menu
    await pg.evaluate("trOpen('tribe')");await pg.wait_for_timeout(600)
    await clk('#tFoot [data-a="chat"]');s=await v();print('  chat:',s);ck('chat open over menu (not blank)',s=='#menu,#tchat')
    await clk('#tcX',700);s=await v();print('  after chat X:',s);ck('chat X → tribe',s=='#menu,#tribeModal')
    await clk('#tX');ck('tribe X → menu again',await v()=='#menu')
    # 8) the reported path: setup → friends → room settings → back, then tribe (via friends pane is not needed) → chat → X
    await clk('#mPlay',900);await clk('#mdGrid .md-fr',900);await clk('#frMk');await clk('#rFoot [data-r="cancel"]',800)
    await pg.evaluate("trOpen('tribe')");await pg.wait_for_timeout(600);s=await v();print('  tribe over setup:',s)
    await clk('#tFoot [data-a="chat"]');s=await v();ck('chat from tribe over setup not blank',s.startswith('#setup') and '#tchat' in s)
    await clk('#tcX',700);s=await v();ck('chat X → tribe over setup',s.startswith('#setup,#tribeModal'))
    await clk('#tX');s=await v();ck('tribe X → setup',s=='#setup [fr]')
    # 9) chat opened from the menu chip closes to the menu
    await clk('#sBack');await pg.evaluate("tcOpen()");await pg.wait_for_timeout(400);await clk('#tcX');ck('chat (from menu) X → menu',await v()=='#menu')
    # 10) room from the tribe → lobby → leave → tribe
    await pg.evaluate("trOpen('tribe')");await pg.wait_for_timeout(600);await clk('#tFoot [data-a="room"]');await clk('#rFoot [data-r="create"]',1200)
    await clk('#rFoot [data-r="leave"]',1200);s=await v();ck('leave lobby (from tribe) → tribe',s=='#menu,#tribeModal')
    await clk('#tX')
    print('errs',errs);print('FAILS',FAIL)
    await b.close()
asyncio.run(main())
