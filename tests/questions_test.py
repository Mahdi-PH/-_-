# Question reports (flag after answering, reasons, one per question, hidden list skipped) and no repeats between matches
import asyncio,os,json
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
VPS=[(851,393),(740,360),(1180,820)]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
vis=lambda pg,s:pg.evaluate("(s=>{const e=document.querySelector(s);return!!e&&!e.hidden&&!!e.offsetParent})(%r)"%s)
async def boot(b,w,h,user):
    ctx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2)
    await ctx.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1")
    pg=await ctx.new_page();pg.errs=[];pg.on('pageerror',lambda e:pg.errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(900);await pg.mouse.click(w/2,h/2);await pg.wait_for_timeout(1300)
    await pg.fill('#auName','مهدي');await pg.fill('#auUser',user);await pg.fill('#auPass','secret12');await pg.click('#auGo');await pg.wait_for_timeout(1800)
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true)")
    await pg.evaluate("startGame()");await pg.wait_for_timeout(1500)
    return ctx,pg
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for i,(w,h) in enumerate(VPS):
      ctx,pg=await boot(b,w,h,'qt'+str(w))
      Q="mk('geo',1,'ما عاصمة دولة الاختبار؟','الجواب',['خطأ1','خطأ2','خطأ3'])"
      await pg.evaluate("G.paused=false;ask(%s,{mode:'claim'}).catch(()=>{});0"%Q);await pg.wait_for_timeout(600)
      ck(f'{w}: no flag before answering',not await vis(pg,'#qFlag'))
      await pg.click('#qopts button >> nth=0');await pg.wait_for_timeout(500)
      ck(f'{w}: flag after answering',await vis(pg,'#qFlag'))
      await pg.screenshot(path=f'{O}qr_flag_{w}.png')
      await pg.click('#qFlag');await pg.wait_for_timeout(300)
      ck(f'{w}: report box open, send disabled until a reason',await vis(pg,'#qrPop') and await pg.evaluate("$('#qrSend').disabled"))
      await pg.click('#qrPop [data-qr=wrong]');await pg.fill('#qrNote','الإجابة الصحيحة غير ذلك')
      fit=await pg.evaluate("(()=>{const p=$('#qrPop').getBoundingClientRect(),s=$('#qmodal .sheet').getBoundingClientRect();return p.top>=s.top-1&&p.bottom<=s.bottom+1&&p.left>=s.left-1&&p.right<=s.right+1})()")
      ck(f'{w}: report box fits inside the question window',fit)
      await pg.screenshot(path=f'{O}qr_box_{w}.png')
      await pg.keyboard.press('Enter');await pg.wait_for_timeout(500)
      ck(f'{w}: Enter sends the report, does not skip to next',not await vis(pg,'#qrPop') and await vis(pg,'#qNext') and await pg.evaluate("$('#qFlag').classList.contains('done')"))
      rep=await pg.evaluate("JSON.parse(localStorage.getItem('kc-db')).reports.slice(-1)[0]")
      ck(f'{w}: report stored with question, answer, reason, note',rep['q']=='ما عاصمة دولة الاختبار؟' and rep['answer']=='الجواب' and rep['reason']=='wrong' and rep['note']=='الإجابة الصحيحة غير ذلك')
      await pg.click('#qFlag');await pg.wait_for_timeout(200);ck(f'{w}: second report of same question refused',not await vis(pg,'#qrPop'))
      if i==0:
        # the hidden list is skipped by pickQ; the next question resets the flag
        await pg.evaluate("G.qnext&&G.qnext()");await pg.wait_for_timeout(200)
        r=await pg.evaluate("""(()=>{const t=BY.geo[1][0][2];QR.hidden=new Set([t]);G.cats=['geo'];let hit=0;for(let k=0;k<300;k++){G.asked=new Set();const q=pickQ(1);if(q.q===t)hit++;}QR.hidden=new Set();return hit})()""")
        ck('hidden question never picked (300 tries)',r==0)
        # 20 simulated matches: no repeat while unseen questions of that category + difficulty remain
        res=await pg.evaluate("""(()=>{localStorage.removeItem(QS.key);QS.key='';G.cats=['geo','hist','sci','rel','lang','sport','art','gen','tech','math'].filter(c=>CATS[c]);
          const bankSize={};Object.keys(BY).forEach(c=>[1,2,3].forEach(d=>bankSize[c+d]=(BY[c][d]||[]).length));
          const shown={};let viol=0,total=0;const real=Math.random;
          for(let m=0;m<20;m++){G.asked=new Set();for(let k=0;k<12;k++){const d=1+(k%3),q=pickQ(d),key=q.cat+q.diff;total++;
            const isBank=(BY[q.cat]&&BY[q.cat][q.diff]||[]).some(r=>r[2]===q.q);if(!isBank)continue;
            shown[key]=shown[key]||new Set();if(shown[key].has(q.q)&&shown[key].size<bankSize[key])viol++;shown[key].add(q.q);}}
          return{viol,total,mem:QS.list.length}})()""")
        print('  20 matches:',res);ck('no repeat while unseen remain (20 matches)',res['viol']==0)
        ck('memory capped at 300',res['mem']<=300)
      print(w,'errs',pg.errs);ck(f'{w}: no page errors',not pg.errs);await ctx.close()
    print('FAILS',FAIL);await b.close()
asyncio.run(main())
