# Admin page (dist/site/admin/index.html) against an in-page stand-in for the server functions (the real ones are checked in
# tests/sql/18_admin.sql and online by tests/online/admin_probe.sh): login, non-admin refused, reports list + detail with evidence,
# overview (range, figures vs the range before), player search and page (signals, matches, ARKAN adjust with reason + confirm),
# warn / mute / ban 7 days / permanent ban / rename (bans and rename need a second tap, every penalty needs a reason), handled reports,
# active penalties with «رفع», the admin log; landscape phones, iPad and a portrait phone; the service worker leaves /admin/ alone
import asyncio,os,json,sys
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/site/admin/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
MOCK=r"""
(()=>{const H=h=>new Date(Date.now()+h*36e5).toISOString();
const P={u1:{uid:'u1',username:'abu_haider',name:'ابو حيدر',tribe:'الحراس',matches:120,wins:61,seen:H(-.2)},u2:{uid:'u2',username:'zainab_q',name:'زينب',tribe:null,matches:40,wins:12,seen:H(-5)},
 u3:{uid:'u3',username:'ali.kk',name:'علي الكعبي',tribe:'نسور الفرات',matches:486,wins:280,seen:H(-1)},me:{uid:'me',username:'mahdi',name:'مهدي',admin:true}};
const R=[{id:1,target:'u1',reporter:'علي',reporter_user:'ali',reason:'abuse',note:'يسب الكل بعد كل خسارة',context:'chat',status:'open',at:H(-.2),
  evidence:[{at:H(-.25),type:'text',text:'انت *** وفريقك ***'},{at:H(-.26),type:'text',text:'*** عليكم'},{at:H(-.3),type:'text',text:'العبوا زين'}]},
 {id:2,target:'u1',reporter:'نور',reporter_user:'noor',reason:'abuse',note:'',context:'chat',status:'open',at:H(-1),evidence:[]},
 {id:3,target:'u2',reporter:'سجاد',reporter_user:'sajjad',reason:'name',note:'',context:'room',status:'open',at:H(-3),evidence:[]},
 {id:4,target:'u3',reporter:'حسن',reporter_user:'hasan',reason:'cheat',note:'يجاوب بسرعة خيالية',context:'game',status:'open',at:H(-5),evidence:[]},
 {id:5,target:'me',reporter:'x',reporter_user:'x',reason:'other',note:'',context:'chat',status:'open',at:H(-9),evidence:[]}];
const PEN=[],LOG=[],ARK={};const QREP=[{q:'ما عاصمة أستراليا؟',cat:'geo',diff:1,answer:'سيدني',opts:['سيدني','كانبرا','ملبورن','بيرث'],players:3,reasons:['wrong'],notes:[{n:'العاصمة كانبرا مو سيدني',at:H(-2)}],hidden:true,asked:412,right:156,last:H(-1)},{q:'من كتب «الأيام»؟',cat:'art',diff:2,answer:'طه حسين',opts:null,players:1,reasons:['typo'],notes:[],hidden:false,asked:null,right:null,last:H(-3)}];QREP.forEach(x=>x.qh='h'+x.q.length);const QFIX=[];const WORDS=[{w:'غبي',mode:'a',admin:false},{w:'كلب',mode:'a',admin:false}],WOFF=[];const TRB=[{id:'t1',code:'AB12CD',name:'الحراس',descr:'وصف عادي',privacy:'open',members:12,leader:'علي',leader_user:'ali.kk',matches:40,wins:22,created:H(-500),bad:false,last_msg:H(-1),reports:2},{id:'t2',code:'ZX99QQ',name:'قبيلة مسيئة',descr:'',privacy:'open',members:3,leader:'ابو حيدر',leader_user:'abu_haider',matches:2,wins:0,created:H(-50),bad:true,last_msg:null,reports:0}];let pid=10,logged=false;
const M=window.__adminMock={calls:[],
 async login(u,pw){if(pw!=='secret12')throw Object.assign(new Error('bad'),{status:400});logged=u;},
 async rpc(fn,a){M.calls.push(fn);if(!logged)throw Object.assign(new Error('nosession'),{code:'nosession'});
  const act=u=>PEN.filter(x=>x.uid===u&&!x.lifted&&(x.kind==='ban'||x.kind==='mute')&&(x.until==null||Date.parse(x.until)>Date.now()));
  const banU=u=>{const b=act(u).filter(x=>x.kind==='ban');return b.length?(b.some(x=>!x.until)?'infinity':b[0].until):null},muteU=u=>{const m=act(u).filter(x=>x.kind==='mute');return m.length?m[0].until:null};
  if(fn==='kc_admin_me')return logged==='player'?{admin:false}:{admin:true,role:'owner',name:'مهدي',username:'mahdi',open_reports:new Set(R.filter(r=>r.status==='open').map(r=>r.target)).size,open_questions:QREP.length,active_penalties:PEN.filter(x=>act(x.uid).includes(x)).length};
  if(fn==='kc_admin_reports'){const f=r=>a.p_status==='done'?r.status!=='open':a.p_status==='all'?true:r.status==='open';const g={};R.filter(f).forEach(r=>{(g[r.target]=g[r.target]||[]).push(r);});
   return Object.entries(g).map(([t,L])=>({target:t,username:P[t].username,name:P[t].name,tribe:P[t].tribe,reports:L.length,reporters:new Set(L.map(r=>r.reporter)).size,reasons:[...new Set(L.map(r=>r.reason))],
    last:L.map(r=>r.at).sort().pop(),resolution:L.map(r=>r.resolution).filter(Boolean).pop()||null,ban:banU(t),mute:muteU(t)})).sort((x,y)=>y.last.localeCompare(x.last));}
  if(fn==='kc_admin_report_detail'){const p=P[a.p_target];return{profile:Object.assign({xp:0,rating:1000,admin:false},p),reports:R.filter(r=>r.target===a.p_target),
   penalties:PEN.filter(x=>x.uid===a.p_target).map(x=>Object.assign({},x,{active:act(x.uid).includes(x)})),ban:banU(a.p_target),mute:muteU(a.p_target)};}
  if(fn==='kc_admin_act'){const t=a.p_target;if(P[t].admin)return{ok:false,error:'admin'};if(a.p_action!=='dismiss'&&!String(a.p_reason||'').trim())return{ok:false,error:'reason'};
   let nn=null;const k={warn:'warn',mute:'mute',ban7:'ban',ban:'ban',rename:'rename'}[a.p_action];
   if(k)PEN.push({id:++pid,uid:t,kind:k,until:a.p_action==='mute'?H(24):a.p_action==='ban7'?H(168):null,reason:a.p_reason,at:H(0),by:'مهدي',lifted:null});
   if(a.p_action==='rename'){nn='لاعب 4821';LOG.push({old:P[t].name});P[t].name=nn;}
   R.filter(r=>r.target===t&&r.status==='open'&&(!a.p_report_ids||a.p_report_ids.includes(r.id))).forEach(r=>{r.status=a.p_action==='dismiss'?'dismissed':'actioned';r.resolution=a.p_action;});
   LOG.unshift({id:LOG.length+1,at:H(0),admin:'مهدي',action:a.p_action,target:P[t].username,reason:a.p_reason,data:a.p_action==='rename'?{old_name:LOG[LOG.length-1].old,new_name:nn}:{}});
   M.last=a;return{ok:true,penalty:pid,name:nn};}
  if(fn==='kc_admin_lift'){const x=PEN.find(y=>y.id===a.p_id);x.lifted=H(0);LOG.unshift({id:LOG.length+1,at:H(0),admin:'مهدي',action:'lift',target:P[x.uid].username,reason:'',data:{}});return{ok:true};}
  if(fn==='kc_admin_penalties')return PEN.filter(x=>act(x.uid).includes(x)).map(x=>Object.assign({username:P[x.uid].username,name:P[x.uid].name},x));
  if(fn==='kc_admin_log')return LOG.filter(x=>x.action);
  if(fn==='kc_admin_questions'){if(a.p_view==='fixes')return QFIX.slice();if(a.p_view==='hard')return[{qh:'hz',q:'كم عدد عظام جسم الإنسان البالغ؟',cat:'sci',asked:240,correct:31,fixed:false}];return QREP.slice();}
  if(fn==='kc_admin_qfix'){M.lastQ=a;const i=QREP.findIndex(x=>x.q===a.p_q);if(a.p_action==='fix'){if(!String(a.p_answer||'').trim())return{ok:false,error:'answer'};QFIX.push({qh:'f'+QFIX.length,q:a.p_q,nq:a.p_new_q===a.p_q?null:a.p_new_q,a:a.p_answer,w:a.p_wrongs,del:false,at:H(0),by:'مهدي'});}
   if(a.p_action==='delete')QFIX.push({qh:'f'+QFIX.length,q:a.p_q,del:true,at:H(0),by:'مهدي'});if(a.p_action==='unfix')QFIX.splice(QFIX.findIndex(x=>x.q===a.p_q),1);if(i>=0&&a.p_action!=='unfix')QREP.splice(i,1);
   LOG.unshift({id:LOG.length+1,at:H(0),admin:'مهدي',action:'q'+a.p_action,target:a.p_q,reason:null,data:{}});return{ok:true};}
  if(fn==='kc_admin_economy'){M.edays=a.p_days;return{days:a.p_days,given:2140,spent:1705,taken:0,avg_balance:14.2,total_balance:9120,xp_given:612000,sources:[{k:'daily',n:1100},{k:'mission_week',n:450},{k:'achievement',n:390},{k:'admin',n:200}],spends:[{k:'fifty',n:750},{k:'time',n:530},{k:'skip',n:425}],top:[{uid:'u3',username:'ali.kk',name:'علي الكعبي',arkan:140}]};}
  if(fn==='kc_admin_words')return{words:WORDS.slice(),off:WOFF.slice()};
  if(fn==='kc_admin_word'){M.lastW=a;if(/\s/.test(a.p_w))return{ok:false,error:'invalid'};if(a.p_action==='add')WORDS.unshift({w:a.p_w,mode:a.p_mode,admin:true});if(a.p_action==='remove'){const i=WORDS.findIndex(x=>x.w===a.p_w);const x=WORDS.splice(i,1)[0];if(!x.admin)WOFF.push(x.w);}if(a.p_action==='restore')WOFF.splice(WOFF.indexOf(a.p_w),1);
   LOG.unshift({id:LOG.length+1,at:H(0),admin:'مهدي',action:'word_'+a.p_action,target:a.p_w,reason:null,data:{}});return{ok:true};}
  if(fn==='kc_admin_word_test'){let t=a.p_text;WORDS.forEach(w=>{t=t.split(w.w).join('*'.repeat(w.w.length));});return{clean:t,name_bad:t!==a.p_text};}
  if(fn==='kc_admin_tribes')return TRB.filter(t=>!a.p_q||t.name.includes(a.p_q)||t.code===a.p_q.toUpperCase());
  if(fn==='kc_admin_tribe'){M.lastT=a;const i=TRB.findIndex(t=>t.id===a.p_id);let nn=null;if(a.p_action==='rename'){nn='قبيلة 5521';TRB[i].name=nn;TRB[i].bad=false;}if(a.p_action==='cleardesc')TRB[i].descr='';if(a.p_action==='dissolve')TRB.splice(i,1);
   LOG.unshift({id:LOG.length+1,at:H(0),admin:'مهدي',action:'tribe_'+a.p_action,target:'قبيلة مسيئة',reason:a.p_reason,data:{}});return{ok:true,name:nn};}
  if(fn==='kc_admin_overview'){M.days=a.p_days;const days=[...Array(a.p_days===30?30:14)].map((_,i,A)=>({day:new Date(Date.now()-(A.length-1-i)*864e5).toISOString().slice(0,10),players:20+Math.round(12*Math.sin(i/2))+i,new:3+(i%4)}));
   return{days:a.p_days,online:7,active_today:41,players:a.p_days*30,players_prev:a.p_days*26,new:a.p_days*4,new_prev:a.p_days*5,matches:a.p_days*120,matches_prev:a.p_days*100,d7:34,open_reports:new Set(R.filter(r=>r.status==='open').map(r=>r.target)).size,
    daily:days,modes:{ai:610,friends:240,ranked:150},avg_secs:400,tutorial:78,hours:[4,2,1,1,0,1,2,5,8,10,12,15,18,16,14,17,22,30,41,52,60,48,30,12],
    missions:{daily:47,weekly:12,hardest:{code:'w_castle',pct:6}},cats:[{cat:'sci',answered:500,correct:240},{cat:'his',answered:400,correct:212},{cat:'geo',answered:300,correct:183}]};}
  if(fn==='kc_admin_players'){const q=a.p_q.toLowerCase();return Object.values(P).filter(p=>p.username.includes(q)||p.name.includes(a.p_q)).map(p=>({uid:p.uid,username:p.username,name:p.name,level:12,seen:p.seen,online:p.uid==='u3',ban:banU(p.uid),admin:!!p.admin}));}
  if(fn==='kc_admin_player'){const p=P[a.p_uid];return{profile:Object.assign({level:23,rating:1342,tier:2,ranked:40,arkan:ARK[a.p_uid]||37,badges:3,online:p.uid==='u3',joined:H(-2000),admin:!!p.admin},p),
    reports_against:R.filter(r=>r.target===a.p_uid).length,reports_open:R.filter(r=>r.target===a.p_uid&&r.status==='open').length,reports_by:1,
    signals:{reports_30d:R.filter(r=>r.target===a.p_uid).length,matches_24h:44,rating_24h:210,ai_today:15,fast_matches_7d:3},
    matches_list:[{mode:'ranked',won:true,correct:18,secs:250,at:H(-1)},{mode:'ranked',won:true,correct:19,secs:232,at:H(-2)},{mode:'ai',won:false,correct:9,secs:425,at:H(-5)}],
    arkan_tx:[{delta:3,reason:'daily',balance:37,at:H(-20)},{delta:-2,reason:'tool',balance:34,at:H(-30)}],penalties:PEN.filter(x=>x.uid===a.p_uid).map(x=>Object.assign({},x,{active:act(x.uid).includes(x)})),ban:banU(a.p_uid),mute:muteU(a.p_uid)};}
  if(fn==='kc_admin_arkan'){if(!a.p_reason.trim())return{ok:false,error:'reason'};const b=(ARK[a.p_target]||37)+a.p_delta;if(b<0)return{ok:false,error:'negative',balance:ARK[a.p_target]||37};ARK[a.p_target]=b;M.lastArk=a;
    LOG.unshift({id:LOG.length+1,at:H(0),admin:'مهدي',action:'arkan',target:P[a.p_target].username,reason:a.p_reason,data:{delta:a.p_delta}});return{ok:true,balance:b};}
  throw new Error('unknown '+fn);}};})();
"""
async def run(b,w,h,full):
  ctx=await b.new_context(viewport={'width':w,'height':h},has_touch=True)
  pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
  await pg.add_init_script(MOCK);await pg.goto(URL);await pg.wait_for_timeout(400)
  ck('%d: login form first'%w,await pg.is_visible('#lf'))
  await pg.screenshot(path=O+'ad_%d_login.png'%w)
  if full:
    await pg.fill('#lu','player');await pg.fill('#lp','wrong');await pg.click('#lgo');await pg.wait_for_timeout(300)
    ck('wrong password → clear message',await pg.evaluate("$('#le').textContent.includes('غير صحيحة')"))
    await pg.fill('#lp','secret12');await pg.click('#lgo');await pg.wait_for_timeout(400)
    ck('a player account → «غير مسموح», nothing loaded',await pg.evaluate("$('#gate').textContent.includes('غير مسموح')&&!__adminMock.calls.includes('kc_admin_reports')"))
    await pg.screenshot(path=O+'ad_%d_noadmin.png'%w)
    await pg.click('#out');await pg.wait_for_timeout(200)
  await pg.fill('#lu','mahdi');await pg.fill('#lp','secret12');await pg.click('#lgo');await pg.wait_for_timeout(600)
  ck('%d: admin → overview first: 5 figures, daily chart, modes, hours, missions, categories'%w,await pg.evaluate("!$('#app').hidden&&document.querySelectorAll('.kpi').length===5&&document.querySelectorAll('svg.ch').length===2&&!!$('svg.dn')&&$('#main').textContent.includes('القلعة الخضراء مرتين')&&$('#main').textContent.includes('علوم')"))
  await pg.screenshot(path=O+'ad_%d_overview.png'%w)
  if full:
    await pg.click('[data-range="30"]');await pg.wait_for_timeout(500)
    ck('range 30 days → 30 daily points and labels',await pg.evaluate("__adminMock.days===30&&$('.chip.on').textContent==='٣٠ يومًا'&&$('.kpi small').textContent.includes('٣٠ يومًا')"))
    ck('figures compare with the range before (+15%)',await pg.evaluate("$('.kpi em').textContent==='+15%'"))
  await pg.click('nav [data-go=rp]');await pg.wait_for_timeout(600)
  ck('%d: reports page with 4 players'%w,await pg.evaluate("document.querySelectorAll('tbody tr[data-t]').length===4"))
  if w>700:
    ck('%d: first player opened: 2 reports, evidence, reason prefilled'%w,await pg.evaluate("$('#det').textContent.includes('ابو حيدر')&&document.querySelectorAll('#det .rep').length===2&&document.querySelectorAll('#det .msg.hit').length===2&&$('#rsn').value==='شتم أو إساءة في دردشة القبيلة'"))
  else:
    await pg.click('tr[data-t="u1"]');await pg.wait_for_timeout(500)
  await pg.screenshot(path=O+'ad_%d_reports.png'%w,full_page=False)
  if not full:
    await pg.evaluate("$('#det').scrollIntoView()");await pg.wait_for_timeout(200);await pg.screenshot(path=O+'ad_%d_detail.png'%w)
    await pg.click('#det [data-player]');await pg.wait_for_timeout(700)
    for tab in ['qs','ec','wd','tr']:
      await pg.click('nav [data-go=%s]'%tab);await pg.wait_for_timeout(500);await pg.screenshot(path=O+'ad_%d_%s.png'%(w,tab))
    ck('%d: questions, economy, words, tribes pages open'%w,await pg.evaluate("!!$('#main h1')"))
    await pg.click('nav [data-go=rp]');await pg.wait_for_timeout(500);await pg.click('tr[data-t="u1"]');await pg.wait_for_timeout(400);await pg.click('#det [data-player]');await pg.wait_for_timeout(600)
    ck('%d: player page opens from the report, full width'%w,await pg.evaluate("$('#pld').textContent.includes('ابو حيدر')&&$('#plr').offsetParent===null"));await pg.screenshot(path=O+'ad_%d_player.png'%w)
    ck('%d: no page errors %s'%(w,errs[:2]),not errs);await ctx.close();return
  # empty reason → refused before calling the server
  await pg.fill('#rsn','');n0=await pg.evaluate("__adminMock.calls.length");await pg.click('#det [data-act=warn]');await pg.wait_for_timeout(300)
  ck('no reason → «اكتب السبب أولًا», nothing sent',await pg.evaluate("$('#toast').textContent==='اكتب السبب أولًا'")and await pg.evaluate("__adminMock.calls.length")==n0)
  # permanent ban needs a second tap
  await pg.fill('#rsn','شتم متكرر');await pg.click('#det [data-act=ban]');await pg.wait_for_timeout(200)
  ck('ban: first tap only arms the button',await pg.evaluate("$('#det [data-act=ban]').textContent.startsWith('تأكيد')&&!__adminMock.last"))
  await pg.screenshot(path=O+'ad_%d_confirm.png'%w)
  await pg.click('#det [data-act=ban]');await pg.wait_for_timeout(700)
  ck('ban: second tap → done, both open reports closed',await pg.evaluate("__adminMock.last.p_action==='ban'&&__adminMock.last.p_report_ids.join()==='1,2'&&$('#toast').textContent==='تم: حظر دائم'"))
  ck('the player leaves the open list',await pg.evaluate("!document.querySelector('tr[data-t=u1]')&&document.querySelectorAll('tbody tr[data-t]').length===3"))
  # rename the second one
  await pg.click('tr[data-t="u2"]');await pg.wait_for_timeout(400)
  ck('name report: reason prefilled',await pg.evaluate("$('#rsn').value==='اسم غير لائق في غرفة'"))
  await pg.click('#det [data-act=rename]');await pg.click('#det [data-act=rename]');await pg.wait_for_timeout(600)
  ck('rename → toast with the new name',await pg.evaluate("$('#toast').textContent.includes('لاعب 4821')"))
  # mute the third (one tap), then warn
  await pg.click('tr[data-t="u3"]');await pg.wait_for_timeout(400);await pg.fill('#rsn','غش');await pg.click('#det [data-act=mute]');await pg.wait_for_timeout(600)
  ck('mute: one tap',await pg.evaluate("__adminMock.last.p_action==='mute'"))
  # the admin's own account: no actions
  await pg.click('tr[data-t="me"]');await pg.wait_for_timeout(400)
  ck('admin account: no penalty buttons',await pg.evaluate("!document.querySelector('#det [data-act]')&&$('#det').textContent.includes('حساب إدارة')"))
  await pg.click('[data-st=done]');await pg.wait_for_timeout(500)
  ck('handled reports with what was done',await pg.evaluate("document.querySelectorAll('tbody tr[data-t]').length===3&&document.body.textContent.includes('حظر دائم')&&document.body.textContent.includes('تغيير الاسم')"))
  await pg.screenshot(path=O+'ad_%d_done.png'%w)
  # active penalties: ban + mute, lift the mute with a confirm tap
  await pg.click('nav [data-go=pn]');await pg.wait_for_timeout(500)
  ck('active penalties: ban + mute',await pg.evaluate("document.querySelectorAll('#main tbody tr').length===2"))
  ck('nav badge counts the active penalties',await pg.evaluate("$('nav [data-go=pn] .n').textContent==='2'"))
  await pg.screenshot(path=O+'ad_%d_penalties.png'%w)
  await pg.click('#main tbody tr:nth-child(1) [data-lift]');await pg.wait_for_timeout(150)
  ck('lift: first tap only arms',await pg.evaluate("document.querySelectorAll('#main tbody tr').length===2&&$('#main [data-lift].arm')!==null"))
  await pg.click('#main [data-lift].arm');await pg.wait_for_timeout(600)
  ck('lift: second tap → one left',await pg.evaluate("document.querySelectorAll('#main tbody tr').length===1"))
  # player page: search, open, signals, matches, ARKAN adjust, a warning that closes no report
  await pg.click('nav [data-go=pl]');await pg.wait_for_timeout(400)
  await pg.fill('#pq','ali');await pg.wait_for_timeout(700)
  ck('search «ali» → one player',await pg.evaluate("document.querySelectorAll('#plr tr[data-player]').length===1"))
  await pg.click('#plr tr[data-player]');await pg.wait_for_timeout(600)
  ck('player page: profile, signals, last matches, ARKAN history',await pg.evaluate("$('#pld').textContent.includes('علي الكعبي')&&$('#pld').textContent.includes('1,342 (مثقّف)')&&document.querySelectorAll('#pld .tag.t-y').length>=4&&$('#pld').textContent.includes('الهدية اليومية')&&$('#pld').textContent.includes('4:10')"))
  await pg.screenshot(path=O+'ad_%d_player.png'%w)
  await pg.fill('#akd','10');await pg.click('[data-arkan]');await pg.wait_for_timeout(200)
  ck('ARKAN: no reason → refused before sending',await pg.evaluate("$('#toast').textContent==='اكتب السبب أولًا'&&!__adminMock.lastArk"))
  await pg.fill('#rsn','تعويض عن خلل');await pg.fill('#akd','10');await pg.click('[data-arkan]');await pg.wait_for_timeout(200)
  ck('ARKAN: first tap only arms',await pg.evaluate("$('[data-arkan]').textContent==='تأكيد: +10 أركان'&&!__adminMock.lastArk"))
  await pg.click('[data-arkan]');await pg.wait_for_timeout(700)
  ck('ARKAN: second tap → +10, balance shown on the page',await pg.evaluate("__adminMock.lastArk.p_delta===10&&$('#pld').textContent.includes('47')"))
  await pg.fill('#rsn','خطأ');await pg.fill('#akd','-500');await pg.click('[data-arkan]');await pg.wait_for_timeout(200)
  ck('ARKAN: outside −100…+100 refused',await pg.evaluate("$('#toast').textContent.includes('بين')"))
  await pg.fill('#rsn','تنبيه من الإدارة');await pg.click('#det [data-act=warn]');await pg.wait_for_timeout(600)
  ck('warning from the player page closes no report',await pg.evaluate("__adminMock.last.p_action==='warn'&&Array.isArray(__adminMock.last.p_report_ids)&&__adminMock.last.p_report_ids.length===0"))
  # from a report straight to the player page
  await pg.click('nav [data-go=rp]');await pg.wait_for_timeout(400);await pg.click('[data-st=all]');await pg.wait_for_timeout(400);await pg.click('tr[data-t="u2"]');await pg.wait_for_timeout(400)
  await pg.click('#det [data-player]');await pg.wait_for_timeout(600)
  ck('report → «صفحة اللاعب» opens that player',await pg.evaluate("location.hash==='#pl'&&$('#pld').textContent.includes('لاعب 4821')"))
  # questions: the report with its options; make «كانبرا» the right answer; save; it leaves the list; the fix shows; then delete the other one
  await pg.click('nav [data-go=qs]');await pg.wait_for_timeout(600)
  ck('questions: 2 reported, the first open with its options and stats',await pg.evaluate("document.querySelectorAll('#main tr[data-q]').length===2&&document.querySelectorAll('#det .opts div').length===4&&$('#det').textContent.includes('أُجيب 412 مرة · الصح 38%')&&$('#det').textContent.includes('موقوف')"))
  await pg.screenshot(path=O+'ad_%d_questions.png'%w)
  await pg.click('#det [data-mkright="كانبرا"]');await pg.wait_for_timeout(200)
  ck('«اجعلها الصحيحة» swaps the right and wrong answer',await pg.evaluate("$('#fa').value==='كانبرا'&&[...document.querySelectorAll('#det .fw')].map(i=>i.value).sort().join()===['بيرث','سيدني','ملبورن'].sort().join()&&$('#det details.fix').open"))
  await pg.screenshot(path=O+'ad_%d_qfix.png'%w)
  await pg.click('#det [data-qa=fix]');await pg.wait_for_timeout(700)
  ck('fix saved: answer كانبرا with the three wrong ones',await pg.evaluate("__adminMock.lastQ.p_action==='fix'&&__adminMock.lastQ.p_answer==='كانبرا'&&__adminMock.lastQ.p_wrongs.length===3&&document.querySelectorAll('#main tr[data-q]').length===1"))
  await pg.click('#det [data-qa=delete]');await pg.wait_for_timeout(150)
  ck('delete needs a second tap',await pg.evaluate("__adminMock.lastQ.p_action==='fix'"))
  await pg.click('#det [data-qa=delete]');await pg.wait_for_timeout(600)
  ck('deleted → nothing left to review',await pg.evaluate("__adminMock.lastQ.p_action==='delete'&&!document.querySelector('#main tr[data-q]')"))
  await pg.click('[data-qv=fixes]');await pg.wait_for_timeout(500)
  ck('fixes list: the fix and the deletion',await pg.evaluate("$('#main').textContent.includes('كانبرا')&&$('#main').textContent.includes('محذوف')"))
  await pg.click('[data-qv=hard]');await pg.wait_for_timeout(500)
  ck('hardest questions with their right-answer share',await pg.evaluate("$('#main').textContent.includes('13%')"))
  # economy
  await pg.click('nav [data-go=ec]');await pg.wait_for_timeout(500)
  ck('economy: figures, where ARKAN come from and go, top balances',await pg.evaluate("document.querySelectorAll('.kpi').length===5&&$('#main').textContent.includes('الهدية اليومية')&&$('#main').textContent.includes('حذف إجابتين')&&!!$('#main tr[data-player]')"))
  await pg.screenshot(path=O+'ad_%d_economy.png'%w)
  await pg.click('[data-erange="30"]');await pg.wait_for_timeout(400)
  ck('economy range 30 days',await pg.evaluate("__adminMock.edays===30"))
  # words: add, test, switch a built-in one off, bring it back
  await pg.click('nav [data-go=wd]');await pg.wait_for_timeout(500)
  await pg.fill('#wn','خرنگعيم');await pg.select_option('#wm','x');await pg.click('#wadd');await pg.wait_for_timeout(500)
  ck('word added with its mode',await pg.evaluate("__adminMock.lastW.p_action==='add'&&__adminMock.lastW.p_mode==='x'&&$('#main').textContent.includes('كلمات أضفتها (1)')"))
  await pg.fill('#wt','انت خرنگعيم');await pg.wait_for_timeout(700)
  ck('test sentence shows the stars',await pg.evaluate("$('#wtr').textContent.startsWith('انت *******')"))
  await pg.click('[data-wdel="غبي"]');await pg.wait_for_timeout(500)
  ck('built-in word switched off, listed with «إرجاع»',await pg.evaluate("!!$('[data-wres=\"غبي\"]')"))
  await pg.screenshot(path=O+'ad_%d_words.png'%w)
  await pg.click('[data-wres="غبي"]');await pg.wait_for_timeout(500)
  ck('restore',await pg.evaluate("__adminMock.lastW.p_action==='restore'"))
  # tribes: the offending one first is flagged; rename needs a reason and a second tap; dissolve
  await pg.click('nav [data-go=tr]');await pg.wait_for_timeout(500)
  await pg.click('tr[data-tr=t2]');await pg.wait_for_timeout(300)
  ck('tribe flagged «مخالفة»',await pg.evaluate("$('tr[data-tr=t2]').textContent.includes('مخالفة')&&$('#det').textContent.includes('قبيلة مسيئة')"))
  await pg.click('#det [data-ta=rename]');await pg.wait_for_timeout(200)
  ck('tribe action needs a reason',await pg.evaluate("$('#toast').textContent==='اكتب السبب أولًا'&&!__adminMock.lastT"))
  await pg.fill('#trsn','اسم مسيء');await pg.click('#det [data-ta=rename]');await pg.click('#det [data-ta=rename]');await pg.wait_for_timeout(600)
  ck('tribe renamed',await pg.evaluate("__adminMock.lastT.p_action==='rename'&&$('#main').textContent.includes('قبيلة 5521')"))
  await pg.screenshot(path=O+'ad_%d_tribes.png'%w)
  await pg.click('tr[data-tr=t2]');await pg.wait_for_timeout(300);await pg.fill('#trsn','قبيلة مسيئة');await pg.click('#det [data-ta=dissolve]');await pg.click('#det [data-ta=dissolve]');await pg.wait_for_timeout(600)
  ck('tribe dissolved',await pg.evaluate("__adminMock.lastT.p_action==='dissolve'&&!$('tr[data-tr=t2]')"))
  await pg.click('nav [data-go=lg]');await pg.wait_for_timeout(500)
  ck('log names the new actions, no @ before questions or tribes',await pg.evaluate("$('#main').textContent.includes('حل قبيلة')&&$('#main').textContent.includes('تصحيح سؤال')&&$('#main').textContent.includes('إضافة كلمة')&&!$('#main').textContent.includes('@ما عاصمة')"))
  await pg.screenshot(path=O+'ad_%d_log.png'%w)
  ck('log: newest first, with the rename names',await pg.evaluate("[...document.querySelectorAll('#main tbody tr')].map(r=>r.children[2].textContent).slice(-6).join(',')==='تحذير,تعديل الأركان,رفع عقوبة,كتم ٢٤ س,تغيير الاسم,حظر دائم'&&$('#main').textContent.includes('«زينب» ← «لاعب 4821»')"))
  await pg.screenshot(path=O+'ad_%d_log.png'%w)
  await pg.click('#out');await pg.wait_for_timeout(200)
  ck('log out → back to the login form',await pg.is_visible('#lf'))
  ck('%d: no page errors %s'%(w,errs[:2]),not errs)
  await ctx.close()
async def main():
  sw=open('dist/site/sw.js').read()
  ck("service worker never touches /admin/","u.pathname.startsWith(SCOPE+'admin/'))return" in sw)
  ck('admin page has the real project address and noindex',all(x in open('dist/site/admin/index.html').read() for x in ['supabase.co','noindex']) and '__SUPA' not in open('dist/site/admin/index.html').read())
  async with async_playwright() as p:
    b=await p.chromium.launch()
    for w,h,full in [(851,393,True),(740,360,False),(1180,820,False),(390,844,False)]:await run(b,w,h,full)
    await b.close()
  print('FAILED:',FAIL) if FAIL else print('ALL PASS');sys.exit(1 if FAIL else 0)
asyncio.run(main())
