# Admin penalties in the game (local store): a warning shows once with its reason, a forced rename shows once, a mute locks the tribe chat
# (box disabled with the end time, sending refused), a ban shows a screen that nothing closes (Escape, other screens), with the end date
# or «حظر دائم», and «تسجيل الخروج» on it; a lifted ban lets the player back in
import asyncio,os,json,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
def pen(js):  # change d.pen in the local store: js sees d, u (the player), and H (an ISO time H hours from now)
  return "(()=>{const d=JSON.parse(localStorage.getItem('kc-db')),u=d.users[__kcUid],H=h=>new Date(Date.now()+h*36e5).toISOString();d.pen=d.pen||[];"+js+";localStorage.setItem('kc-db',JSON.stringify(d));})()"
async def boot(ctx,uid,w,h,lang):
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid=%s;try{localStorage.setItem('kc-tut-pn%s',JSON.stringify({s:'done'}))}catch(e){}"%(json.dumps(uid),w))
  await pg.goto(URL);await pg.wait_for_timeout(700);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
  if await pg.is_visible('#auName'):
    await pg.fill('#auName','مهدي');await pg.fill('#auUser','pn%s'%w);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1500)
    if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
  if lang=='en':await pg.evaluate("ST.lang='en';applyAll();saveST()")
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#menu',1);renderMenu()");await pg.wait_for_timeout(500)
  return pg,errs
async def run(b,w,h,full,lang='ar'):
  ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True)
  pg,errs=await boot(ctx,'pn%d%s'%(w,lang),w,h,lang);tag='%d%s'%(w,lang)
  ck('%s: no penalties → nothing shown'%tag,await pg.evaluate("(async()=>{await pnLoad(true);return $('#pnBan').hidden&&$('#pnNote').hidden})()"))
  # a warning: once, with its reason
  await pg.evaluate(pen("d.pen.push({id:1,uid:__kcUid,kind:'warn',until:null,reason:'شتم في الدردشة',at:H(0)})"))
  await pg.evaluate("pnLoad(true)");await pg.wait_for_timeout(500)
  ck('%s: warning shown with the reason'%tag,await pg.evaluate("!$('#pnNote').hidden&&$('#pnNoteR').textContent.includes('شتم في الدردشة')"))
  await pg.screenshot(path=O+'pn_%s_warn.png'%tag)
  await pg.click('#pnOk');await pg.wait_for_timeout(500)
  ck('%s: «حسنًا» closes it and it never comes back'%tag,await pg.evaluate("(async()=>{await pnLoad(true);return $('#pnNote').hidden&&JSON.parse(localStorage.getItem('kc-db')).pen[0].seen===true})()"))
  if full:
    # rename notice
    await pg.evaluate(pen("u.name='لاعب 4821';d.pen.push({id:2,uid:__kcUid,kind:'rename',until:null,reason:'اسم مسيء',at:H(0)})"))
    await pg.evaluate("pnLoad(true)");await pg.wait_for_timeout(500)
    ck('rename notice shown',await pg.evaluate("!$('#pnNote').hidden&&$('#pnNoteT').textContent==='تم تغيير اسمك'"))
    await pg.screenshot(path=O+'pn_%s_rename.png'%tag)
    await pg.click('#pnOk');await pg.wait_for_timeout(700)
    ck('after the rename notice the new name shows in the menu',await pg.evaluate("$('#mName').textContent==='لاعب 4821'"))
    # mute: tribe chat locked
    await pg.evaluate("(async()=>{await trInit();await NB.tribeCreate({name:'الحراس',desc:'',emblem:0,privacy:'open'});TR.me=await NB.me();await trLoadTribe();trPaint();})()");await pg.wait_for_timeout(700)
    await pg.evaluate(pen("d.pen.push({id:3,uid:__kcUid,kind:'mute',until:H(24),reason:'شتم متكرر',at:H(0)})"))
    await pg.evaluate("pnLoad(true)");await pg.wait_for_timeout(500)
    ck('mute notice shown with the end time',await pg.evaluate("!$('#pnNote').hidden&&$('#pnNoteT').textContent==='دردشتك مكتومة'&&!$('#pnNoteU').hidden"))
    await pg.screenshot(path=O+'pn_%s_mute_note.png'%tag)
    await pg.click('#pnOk');await pg.wait_for_timeout(300)
    await pg.evaluate("tcOpen()");await pg.wait_for_timeout(500)
    ck('muted: chat box locked with the end time',await pg.evaluate("$('#tcIn').disabled&&$('#tcSend').disabled&&$('#tcIn').placeholder.startsWith('مكتومة حتى')"))
    await pg.screenshot(path=O+'pn_%s_mute_chat.png'%tag)
    ck('muted: sending is refused by the store too',await pg.evaluate("(async()=>{try{await NB.msgSend(TR.tribe.id,{type:'text',text:'مرحبا'});return false}catch(e){return e.code==='muted'}})()"))
    await pg.evaluate(pen("d.pen.find(x=>x.id===3).lifted=true"));await pg.evaluate("(async()=>{await pnLoad(true);})()");await pg.wait_for_timeout(300)
    ck('mute lifted → chat box open again',await pg.evaluate("!$('#tcIn').disabled"))
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#tchat',0);show('#menu',1);renderMenu()")
  # ban for 7 days
  await pg.evaluate(pen("d.pen.push({id:4,uid:__kcUid,kind:'ban',until:H(24*7),reason:'غش',at:H(0)})"))
  await pg.evaluate("pnLoad(true)");await pg.wait_for_timeout(500)
  ck('%s: ban screen with reason and end date'%tag,await pg.evaluate("!$('#pnBan').hidden&&$('#pnBanR').textContent.includes('غش')&&/\\d/.test($('#pnBanU').textContent)"))
  await pg.screenshot(path=O+'pn_%s_ban.png'%tag)
  await pg.keyboard.press('Escape');await pg.mouse.click(30,30);await pg.wait_for_timeout(300)
  ck('%s: Escape and taps do not close it'%tag,await pg.evaluate("!$('#pnBan').hidden"))
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true)");await pg.wait_for_timeout(3500)
  ck('%s: another screen hiding it → it comes back'%tag,await pg.evaluate("!$('#pnBan').hidden"))
  ck('%s: the ban screen sits above everything'%tag,await pg.evaluate("(()=>{const r=$('#pnBan').getBoundingClientRect(),e=document.elementFromPoint(r.width/2,r.height/2);return !!e.closest('#pnBan')})()"))
  if full:
    await pg.evaluate(pen("d.pen.find(x=>x.id===4).lifted=true;d.pen.push({id:5,uid:__kcUid,kind:'ban',until:null,reason:'شتم',at:H(0)})"))
    await pg.evaluate("pnLoad(true)");await pg.wait_for_timeout(500)
    ck('permanent ban shows «حظر دائم»',await pg.evaluate("$('#pnBanU').textContent==='حظر دائم'"))
    await pg.screenshot(path=O+'pn_%s_ban_perm.png'%tag)
    await pg.evaluate(pen("d.pen.find(x=>x.id===5).lifted=true"));await pg.evaluate("pnLoad(true)");await pg.wait_for_timeout(500)
    ck('lifted ban → the screen goes away',await pg.evaluate("$('#pnBan').hidden"))
    # a 'banned' answer from the server makes the game check at once
    ck('a «banned» error triggers a check',await pg.evaluate("(async()=>{PN.at=Date.now();let n=0;const f=NB.myPenalties;NB.myPenalties=async()=>{n++;return f.call(NB)};dispatchEvent(new Event('kc-banned'));await new Promise(r=>setTimeout(r,300));NB.myPenalties=f;return n===1})()"))
  ck('%s: no page errors %s'%(tag,errs[:2]),not errs)
  await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h,full,lang in [(851,393,True,'ar'),(740,360,False,'ar'),(1180,820,False,'ar'),(851,393,False,'en')]:await run(b,w,h,full,lang)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
