# Question fixes from the admin page, in the game (local store): a fixed question is asked with the new right answer (and new text /
# wrong answers when given), a deleted one is never asked, the list is kept for offline play; a question report carries its four options
import asyncio,os,json,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':851,'height':393});pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;window.__kcUid='qf1'")
    await pg.goto(URL);await pg.wait_for_timeout(1500)
    # a category the generators never use, so every question comes from the bank
    cat=await pg.evaluate("Object.keys(CATS).find(c=>!GEN[c]&&BY[c]&&BY[c][1].length>3)")
    rows=await pg.evaluate("BY[%s][1].concat(BY[%s][2],BY[%s][3]).map(r=>r[2])"%(json.dumps(cat),json.dumps(cat),json.dumps(cat)))
    keep=rows[0]
    # fix the first one (new text, right answer and wrong answers); delete all the others
    fx=[{'q':keep,'nq':'سؤال مصحَّح؟','a':'الجواب الصحيح','w':['خطأ ١','خطأ ٢','خطأ ٣'],'del':False}]+[{'q':r,'del':True} for r in rows[1:]]
    await pg.evaluate("(()=>{const d=JSON.parse(localStorage.getItem('kc-db')||'{}');d.qfix=%s;localStorage.setItem('kc-db',JSON.stringify(d));})()"%json.dumps(fx,ensure_ascii=False))
    await pg.evaluate("qrLoadHidden()");await pg.wait_for_timeout(600)
    ck('fixes loaded, deleted ones hidden',await pg.evaluate("QF.map.size===%d&&QR.hidden.has(%s)"%(len(set(f["q"] for f in fx)),json.dumps(rows[1]))))
    got=await pg.evaluate("(()=>{G={cats:[%s],asked:new Set()};const out=[];for(let i=0;i<6;i++){const q=pickQ(2);out.push([q.q,q.opts[q.ans],q.opts.length,q.cat]);G.asked=new Set();}G=null;return out})()"%json.dumps(cat))
    ck('only the fixed question is asked, with its new text and right answer %s'%got[:1],all(g[0]=='سؤال مصحَّح؟' and g[1]=='الجواب الصحيح' and g[2]==4 for g in got if g[3]==cat) and any(g[3]==cat for g in got))
    # a fix with only a new right answer keeps the other options (the old right one becomes wrong)
    r=await pg.evaluate("(()=>{const q={q:'س',opts:['سيدني','كانبرا','ملبورن','بيرث'],ans:0,cat:'geo',diff:1};const n=qfApply(q,{q:'س',a:'كانبرا'});return[n.opts[n.ans],n.opts.slice().sort().join(),n.q]})()")
    ck('answer only: كانبرا right, same four options, same text',r[0]=='كانبرا' and r[1]==','.join(sorted(['سيدني','كانبرا','ملبورن','بيرث'])) and r[2]=='س')
    ck('kept on the device for offline play',await pg.evaluate("JSON.parse(localStorage.getItem('kc-qfix')).length===%d"%len(fx)))
    # a question report sends the four options
    sent=await pg.evaluate("(async()=>{let got=null;const f=LocalBackend.reportQuestion;LocalBackend.reportQuestion=async r=>{got=r;return{ok:true}};const n=NB.reportQuestion;NB.reportQuestion=LocalBackend.reportQuestion;"
      "if(typeof qrOpen==='function')try{qrOpen()}catch(e){}QR.cur={q:'س؟',opts:['أ','ب','ج','د'],ans:1,cat:'geo',diff:1};QR.reason='wrong';if(!$('#qrNote')){const t=document.createElement('textarea');t.id='qrNote';document.body.appendChild(t);}if(!$('#qrSend')){const t=document.createElement('button');t.id='qrSend';document.body.appendChild(t);}"
      "await qrSend();LocalBackend.reportQuestion=f;NB.reportQuestion=n;return got})()")
    ck('a question report carries its options',bool(sent) and sent.get('opts')==['أ','ب','ج','د'] and sent.get('answer')=='ب')
    ck('no page errors %s'%errs[:2],not errs)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
