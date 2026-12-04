// ---- Password recovery code: shown once after an account gets a password; "Forgot password?" on the login screen;
// a new code from the profile; a one-time offer for older accounts that have none ----
Object.assign(I18N.ar,{rc_title:'رمز الاسترجاع',rc_lead:'احفظ هذا الرمز في مكان آمن: به تستعيد حسابك إذا نسيت كلمة المرور. لن يظهر مرة أخرى.',
 rc_copy:'نسخ',rc_copied:'تم النسخ ✓',rc_saved:'حفظتُ الرمز',rc_ask:'أنشئ رمزًا تستعيد به حسابك إذا نسيت كلمة المرور.',rc_make:'أنشئ الرمز',
 rc_forgot:'نسيت كلمة المرور؟',rc_hint:'أدخل اسم المستخدم ورمز الاسترجاع، ثم اختر كلمة مرور جديدة.',rc_code:'رمز الاسترجاع',rc_go:'استرجاع الحساب',
 rc_back:'رجوع إلى تسجيل الدخول',rc_bad:'اسم المستخدم أو رمز الاسترجاع غير صحيح',rc_rate:'محاولات خاطئة كثيرة، حاول بعد ساعة',rc_busy:'جارٍ استرجاع حسابك…',
 rc_done:'تم استرجاع حسابك ✓',rc_has:'موجود ✓',rc_none:'غير موجود',rc_regen:'رمز جديد',rc_regen_sure:'اضغط مجددًا: سيتوقف الرمز القديم',rc_fail:'تعذّر إنشاء الرمز، حاول لاحقًا'});
Object.assign(I18N.en,{rc_title:'Recovery code',rc_lead:'Keep this code somewhere safe: it gets your account back if you forget your password. It will not be shown again.',
 rc_copy:'Copy',rc_copied:'Copied ✓',rc_saved:'I saved the code',rc_ask:'Create a code that gets your account back if you forget your password.',rc_make:'Create code',
 rc_forgot:'Forgot your password?',rc_hint:'Enter your username and recovery code, then choose a new password.',rc_code:'Recovery code',rc_go:'Recover account',
 rc_back:'Back to log in',rc_bad:'Wrong username or recovery code',rc_rate:'Too many wrong tries, try again in an hour',rc_busy:'Recovering your account…',
 rc_done:'Account recovered ✓',rc_has:'Saved ✓',rc_none:'None yet',rc_regen:'New code',rc_regen_sure:'Tap again: the old code will stop working',rc_fail:'Could not create the code, try again later'});
const RC={after:null};
(function(){const _mo=modalOpen;modalOpen=function(){const m=document.getElementById('rcModal');return _mo.apply(this,arguments)||!!(m&&!m.hidden);};})();
const RC_COPY='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M5 16V5.5A2.5 2.5 0 0 1 7.5 3H15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
async function rcB(){await trInit();if(TR.off&&KC_ONLINE)throw BErr('off');return TR.off?LocalBackend:NB;}
function rcDom(){if($('#rcModal'))return;const d=document.createElement('div');
 d.innerHTML='<div id="rcModal" class="modal" hidden><div class="sheet tsheet rcsheet"><div class="shead"><h2></h2><button class="ibtn" id="rcX" type="button" aria-label="close">✕</button></div><div class="tbody" id="rcBody"></div></div></div>';
 $('#qmodal').parentNode.appendChild(d.firstChild);}
// mode 'show': the code, must be acknowledged; mode 'ask': offer to create one
function rcShow(mode,code,after){rcDom();RC.after=after||null;$('#rcModal h2').textContent='🔑 '+t('rc_title');$('#rcX').hidden=mode==='show';
 $('#rcBody').innerHTML=mode==='show'?
  '<p class="rclead">'+esc(t('rc_lead'))+'</p><div class="rccode" dir="ltr" id="rcCode">'+esc(code)+'</div>'+
  '<div class="rcrow"><button type="button" class="mbtn navy sm" id="rcCopy">'+RC_COPY+'<span>'+esc(t('rc_copy'))+'</span></button><button type="button" class="mbtn gold sm" id="rcOk">'+esc(t('rc_saved'))+'</button></div>':
  '<p class="rclead">'+esc(t('rc_ask'))+'</p><div class="rcrow"><button type="button" class="mbtn navy sm" id="rcLater">'+esc(t('ac_later'))+'</button><button type="button" class="mbtn gold sm" id="rcMake">'+esc(t('rc_make'))+'</button></div><small class="note" id="rcMsg"></small>';
 show('#rcModal',1);}
// the daily gift waits while this window is open (akAuto skips when a window is up), so it gets its turn right after
function rcAfter(){if(typeof akAuto==='function')setTimeout(akAuto,500);}
function rcClose(){show('#rcModal',0);const f=RC.after;RC.after=null;if(f)f();rcAfter();}
// make a code and show it (after sign-up, after securing a guest, from the profile, after a recovery)
async function rcIssue(after){try{const r=await (await rcB()).recoveryNew();if(r&&r.ok&&r.code){SND.play('claim');rcShow('show',r.code,after);return true;}}catch(e){}
 toast(t('rc_fail'),2200);if(after)after();return false;}
async function rcCopy(){const c=($('#rcCode')||{}).textContent||'';let ok=false;try{await navigator.clipboard.writeText(c);ok=true;}catch(e){}
 if(!ok){try{const r=document.createRange();r.selectNodeContents($('#rcCode'));const s=getSelection();s.removeAllRanges();s.addRange(r);ok=document.execCommand('copy');}catch(e){}}
 const b=$('#rcCopy');if(b&&ok){b.querySelector('span').textContent=t('rc_copied');setTimeout(()=>{if(b.isConnected)b.querySelector('span').textContent=t('rc_copy');},1600);}}

// ---------- login screen: "Forgot your password?" pane ----------
// the login screen may already be built when this file loads (opened at start-up), so the pane is added either way
function rcAuthInject(){const lg=$('#auLogin');if(!lg||$('#auForgot'))return;
  // the link sits on the password label's line, so the login pane needs no extra row
  const lp=$('#auLLP');const row=document.createElement('div');row.className='aulrow';lp.parentNode.insertBefore(row,lp);row.appendChild(lp);
  row.insertAdjacentHTML('beforeend','<button type="button" class="aulink" id="auForgot"></button>');
  lg.insertAdjacentHTML('afterend','<div id="auRec" class="aupane aurec" role="tabpanel" hidden><p class="aulead" id="auRecHint"></p>'+
   '<div class="auf"><label for="auRU" id="auLRU"></label><span class="aui"><i>@</i><input id="auRU" type="text" maxlength="16" dir="ltr" autocapitalize="off" autocomplete="username" spellcheck="false"></span></div>'+
   '<div class="auf"><label for="auRC" id="auLRC"></label><span class="aui"><input id="auRC" type="text" maxlength="24" dir="ltr" autocapitalize="characters" autocomplete="off" spellcheck="false" placeholder="KC-XXXX-XXXX-XXXX"></span></div>'+
   '<div class="auf"><label for="auRP" id="auLRP"></label><span class="aui"><input id="auRP" type="password" maxlength="72" dir="ltr" autocomplete="new-password">'+auEye('auRP')+'</span></div>'+
   '<div class="aurecb"><button type="button" class="aulink" id="auRecBack"></button></div></div>');
  ['#auRU','#auRC','#auRP'].forEach(s=>$(s).addEventListener('input',()=>auMsg('')));}
(function(){const _dom=auDom;auDom=function(){const r=_dom.apply(this,arguments);rcAuthInject();return r;};
 if($('#auth')){rcAuthInject();if(!$('#auth').hidden)setTimeout(()=>auPaint(),0);}
 const _paint=auPaint;auPaint=function(){const rec=AU.tab==='rec';const r=_paint.apply(this,arguments);if(!$('#auRec'))return r;
  $('#auRec').hidden=!rec;if(rec){$('#auLogin').hidden=true;$('#auGoT').textContent=t('rc_go');}
  $('#auForgot').textContent=t('rc_forgot');$('#auRecBack').textContent=t('rc_back');$('#auRecHint').textContent=t('rc_hint');
  $('#auLRU').textContent=t('au_user');$('#auLRC').textContent=t('rc_code');$('#auLRP').textContent=t('ac_new');return r;};
 const _busy=auBusy;auBusy=function(on,txt){const r=_busy.apply(this,arguments);if(!on&&AU.tab==='rec')$('#auGoT').textContent=t('rc_go');return r;};
 const _go=auGo;auGo=function(){if(AU.tab==='rec'){if(AU.busy)return;SND.play('click');auRecover();return;}return _go.apply(this,arguments);};
 // a new account / a newly secured guest gets its code straight away
 const _cr=auCreate;auCreate=async function(){const r=await _cr.apply(this,arguments);if(AU.sec===true&&$('#auth').hidden)rcIssue();return r;};
 const _sec=acSecure;acSecure=async function(){const was=AU.sec;const r=await _sec.apply(this,arguments);if(was!==true&&AU.sec===true)rcIssue(()=>{if(!$('#profile').hidden)acRender();});return r;};
})();
async function auRecover(){const u=$('#auRU').value.trim().toLowerCase(),c=$('#auRC').value,pw=$('#auRP').value;
 if(!u||!c.trim()||!pw){auMsg(esc(t('au_fill')),false);return;}if(pw.length<6){auMsg(esc(t('au_bad_pass')),false);return;}
 auBusy(true,t('rc_busy'));auMsg('');
 try{const b=auB(),r=await b.recover(u,c,pw);
  if(!r||!r.ok){auBusy(false);auMsg(esc(t(r&&r.error==='rate'?'rc_rate':r&&r.error==='weak'?'au_bad_pass':r&&r.error==='invalid'?'rc_bad':'au_net')),false);return;}
  // signed in with the new password; the old code is spent, so a fresh one is shown before the game restarts under this account
  const me=await b.login(u,pw);if(!me||!me.username)throw BErr('badlogin');auClearAccountData(true);
  try{localStorage.setItem(Profile.key,JSON.stringify({name:me.name,user:me.username,av:me.av==null?0:me.av}));localStorage.setItem('kc-acct','1');sessionStorage.setItem('kc-title','1');}catch(e){}
  auBusy(false);toast(t('rc_done'),1600);
  let shown=false;try{const n=await b.recoveryNew();if(n&&n.ok&&n.code){SND.play('claim');shown=true;rcShow('show',n.code,()=>location.reload());}}catch(e){}
  if(!shown)setTimeout(()=>location.reload(),450);
 }catch(e){auBusy(false);auErr(e);}}

// ---------- profile: recovery code row in the account box ----------
(function(){const _render=acRender;acRender=function(){const r=_render.apply(this,arguments);rcRow();return r;};})();
async function rcRow(){const box=$('#pfAcc .acbox');if(!box||AU.sec!==true||box.querySelector('.acrc'))return;
 const row=document.createElement('div');row.className='acrc';row.innerHTML='<span>🔑 '+esc(t('rc_title'))+': <b id="rcState">…</b></span><button type="button" class="mbtn navy sm" data-ac="rc" hidden></button>';
 const out=box.querySelector('.acout');box.insertBefore(row,out||null);
 let has=null;try{const s=await (await rcB()).recoveryState();has=!!(s&&s.has);}catch(e){}
 if(!row.isConnected)return;const st=row.querySelector('#rcState'),b=row.querySelector('[data-ac=rc]');
 if(has===null){st.textContent='—';return;}st.textContent=t(has?'rc_has':'rc_none');st.className=has?'ok':'';b.hidden=false;b.dataset.has=has?'1':'';b.textContent=t(has?'rc_regen':'rc_make');}
document.addEventListener('click',e=>{const x=e.target;
 const b=x.closest('#pfAcc [data-ac=rc]');if(b){if(b.dataset.has&&!b.dataset.arm){b.dataset.arm='1';b.textContent=t('rc_regen_sure');b.classList.add('arm');
   setTimeout(()=>{if(b.isConnected&&b.dataset.arm){delete b.dataset.arm;b.textContent=t('rc_regen');b.classList.remove('arm');}},3500);return;}
  b.disabled=true;rcIssue(()=>acRender()).finally(()=>{if(b.isConnected)b.disabled=false;});return;}
 if(x.closest('#auForgot')){if(AU.busy)return;AU.tab='rec';const u=$('#auLU').value.trim();if(u&&!$('#auRU').value)$('#auRU').value=u;auMsg('');auPaint();setTimeout(()=>$('#auRU').focus(),50);return;}
 if(x.closest('#auRecBack')){if(AU.busy)return;AU.tab='login';auMsg('');auPaint();return;}
 if(x.closest('#rcCopy')){rcCopy();return;}
 if(x.closest('#rcOk')){rcClose();return;}
 if(x.closest('#rcX')||x.closest('#rcLater')){RC.after=null;show('#rcModal',0);rcAfter();return;}
 if(x.closest('#rcMake')){show('#rcModal',0);rcIssue();return;}
 if(x.closest('#akX'))setTimeout(rcOffer,900);});

// ---------- older password-protected accounts without a code: offered once on this device ----------
function rcOfferKey(){return'kc-rc-ask-'+((Profile.data||{}).user||'');}
async function rcOffer(force){if(!force&&window.__kcNoAuto)return false;if(!Profile.exists()||AU.sec!==true)return false;
 let asked='';try{asked=localStorage.getItem(rcOfferKey())||'';}catch(e){}if(asked&&!force)return false;
 if(!$('#menu')||$('#menu').hidden||modalOpen())return false;
 let has=true;try{const s=await (await rcB()).recoveryState();has=!!(s&&s.has);}catch(e){return false;}
 try{localStorage.setItem(rcOfferKey(),'1');}catch(e){}
 if(has||modalOpen()||$('#menu').hidden)return false;rcShow('ask');return true;}
(function(){let n=0;const tick=()=>{if(window.__kcNoAuto||n++>12)return;rcOffer().then(sh=>{if(!sh)setTimeout(tick,3000);});};setTimeout(tick,4000);})();
