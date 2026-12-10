// ---- Penalties from the admin: a banned player sees a screen that cannot be closed (reason + end date, or permanent);
// a warning, a forced name change or a chat mute shows once as a short notice; a muted player's chat box is locked until the mute ends ----
Object.assign(I18N.ar,{pn_ban_t:'حسابك محظور',pn_until:'ينتهي الحظر: {0}',pn_perm:'حظر دائم',pn_reason:'السبب: {0}',pn_warn_t:'تحذير من الإدارة',
 pn_mute_t:'دردشتك مكتومة',pn_mute_u:'حتى {0}',pn_rename_t:'تم تغيير اسمك',pn_rename:'اسمك السابق مخالف، اختر اسمًا جديدًا من ملفك.',pn_ok:'حسنًا',
 pn_logout:'تسجيل الخروج',pn_muted_ph:'مكتومة حتى {0}',e_banned:'حسابك محظور',e_muted:'دردشتك مكتومة'});
Object.assign(I18N.en,{pn_ban_t:'Your account is banned',pn_until:'Ban ends: {0}',pn_perm:'Permanent ban',pn_reason:'Reason: {0}',pn_warn_t:'Warning from the admins',
 pn_mute_t:'Your chat is muted',pn_mute_u:'until {0}',pn_rename_t:'Your name was changed',pn_rename:'Your old name broke the rules. Pick a new one in your profile.',pn_ok:'OK',
 pn_logout:'Log out',pn_muted_ph:'Muted until {0}',e_banned:'Your account is banned',e_muted:'Your chat is muted'});
const PN={ban:null,mute:null,notices:[],at:0,loading:false,shown:null};
const pnDate=(iso,short)=>{try{return new Date(iso).toLocaleString(LANG==='en'?'en-GB':'ar-IQ-u-nu-latn',short?{timeZone:'Asia/Baghdad',weekday:'long',hour:'numeric',minute:'2-digit'}:{timeZone:'Asia/Baghdad',day:'numeric',month:'long',hour:'numeric',minute:'2-digit'});}catch(e){return String(iso).slice(0,16).replace('T',' ');}};
const PN_SHIELD='<svg viewBox="0 0 40 44" aria-hidden="true"><path d="M20 2l16 6v12c0 10-7 18-16 22C11 38 4 30 4 20V8z" fill="#c9473d" stroke="#fff" stroke-width="2"/><path d="M13 15l14 14M27 15L13 29" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/></svg>';
const PN_IC={warn:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l10 18H2z" fill="#ffb648" stroke="#7a4d08" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 9v6M12 18h.01" stroke="#3b2604" stroke-width="2.4" stroke-linecap="round"/></svg>',
 mute:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" fill="#8fe0ff" stroke="#123a86" stroke-width="1.4"/><path d="M3 3l18 18" stroke="#c9473d" stroke-width="2.6" stroke-linecap="round"/></svg>',
 rename:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4l11-11-4-4L4 16z" fill="#ffd45c" stroke="#7a4d08" stroke-width="1.4" stroke-linejoin="round"/></svg>'};
function pnDom(){if($('#pnBan'))return;const h=document.createElement('div');
 h.innerHTML='<div id="pnBan" class="modal" hidden role="alertdialog" aria-modal="true" aria-labelledby="pnBanT"><div class="sheet pnsheet"><div class="pnico">'+PN_SHIELD+'</div><h2 id="pnBanT"></h2><p id="pnBanR"></p><p id="pnBanU" class="pnu"></p><button type="button" class="mbtn navy sm" id="pnOut"></button></div></div>'+
  '<div id="pnNote" class="modal" hidden role="dialog" aria-modal="true" aria-labelledby="pnNoteT"><div class="sheet pnsheet"><div class="pnico" id="pnNoteI"></div><h2 id="pnNoteT"></h2><p id="pnNoteR"></p><p id="pnNoteU" class="pnu"></p><button type="button" class="mbtn gold" id="pnOk"></button></div></div>';
 const root=$('#qmodal').parentNode;while(h.firstChild)root.appendChild(h.firstChild);}
async function pnLoad(force){if(!Profile.exists()||PN.loading)return;if(!force&&Date.now()-PN.at<60000)return;PN.loading=true;PN.at=Date.now();
 try{const r=await NB.myPenalties();if(r){PN.ban=r.ban||null;PN.mute=r.mute||null;PN.notices=r.notices||[];}}catch(e){}finally{PN.loading=false;}pnApply();}
function pnApply(){pnDom();const b=PN.ban;
 if(b){$('#pnBanT').textContent=t('pn_ban_t');$('#pnBanR').textContent=b.reason?t('pn_reason',b.reason):'';$('#pnBanR').hidden=!b.reason;
  $('#pnBanU').textContent=b.until?t('pn_until',pnDate(b.until)):t('pn_perm');$('#pnOut').textContent=t('pn_logout');show('#pnBan',1);}
 else show('#pnBan',0);
 pnMuteBox();
 if(!b&&!PN.shown&&PN.notices.length)pnNote(PN.notices[0]);}
function pnNote(n){PN.shown=n;const k=n.kind;$('#pnNoteI').innerHTML=PN_IC[k]||PN_IC.warn;$('#pnNoteT').textContent=t(k==='mute'?'pn_mute_t':k==='rename'?'pn_rename_t':'pn_warn_t');
 $('#pnNoteR').textContent=k==='rename'?t('pn_rename'):(n.reason?t('pn_reason',n.reason):'');$('#pnNoteU').textContent=k==='mute'&&n.until?t('pn_mute_u',pnDate(n.until)):'';$('#pnNoteU').hidden=!(k==='mute'&&n.until);
 $('#pnOk').textContent=t('pn_ok');show('#pnNote',1);}
async function pnSeen(){const n=PN.shown;show('#pnNote',0);PN.shown=null;if(!n)return;PN.notices=PN.notices.filter(x=>x.id!==n.id);
 try{await NB.penaltySeen(n.id);}catch(e){}if(n.kind==='rename'){try{const me=await NB.me();if(me&&me.name){Profile.data.name=me.name;try{localStorage.setItem(Profile.key,JSON.stringify(Profile.data));}catch(_){}Profile.paint();}}catch(e){}}
 if(PN.notices.length)setTimeout(()=>pnNote(PN.notices[0]),250);}
// the tribe chat box while muted: locked, with the end time
function pnMuteBox(){const i=$('#tcIn'),s=$('#tcSend');if(!i)return;const m=PN.mute&&Date.parse(PN.mute.until)>Date.now()?PN.mute:null;
 i.disabled=!!m;if(s)s.disabled=!!m;i.placeholder=m?t('pn_muted_ph',pnDate(m.until,true)):t('chat_ph');i.classList.toggle('pnmuted',!!m);}
(function(){
 pnDom();
 addEventListener('kc-banned',()=>pnLoad(true));
 document.addEventListener('click',e=>{if(e.target.closest('#pnOk')){SND.play('click');pnSeen();return;}
  if(e.target.closest('#pnOut')){const b=e.target.closest('#pnOut');b.disabled=true;(async()=>{try{await auB().logout();}catch(_){}auClearAccountData(true);
   try{sessionStorage.setItem('kc-title','1');}catch(_){}location.reload();})();}},true);
 // nothing closes the ban screen
 document.addEventListener('keydown',e=>{if(!$('#pnBan').hidden){e.stopImmediatePropagation();if(e.key==='Escape'||e.key==='Backspace')e.preventDefault();}},true);
 const _ti=trInit;trInit=async function(){const r=await _ti.apply(this,arguments);pnLoad();return r;};
 const _rm=renderMenu;renderMenu=function(){const r=_rm.apply(this,arguments);pnLoad();return r;};
 const _to=tcOpen;tcOpen=function(){const r=_to.apply(this,arguments);pnMuteBox();pnLoad();return r;};
 // a modal hidden by another screen's "close all" comes back while the ban lasts
 setInterval(()=>{if(PN.ban&&$('#pnBan').hidden)pnApply();if(PN.mute&&Date.parse(PN.mute.until)<=Date.now()){PN.mute=null;pnMuteBox();}},3000);
})();
