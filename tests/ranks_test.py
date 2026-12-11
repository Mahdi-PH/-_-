# Stage 9: the six scientific ranks drawn by the designer replace bronze…legendary everywhere. Each points threshold gives the
# right rank, division and badge; names are right in Arabic and English; no old rank name is left in rank texts; the badge
# pictures load with transparent corners; the rank path shows all six; the ranked card shows the badge; the modes card (designer's artwork since Dec 2026) shows the rating
import asyncio,os,sys,json
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
AR=['متعلّم','طالب العلم','مثقّف','الباحث','العالِم','حارس المعرفة'];EN=['Learner','Seeker of Knowledge','Intellectual','Researcher','Scientist','Guardian of Knowledge']
OLD=['برونز','فضة','ذهب','بلاتين','ماسي','أسطوري','Bronze','Silver','Gold','Platinum','Diamond','Legend']
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':851,'height':393});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid='rt';try{localStorage.setItem('kc-tut-rt',JSON.stringify({s:'done'}))}catch(e){}")
    await pg.goto(URL);await pg.wait_for_timeout(700);await pg.mouse.click(400,200);await pg.wait_for_timeout(1300)
    if await pg.is_visible('#auName'):
      await pg.fill('#auName','مهدي');await pg.fill('#auUser','rtx');await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1500)
      if await pg.evaluate("!!$('#rcModal')&&!$('#rcModal').hidden"):await pg.click('#rcOk')
    # thresholds → rank, division, Arabic and English name
    cases=[(0,0,3),(332,0,3),(333,0,2),(999,0,1),(1000,1,3),(1299,1,1),(1300,2,3),(1600,3,3),(1750,3,2),(1900,4,3),(2199,4,1),(2200,5,0),(3000,5,0)]
    got=await pg.evaluate("c=>c.map(([r])=>{const t=PRG.tierOf(r);return[t.tier,t.div,PRG.rankName(t,'ar'),PRG.rankName(t,'en')]})",cases)
    ok=all(g[0]==c[1] and g[1]==c[2] and g[2].startswith(AR[c[1]]) and g[3].startswith(EN[c[1]]) for g,c in zip(got,cases))
    ck('every points threshold gives the right rank and division %s'%[g[2] for g in got],ok)
    lab=await pg.evaluate("RK_LABEL");ck('badge labels are the new names in both languages',lab['ar']==AR and lab['en']==EN)
    txt=await pg.evaluate("JSON.stringify([PRG.TIERS,RK_LABEL,TIERS_AR,['m6_rk1','m6_rk2','m6_rk3','rp_divs'].map(k=>[I18N.ar[k],I18N.en[k]])])")
    ck('no old rank name left in rank texts',not any(o in txt for o in OLD))
    # pictures: load, transparent corners, right picture per rank
    info=await pg.evaluate("""Promise.all(RK_URL.map(u=>new Promise(r=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const g=c.getContext('2d');g.drawImage(i,0,0);
      const a=g.getImageData(0,0,1,1).data[3]+g.getImageData(c.width-1,c.height-1,1,1).data[3],mid=g.getImageData(c.width>>1,c.height>>1,1,1).data[3];r([i.naturalWidth,i.naturalHeight,a,mid]);};i.onerror=()=>r(null);i.src=u;})))""")
    ck('six badge pictures load with transparent corners %s'%[i if i else None for i in info],all(i and i[2]<=4 and i[3]>=250 for i in info))
    asp=await pg.evaluate("RK_AR");ck('badge proportions match the pictures',all(abs(asp[k]-info[k][0]/info[k][1])<.005 for k in range(6)))
    html=await pg.evaluate("[0,1,2,3,4,5].map(t=>emblemSVG(t,2,64))")
    ck('each rank shows its own badge',all(('src="%s"'%u) in h for h,u in zip(html,await pg.evaluate("RK_URL"))))
    # English: the copy without the Arabic letters, and the English name written on the plate (Arabic keeps the drawn badge)
    await pg.evaluate("ST.lang='en';applyAll()")
    en=await pg.evaluate("[0,1,2,3,4,5].map(t=>{const d=document.createElement('div');d.innerHTML=emblemSVG(t,2,120);return[d.querySelector('img').getAttribute('src')===RK_URL_EN[t],(d.querySelector('.rkbn')||{}).textContent||'']})")
    ck('English: name on the plate of every badge %s'%[e[1] for e in en],all(e[0] for e in en) and [e[1] for e in en]==['Learner','Seeker ofKnowledge','Intellectual','Researcher','Scientist','Guardian ofKnowledge'])
    await pg.evaluate("ST.lang='ar';applyAll()")
    ar=await pg.evaluate("[0,1,2,3,4,5].map(t=>{const d=document.createElement('div');d.innerHTML=emblemSVG(t,2,120);return d.querySelector('img').getAttribute('src')===RK_URL[t]&&!d.querySelector('.rkbn')})")
    ck('Arabic: the badge exactly as drawn, no text on top',all(ar))
    fit=await pg.evaluate("(()=>{ST.lang='en';applyAll();const d=document.createElement('div');d.style.cssText='position:fixed;left:0;top:0';d.innerHTML=[0,1,2,3,4,5].map(t=>emblemSVG(t,0,140)).join('');document.body.appendChild(d);const r=[...d.querySelectorAll('.rkbn')].map(b=>{const o=b.getBoundingClientRect();return[...b.children].every(c=>{const q=c.getBoundingClientRect();return q.left>=o.left-1&&q.right<=o.right+1&&q.top>=o.top-1&&q.bottom<=o.bottom+1})});d.remove();ST.lang='ar';applyAll();return r})()")
    ck('English names fit inside the plates %s'%fit,all(fit))
    # a phone whose font is wider than the game font: the names still fit in the rank path (all six badges)
    await pg.evaluate("ST.lang='en';applyAll();const st=document.createElement('style');st.id='wide';st.textContent='.rkbn{font-family:\"DejaVu Sans\",Verdana,sans-serif!important;letter-spacing:.04em!important}';document.head.appendChild(st)")
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#menu',1);lbOpen()");await pg.wait_for_timeout(1200)
    await pg.evaluate("[...document.querySelectorAll('#lbModal button')].find(b=>/path/i.test(b.textContent)).click()");await pg.wait_for_timeout(1200)
    wide=await pg.evaluate("[...document.querySelectorAll('#lbModal .rkbn')].map(b=>{const o=b.getBoundingClientRect();return [...b.children].every(c=>c.scrollWidth<=b.clientWidth+1)})")
    ck('with a wider phone font every English name still fits its plate %s'%wide,len(wide)>=6 and all(wide))
    await pg.screenshot(path=os.environ.get('O','/tmp/')+'ranks_wide_en.png')
    await pg.evaluate("document.getElementById('wide').remove();lbClose();ST.lang='ar';applyAll()");await pg.wait_for_timeout(300)
    # rank path: all six, ranked card and modes tile
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#menu',1);renderMenu()")
    await pg.evaluate("(async()=>{await pgRefresh();PGS.me=Object.assign(PGS.me||{},{rating:1650,rankedMatches:25});pgRefresh=async()=>{};})()");await pg.wait_for_timeout(300)
    await pg.evaluate("lbOpen()");await pg.wait_for_timeout(1200)
    await pg.evaluate("[...document.querySelectorAll('#lbModal button')].find(b=>/مسار|path/i.test(b.textContent)).click()");await pg.wait_for_timeout(1000)
    n=await pg.evaluate("document.querySelectorAll('#lbModal .rkb').length");ck('rank path shows the badges (%d)'%n,n>=6)
    await pg.evaluate("lbClose()");await pg.wait_for_timeout(300)
    await pg.click('#mPlay');await pg.wait_for_timeout(1400)
    ck('modes card shows the rating',await pg.evaluate("/1650/.test($('#mdGrid .md-rk .mdrk').textContent)"))
    ck('modes card shows the Researcher badge in its art, no «unranked» line',await pg.evaluate("!!document.querySelector('#mdGrid .md-rk .mdbadge .rkb3')&&$('#mdGrid .md-rk .mdrkr').hidden"))
    await pg.click('#mdGrid .md-rk');await pg.wait_for_timeout(1300)
    ck('ranked card: badge and name',await pg.evaluate("!!document.querySelector('.rkcard .rkb3')&&/الباحث/.test($('.rkcard').textContent)"))
    ck('no page errors %s'%errs[:2],not errs)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
