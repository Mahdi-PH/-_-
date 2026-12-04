// ---- Notifications: a bell beside the sound button on the main menu; a panel of live items built from existing systems ----
// sources: tribe room invites + chat + joins (TR.msgs), level rewards ready (rwAvail), daily ARKAN gift (AK.w.daily), ranked season ending (PRG)
Object.assign(I18N.ar,{nt_title:'الإشعارات',nt_all:'الكل',nt_play:'اللعب',nt_rw:'الجوائز',nt_tribe:'القبيلة',nt_new:'جديد',nt_old:'سابقًا',nt_empty:'لا توجد إشعارات',
 nt_read:'تعليم الكل كمقروء',nt_set:'إعدادات الإشعارات',nt_back:'رجوع',nt_inv:'«{0}» يدعوك إلى غرفة لعب',nt_join:'انضم',nt_claim:'استلم',nt_open:'فتح',
 nt_lv1:'جائزة المستوى {0} جاهزة',nt_lvn:'{0} جوائز مستوى جاهزة',nt_lvs:'مسار الجوائز',nt_daily:'هدية الأركان اليومية جاهزة',nt_dailys:'اليوم {0} من 7',
 nt_msg1:'رسالة جديدة من «{0}»',nt_msgn:'{0} رسائل جديدة في دردشة القبيلة',nt_joined:'«{0}» انضم إلى قبيلتك',nt_season:'الموسم المصنّف {0} يقترب من نهايته',
 nt_k_inv:'دعوات اللعب',nt_k_rw:'جوائز المستوى',nt_k_daily:'الهدية اليومية',nt_k_chat:'رسائل القبيلة',nt_k_join:'أعضاء القبيلة',nt_k_season:'الموسم المصنّف',nt_k_snd:'صوت التنبيه',
 nt_now:'الآن',nt_m:'منذ {0} د',nt_h:'منذ {0} س',nt_d:'منذ {0} يوم'});
Object.assign(I18N.en,{nt_title:'Notifications',nt_all:'All',nt_play:'Play',nt_rw:'Rewards',nt_tribe:'Tribe',nt_new:'New',nt_old:'Earlier',nt_empty:'No notifications',
 nt_read:'Mark all as read',nt_set:'Notification settings',nt_back:'Back',nt_inv:'{0} invites you to a game room',nt_join:'Join',nt_claim:'Claim',nt_open:'Open',
 nt_lv1:'Level {0} reward is ready',nt_lvn:'{0} level rewards are ready',nt_lvs:'Reward track',nt_daily:'Daily ARKAN gift is ready',nt_dailys:'Day {0} of 7',
 nt_msg1:'New message from {0}',nt_msgn:'{0} new messages in tribe chat',nt_joined:'{0} joined your tribe',nt_season:'Ranked season {0} is ending soon',
 nt_k_inv:'Game invites',nt_k_rw:'Level rewards',nt_k_daily:'Daily gift',nt_k_chat:'Tribe messages',nt_k_join:'Tribe members',nt_k_season:'Ranked season',nt_k_snd:'Alert sound',
 nt_now:'now',nt_m:'{0}m ago',nt_h:'{0}h ago',nt_d:'{0}d ago'});
const NT_ICO={bell:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5a1.6 1.6 0 0 1 1.6 1.6v.6A6.3 6.3 0 0 1 18.3 11v3.4l1.7 2.6c.4.7 0 1.5-.8 1.5H4.8c-.8 0-1.2-.8-.8-1.5l1.7-2.6V11a6.3 6.3 0 0 1 4.7-6.1v-.8A1.6 1.6 0 0 1 12 2.5zM9.6 19.8h4.8a2.4 2.4 0 0 1-4.8 0z" fill="currentColor"/></svg>',
 play:'<svg viewBox="0 0 24 24"><path d="M5 4.5h3l9 9-1.4 1.4 1.4 1.4 1.5-1.5 1.4 1.4-1.5 1.5L21 19l-2 2-2.3-2.3-1.5 1.5-1.4-1.4 1.5-1.5-1.4-1.4L12.5 18 5 10.5z" fill="currentColor"/></svg>',
 gift:'<svg viewBox="0 0 24 24"><path d="M4 10h16v3H4zM5 13h14v8H5zM11 10h2v11h-2zM12 10C9 10 6.5 8.5 7 6.5S10.5 5 12 10c1.5-5 4.5-5.5 5-3.5S15 10 12 10z" fill="currentColor"/></svg>',
 coin:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 7l1.6 3.3 3.4.5-2.5 2.4.6 3.4L12 15l-3.1 1.6.6-3.4L7 10.8l3.4-.5z" fill="currentColor"/></svg>',
 shield:'<svg viewBox="0 0 24 24"><path d="M12 2.5l8 3v6c0 5-3.4 8.6-8 10-4.6-1.4-8-5-8-10v-6z" fill="currentColor"/><path d="M8.5 12l2.4 2.4 4.6-4.8" fill="none" stroke="#6c35c9" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 chat:'<svg viewBox="0 0 24 24"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4A2.5 2.5 0 0 1 4 13.5z" fill="currentColor"/></svg>',
 cup:'<svg viewBox="0 0 24 24"><path d="M7 3h10v5a5 5 0 0 1-10 0zM5 4h2v3a2 2 0 0 1-2-2zM19 4h-2v3a2 2 0 0 0 2-2zM10.5 13h3v4h-3zM7.5 18h9v3h-9z" fill="currentColor"/></svg>',
 check:'<svg viewBox="0 0 24 24"><path d="M2.5 12.5l4 4 8-9M10.5 16.5l1 0 8.5-9" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 gear:'<svg viewBox="0 0 24 24"><path d="M10.3 2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9L2 13.7v-3.4l2.6-.5.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8zM12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z" fill="currentColor"/></svg>',
 back:'<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'};
const NT_KINDS=['inv','rw','daily','chat','join','season'],NT_TAB={inv:'play',season:'play',rw:'rw',daily:'rw',chat:'tribe',join:'tribe'};
const NT={st:null,uid:'',tab:'all',view:'list',open:false,items:[],prevNew:null,q:0};
const NT_INV_MS=60*6e4,NT_OLD_MS=3*864e5;
function ntKey(){const p=Profile.data||{};return'kc-nt-'+(p.user||'guest');}
function ntLoad(){const k=ntKey();if(NT.st&&NT.uid===k)return NT.st;let s=null;try{s=JSON.parse(localStorage.getItem(k)||'null');}catch(e){}
 s=Object.assign({seen:[],chat:0,off:{},snd:true},s||{});if(!s.chat)s.chat=Date.now();NT.st=s;NT.uid=k;ntSave();return s;}
function ntSave(){try{if(NT.st){NT.st.seen=NT.st.seen.slice(-250);localStorage.setItem(NT.uid,JSON.stringify(NT.st));}}catch(e){}}
function ntAgo(ms){const m=Math.max(0,Math.round((Date.now()-ms)/6e4));return m<1?t('nt_now'):m<60?t('nt_m',m):m<1440?t('nt_h',Math.floor(m/60)):t('nt_d',Math.floor(m/1440));}
function ntCollect(){const s=ntLoad(),out=[],now=Date.now(),me=TR&&TR.me&&TR.me.uid;
 if(typeof TR!=='undefined'&&TR.tribe&&TR.msgs){const tn=TR.tribe.name||'';let chat=[];
  TR.msgs.forEach(m=>{if(!m||m.uid===me||!m.t)return;const age=now-m.t;
   if(m.type==='room'&&m.data&&m.data.code&&age<NT_INV_MS)out.push({id:'inv-'+m.id,k:'inv',ic:'play',c:'g',ti:t('nt_inv',m.name||''),sub:tn+' · '+ntAgo(m.t),act:'nt_join',go:()=>roomJoin(m.data.code),t:m.t});
   else if(m.type==='sys'&&m.data&&m.data.name&&age<NT_OLD_MS)out.push({id:'join-'+m.id,k:'join',ic:'shield',c:'p',ti:t('nt_joined',m.data.name),sub:ntAgo(m.t),t:m.t});
   else if((m.type==='text'||!m.type)&&m.t>s.chat&&age<NT_OLD_MS)chat.push(m);});
  if(chat.length){const L=chat[chat.length-1];out.push({id:'chat-'+L.id,k:'chat',ic:'chat',c:'b',ti:chat.length===1?t('nt_msg1',L.name||''):chat.length===2&&LANG==='ar'?'رسالتان جديدتان في دردشة القبيلة':t('nt_msgn',chat.length),sub:ntAgo(L.t),act:'nt_open',go:()=>tcOpen(),t:L.t});}}
 if(typeof rwAvail==='function'){const a=rwAvail();if(a.length){const lv=a.map(r=>r.lv);out.push({id:'rw-'+lv.join('.'),k:'rw',ic:'gift',c:'y',ti:a.length===1?t('nt_lv1',lv[0]):a.length===2&&LANG==='ar'?'جائزتا مستوى جاهزتان':t('nt_lvn',a.length),sub:t('nt_lvs'),act:'nt_claim',go:()=>openProfile('menu'),t:now-1});}}
 if(typeof AK!=='undefined'&&AK.w&&AK.w.daily&&AK.w.daily.can){const d=AK.w.daily;out.push({id:'daily-'+(d.today||''),k:'daily',ic:'coin',c:'y',ti:t('nt_daily'),sub:t('nt_dailys',d.next||1),act:'nt_claim',go:()=>akOpen(),t:now-2});}
 try{const sid=PRG.seasonOf(),left=PRG.seasonEnds(sid)-now,me2=typeof rkMe==='function'?rkMe():{};
  if(left>0&&left<=3*864e5&&(me2.rankedMatches||0)>0)out.push({id:'season-'+sid,k:'season',ic:'cup',c:'r',ti:t('nt_season',sid),sub:typeof rkEnds==='function'?rkEnds():'',t:now-3});}catch(e){}
 const pr={inv:0,rw:1,daily:2,chat:3,join:4,season:5};return out.filter(x=>!s.off[x.k]).sort((a,b)=>pr[a.k]-pr[b.k]||b.t-a.t);}
function ntRefresh(){if(NT.q)return;NT.q=requestAnimationFrame(()=>{NT.q=0;ntPaint();});}
function ntPaint(){const b=$('#mBell');if(!b)return;const has=Profile.exists();b.hidden=!has;if(!has){ntClose();return;}
 const s=ntLoad();NT.items=ntCollect();const fresh=NT.items.filter(x=>!s.seen.includes(x.id));
 // chime once when a game invite arrives while the menu is up
 if(NT.prevNew&&s.snd&&!$('#menu').hidden){const gained=fresh.filter(x=>!NT.prevNew.includes(x.id)&&(x.k==='inv'||x.k==='finv'));if(gained.length)ntChime();}
 NT.prevNew=fresh.map(x=>x.id);
 const n=NT.open?0:fresh.length,bd=b.querySelector('.nb');bd.hidden=!n;bd.textContent=n>9?'9+':n;b.classList.toggle('ring',!!n&&!NT.open);
 b.setAttribute('aria-label',t('nt_title')+(n?' ('+n+')':''));if(NT.open)ntRender();}
function ntChime(){try{if(!SND.ctx||!SND.ui)return;const c=SND.ctx.currentTime;SND.bell(1046.5,c,.16,.9,{dest:SND.ui,rv:.35});SND.bell(1568,c+.12,.12,1.1,{dest:SND.ui,rv:.4});}catch(e){}}
function ntRender(){const P=$('#ntPanel');if(!P)return;const s=ntLoad();
 if(NT.view==='set'){P.innerHTML='<div class="nh"><b>'+esc(t('nt_set'))+'</b><button type="button" data-nt="back" aria-label="'+esc(t('nt_back'))+'">'+NT_ICO.back+'</button></div><div class="nl nset">'+
   NT_KINDS.concat(['snd']).map(k=>{const on=k==='snd'?!!s.snd:!s.off[k];return'<button type="button" class="nsr" data-ntk="'+k+'" role="switch" aria-checked="'+on+'"><span>'+esc(t('nt_k_'+k))+'</span><i class="ntsw"></i></button>';}).join('')+'</div>';return;}
 const tabs=['all','play','rw','tribe'],list=NT.items.filter(x=>NT.tab==='all'||NT_TAB[x.k]===NT.tab);
 const row=x=>'<div class="ni'+(s.seen.includes(x.id)?'':' new')+'"><span class="ic '+x.c+'">'+NT_ICO[x.ic]+'</span><span class="tx"><b>'+esc(x.ti)+'</b>'+(x.sub?'<small>'+esc(x.sub)+'</small>':'')+'</span>'+
  (x.act?'<button type="button" class="act'+(x.k==='chat'?' n':'')+'" data-nti="'+esc(x.id)+'">'+esc(t(x.act))+'</button>':'')+'</div>';
 const nw=list.filter(x=>!s.seen.includes(x.id)),od=list.filter(x=>s.seen.includes(x.id));
 P.innerHTML='<div class="nh"><b>'+esc(t('nt_title'))+'</b><button type="button" data-nt="read" aria-label="'+esc(t('nt_read'))+'" title="'+esc(t('nt_read'))+'">'+NT_ICO.check+'</button><button type="button" data-nt="set" aria-label="'+esc(t('nt_set'))+'" title="'+esc(t('nt_set'))+'">'+NT_ICO.gear+'</button></div>'+
  '<div class="ntabs" role="tablist">'+tabs.map(k=>'<button type="button" role="tab" data-ntt="'+k+'" aria-selected="'+(NT.tab===k)+'">'+esc(t('nt_'+k))+'</button>').join('')+'</div>'+
  '<div class="nl">'+(list.length?(nw.length?'<div class="sec">'+esc(t('nt_new'))+'</div>'+nw.map(row).join(''):'')+(od.length?'<div class="sec">'+esc(t('nt_old'))+'</div>'+od.map(row).join(''):''):
  '<div class="nempty">'+NT_ICO.bell+'<span>'+esc(t('nt_empty'))+'</span></div>')+'</div>';}
function ntPlace(){const P=$('#ntPanel'),b=$('#mBell');if(!P||!b||P.hidden)return;const r=b.getBoundingClientRect(),w=P.offsetWidth;
 const x=Math.max(10,Math.min(innerWidth-w-10,r.left+r.width/2-w/2));P.style.left=x+'px';P.style.top=(r.bottom+10)+'px';P.style.setProperty('--ax',(r.left+r.width/2-x-8)+'px');
 P.style.maxHeight=Math.max(160,innerHeight-r.bottom-20)+'px';}
function ntOpen(){const P=$('#ntPanel');NT.open=true;NT.view='list';NT.tab='all';NT.items=ntCollect();P.hidden=false;$('#ntDim').hidden=false;$('#mBell').setAttribute('aria-expanded','true');ntRender();ntPlace();ntPaint();}
function ntMarkAll(){const s=ntLoad();NT.items.forEach(x=>{if(!s.seen.includes(x.id))s.seen.push(x.id);});ntSave();}
function ntClose(){const P=$('#ntPanel');if(!P||P.hidden)return;ntMarkAll();NT.open=false;P.hidden=true;$('#ntDim').hidden=true;const b=$('#mBell');if(b)b.setAttribute('aria-expanded','false');ntPaint();}
(function(){
 const s=$('#mSound');if(!s)return;
 const b=document.createElement('button');b.id='mBell';b.type='button';b.className='ibtn fbtn';b.hidden=true;b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-expanded','false');
 b.innerHTML=NT_ICO.bell+'<span class="nb" hidden></span>';s.before(b);
 const P=document.createElement('div');P.id='ntPanel';P.hidden=true;P.setAttribute('role','dialog');const D=document.createElement('div');D.id='ntDim';D.hidden=true;
 const app=$('#app')||document.body;app.appendChild(D);app.appendChild(P);
 b.addEventListener('click',()=>{NT.open?ntClose():ntOpen();});
 D.addEventListener('click',ntClose);
 P.addEventListener('click',e=>{const s=ntLoad();
  const tb=e.target.closest('[data-ntt]');if(tb){NT.tab=tb.dataset.ntt;ntRender();return;}
  const a=e.target.closest('[data-nt]');if(a){const k=a.dataset.nt;if(k==='read'){ntMarkAll();ntRender();}else if(k==='set'){NT.view='set';ntRender();}else if(k==='back'){NT.view='list';ntRender();}return;}
  const sw=e.target.closest('[data-ntk]');if(sw){const k=sw.dataset.ntk;if(k==='snd')s.snd=!s.snd;else s.off[k]=!s.off[k];ntSave();NT.items=ntCollect();ntRender();ntPaint();return;}
  const it=e.target.closest('[data-nti]');if(it){const x=NT.items.find(y=>y.id===it.dataset.nti);if(!x)return;if(!s.seen.includes(x.id))s.seen.push(x.id);ntSave();ntClose();try{x.go();}catch(er){console.warn(er);}}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&NT.open){ntClose();e.preventDefault();e.stopImmediatePropagation();}},true);
 addEventListener('resize',ntPlace);
 // stay in sync with the systems the items come from
 const _akp=akPaint;akPaint=function(){const r=_akp.apply(this,arguments);ntRefresh();return r;};
 const _rwb=rwBadge;rwBadge=function(){const r=_rwb.apply(this,arguments);ntRefresh();return r;};
 const _trp=trPaint;trPaint=function(){const r=_trp.apply(this,arguments);ntRefresh();return r;};
 const _rmn=renderMenu;renderMenu=function(){const r=_rmn.apply(this,arguments);ntRefresh();return r;};
 const _tco=tcOpen;tcOpen=function(){const r=_tco.apply(this,arguments);const s=ntLoad();s.chat=Date.now();ntSave();ntRefresh();return r;};
 const _tcr=tcRender;tcRender=function(){const r=_tcr.apply(this,arguments);if(TR.chatOpen){const s=ntLoad();s.chat=Date.now();ntSave();ntRefresh();}return r;};
 setInterval(()=>{if(!$('#menu').hidden)ntRefresh();},30000);
 ntRefresh();
})();
