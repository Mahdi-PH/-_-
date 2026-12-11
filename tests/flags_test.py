# Waving flags and the island edge (Dec 2026): the map uses the island picture (painted sky faded out around the island,
# castle flags lifted out); the five castle flags are drawn as waving flags in the castle colour (owner colour for a taken
# centre); conquered lands fly the same flag in the owner colour (royal reward = gold edge); the flags really move between
# frames; front clouds never pass over the island; no page errors; frames stay fast enough
import asyncio,os,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    pg=await b.new_page(viewport={'width':851,'height':393});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid='fl';try{localStorage.setItem('kc-tut-fl',JSON.stringify({s:'done'}))}catch(e){}")
    await pg.goto(URL);await pg.wait_for_timeout(800);await pg.mouse.click(400,200);await pg.wait_for_timeout(1300)
    if await pg.is_visible('#auName'):
      await pg.fill('#auName','مهدي');await pg.fill('#auUser','flx');await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1500)
      if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#menu',1);renderMenu()");await pg.wait_for_timeout(500)
    await pg.click('#mPlay');await pg.wait_for_timeout(1300);await pg.click('#mdGrid .md-ai');await pg.wait_for_timeout(800);await pg.click('#sGo');await pg.wait_for_timeout(3500)
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true)")
    ck('the map uses the island picture',await pg.evaluate("FEA_ISL===true&&ISL_IMG.naturalWidth===MAP_W"))
    # spy on the flag painter for one frame
    await pg.evaluate("""(()=>{const T=G.map.tiles;const set=(id,o)=>{const t=T.find(q=>q.id===id);t.owner=o;t.chg=0;};set('T02',0);set('T04',1);set('T14',2);G.cos=G.cos||{};G.cos[0]={flag:'flag_royal'};
      window.__fl=[];const o=waveFlag;waveFlag=function(c,x,y,w,h,col,royal){__fl.push({x:Math.round(x),y:Math.round(y),w:+w.toFixed(2),col,royal});return o.apply(this,arguments);};
      cam.tx=MAP_W/2;cam.ty=MAP_H/2;cam.tz=.55;})()""")
    await pg.wait_for_timeout(1200);await pg.evaluate("window.__fl=[]");await pg.wait_for_timeout(150)
    fl=await pg.evaluate("__fl.slice(0,40)")
    cast={(f['x'],f['y']):f for f in fl}
    want={'T01':'#269BFF','T05':'#F15B50','T23':'#b36bff','T27':'#F5BD35'}
    pos=await pg.evaluate("CASTLE_FLAGS")
    ok=all(any(abs(f['x']-pos[k][0])<=1 and abs(f['y']-pos[k][1])<=1 and f['col'].upper()==c.upper() for f in fl) for k,c in want.items())
    ck('four home castles fly their own colour at the painted flag place',ok)
    pcol2=await pg.evaluate("G.players[2].color")
    ck('the taken centre castle flies the owner colour',any(abs(f['x']-pos['T14'][0])<=1 and f['col']==pcol2 for f in fl))
    c0,c1=await pg.evaluate("[G.players[0].color,G.players[1].color]")
    lands=[f for f in fl if (f['x'],f['y']) not in [(pos[k][0],pos[k][1]) for k in pos]]
    ck('conquered lands fly the same flag in the owner colour (%d)'%len(lands),any(f['col']==c0 and f['royal'] for f in lands) and any(f['col']==c1 and not f['royal'] for f in lands))
    # land flags: castle size, planted on the ground, same size whatever the zoom
    lw=sorted(set(f['w'] for f in lands));cw=[pos[k][2] for k in pos]
    ck('land flags are as big as the castle flags %s vs %s'%(lw,cw),len(lw)==1 and min(cw)-3<=lw[0]<=max(cw)+3)
    await pg.evaluate("(()=>{const t=G.map.tiles.find(q=>q.id==='T02');cam.tz=cam.z=1.8;cam.tx=cam.x=t.x;cam.ty=cam.y=t.y;})()");await pg.wait_for_timeout(500);await pg.evaluate("window.__fl=[]");await pg.wait_for_timeout(150)
    lw2=sorted(set(f['w'] for f in await pg.evaluate("__fl") if f['w'] not in cw))
    ck('land flag size does not change with zoom %s'%lw2,lw2==lw)
    ck('land flag pole stands on the ground of its land',await pg.evaluate("LAND_FLAG.pole>=50&&LAND_FLAG.dy>0"))
    # the flag really moves: pixels of the blue castle flag differ between two moments
    await pg.evaluate("cam.tx=430;cam.ty=60;cam.tz=3;cam.x=cam.tx;cam.y=cam.ty;cam.z=cam.tz");await pg.wait_for_timeout(700)
    a=await pg.screenshot(clip={'x':380,'y':60,'width':260,'height':140});await pg.wait_for_timeout(260);bb=await pg.screenshot(clip={'x':380,'y':60,'width':260,'height':140})
    ck('the castle flag waves (frames differ)',a!=bb)
    await pg.screenshot(path=O+'flags_blue.png')
    # front clouds: none over the island rectangle
    over=await pg.evaluate("(G.sky||[]).filter(cl=>cl.front&&cl.x+300*cl.s>-20&&cl.x-300*cl.s<MAP_W+20&&cl.y+120*cl.s>-20&&cl.y-120*cl.s<MAP_H+20).length")
    drawn=await pg.evaluate("""(()=>{let n=0;const o=skyCloud;skyCloud=function(c,cl,a){if(cl.front&&cl.x+300*cl.s>-20&&cl.x-300*cl.s<MAP_W+20&&cl.y+120*cl.s>-20&&cl.y-120*cl.s<MAP_H+20)n++;return o.apply(this,arguments);};return new Promise(r=>setTimeout(()=>{skyCloud=o;r(n);},600));})()""")
    ck('no front cloud is drawn over the island (%d candidates skipped)'%over,drawn==0)
    # performance sanity: drawing keeps up (most frames drawn while busy)
    d0=await pg.evaluate("__perf.draws");await pg.evaluate("cam.tz=.55");await pg.wait_for_timeout(1000);d1=await pg.evaluate("__perf.draws")
    ck('frames keep coming (%d draws in 1 s)'%(d1-d0),d1-d0>=15)
    ck('no page errors %s'%errs[:2],not errs)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
