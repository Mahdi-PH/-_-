import asyncio,os
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O='../shots/'
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        errs=[]
        for name,vp in [('port',{'width':390,'height':800}),('land',{'width':800,'height':380}),('desk',{'width':1280,'height':720})]:
            pg=await b.new_page(viewport=vp);pg.on('pageerror',lambda e:errs.append(str(e)))
            pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_' not in m.text and 'fonts' not in m.text else None)
            await pg.goto(URL);await pg.wait_for_timeout(900);await pg.screenshot(path=O+name+'_tap.png')
            print(name,'tap visible',await pg.evaluate("!$('#tap').hidden"),'menu hidden',await pg.evaluate("$('#menu').hidden"))
            if name!='port':await pg.close();continue
            print('tapbar gone',await pg.evaluate("!document.querySelector('.tapBar')"),'mSet gone',await pg.evaluate("!$('#mSet')"),'music on',await pg.evaluate('SND.on'))
            await pg.click('#tapPlay',force=True);await pg.wait_for_timeout(500);print('profile shown',await pg.evaluate("!$('#profile').hidden"))
            await pg.fill('#pfName','سيف');await pg.fill('#pfUser','saif_1');await pg.wait_for_timeout(600)
            await pg.click('[data-av="6"]');await pg.screenshot(path=O+'profile.png')
            print('save enabled',await pg.evaluate("!$('#pfSave').disabled"))
            await pg.click('#pfSave');await pg.wait_for_timeout(500);await pg.screenshot(path=O+'menu.png')
            await pg.click('#mSetTop');await pg.wait_for_timeout(200);print('top settings opens',await pg.evaluate("!$('#setModal').hidden"));await pg.click('#setCancel')
            print('menu name',await pg.evaluate("$('#mName').textContent"))
            await pg.click('#mPlay');await pg.click('#sGo');await pg.wait_for_timeout(800)
            await pg.click('#chatBtn');await pg.wait_for_timeout(200);await pg.screenshot(path=O+'chat.png')
            await pg.click('[data-cm=hi]');await pg.wait_for_timeout(400);await pg.screenshot(path=O+'chat2.png')
            await pg.click('#chatBtn');await pg.click('[data-ct=vm]');await pg.wait_for_timeout(200);await pg.screenshot(path=O+'vm.png')
            await pg.click('[data-vp=m6]');await pg.wait_for_timeout(500);print('preview playing',await pg.evaluate('!!VL.cur'))
            await pg.click('[data-vs=m6]');await pg.wait_for_timeout(700);print('voice sent, playing',await pg.evaluate('!!VL.cur'),'bubbles',await pg.evaluate("$('#chatFeed').children.length"))
            await pg.click('#chatBtn');await pg.click('[data-ct=vf]');await pg.wait_for_timeout(200);await pg.screenshot(path=O+'vf.png');await pg.click('#chatBtn')
            print('feed',await pg.evaluate("$('#chatFeed').children.length"))
            await pg.evaluate("Voice.capture(G.players[0],G.players[1]);Voice.capture(G.players[0],null);Voice.capture(G.players[1],null)")
            await pg.screenshot(path=O+'game.png')
            await pg.reload();await pg.wait_for_timeout(500);await pg.click('#tapPlay',force=True);await pg.wait_for_timeout(600);print('returning user -> menu',await pg.evaluate("!$('#menu').hidden"))
            await pg.close()
        print('ERRORS',errs);await b.close()
asyncio.run(main())
