# English question bank (Dec 2026): with the game in English every question and answer is English (translated bank +
# English generators), the «Arabic language» category becomes «English language», categories with no English questions
# yet are skipped; in Arabic nothing changes. The translated rows keep their category, difficulty and four distinct options.
# Batch 3 (sports, arts, technology) completes the translation; batch 4 adds questions written for English players only.
import asyncio,os,sys,re
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
AR=re.compile('[؀-ۿ]')
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await b.new_page(viewport={'width':851,'height':393});errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid='eb'")
    await pg.goto(URL);await pg.wait_for_timeout(1500)
    n=await pg.evaluate("[Object.keys(QEN).length,BANK_EN.length,BANK_EN.every(r=>new Set(r.slice(3).map(x=>x.toLowerCase())).size===4&&r.length===7)]")
    ck('English rows load, each with four distinct options (%d)'%n[1],n[1]>=1300 and n[2])
    uq=await pg.evaluate("new Set(BANK_EN.map(r=>r[2].toLowerCase())).size===BANK_EN.length");ck('no English question text repeats',uq)
    same=await pg.evaluate("BANK_EN.filter(r=>!QEN.__extra__.includes(r)).every(r=>BANK.some(x=>QEN[x[2]]&&QEN[x[2]][0]===r[2]&&x[0]===r[0]&&x[1]===r[1]))")
    ck('each translation keeps its category and difficulty',same)
    # English: sample many questions from every category the player can pick
    res=await pg.evaluate("""(()=>{ST.lang='en';applyAll();G.cats=Object.keys(CATS);G.asked=new Set();const out=[];
      for(let i=0;i<400;i++){const q=pickQ(1+i%3);out.push([q.cat,q.q,q.opts,q.ans]);}return out;})()""")
    ar=[r for r in res if AR.search(r[1]) or any(AR.search(o) for o in r[2])]
    ck('in English every question and answer is English (%d Arabic of %d) %s'%(len(ar),len(res),ar[:1]),not ar)
    cats=sorted(set(r[0] for r in res));ck('English picks come from categories with English questions %s'%cats,set(cats)==set(['geo','sci','gen','his','rel','spo','art','tec','math','lang']))
    ck('answers are among the options',all(0<=r[3]<len(r[2]) for r in res))
    lang=[r[1] for r in res if r[0]=='lang'];ck('«English language» questions are about English %s'%lang[:2],lang and not any(AR.search(q) for q in lang))
    ck('category name in English: English language',await pg.evaluate("catName('lang')")=='English language')
    only=await pg.evaluate("(()=>{G.cats=['spo','tec'];G.asked=new Set();const o=[];for(let i=0;i<30;i++){const q=pickQ(1+i%3);o.push([q.cat,q.q]);}return o})()")
    ck('sports and technology are asked in English %s'%only[:1],{r[0] for r in only}=={'spo','tec'} and not any(AR.search(r[1]) for r in only))
    ex=await pg.evaluate("[QEN.__extra__.length,[...new Set(QEN.__extra__.map(r=>r[0]))].sort(),QEN.__extra__.every(r=>[1,2,3].includes(r[1])&&r.length===7&&new Set(r.slice(3).map(x=>x.toLowerCase())).size===4)]")
    ck('English-only extra questions load %s'%ex[:2],ex[0]>=100 and 'lang' in ex[1] and ex[2])
    seen=await pg.evaluate("(()=>{const ex=new Set(QEN.__extra__.map(r=>r[2]));G.cats=['lang'];G.asked=new Set();let n=0;for(let i=0;i<150;i++){const q=pickQ(1+i%3);if(ex.has(q.q))n++;}return n})()")
    ck('extra English-language questions are actually asked (%d of 150)'%seen,seen>10)
    # Arabic: unchanged
    res2=await pg.evaluate("""(()=>{ST.lang='ar';applyAll();G.cats=Object.keys(CATS);G.asked=new Set();const out=[];
      for(let i=0;i<200;i++){const q=pickQ(1+i%3);out.push([q.cat,q.q]);}return out;})()""")
    ck('in Arabic questions stay Arabic',sum(1 for r in res2 if AR.search(r[1]) or r[0]=='math')==len(res2))
    ck('Arabic category name unchanged',await pg.evaluate("catName('lang')")=='لغة عربية')
    full=await pg.evaluate("[BANK.length,Object.values(BY).reduce((s,o)=>s+o[1].length+o[2].length+o[3].length,0)]")
    ck('Arabic: the whole bank (hand-written + expanded) can be asked %s'%full,full[0]==full[1] and full[0]>1500)
    ck('no page errors %s'%errs[:2],not errs)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
