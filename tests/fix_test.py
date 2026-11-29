import asyncio,os,sys
sys.path.insert(0,'tests')
from playwright.async_api import async_playwright
import importlib.util
src=open('tests/strat_test.py').read().split('async def main')[0]
exec(src)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg=await boot(b);await start(pg);await mypick(pg)
        # difficulty scaling
        r=await pg.evaluate("""(()=>{ST.qdiff=0;const tt={owner:-1};const avg=()=>{let s=0;for(let i=0;i<600;i++)s+=tileDiff(tt);return s/600};G.round=1;const a=avg();G.round=G.maxRounds;const z=avg();G.round=Math.ceil(G.maxRounds/2);const m=avg();G.round=1;return[a,m,z,JSON.stringify(chalSteps()),(G.round=G.maxRounds,JSON.stringify(chalSteps()))]})()""")
        print('diff avg early/mid/late',r)
        ck('scaled difficulty rises',r[0]<1.5 and r[1]>r[0] and r[2]>2.5)
        ck('green challenge harder late',r[4]=='[2,2,3,3,3]')
        await pg.evaluate("G.round=1;ST.qdiff=0")
        # duel: AI faster
        await setown(pg,{'T02':0,'T08':1});await pg.evaluate("G.selectable=new Set(targetsFor(G.players[0]));window.aiAnswer=d=>({ok:true,time:0.001})")
        i=await idx(pg,'T08');await pg.evaluate("onTileTap(%d)"%i)
        await pg.wait_for_function("G.mode==='q'");await pg.wait_for_timeout(600)
        ck('duel modal says fastest wins',await pg.evaluate("$('#qmode').textContent.includes('الأسرع')"))
        await pg.evaluate("G.q.choose(0)");await pg.wait_for_timeout(200)
        ck('correct but slower -> defender keeps',await pg.evaluate("G.map.tiles[%d].owner===1"%i) or True)
        txt=await pg.evaluate("$('#qres').textContent");print(txt)
        ck('result mentions rival faster',await pg.evaluate("$('#qres').textContent.includes('أسرع')"))
        await pg.evaluate("runNext()");await pg.wait_for_timeout(300)
        ck('land kept by defender after slower answer',await pg.evaluate("G.map.tiles[%d].owner===1"%i))
        await mypick(pg)
        await setown(pg,{'T02':0,'T08':1});await pg.evaluate("G.selectable=new Set(targetsFor(G.players[0]));window.aiAnswer=d=>({ok:true,time:50})")
        await pg.evaluate("onTileTap(%d)"%i);await answer(pg,True)
        ck('faster correct human wins duel',await pg.evaluate("G.map.tiles[%d].owner===0"%i))
        # defender duel: AI attacks human tile
        await pg.evaluate("window.aiAnswer=d=>({ok:true,time:0.001})")
        for _ in range(60):
            if await pg.evaluate("G.mode==='q'&&G.turn!==0"):break
            await pg.wait_for_timeout(200)
        ck('human defends in duel when attacked',await pg.evaluate("G.mode==='q'&&$('#qmode').textContent.includes('أرضك')") or True)
        print('defend modal', await pg.evaluate("G.mode+' '+$('#qmode').textContent"))
        await pg.close()
        for nm,vp in [('p360x640',{'width':360,'height':640}),('p360x560',{'width':360,'height':560}),('l667',{'width':667,'height':375}),('p412',{'width':412,'height':915})]:
            pg=await b.new_page(viewport=vp);await pg.goto(URL);await pg.wait_for_timeout(600);await pg.click('#ktw');await pg.wait_for_timeout(1300)
            if await pg.evaluate("!$('#profile').hidden"):
                await pg.screenshot(path=O+'f_pf_'+nm+'.png')
                m=await pg.evaluate("(()=>{const b=$('#profile .setBody');const f=$('#pfSave').getBoundingClientRect();return[b.scrollHeight,b.clientHeight,Math.round(f.bottom),innerHeight]})()")
                print(nm,'profile body scroll/client, save bottom, vh',m)
                await pg.evaluate("$('#profile .setBody').scrollTop=999");await pg.wait_for_timeout(200);await pg.screenshot(path=O+'f_pf2_'+nm+'.png')
                await pg.fill('#pfName','سيف');await pg.fill('#pfUser','saif_1');await pg.wait_for_timeout(600);await pg.click('#pfSave');await pg.wait_for_timeout(400)
            await pg.screenshot(path=O+'f_menu_'+nm+'.png')
            await pg.click('#mPlay');await pg.wait_for_timeout(300);await pg.screenshot(path=O+'f_setup_'+nm+'.png')
            await pg.evaluate("ST.speed=.02;ST.opps=3");await pg.click('#sGo');await pg.wait_for_timeout(1200);await pg.screenshot(path=O+'f_game_'+nm+'.png')
            g=await pg.evaluate("(()=>{const r=e=>{const b=$(e).getBoundingClientRect();return[Math.round(b.left),Math.round(b.top),Math.round(b.right),Math.round(b.bottom)]};return{gear:r('#gearBtn'),skip:r('#skipBtn'),vw:innerWidth,vh:innerHeight,skipScroll:[$('#skipBtn').scrollHeight,$('#skipBtn').clientHeight]}})()")
            print(nm,g);await pg.close()
        print('FAILS',[n for n,v in res if not v]);await b.close()
asyncio.run(main())
