import asyncio,os,json
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O='/tmp/claude-0/-home-claude/6cb6085f-4e56-5817-bf52-59051c239bb1/scratchpad/ux/'
async def boot(ctx,uid,name,user):
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid=%s"%json.dumps(uid))
    await pg.goto(URL);await pg.wait_for_timeout(700)
    try: await pg.click('#ktw',timeout=1500)
    except Exception: pass
    await pg.wait_for_timeout(1200)
    if await pg.is_visible('#auName'):
        await pg.fill('#auName',name);await pg.fill('#auUser',user);await pg.fill('#auPass','secret12');await pg.wait_for_timeout(400);await pg.click('#auGo');await pg.wait_for_timeout(1200)
    else:
        await pg.evaluate("Profile.data.name=%s;Profile.data.user=%s;trSyncProfile()"%(json.dumps(name),json.dumps(user)));await pg.wait_for_timeout(500)
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true)")
    return pg,errs
async def st(pg,tag):
    return await pg.evaluate("(()=>{const b=$('#mBell');return {vis:!!b&&!b.hidden&&b.offsetWidth>0,badge:b.querySelector('.nb').hidden?0:b.querySelector('.nb').textContent,ring:b.classList.contains('ring'),items:ntCollect().map(x=>x.k+':'+x.ti)}})()")
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':int(os.environ.get('W','851')),'height':int(os.environ.get('H','393'))},device_scale_factor=2)
        A,ea=await boot(ctx,'uA','سيف','saif_a')
        await A.evaluate("(async()=>{await trInit();await NB.tribeCreate({name:'النسور',desc:'',emblem:0,privacy:'open'});TR.me=await NB.me();await trLoadTribe();trPaint();})()");await A.wait_for_timeout(800)
        code=await A.evaluate("TR.tribe.code");print('tribe',code)
        print('A initial',await st(A,'0'))
        await A.screenshot(path=O+os.environ.get('W','851')+'nt_menu0.png')
        B,eb=await boot(ctx,'uB','علي','ali_b')
        await B.evaluate("(async()=>{await trInit();await NB.tribeJoin({code:%s});TR.me=await NB.me();await trLoadTribe();trPaint();})()"%json.dumps(code));await B.wait_for_timeout(800)
        await A.evaluate(r"""window.__ch=0;window.__cs=[];const c=ntChime;ntChime=function(){__ch++;__cs.push(new Error().stack.split('\n').slice(1,4).join(' | '));return c.apply(this,arguments)}""")
        await B.evaluate("(async()=>{const r=await NB.roomCreate(TR.tribe.id,{players:2,rounds:10,timer:20,cats:ST.cats.slice()});await NB.msgSend(TR.tribe.id,{type:'room',text:r.code,data:{code:r.code,s:r.settings}});await NB.msgSend(TR.tribe.id,{type:'text',text:'هلا شباب'});await NB.msgSend(TR.tribe.id,{type:'text',text:'يلا نلعب'});})()")
        await A.wait_for_timeout(1500)
        print('A after B',await st(A,'1'),'chimes',await A.evaluate("[__ch,__cs]"))
        await A.screenshot(path=O+os.environ.get('W','851')+'nt_menu1.png')
        await A.click('#mBell');await A.wait_for_timeout(500);await A.screenshot(path=O+os.environ.get('W','851')+'nt_open.png')
        print('badge while open',await st(A,'2'))
        await A.click('#ntPanel [data-ntt="tribe"]');await A.wait_for_timeout(200);await A.screenshot(path=O+os.environ.get('W','851')+'nt_tribe.png')
        await A.click('#ntPanel [data-nt="set"]');await A.wait_for_timeout(200);await A.screenshot(path=O+os.environ.get('W','851')+'nt_set.png')
        await A.click('#ntPanel [data-ntk="join"]');await A.click('#ntPanel [data-nt="back"]');await A.wait_for_timeout(200)
        print('after join off',await A.evaluate("ntCollect().map(x=>x.k)"))
        await A.click('#ntDim',position={'x':800,'y':370});await A.wait_for_timeout(300)
        print('after close',await st(A,'3'))
        await A.click('#mBell');await A.wait_for_timeout(300)
        await A.click('#ntPanel .act.n');await A.wait_for_timeout(500)
        print('chat opened',await A.evaluate("!$('#tchat').hidden"),'items',await A.evaluate("ntCollect().map(x=>x.k)"))
        await A.evaluate("tcClose()")
        print('chat hidden?',await A.evaluate("$('#tchat').hidden"),'top el at bell',await A.evaluate("(()=>{const r=$('#mBell').getBoundingClientRect();const e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return e&&(e.id||e.className)})()"))
        await A.click('#mBell');await A.wait_for_timeout(300)
        print('open?',await A.evaluate("[NT.open,$('#ntPanel').hidden,$('#ntPanel').innerHTML.length]"))
        await A.click('#ntPanel [data-nti^="inv-"]');await A.wait_for_timeout(900)
        print('room opened',await A.evaluate("[!$('#roomModal').hidden,(document.querySelector('.toast')||{}).textContent,TR.room&&TR.room.code]"))
        await A.screenshot(path=O+os.environ.get('W','851')+'nt_room.png')
        # reload persistence: seen state survives
        await A.reload();await A.wait_for_timeout(2500);await A.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true)")
        print('after reload',await st(A,'4'))
        print('errs',ea,eb)
        await b.close()
asyncio.run(m())
