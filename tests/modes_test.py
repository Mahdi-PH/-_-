# Game modes panel (Dec 2026 proposal): «ابدأ اللعب» drops down the modes panel with three tiles (Vs AI, With friends, Ranked)
# in reading order (right to left in Arabic, left to right in English) and they arrive from that side one after another;
# a tile opens the battle setup of that mode, named in the header; Back / Escape go exactly one step: setup → modes → menu;
# everything fits the screen, tiles do not overlap; Arabic and English at 851x393, 740x360 and 1180x820.
# The tiles are the designer's mode cards (Dec 2026) with the mode name and its line written on the plate in the player's language.
import asyncio,os,json,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
VIS="(()=>['#menu','#modes','#setup'].filter(s=>{const e=document.querySelector(s);return e&&!e.hidden}).join(','))()"
RECTS="[...document.querySelectorAll('#mdGrid .mdcard')].map(e=>{const r=e.getBoundingClientRect();return{m:e.dataset.md,l:r.left,r:r.right,t:r.top,b:r.bottom}})"
async def run(b,w,h,lang):
  ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True);pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  u='mo%d%s'%(w,lang)
  await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid='%s';try{localStorage.setItem('kc-tut-%s',JSON.stringify({s:'done'}))}catch(e){}"%(u,u))
  await pg.goto(URL);await pg.wait_for_timeout(700);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
  if await pg.is_visible('#auName'):
    await pg.fill('#auName','مهدي');await pg.fill('#auUser',u);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1500)
    if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
  if lang=='en':await pg.evaluate("ST.lang='en';applyAll();saveST()")
  await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#menu',1);renderMenu()");await pg.wait_for_timeout(800)
  tag='%d%s'%(w,lang)
  await pg.click('#mPlay');await pg.wait_for_timeout(80)
  ck('%s: «Play» opens the modes panel over the menu art'%tag,await pg.evaluate(VIS)=='#modes')
  ck('%s: the panel drops down'%tag,await pg.evaluate("$('#modes .setsheet').classList.contains('mddrop')"))
  # mid-animation: the first tile is in, the last is not yet (one after another)
  await pg.wait_for_timeout(420);op=await pg.evaluate("[...document.querySelectorAll('#mdGrid .mdcard')].map(e=>+getComputedStyle(e).opacity)")
  ck('%s: tiles arrive one after another %s'%(tag,[round(x,2) for x in op]),op[0]>op[2])
  dx=await pg.evaluate("getComputedStyle($('#mdGrid')).getPropertyValue('--dx').trim()")
  ck('%s: tiles come from the %s side'%(tag,'right' if lang=='ar' else 'left'),dx==('1' if lang=='ar' else '-1'))
  await pg.wait_for_timeout(1100);R=await pg.evaluate(RECTS)
  order=[x['m'] for x in sorted(R,key=lambda x:-x['l'] if lang=='ar' else x['l'])]
  ck('%s: modes in reading order %s'%(tag,order),order==['ai','fr','rk'])
  names=await pg.evaluate("[...document.querySelectorAll('#mdGrid .mdname b')].map(b=>b.textContent)")
  want=await pg.evaluate("['mode_ai','mode_fr','mode_rk'].map(k=>t(k))")
  ck('%s: tiles keep the mode names %s'%(tag,names),names==want)
  ck('%s: tiles inside the screen, no overlap'%tag,all(x['l']>=0 and x['r']<=w and x['t']>=0 and x['b']<=h for x in R) and all(R[i]['r']<=R[j]['l'] or R[j]['r']<=R[i]['l'] for i in range(3) for j in range(i+1,3)))
  bk=await pg.evaluate("(()=>{const r=$('#mdBack').getBoundingClientRect(),c=[...document.querySelectorAll('#mdGrid .mdcard')].map(e=>e.getBoundingClientRect());return r.top>=0&&r.bottom<=innerHeight&&c.every(x=>r.bottom<=x.top+x.height*.2||r.right<=x.left||r.left>=x.right)})()")
  ck('%s: the back arrow sits at the top, clear of the cards'%tag,bk)
  ck('%s: ranked card shows the rating'%tag,await pg.evaluate("/1000/.test($('#mdGrid .md-rk .mdrk').textContent)"))
  rk=await pg.evaluate("(()=>{const c=document.querySelector('#mdGrid .md-rk'),e=c.querySelector('.mdbadge .emblem'),u=c.querySelector('.mdrkr');const r=c.getBoundingClientRect(),b=e&&e.getBoundingClientRect(),n=c.querySelector('.mdname').getBoundingClientRect();return[!!c.querySelector('.mdbadge .rkb1'),!u.hidden&&u.textContent===t('rk_uncal',0,PRG.CAL),!!b&&b.top>=r.top&&b.bottom<=n.top+2&&Math.abs((b.left+b.right)/2-(r.left+r.width*.509))<r.width*.03]})()")
  ck('%s: ranked card shows the player\'s rank badge in its art (Seeker at 1000), «unranked 0/10» on the plate %s'%(tag,rk),all(rk))
  # the designer's mode cards: each picture loaded at its own proportions; the words on each plate fit their line,
  # also with a much wider font (a phone font that loads late)
  im=await pg.evaluate("[...document.querySelectorAll('#mdGrid .mdcard')].map(c=>{const i=c.querySelector('.mdimg'),r=c.getBoundingClientRect();return[i.complete&&i.naturalWidth>0,Math.abs(r.width/r.height-i.naturalWidth/i.naturalHeight)<.02]})")
  ck('%s: the three card pictures show at their proportions %s'%(tag,im),len(im)==3 and all(x[0] and x[1] for x in im))
  FIT="[...document.querySelectorAll('#mdGrid .mdname>b,#mdGrid .mdname>i:not([hidden]),#mdGrid .mdname>small')].map(l=>{const cs=getComputedStyle(l),w=l.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);return[l.textContent,l.firstChild.scrollWidth<=w+1,parseFloat(cs.fontSize)]})"
  f=await pg.evaluate(FIT)
  ck('%s: words fit their plate lines %s'%(tag,[(x[0],round(x[2],1)) for x in f]),len(f)==7 and all(x[1] for x in f) and all(x[2]>=9 for x in f))
  pl=await pg.evaluate("[...document.querySelectorAll('#mdGrid .mdcard')].every(c=>{const r=c.getBoundingClientRect(),n=c.querySelector('.mdname').getBoundingClientRect();return n.left>=r.left+r.width*.08&&n.right<=r.right-r.width*.08&&n.top>=r.top+r.height*.6&&n.bottom<=r.bottom-r.height*.12})")
  ck('%s: the words sit on the name plate'%tag,pl)
  await pg.add_style_tag(content="#mdGrid .mdname>b,#mdGrid .mdname>small{font-family:'DejaVu Sans',sans-serif!important;letter-spacing:.06em}")
  await pg.evaluate("mdFit()");f=await pg.evaluate(FIT)
  ck('%s: with a wide font the words still fit %s'%(tag,[(x[0],round(x[2],1)) for x in f]),all(x[1] for x in f))
  await pg.evaluate("document.querySelectorAll('style').forEach(s=>{if(s.textContent.includes('DejaVu Sans')&&s.textContent.includes('#mdGrid'))s.remove()});mdFit()")
  for m,cls in [('ai',''),('fr','fr'),('rk','rk')]:
    await pg.click('#mdGrid .md-%s'%m);await pg.wait_for_timeout(800)
    st=await pg.evaluate("(()=>{const s=$('#setup');return{v:"+VIS+",fr:s.classList.contains('fr'),rk:s.classList.contains('rk'),chip:$('#mdChip').textContent,sw:getComputedStyle($('#modeSet')).display}})()")
    ok=st['v']=='#setup' and st['fr']==(cls=='fr') and st['rk']==(cls=='rk') and st['chip']==want[['ai','fr','rk'].index(m)] and st['sw']=='none'
    ck('%s: «%s» opens its battle setup, named in the header'%(tag,m),ok)
    sh=await pg.evaluate("(()=>{const r=$('#setup .setsheet').getBoundingClientRect(),c=$('#mdChip').getBoundingClientRect(),p=$('#setup .plaque').getBoundingClientRect();return r.top>=-1&&r.bottom<=innerHeight+1&&(c.right<=p.left||c.left>=p.right)})()")
    ck('%s: «%s» setup fits the screen, the mode chip clears the title'%(tag,m),sh)
    if m=='ai':await pg.screenshot(path=O+'modes_setup_%s.png'%tag)
    await pg.click('#sBack');await pg.wait_for_timeout(500)
    ck('%s: Back from the «%s» setup → modes panel'%(tag,m),await pg.evaluate(VIS)=='#modes')
    await pg.wait_for_timeout(900)
  await pg.screenshot(path=O+'modes_%s.png'%tag)
  await pg.click('#mdBack');await pg.wait_for_timeout(500)
  ck('%s: Back from the modes panel → main menu'%tag,await pg.evaluate(VIS)=='#menu')
  # keyboard Escape walks back the same way
  await pg.click('#mPlay');await pg.wait_for_timeout(1300);await pg.click('#mdGrid .md-ai');await pg.wait_for_timeout(800)
  await pg.keyboard.press('Escape');await pg.wait_for_timeout(600);a=await pg.evaluate(VIS)
  await pg.wait_for_timeout(900);await pg.keyboard.press('Escape');await pg.wait_for_timeout(600);c=await pg.evaluate(VIS)
  ck('%s: Escape: setup → modes → menu (%s, %s)'%(tag,a,c),a=='#modes' and c=='#menu')
  # starting a match from the AI setup still works
  await pg.click('#mPlay');await pg.wait_for_timeout(1300);await pg.click('#mdGrid .md-ai');await pg.wait_for_timeout(800)
  await pg.click('#sGo');await pg.wait_for_timeout(900)
  ck('%s: «Start» begins the match'%tag,await pg.evaluate("!$('#hudTop').hidden&&$('#setup').hidden&&$('#modes').hidden"))
  ck('%s: no page errors %s'%(tag,errs[:2]),not errs)
  await ctx.close()
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h in [(851,393),(740,360),(1180,820)]:
      for lang in ['ar','en']:await run(b,w,h,lang)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
