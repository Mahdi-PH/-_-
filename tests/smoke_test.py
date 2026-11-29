import asyncio
from playwright.async_api import async_playwright
import os
URL='file://'+os.path.abspath('dist/index.html')
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await b.new_page(viewport={'width':360,'height':800})
        errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        pg.on('console',lambda m:errs.append(m.text) if m.type=='error' and 'ERR_' not in m.text and 'fonts' not in m.text else None)
        await pg.add_init_script("if(!localStorage.getItem('qk-profile'))localStorage.setItem('qk-profile',JSON.stringify({name:'x1',user:'x_1',av:0}))")
        await pg.goto(URL); await pg.wait_for_timeout(500); await pg.click('#tapPlay',force=True); await pg.wait_for_timeout(500)
        await pg.screenshot(path='n_menu.png')
        await pg.click('#mHelp'); await pg.wait_for_timeout(300); await pg.screenshot(path='n_help.png')
        await pg.click('#helpClose')
        await pg.click('#mSetTop'); await pg.wait_for_timeout(300); await pg.screenshot(path='n_set.png')
        await pg.click('[data-cat=audio]'); await pg.wait_for_timeout(300)
        await pg.fill('input[data-k=masterVol]','40'); 
        await pg.click('[data-cat=lang]'); await pg.select_option('select[data-k=lang]','en'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='n_en.png')
        await pg.click('#setCancel'); await pg.wait_for_timeout(200)
        print('lang after cancel',await pg.evaluate('ST.lang'),'vol',await pg.evaluate('ST.masterVol'))
        await pg.click('#mSetTop'); await pg.click('[data-cat=audio]'); await pg.fill('input[data-k=masterVol]','40'); await pg.click('#setSave'); await pg.wait_for_timeout(200)
        await pg.reload(); await pg.wait_for_timeout(400); await pg.click('#tapPlay',force=True); await pg.wait_for_timeout(500)
        print('vol persisted',await pg.evaluate('ST.masterVol'))
        await pg.click('#mSetTop'); await pg.click('#setReset'); await pg.click('#dlgOk'); await pg.wait_for_timeout(200)
        print('after reset vol',await pg.evaluate('ST.masterVol')); await pg.click('#setCancel')
        await pg.click('#mPlay'); await pg.click('#sGo'); await pg.wait_for_timeout(500)
        qs=0
        for i in range(70):
            m=await pg.evaluate('G.mode')
            if m=='pick': await pg.evaluate('G.selected=[...G.selectable][0];confirmPick()')
            elif m=='q':
                qs+=1
                if qs==2: await pg.screenshot(path='n_q.png')
                await pg.keyboard.press('Digit2'); await pg.wait_for_timeout(150); await pg.keyboard.press('Enter')
            elif m=='end': break
            await pg.wait_for_timeout(450)
            if i==14: await pg.screenshot(path='n_game.png')
        print('mode',await pg.evaluate('G.mode'),'qs',qs,'stats',await pg.evaluate("localStorage.getItem('qk-stats')"))
        print('errors',errs)
        await b.close()
asyncio.run(main())
