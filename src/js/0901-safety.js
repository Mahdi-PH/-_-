// ---- Safety (stage 5a): chat word filter, report / block a player, message rate limit ----
// The filter list and rules are the same as on the server (kc_norm / kc_bad / kc_clean in supabase/schema.sql; tests/safety_words_test.py
// checks the two lists match). The server cleans every message on its way in, so a message sent around the game is cleaned too;
// the game also cleans what it shows and what it sends, so the sender sees the stars at once.
Object.assign(I18N.ar,{pu_menu:'خيارات اللاعب',pu_report:'إبلاغ',pu_block:'حظر',pu_unblock:'إلغاء الحظر',pu_block_done:'تم الحظر: لن تصلك رسائله ولا دعواته',pu_unblock_done:'أُلغي الحظر',
 pu_rep_title:'الإبلاغ عن {0}',pu_r_abuse:'شتائم أو إساءة',pu_r_name:'اسم غير لائق',pu_r_spam:'إزعاج أو تكرار',pu_r_cheat:'غش',pu_r_other:'سبب آخر',
 pu_note:'ملاحظة (اختيارية)',pu_send:'إرسال',pu_cancel:'إلغاء',pu_rep_done:'شكرًا، وصل البلاغ ✓',pu_rep_already:'أبلغت عن هذا اللاعب اليوم',pu_rep_limit:'وصلت حد البلاغات اليوم',
 pu_fail:'تعذّر الإرسال، حاول لاحقًا',pu_pick:'اختر السبب',chat_rate:'تمهّل: 5 رسائل كل 10 ثوانٍ',e_rate:'تمهّل: 5 رسائل كل 10 ثوانٍ',nm_bad:'الاسم فيه كلمة غير لائقة',e_badname:'الاسم فيه كلمة غير لائقة',pf_u_badw:'اسم المستخدم فيه كلمة غير لائقة',bl_title:'المحظورون',bl_none:'لا يوجد لاعبون محظورون',bl_view:'عرض'});
Object.assign(I18N.en,{pu_menu:'Player options',pu_report:'Report',pu_block:'Block',pu_unblock:'Unblock',pu_block_done:'Blocked: you will not get their messages or invites',pu_unblock_done:'Unblocked',
 pu_rep_title:'Report {0}',pu_r_abuse:'Insults or abuse',pu_r_name:'Inappropriate name',pu_r_spam:'Spam',pu_r_cheat:'Cheating',pu_r_other:'Other reason',
 pu_note:'Note (optional)',pu_send:'Send',pu_cancel:'Cancel',pu_rep_done:'Thanks, report sent ✓',pu_rep_already:'You already reported this player today',pu_rep_limit:'You reached today\'s report limit',
 pu_fail:'Could not send, try again later',pu_pick:'Choose a reason',chat_rate:'Slow down: 5 messages per 10 seconds',e_rate:'Slow down: 5 messages per 10 seconds',nm_bad:'This name contains an inappropriate word',e_badname:'This name contains an inappropriate word',pf_u_badw:'This username contains an inappropriate word',bl_title:'Blocked players',bl_none:'No blocked players',bl_view:'View'});
// ---------- the word filter ----------
// x = whole word only; a = also with Arabic prefixes/suffixes or English endings; c = anywhere inside a word
const KC_WORDS=
 // KC_WORDS_BEGIN
 'كس:x كسك:x كسها:x كسمك:x كسختك:x زب:x زبي:x زبك:x زبه:x عير:x نيك:x انيك:x انيكك:x ينيك:x تنيك:x نيكه:x نيكها:x منيوك:a منيوكه:a منايك:a نياك:a متناك:a طيز:a طياز:a قحب:c كحبه:x شرموط:c شراميط:a عاهره:a عاهر:a عواهر:a كواد:a گواد:a كواده:a ديوث:a معرص:a عرص:x لوطي:a مخنث:a مخانيث:a خنيث:a نغل:x خره:x خرا:x سكس:a سكسي:a انعل:x '+
 'حقير:a تافه:a وسخ:a قذر:a زباله:a غبي:a اغبياء:a مطي:a زمال:x سرسري:a انچب:a '+
 'fuck:c shit:c bitch:c cunt:c nigger:c nigga:c faggot:c whore:c slut:c asshole:c bastard:c porn:c '+
 'ass:a dick:a cock:a pussy:a rape:a retard:a retarded:a wanker:a twat:a prick:a dildo:a boobs:a tits:a sex:a sexy:a fag:a';
 // KC_WORDS_END
const KCW=(()=>{const m={},c=[];KC_WORDS.trim().split(' ').forEach(x=>{const[w,k]=x.split(':');if(!w)return;m[w]=k;if(k==='c')c.push(w);});return{m,c};})();
const KC_PRE=['','وال','بال','فال','كال','لل','ال','يا','و','ف','ب','ل'],KC_SUF=['','هم','ها','كم','كن','نا','ات','ين','ون','ان','ه','ك','ي'],KC_ESUF=['s','es','ed','ing','er','ers','y'];
const KC_AR='ء-يپچگڤ';
const KC_SEP='[\\s.,!?؟،؛:;"\'()<>_/|*~+=-]+';
function kcNorm(p){let s=String(p||'').toLowerCase().replace(/[ً-ٰٟـ]/g,'');
 const tr={'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ة':'ه','ى':'ي','ؤ':'و','ئ':'ي','ک':'ك','ی':'ي'};s=s.replace(/[أإآٱةىؤئکی]/g,c=>tr[c]);
 if(/[a-z]/.test(s))s=s.replace(/[013457@$]/g,c=>({0:'o',1:'i',3:'e',4:'a',5:'s',7:'t','@':'a','$':'s'})[c]);
 s=s.replace(new RegExp('[^a-z'+KC_AR+']','g'),'').replace(new RegExp('(['+KC_AR+'])\\1+','g'),'$1').replace(/([a-z])\1{2,}/g,'$1$1');return s;}
function kcBad(p){const n=kcNorm(p);if(!n)return false;const M=KCW.m;if(M[n]==='x'||M[n]==='a')return true;
 if(!/[a-z]/.test(n)){for(const pre of KC_PRE){if(!n.startsWith(pre))continue;const rest=n.slice(pre.length);
   for(const suf of KC_SUF){if(suf&&!(rest.length>suf.length&&rest.endsWith(suf)))continue;const core=rest.slice(0,rest.length-suf.length);if(core.length>=2&&M[core]==='a')return true;}}}
 else if(/^[a-z]+$/.test(n)){for(const suf of KC_ESUF){if(n.length>suf.length&&n.endsWith(suf)){const core=n.slice(0,n.length-suf.length);if(core.length>=2&&M[core]==='a')return true;}}}
 const fl=n.replace(/([a-z])\1+/g,'$1');return KCW.c.some(w=>n.includes(w)||(/^[a-z]+$/.test(w)&&!/(.)\1/.test(w)&&fl.includes(w)));}
const kcHasBad=p=>!!p&&kcClean(String(p))!==String(p);
function kcClean(p){if(p==null)return p;return String(p).split(new RegExp('('+KC_SEP+')')).map((x,i)=>i%2||!x||!kcBad(x)?x:'*'.repeat([...x].length)).join('');}
// ---------- blocked players (mine only) ----------
const KCB={set:new Set(),list:[],loaded:false};
// one load at a time (trInit is called very often and calls back here); after a failure, try again at most every 30 s
async function kcbLoad(){if(KCB.loading)return KCB.loading;KCB.at=Date.now();
 KCB.loading=(async()=>{try{await trInit();if(TR.off&&KC_ONLINE)return;const l=await NB.blocks();KCB.list=l||[];KCB.set=new Set(KCB.list.map(x=>x.uid));KCB.loaded=true;kcbApply();}catch(e){}})();
 try{await KCB.loading;}finally{KCB.loading=null;}}
function kcbApply(){if(typeof TR==='undefined'||!TR.msgs)return;TR.msgs=TR.msgs.filter(m=>!KCB.set.has(m.uid));if(TR.chatOpen)tcRender();try{if(typeof ntRefresh==='function')ntRefresh();}catch(e){}}
const kcShown=m=>!!m&&!KCB.set.has(m.uid);
const kcCleanMsg=m=>m&&(m.type==='text'||!m.type)?Object.assign({},m,{text:kcClean(m.text)}):m;
// ---------- the player menu: report / block (tap a name in the chat or the room, or hold a chat message) ----------
const PU={uid:null,name:'',ctx:'',reason:''};
const PU_FLAG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M7 4h11l-3 4 3 4H7z" fill="currentColor"/></svg>';
const PU_BAN='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M6 6l12 12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
function puDom(){if($('#puPop'))return;const d=document.createElement('div');d.id='puWrap';d.hidden=true;d.innerHTML='<div class="pudim"></div><div id="puPop" role="dialog" aria-modal="true"></div>';document.body.appendChild(d);
 d.addEventListener('click',e=>{const x=e.target;if(x.classList.contains('pudim')||x.closest('[data-pu=close]')){puClose();return;}
  const r=x.closest('[data-pr]');if(r){PU.reason=r.dataset.pr;d.querySelectorAll('[data-pr]').forEach(b=>b.setAttribute('aria-checked',String(b===r)));$('#puSend').disabled=false;return;}
  const a=x.closest('[data-pu]');if(!a)return;SND.play('click');const k=a.dataset.pu;
  if(k==='report')puReport();else if(k==='block')puBlock(true);else if(k==='unblock')puBlock(false,a.dataset.u);else if(k==='send')puSend();else if(k==='back')puMenu();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#puWrap').hidden){puClose();e.stopImmediatePropagation();}},true);}
function puOpen(uid,name,ctx){if(!uid||(TR.me&&uid===TR.me.uid))return;puDom();PU.uid=uid;PU.name=name||'';PU.ctx=ctx||'';puMenu();$('#puWrap').hidden=false;}
function puClose(){const w=$('#puWrap');if(w)w.hidden=true;}
function puMenu(){const b=KCB.set.has(PU.uid);
 $('#puPop').innerHTML='<div class="puh"><b><bdi>'+esc(PU.name)+'</bdi></b><button type="button" class="ibtn" data-pu="close" aria-label="'+esc(t('pu_cancel'))+'">✕</button></div>'+
  '<div class="pubtns"><button type="button" class="mbtn navy" data-pu="report">'+PU_FLAG+'<span>'+esc(t('pu_report'))+'</span></button>'+
  '<button type="button" class="mbtn navy'+(b?'':' pubad')+'" data-pu="'+(b?'unblock':'block')+'" data-u="'+esc(PU.uid)+'">'+PU_BAN+'<span>'+esc(t(b?'pu_unblock':'pu_block'))+'</span></button></div>';}
function puReport(){PU.reason='';
 $('#puPop').innerHTML='<div class="puh"><b>'+PU_FLAG+'<bdi>'+esc(t('pu_rep_title',PU.name))+'</bdi></b><button type="button" class="ibtn" data-pu="close" aria-label="'+esc(t('pu_cancel'))+'">✕</button></div>'+
  '<div class="purr" role="radiogroup">'+['abuse','name','spam','cheat','other'].map(k=>'<button type="button" role="radio" aria-checked="false" data-pr="'+k+'">'+esc(t('pu_r_'+k))+'</button>').join('')+'</div>'+
  '<input type="text" id="puNote" maxlength="200" placeholder="'+esc(t('pu_note'))+'">'+
  '<div class="puf"><button type="button" class="mbtn navy sm" data-pu="back">'+esc(t('pu_cancel'))+'</button><button type="button" class="mbtn gold sm" id="puSend" data-pu="send" disabled>'+esc(t('pu_send'))+'</button></div>';}
async function puSend(){if(!PU.reason){toast(t('pu_pick'),1200);return;}const b=$('#puSend');b.disabled=true;let r=null;
 try{await trInit();r=await NB.reportPlayer({target:PU.uid,reason:PU.reason,note:($('#puNote').value||'').trim(),context:PU.ctx});}catch(e){}
 if(r&&(r.ok||r.error==='already')){puClose();toast(t(r.ok?'pu_rep_done':'pu_rep_already'),1800);if(r.ok)SND.play('claim');return;}
 b.disabled=false;toast(t(r&&r.error==='limit'?'pu_rep_limit':'pu_fail'),1800);}
async function puBlock(on,u){u=u||PU.uid;try{await trInit();if(on)await NB.block(u);else await NB.unblock(u);}catch(e){toast(t('pu_fail'),1600);return;}
 if(on){KCB.set.add(u);if(!KCB.list.some(x=>x.uid===u))KCB.list.push({uid:u,name:PU.name});}else{KCB.set.delete(u);KCB.list=KCB.list.filter(x=>x.uid!==u);}
 kcbApply();if(!$('#puWrap').hidden&&$('#puPop .bll'))blView();else puClose();toast(t(on?'pu_block_done':'pu_unblock_done'),2000);
 if(!on&&TR.tribe){try{TR.msgs=(await NB.msgList(TR.tribe.id));if(TR.chatOpen)tcRender();}catch(e){}}if(document.querySelector('#pfAcc .acbl'))blRow(true);}
// blocked players list (profile → account box)
function blView(){puDom();const L=KCB.list;
 $('#puPop').innerHTML='<div class="puh"><b>'+PU_BAN+esc(t('bl_title'))+'</b><button type="button" class="ibtn" data-pu="close" aria-label="'+esc(t('pu_cancel'))+'">✕</button></div>'+
  '<div class="bll">'+(L.length?L.map(x=>'<div class="blr"><bdi>'+esc(x.name||x.username||'—')+'</bdi><button type="button" class="mbtn navy sm" data-pu="unblock" data-u="'+esc(x.uid)+'">'+esc(t('pu_unblock'))+'</button></div>').join(''):'<p class="tdemo">'+esc(t('bl_none'))+'</p>')+'</div>';
 $('#puWrap').hidden=false;}
async function blRow(force){const box=$('#pfAcc .acbox');if(!box)return;let row=box.querySelector('.acbl');if(row&&!force)return;
 if(!row){row=document.createElement('div');row.className='acrc acbl';box.insertBefore(row,box.querySelector('.acout')||null);}
 if(!KCB.loaded)await kcbLoad();if(!row.isConnected)return;
 row.innerHTML='<span>⛔ '+esc(t('bl_title'))+': <b>'+KCB.list.length+'</b></span><button type="button" class="mbtn navy sm" data-ac="bl">'+esc(t('bl_view'))+'</button>';}
(function(){
 // chat list: other players' names open the player menu; holding a message does the same; blocked players never show
 tcRender=function(){const L=$('#tcList');const me=TR.me&&TR.me.uid;const M=TR.msgs.filter(kcShown);
  L.innerHTML=M.length?M.map(m=>{if(m.type==='sys')return'<div class="msys">'+esc(m.data&&m.data.name||'')+' '+t('s_join')+'</div>';const mine=m.uid===me,tm=new Date(m.t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
   const nm=mine?'<b>'+esc(m.name)+'</b>':'<button type="button" class="pname" data-pu-u="'+esc(m.uid)+'" data-pu-n="'+esc(m.name)+'" aria-label="'+esc(t('pu_menu'))+'">'+esc(m.name)+'</button>';
   const hd='<div class="mh">'+avOf(m.av,18)+nm+'<small>'+tm+'</small></div>',at=mine?'':' data-pu-u="'+esc(m.uid)+'" data-pu-n="'+esc(m.name)+'"';
   if(m.type==='room'){const s=m.data.s||{};return'<div class="mg '+(mine?'me':'')+'"'+at+'>'+hd+'<div class="rcard"><b>'+t('chat_room')+'</b><span dir="ltr" class="rcode">'+esc(m.data.code)+'</span><small>👥 '+(s.players||'')+' · 🔁 '+(s.rounds||'')+'</small><button class="mini" data-rjoin="'+esc(m.data.code)+'" type="button">'+t('chat_in')+'</button></div></div>';}
   return'<div class="mg '+(mine?'me':'')+'"'+at+'>'+hd+'<p>'+esc(kcClean(m.text))+'</p></div>';}).join(''):'<p class="tdemo">'+t('chat_empty')+'</p>';L.scrollTop=L.scrollHeight;
  if(TR.chatOpen&&typeof ntLoad==='function'){const st=ntLoad();st.chat=Date.now();ntSave();ntRefresh();}};   // what the bell's own hook did (this render replaces the one it wrapped)
 // room lobby: a small menu button beside every other player
 const _rp=roomPaint;roomPaint=function(){const r=_rp.apply(this,arguments);const R=TR.room;if(!R||TR.rview!=='lobby')return r;const me=TR.me&&TR.me.uid;
  document.querySelectorAll('#rBody .rplayers .mrow').forEach((row,i)=>{const p=R.players[i];if(!p||p.uid===me||row.querySelector('.pumore'))return;
   const b=document.createElement('button');b.type='button';b.className='pumore';b.dataset.puU=p.uid;b.dataset.puN=p.name;b.setAttribute('aria-label',t('pu_menu'));b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="18.5" r="2.2"/></svg>';
   const mi=row.querySelector('.mi');if(mi)mi.after(b);else row.appendChild(b);});return r;};
 document.addEventListener('click',e=>{const b=e.target.closest('.pname,.pumore');if(b){e.preventDefault();e.stopPropagation();SND.play('click');puOpen(b.dataset.puU,b.dataset.puN,b.classList.contains('pumore')?'room':'chat');return;}
  if(e.target.closest('#pfAcc [data-ac=bl]')){SND.play('click');blView();}},true);
 // hold a chat message (touch or mouse) for the same menu
 let hold=null;const cancel=()=>{if(hold){clearTimeout(hold.t);hold=null;}};
 document.addEventListener('pointerdown',e=>{const g=e.target.closest('#tcList .mg[data-pu-u]');if(!g||e.target.closest('button'))return;const x=e.clientX,y=e.clientY;
  hold={x,y,t:setTimeout(()=>{hold=null;buzz(20);puOpen(g.dataset.puU,g.dataset.puN,'chat');},550)};},true);
 document.addEventListener('pointermove',e=>{if(hold&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>10)cancel();},true);
 ['pointerup','pointercancel','scroll'].forEach(k=>document.addEventListener(k,cancel,true));
 document.addEventListener('contextmenu',e=>{if(e.target.closest('#tcList .mg[data-pu-u]'))e.preventDefault();},true);
 // messages from blocked players are dropped on arrival (the server already hides them; this covers the local demo store too)
 const _ml=NB.msgList.bind(NB);NB.msgList=async function(){const l=await _ml.apply(null,arguments);return(l||[]).filter(kcShown).map(kcCleanMsg);};
 const _ms=NB.msgSub.bind(NB);NB.msgSub=function(tid,f){return _ms(tid,m=>{if(kcShown(m))f(kcCleanMsg(m));});};
 // sending: cleaned here too, and the 5-per-10-seconds limit gets a clear message
 const _send=NB.msgSend.bind(NB);NB.msgSend=async function(tid,m){if(m&&(m.type||'text')==='text')m=Object.assign({},m,{text:kcClean(m.text)});
  try{return await _send(tid,m);}catch(e){if(e&&e.code==='rate'){const er=new Error('rate');er.code='rate';throw er;}throw e;}};   // shown by trErr as e_rate
 const _ar=acRender;acRender=function(){const r=_ar.apply(this,arguments);blRow();return r;};
 const _ti=trInit;trInit=function(){const p=_ti.apply(this,arguments);Promise.resolve(p).then(()=>{if(!KCB.loaded&&!KCB.loading&&Date.now()-(KCB.at||0)>30000&&!(TR.off&&KC_ONLINE)&&Profile.exists())kcbLoad();}).catch(()=>{});return p;};
})();
// ---------- names: the same filter guards player names, usernames and tribe names (the server refuses them too: kc_*_names_guard) ----------
(function(){
 const _av=auVal;auVal=function(){const r=_av.apply(this,arguments);if(kcHasBad(AU.draft.name)){AU.ok.name=false;auNote('#auNameMsg',t('nm_bad'),false);}return r;};
 const _ac=auCreate;auCreate=async function(){if(kcHasBad($('#auName').value.trim())){auVal();auMsg(esc(t('nm_bad')),false);return;}return _ac.apply(this,arguments);};
 const _pv=pfValidate;pfValidate=function(){const r=_pv.apply(this,arguments);if(kcHasBad(PF.draft.name)){PF.ok.name=false;pfSet('#pfNameMsg',t('nm_bad'),false);pfBtn();}return r;};
 $('#pfName').oninput=pfValidate;$('#pfUser').oninput=pfValidate;   // these were bound to the unwrapped function
 {const sv=$('#pfSave');if(sv){const prev=sv.onclick;sv.onclick=async function(){if(PF.draft&&kcHasBad(PF.draft.name)){pfValidate();toast(t('nm_bad'),1800);return;}return prev&&prev.apply(this,arguments);};}}
 const _ck=ProfileService.check.bind(ProfileService);ProfileService.check=async function(u){if(kcHasBad(u))return{ok:false,why:'pf_u_badw'};return _ck(u);};
 const bad=()=>{const e=new Error('badname');e.code='badname';return e;};
 const _sp=NB.saveProfile.bind(NB);NB.saveProfile=async function(p){if(p&&(kcHasBad(p.name)||kcHasBad(p.user)))throw bad();return _sp(p);};
 const _tc=NB.tribeCreate.bind(NB);NB.tribeCreate=async function(o){if(kcHasBad((o&&o.name||'').trim()))throw bad();return _tc(Object.assign({},o,{desc:kcClean(o&&o.desc||'')}));};
 const _tu=NB.tribeUpdate.bind(NB);NB.tribeUpdate=async function(o){if(o&&o.name!=null&&kcHasBad(String(o.name).trim()))throw bad();return _tu(Object.assign({},o,o&&o.desc!=null?{desc:kcClean(o.desc)}:{}));};
})();
