// ---- ARKAN (أركان): premium currency, paid assistance uses, 7-day login rewards ----
// The server is the only authority for balances: every change goes through kc_use_tool / kc_claim_daily
// with an idempotency key, so retries after a network failure can never charge or reward twice.
const ARKAN_IMG='__ARKAN_DATA_URI__';
Object.assign(I18N.ar,{ak_name:'أركان',ak_free:'مجاني',ak_confirm:'اضغط مجددًا للتأكيد',ak_paid:'تم الخصم: {0} أركان',ak_freeUsed:'استخدمت المحاولة المجانية',ak_insufficient:'رصيدك من الأركان غير كافٍ (تحتاج {0})',ak_net:'تعذّر الاتصال — لم يُخصم شيء، حاول مجددًا',ak_off:'الأركان تحتاج اتصالًا بالخادم',ak_repriced:'السعر الحالي {0} أركان — اضغط مرة أخرى للتأكيد',ak_rate:'محاولات كثيرة، حاول لاحقًا',
 dr_title:'المكافآت اليومية',dr_day:'اليوم {0}',dr_claim:'استلم المكافأة',dr_claimed:'تم الاستلام',dr_next:'المكافأة التالية بعد {0}',dr_got:'+{0} أركان!',dr_already:'استلمت مكافأة اليوم بالفعل',dr_note:'استلم 7 أيام متتالية. إذا فاتك يوم تبدأ من اليوم الأول.',dr_broke:'انقطعت السلسلة، بدأتَ من جديد.',dr_warn:'استلم الآن، تنقطع السلسلة بعد {0}',dr_bal:'رصيدك',dr_week:'المجموع الأسبوعي: 9 أركان',ak_bal:'رصيد الأركان'});
Object.assign(I18N.en,{ak_name:'ARKAN',ak_free:'Free',ak_confirm:'Tap again to confirm',ak_paid:'Charged {0} ARKAN',ak_freeUsed:'Free use spent',ak_insufficient:'Not enough ARKAN (need {0})',ak_net:'Connection failed — nothing was charged, try again',ak_off:'ARKAN needs a server connection',ak_repriced:'Current price is {0} ARKAN — tap again to confirm',ak_rate:'Too many attempts, try later',
 dr_title:'Daily rewards',dr_day:'Day {0}',dr_claim:'Claim reward',dr_claimed:'Claimed',dr_next:'Next reward in {0}',dr_got:'+{0} ARKAN!',dr_already:"You already claimed today's reward",dr_note:'Claim 7 days in a row. Miss a day and you restart from day 1.',dr_broke:'Streak broken. Starting again.',dr_warn:'Claim now: your streak breaks in {0}',dr_bal:'Balance',dr_week:'Weekly total: 9 ARKAN',ak_bal:'ARKAN balance'});
const AK={w:null,busy:false,arm:null,pend:{},off:0,iv:null,m:null};
// per-match paid-use counters (the server keeps the authoritative copy, keyed by this match id)
function akNewMatch(){AK.m={id:akRef(),uses:{fifty:0,time:0,skip:0}};AK.pend={};AK.arm=null;}
const akCoin=(s=16)=>'<img class="akc" src="'+ARKAN_IMG+'" width="'+s+'" height="'+s+'" alt="">';
const akRef=()=>(window.crypto&&crypto.randomUUID)?crypto.randomUUID():'10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(c^Math.random()*16>>c/4).toString(16));
async function akBackend(){await trInit();if(TR.off){const e=BErr('off');e.detail=TR.err;throw e;}return NB;}
// retry the same request (same idempotency key) a few times: a lost response can never double-charge
async function akCall(fn){let err;for(let i=0;i<3;i++){try{return await fn();}catch(e){err=e;if(e&&e.code&&!/error|off/.test(e.code))throw e;await sleep(600*(i+1));}}throw err;}
async function akRefresh(){if(!Profile.exists())return null;try{const b=await akBackend();const w=await akCall(()=>b.wallet());AK.w=w;AK.off=Date.parse(w.now)-Date.now();akPaint();return w;}catch(e){AK.w=null;akPaint();return null;}}
// ---- in-question tools ----
function akToolTag(k){const w=AK.w;if(!w||!AK.m)return null;const p=ARKP.price(AK.m.uses[k]),armed=AK.arm&&AK.arm.k===k&&AK.arm.until>Date.now();
 const tag=akCoin(14)+'<b>'+p+'</b>';
 return{armed,html:'<span class="aktag'+(armed?' on':'')+'">'+(armed?esc(t('ak_confirm'))+' · ':'')+tag+'</span>'};}
function akQPaint(){const P=$('#pows');if(!P)return;let c=$('#akQBal');if(!AK.w){if(c)c.hidden=true;return;}
 if(!c){c=document.createElement('span');c.id='akQBal';c.className='akqbal';c.setAttribute('aria-label',t('ak_bal'));P.insertBefore(c,P.firstChild);}c.hidden=false;c.innerHTML=akCoin(16)+'<b>'+AK.w.balance+'</b>';}
async function akBuy(k,ctl){const w=AK.w;if(!w){toast(t('ak_off'),2000);return false;}if(AK.busy)return false;
 if(!AK.m)akNewMatch();const price=ARKP.price(AK.m.uses[k]),mid=AK.m.id;
 // step 1: show the price and ask for a second tap (auto-cancels after 3.5 s)
 if(!(AK.arm&&AK.arm.k===k&&AK.arm.until>Date.now())){AK.arm={k,until:Date.now()+3500};setTimeout(()=>{if(AK.arm&&AK.arm.k===k&&AK.arm.until<=Date.now()){AK.arm=null;G.q&&G.q.refresh&&G.q.refresh();}},3600);SND.play('select');return false;}
 AK.arm=null;if(w.balance<price){toast(t('ak_insufficient',price),2200);SND.play('wrong');return false;}
 AK.busy=true;ctl.hold(true);const ref=AK.pend[k]||(AK.pend[k]=akRef());
 try{const b=await akBackend();const r=await akCall(()=>b.useTool(k,ref,mid,price));delete AK.pend[k];
  if(r&&r.ok){w.balance=r.balance;if(AK.m&&AK.m.id===mid)AK.m.uses[k]=r.uses;toast(t('ak_paid',r.cost),1400);akPaint();return true;}
  if(r&&(r.error==='insufficient'||r.error==='price')){w.balance=r.balance;if(AK.m&&AK.m.id===mid&&r.uses!=null)AK.m.uses[k]=r.uses;toast(r.error==='price'?t('ak_repriced',r.price):t('ak_insufficient',r.price),2200);akPaint();return false;}
  if(r&&r.error==='rate'){toast(t('ak_rate'),2600);return false;}
  toast(t('ak_net'),2200);return false;
 }catch(e){toast(t('ak_net'),2400);return false;}   // AK.pend[k] is kept: the next attempt reuses the same key
 finally{AK.busy=false;ctl.hold(false);}}
// ---- menu balance pill ----
function akDom(){if($('#mArk'))return;const b=document.createElement('button');b.id='mArk';b.type='button';b.className='akpill';b.setAttribute('aria-label',t('dr_title'));
 b.innerHTML=akCoin(26)+'<b id="mArkBal">—</b><i class="akdot" hidden></i>';const lb=$('#mLb');(lb||$('#mSound')).insertAdjacentElement(lb?'afterend':'beforebegin',b);
 const d=document.createElement('div');d.innerHTML='<div id="akModal" class="modal" hidden><div class="sheet wide tsheet aksheet"><div class="shead"><h2 id="akTitle"></h2><button class="ibtn" id="akX" type="button" aria-label="close">✕</button></div><div id="akBody" class="tbody"></div></div></div>';$('#qmodal').parentNode.appendChild(d.firstChild);}
function akPaint(){const e=$('#mArkBal');if(!e)return;const w=AK.w;$('#mArk').hidden=!Profile.exists();e.textContent=w?w.balance:'—';$('#mArk .akdot').hidden=!(w&&w.daily&&w.daily.can);
 if(!$('#akModal').hidden)akRender();if(G&&G.q&&G.q.refresh&&!$('#qmodal').hidden)G.q.refresh();}
// ---- daily rewards ----
const akMs=()=>AK.w?Date.parse(AK.w.daily.reset_at)-(Date.now()+AK.off):0;
// a running streak (days 1-6) that is not claimed yet with under 3 hours left today
const akRisk=d=>d&&d.can&&d.day>=1&&d.day<=6&&akMs()>0&&akMs()<3*36e5;
// the 'streak broken' line shows for one break only: remembered by the date of the last claim
function akBroke(d){if(!d||!d.broken)return false;const k=String(d.last);if(AK.brk===k)return true;let seen='';try{seen=localStorage.getItem('kc-dr-brk')||'';}catch(e){}if(seen===k)return false;AK.brk=k;try{localStorage.setItem('kc-dr-brk',k);}catch(e){}return true;}
function akLeft(){const w=AK.w;if(!w)return'';const ms=akMs();if(ms<=0)return'00:00';const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0');}
function akRender(){const w=AK.w,B=$('#akBody');$('#akTitle').textContent=t('dr_title');
 if(!w){B.innerHTML=typeof netErrBox==='function'&&TR.off?netErrBox():'<div class="rkq"><div class="spin"></div></div>';return;}
 const d=w.daily,cycleDone=d.day===7&&d.can,claimed=cycleDone?0:d.day,today=d.can?d.next:d.day;
 let cards='';for(let i=1;i<=7;i++){const st=i<=claimed?(i===today&&!d.can?'got today':'got'):(i===today&&d.can?'now':'soon');
  cards+='<div class="drc '+st+(i===7?' big':'')+'"><small>'+esc(t('dr_day',i))+'</small>'+akCoin(i===7?44:32)+'<b>×'+ARKP.daily(i)+'</b>'+(st.startsWith('got')?'<i class="drok">✓</i>':'')+'</div>';}
 B.innerHTML='<div class="drhead">'+akCoin(30)+'<div><small>'+esc(t('dr_bal'))+'</small><b>'+w.balance+' '+esc(t('ak_name'))+'</b></div><span class="drweek">'+esc(t('dr_week'))+'</span></div>'+
  (akBroke(d)?'<p class="drline drbroke">'+esc(t('dr_broke'))+'</p>':'')+
  '<div class="drgrid">'+cards+'</div>'+
  (akRisk(d)?'<p class="drline drwarn">'+esc(t('dr_warn',akLeft()))+'</p>':'')+
  (d.can?'<button class="gbtn" id="drClaim" type="button">'+esc(t('dr_claim'))+' (+'+d.reward+')</button>':'<p class="drwait">'+esc(t('dr_already'))+' · '+esc(t('dr_next',akLeft()))+'</p>')+
  '<p class="tdemo">'+esc(t('dr_note'))+'</p>';}
async function akOpen(){akDom();AK.brk=null;show('#akModal',1);akRender();await akRefresh();akRender();clearInterval(AK.iv);AK.iv=setInterval(()=>{if($('#akModal').hidden){clearInterval(AK.iv);return;}if(AK.w&&(!AK.w.daily.can||akRisk(AK.w.daily)))akRender();},30000);}
async function akClaim(btn){if(AK.busy)return;AK.busy=true;btn.disabled=true;const ref=AK.pend.daily||(AK.pend.daily=akRef());
 try{const b=await akBackend();const r=await akCall(()=>b.claimDaily(ref));delete AK.pend.daily;
  if(r&&r.ok){SND.play('claim');toast(t('dr_got',r.reward),1800);if(typeof fireworks==='function')try{fireworks();}catch(e){}}
  else if(r&&r.error==='claimed')toast(t('dr_already'),2000);else toast(t('ak_net'),2200);
 }catch(e){toast(t('ak_net'),2400);}finally{AK.busy=false;await akRefresh();akRender();}}
document.addEventListener('click',e=>{const x=e.target;
 if(x.closest('#mArk')){SND.play('click');akOpen();return;}
 if(x.closest('#akX')){show('#akModal',0);clearInterval(AK.iv);return;}
 const c=x.closest('#drClaim');if(c){akClaim(c);return;}});
// auto-open once per server day when a reward is waiting
async function akAuto(){if(window.__kcNoAuto)return akRefresh();const w=await akRefresh();if(!w||!w.daily.can)return;let k='';try{k=localStorage.getItem('kc-dr-shown')||'';}catch(e){}
 if(!$('#menu')||$('#menu').hidden||modalOpen())return;
 if(k===w.daily.today){if(akRisk(w.daily)){let wk='';try{wk=localStorage.getItem('kc-dr-warn')||'';}catch(e){}if(wk!==w.daily.today){try{localStorage.setItem('kc-dr-warn',w.daily.today);}catch(e){}toast(t('dr_warn',akLeft()),3200);}}return;}try{localStorage.setItem('kc-dr-shown',w.daily.today);}catch(e){}akOpen();}
const _rm3=renderMenu;renderMenu=function(){akDom();_rm3.apply(this,arguments);akPaint();setTimeout(akAuto,900);};
akDom();if(Profile.exists())setTimeout(()=>akAuto(),1200);   // looked up when it runs, so later start-up steps (the tutorial card) can go first
// refresh the wallet when a match starts so prices shown in questions are current
const _ng=newGame;newGame=function(){akNewMatch();akRefresh();return _ng.apply(this,arguments);};
