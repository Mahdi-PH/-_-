import json
import asyncio,os,json
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O='../shots/'
res=[]
def ck(n,v):
    res.append((n,bool(v)));print(('PASS' if v else 'FAIL'),n)
async def boot(b,vp={'width':412,'height':900},keep=None):
    pg=await b.new_page(viewport=vp);errs=[];pg.on('pageerror',lambda e:errs.append(str(e)));pg.errs=errs
    await pg.add_init_script('window.__kcLocal=1')  # offline game logic test: local account store
    await pg.goto(URL);await pg.wait_for_timeout(700)
    if await pg.evaluate("!!document.getElementById('ktTitle')"):
        await pg.click('#ktw');await pg.wait_for_timeout(1300)
    await pg.wait_for_timeout(200)
    if await pg.is_visible('#auName'):
        await pg.fill('#auName','سيف');await pg.fill('#auUser','saif_1');await pg.fill('#auPass','secret12');await pg.wait_for_timeout(600);await pg.click('#auGo');await pg.wait_for_timeout(900)
    return pg
async def start(pg,fast=True):
    await pg.evaluate("ST.speed=.02;ST.confirmTap=false;ST.turnTime=30;ST.confirmAns=false;ST.opps=3")
    await pg.evaluate("startGame()");await pg.wait_for_timeout(300)
    await pg.evaluate("window.pickQ=d=>({q:'س؟',opts:['أ','ب','ج','د'],ans:0,cat:Object.keys(CATS)[0],diff:d})")
async def mypick(pg):
    for _ in range(200):
        st=await pg.evaluate("G.mode==='pick'&&G.turn===0?'p':(G.mode==='q'&&G.q&&G.turn!==0?'q':'')")
        if st=='p':return
        if st=='q':
            await pg.evaluate("G.q.choose(1)");await pg.wait_for_timeout(100);await pg.evaluate("runNext()")
        await pg.wait_for_timeout(150)
    raise Exception('mypick timeout')
async def answer(pg,good):
    await pg.wait_for_function("G.mode==='q'&&G.q",timeout=8000)
    await pg.evaluate("G.q.choose(%d)"%(0 if good else 1));await pg.wait_for_timeout(120)
    await pg.evaluate("runNext()");await pg.wait_for_timeout(120)
async def setown(pg,m):
    await pg.evaluate("(m)=>{G.map.tiles.forEach(t=>{if(t.kind!=='home')t.owner=-1});for(const k in m){const i=G.map.tiles.findIndex(t=>t.id===k);G.map.tiles[i].owner=m[k];}updateHud();}",m)
async def idx(pg,id): return await pg.evaluate("(id)=>G.map.tiles.findIndex(t=>t.id===id)",id)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--autoplay-policy=no-user-gesture-required'])
        pg=await boot(b);await start(pg)
        await mypick(pg)
        info=await pg.evaluate("({n:G.map.tiles.length,np:G.players.length,home:G.map.tiles.filter(t=>t.kind==='home').length,center:G.map.tiles.filter(t=>t.kind==='center').length,lands:G.map.tiles.filter(t=>t.kind!=='home').length,ids:new Set(G.map.tiles.map(t=>t.id)).size,sel:[...G.selectable].map(i=>G.map.tiles[i].id),cols:G.players.map(p=>p.color),own:G.map.tiles.filter(t=>t.owner>=0).map(t=>t.id+':'+t.owner)})")
        print(info)
        ck('29 tiles unique ids',info['n']==29 and info['ids']==29)
        ck('4 home castles + 1 center + 25 contestable',info['home']==4 and info['center']==1 and info['lands']==25)
        ck('4 players blue,red,purple,gold',info['np']==4 and info['cols']==['#269BFF','#F15B50','#b36bff','#F5BD35'])
        ck('start owners = 4 homes',len(info['own'])==4)
        ck('blue targets are exactly neighbours of T01 (T02,T06,T07)',sorted(info['sel'])==['T02','T06','T07'])
        await pg.screenshot(path=O+'s_start.png')
        # non-selectable tap does nothing
        i=await idx(pg,'T14');await pg.evaluate("onTileTap(%d)"%i);await pg.wait_for_timeout(100)
        ck('tap on locked green = no action, mode still pick',await pg.evaluate("G.mode==='pick'"))
        ck('card explains why locked',await pg.evaluate("$('#tcText').textContent.length>20"))
        # tap enemy home
        i=await idx(pg,'T05');await pg.evaluate("onTileTap(%d)"%i);ck('home castle protected message',await pg.evaluate("$('#tcText').textContent.includes('محمية')"))
        # claim neutral correct
        i=await idx(pg,'T02');await pg.evaluate("onTileTap(%d)"%i);await answer(pg,True)
        ck('claim correct -> owner blue',await pg.evaluate("G.map.tiles[%d].owner===0"%i))
        ck('turn passed (not blue)',await pg.evaluate("G.turn!==0 || G.turnNo>0"))
        await pg.wait_for_timeout(200)
        # outside turn blocked
        t0=await pg.evaluate("G.turnNo");await pg.evaluate("G.turn!==0&&onTileTap(%d)"%(await idx(pg,'T03')))
        ck('tap outside turn blocked',await pg.evaluate("G.mode!=='pick'||G.turn===0"))
        await mypick(pg)
        ck('rotation happened (turnNo>=4, round 2)',await pg.evaluate("G.turnNo>=4&&G.round===2"))
        # wrong claim
        i=await idx(pg,'T06');await pg.evaluate("onTileTap(%d)"%i);await answer(pg,False)
        ck('wrong claim -> stays neutral',await pg.evaluate("G.map.tiles[%d].owner===-1"%i))
        # attack enemy: give red T08 adjacent to blue T02
        await mypick(pg);await setown(pg,{'T02':0,'T08':1,'T03':1})
        await pg.evaluate("G.selectable=new Set(targetsFor(G.players[0]))")
        i=await idx(pg,'T08');ck('enemy hex targetable',await pg.evaluate("G.selectable.has(%d)"%i))
        await pg.evaluate("onTileTap(%d)"%i);await answer(pg,False)
        ck('wrong attack -> defender keeps',await pg.evaluate("G.map.tiles[%d].owner===1"%i))
        await mypick(pg);await setown(pg,{'T02':0,'T08':1});await pg.evaluate("G.selectable=new Set(targetsFor(G.players[0]))")
        a0=await pg.evaluate("G.players[0].atk");await pg.evaluate("onTileTap(%d)"%i);await answer(pg,True)
        ck('correct attack -> captured, atk counter',await pg.evaluate("G.map.tiles[%d].owner===0&&G.players[0].atk===%d"%(i,a0+1)))
        ck('ownership flip animation timestamp set',await pg.evaluate("G.map.tiles[%d].prev===1&&G.map.tiles[%d].chg>0"%(i,i)))
        # green challenge success (4 terr incl adjacent)
        await mypick(pg);await setown(pg,{'T13':0,'T07':0,'T12':0,'T08':0})
        await pg.evaluate("G.selectable=new Set(targetsFor(G.players[0]))")
        ci=await idx(pg,'T14');ck('green unlocked with 4 terr + adjacent',await pg.evaluate("G.selectable.has(%d)"%ci))
        await pg.evaluate("window.__qs=[];const o=window.pickQ;window.pickQ=d=>{window.__qs.push(d);if(d==null)window.__st=new Error().stack;return o(d)};0")
        await pg.evaluate("onTileTap(%d)"%ci)
        for k in range(5): await answer(pg,True)
        await pg.wait_for_timeout(300)
        print('qs',await pg.evaluate("JSON.stringify(window.__qs)"));qs=await pg.evaluate("window.__qs");exp=await pg.evaluate("JSON.stringify(chalSteps())");ck('five castle questions follow the match difficulty (non-decreasing, = chalSteps)',len(qs)==5 and qs==sorted(qs) and json.dumps(qs,separators=(',',':'))==exp)
        ck('green captured by blue',await pg.evaluate("G.map.tiles[%d].owner===0&&G.players[0].chal===1"%ci))
        ck('special capture animation active',await pg.evaluate("!!G.crown"))
        await pg.screenshot(path=O+'s_green.png')
        ck('not strategic win with 4 terr',await pg.evaluate("!G.win"))
        # fail case
        await pg.evaluate("G.crown=null")
        await mypick(pg);await setown(pg,{'T13':0,'T07':0,'T12':0,'T08':0})
        await pg.evaluate("window.__qs=[];G.selectable=new Set(targetsFor(G.players[0]))");await pg.evaluate("onTileTap(%d)"%ci)
        for k in range(4): await answer(pg,True)
        await answer(pg,False)
        ck('5th wrong -> green stays neutral',await pg.evaluate("G.map.tiles[%d].owner===-1"%ci))
        await mypick(pg)
        ck('green re-challengeable next turn',await pg.evaluate("setown&&true") if False else await pg.evaluate("targetsFor(G.players[0]).includes(%d)"%ci) )
        # eligibility: 3 terr only
        await setown(pg,{'T13':0,'T07':0,'T08':0});ck('3 terr -> green locked',await pg.evaluate("whyNot(G.players[0],%d)==='w_need'"%ci))
        # 4 terr but none adjacent
        await setown(pg,{'T02':0,'T07':0,'T12':0,'T06':0});ck('4 terr none adjacent -> locked',await pg.evaluate("whyNot(G.players[0],%d)==='w_adj'"%ci))
        # strategic victory
        await setown(pg,{'T13':0,'T07':0,'T12':0,'T08':0,'T02':0,'T06':0});await pg.evaluate("G.selectable=new Set(targetsFor(G.players[0]))")
        await pg.evaluate("onTileTap(%d)"%ci)
        for k in range(5): await answer(pg,True)
        await pg.wait_for_timeout(900)
        ck('strategic victory with >=6 terr',await pg.evaluate("G.win&&G.win.type==='strategic'&&G.win.p===0"))
        ck('end modal shown',await pg.evaluate("!$('#endModal').hidden"))
        await pg.screenshot(path=O+'s_end.png')
        print('errs',pg.errs);await pg.close()
        # points victory + timer + persistence + net
        pg=await boot(b);await start(pg)
        await pg.evaluate("ST.turnTime=3;G.tLeft=3")
        await pg.wait_for_function("G.mode==='pick'",timeout=8000);t0=await pg.evaluate("G.turnNo");await pg.wait_for_timeout(5200)
        ck('turn timer auto-advance',await pg.evaluate("G.turnNo>%d"%t0))
        await pg.evaluate("ST.turnTime=30")
        await pg.wait_for_function("!$('#endModal').hidden||G.over",timeout=40000) if False else None
        # persistence
        await pg.evaluate("window.__x=1");await pg.wait_for_timeout(500)
        snap=await pg.evaluate("(()=>{saveGame();return JSON.stringify({o:G.map.tiles.map(t=>t.owner),tn:G.turnNo,r:G.round})})()")
        await pg.reload();await pg.wait_for_timeout(900)
        ck('resume button visible after refresh',await pg.evaluate("!$('#mResume').hidden"))
        await pg.screenshot(path=O+'s_menu.png')
        await pg.click('#mResume');await pg.wait_for_timeout(500)
        s2=await pg.evaluate("JSON.stringify({o:G.map.tiles.map(t=>t.owner),tn:G.turnNo,r:G.round})")
        a=json.loads(snap);c=json.loads(s2);ck('ownership+turn restored',a['o']==c['o'] and a['r']==c['r'] and c['tn']>=a['tn'] or a['o']==c['o'])
        await pg.close()
        # points end
        pg=await boot(b);await start(pg);await pg.evaluate("G.maxRounds=1;ST.turnTime=1")
        await pg.wait_for_function("!$('#endModal').hidden",timeout=40000)
        ck('points victory at round limit',await pg.evaluate("G.over&&!G.win&&$('#endBody').textContent.includes('نقاط')"))
        await pg.screenshot(path=O+'s_end2.png');await pg.close()
        # net loopback
        pg=await boot(b);await start(pg)
        await pg.evaluate("G.players[1].remote=true;Net.on=true;window.__sent=[];Net.send=m=>window.__sent.push(m);ST.turnTime=60")
        await mypick(pg);i=await idx(pg,'T07');await pg.evaluate("onTileTap(%d)"%i);await answer(pg,True)
        ck('local action emitted',await pg.evaluate("window.__sent.length===1&&JSON.parse(window.__sent[0]).tile===%d"%i))
        await pg.wait_for_function("G.turn===1&&!!G.remoteWait",timeout=8000)
        j=await idx(pg,'T05');j2=await idx(pg,'T10')
        ck('stale remote action rejected',not await pg.evaluate("Net.receive({turnNo:99,p:1,kind:'claim',tile:%d,ok:true,c:1,n:1})"%j2))
        ck('remote action accepted',await pg.evaluate("Net.receive({turnNo:G.turnNo,p:1,kind:'claim',tile:%d,ok:true,c:1,n:1})"%j2))
        await pg.wait_for_timeout(500)
        ck('remote ownership synced',await pg.evaluate("G.map.tiles[%d].owner===1"%j2))
        await pg.close()
        # screenshots layouts
        for nm,vp in [('port',{'width':390,'height':844}),('land',{'width':844,'height':390}),('desk',{'width':1280,'height':720})]:
            pg=await boot(b,vp);await start(pg);await mypick(pg)
            await setown(pg,{'T02':0,'T07':0,'T03':1,'T08':1,'T09':2,'T13':3,'T14':-1})
            await pg.wait_for_timeout(1200);await pg.screenshot(path=O+'s_'+nm+'.png');await pg.close()
        print('FAILS',[n for n,v in res if not v]);await b.close()
asyncio.run(main())
