// ---- Accounts: create account / log in with username + password, secure an older guest account, change password, log out ----
// Online: the password is stored (bcrypt) on the player's Supabase auth user by kc_account_secure, and logging in uses Supabase Auth
// with <username>@players.invalid, so a player keeps one uid (and all progress) on every device.
Object.assign(I18N.ar,{au_welcome:'مرحبًا بك في قلاع المعرفة',au_tab_new:'حساب جديد',au_tab_login:'تسجيل الدخول',au_name:'الاسم الظاهر',au_user:'اسم المستخدم',au_pass:'كلمة المرور',au_country:'الدولة',au_avatar:'اختر صورتك',
 au_create:'إنشاء الحساب',au_login:'دخول',au_eye:'إظهار كلمة المرور',au_pass_hint:'6 أحرف على الأقل — احفظها جيدًا، فهي مفتاح حسابك',au_login_hint:'ادخل باسم المستخدم وكلمة المرور لتستعيد حسابك وتقدّمك على هذا الجهاز.',
 au_bad_pass:'كلمة المرور قصيرة (6 أحرف على الأقل)',au_bad_login:'اسم المستخدم أو كلمة المرور غير صحيحة',au_rate:'محاولات كثيرة، انتظر قليلًا ثم حاول مجددًا',au_taken:'اسم المستخدم محجوز، اختر اسمًا آخر',
 au_net:'تعذّر الاتصال بالخادم.',au_retry:'إعادة المحاولة',au_offline:'العب الآن بدون حساب',au_busy_new:'جارٍ إنشاء حسابك…',au_busy_login:'جارٍ تسجيل الدخول…',au_done_new:'تم إنشاء حسابك 🎉',au_done_login:'أهلًا بعودتك!',
 au_fill:'أكمل الحقول المطلوبة',au_user_ph:'مثال: mahdi_iq',
 ac_edit:'تعديل الملف الشخصي',ac_title:'الحساب والأمان',ac_login_as:'تسجّل الدخول باسم',ac_change:'تغيير كلمة المرور',ac_old:'كلمة المرور الحالية',ac_new:'كلمة المرور الجديدة',ac_save_pw:'حفظ',
 ac_changed:'تم تغيير كلمة المرور ✓',ac_wrong:'كلمة المرور الحالية غير صحيحة',ac_rate:'محاولات خاطئة كثيرة، حاول بعد 15 دقيقة',ac_logout:'تسجيل الخروج',ac_logout_sure:'اضغط مجددًا لتأكيد الخروج',
 ac_guest_t:'أمّن حسابك',ac_guest_d:'حسابك الحالي بلا كلمة مرور. أضف كلمة مرور لتحمي تقدّمك وتدخل إلى حسابك من أي جهاز.',ac_secure:'تأمين الحساب',ac_secured:'تم تأمين حسابك ✓',ac_later:'لاحقًا',
 ac_user_note:'اسم المستخدم هو اسم الدخول أيضًا',ac_save_ed:'حفظ التعديلات',ac_need_net:'هذا يحتاج اتصالًا بالخادم',ac_new_ph:'6 أحرف على الأقل'});
Object.assign(I18N.en,{au_welcome:'Welcome to Knowledge Castles',au_tab_new:'New account',au_tab_login:'Log in',au_name:'Display name',au_user:'Username',au_pass:'Password',au_country:'Country',au_avatar:'Pick your avatar',
 au_create:'Create account',au_login:'Log in',au_eye:'Show password',au_pass_hint:'At least 6 characters — keep it safe, it is the key to your account',au_login_hint:'Log in with your username and password to restore your account and progress on this device.',
 au_bad_pass:'Password too short (at least 6 characters)',au_bad_login:'Wrong username or password',au_rate:'Too many attempts, wait a little and try again',au_taken:'Username is taken, choose another',
 au_net:'Could not reach the server.',au_retry:'Retry',au_offline:'Play now without an account',au_busy_new:'Creating your account…',au_busy_login:'Logging in…',au_done_new:'Account created 🎉',au_done_login:'Welcome back!',
 au_fill:'Fill in the required fields',au_user_ph:'e.g. mahdi_iq',
 ac_edit:'Edit profile',ac_title:'Account & security',ac_login_as:'You log in as',ac_change:'Change password',ac_old:'Current password',ac_new:'New password',ac_save_pw:'Save',
 ac_changed:'Password changed ✓',ac_wrong:'Current password is wrong',ac_rate:'Too many wrong attempts, try again in 15 minutes',ac_logout:'Log out',ac_logout_sure:'Tap again to confirm',
 ac_guest_t:'Secure your account',ac_guest_d:'Your account has no password yet. Add one to protect your progress and log in from any device.',ac_secure:'Secure account',ac_secured:'Your account is secured ✓',ac_later:'Later',
 ac_user_note:'Your username is also your login',ac_save_ed:'Save changes',ac_need_net:'This needs a server connection',ac_new_ph:'At least 6 characters'});
const AU={tab:'new',draft:{name:'',user:'',av:0},ok:{name:false,user:false},tm:0,busy:false,saving:false,sec:null};
try{const v=localStorage.getItem('kc-acct');AU.sec=v==='1'?true:v==='0'?false:null;}catch(e){}
const auB=()=>KC_ONLINE?SupaBackend:LocalBackend;
function auSetSec(v){AU.sec=v;try{localStorage.setItem('kc-acct',v?'1':'0');}catch(e){}acPaint();}
// everything stored on this device that belongs to one player (settings, graphics level and map layout stay)
function auClearAccountData(all){['qk-stats','qk-save','kc-dr-shown','kc-seen-season','kc-acct'].concat(all?['qk-profile']:[]).forEach(k=>{try{localStorage.removeItem(k);}catch(e){}});}
// usernames are checked on the server (unique, case-insensitive); the server also enforces this on save
ProfileService.remote={async check(u){if(ProfileService.reserved.includes(u))return{ok:false,why:'pf_u_taken'};return(await auB().usernameFree(u))?{ok:true}:{ok:false,why:'pf_u_taken'};},async save(){}};

// ---------- create account / log in screen ----------
const auEye=id=>'<button type="button" class="aueye" data-eye="'+id+'" aria-pressed="false" aria-label=""><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 5C6.5 5 2.7 9.3 1.5 12c1.2 2.7 5 7 10.5 7s9.3-4.3 10.5-7C21.3 9.3 17.5 5 12 5zm0 11.5A4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 0 1 0 9zm0-2.3a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z" fill="currentColor"/></svg></button>';
function auDom(){if($('#auth'))return;const d=document.createElement('div');
 d.innerHTML='<div id="auth" class="screen" hidden><div class="box"><div class="setsheet ausheet">'+
 '<div class="setHead"><div class="crop cL" aria-hidden="true"></div><div class="crop cR" aria-hidden="true"></div><h2 class="plaque"><span id="auTitle"></span></h2></div>'+
 '<div class="setBody aubody"><div class="autabs" role="tablist"><button type="button" role="tab" data-at="new" id="auTNew"></button><button type="button" role="tab" data-at="login" id="auTLogin"></button></div>'+
 '<div id="auNew" class="aupane aunew" role="tabpanel"><div class="auav"><span class="av" id="auAv"></span><small id="auLAv"></small><div class="auavg" id="auGrid" role="radiogroup"></div></div>'+
  '<div class="aufields">'+
  '<div class="auf"><label for="auName" id="auLName"></label><input id="auName" type="text" maxlength="14" autocomplete="nickname"><small class="note" id="auNameMsg"></small></div>'+
  '<div class="auf"><label for="auUser" id="auLUser"></label><span class="aui"><i>@</i><input id="auUser" type="text" maxlength="16" dir="ltr" autocapitalize="off" autocomplete="username" spellcheck="false"></span><small class="note" id="auUserMsg"></small></div>'+
  '<div class="auf"><label for="auPass" id="auLPass"></label><span class="aui"><input id="auPass" type="password" maxlength="72" dir="ltr" autocomplete="new-password">'+auEye('auPass')+'</span><small class="note" id="auPassMsg"></small></div>'+
  '<div class="auf"><label for="auCountry" id="auLCountry"></label><select id="auCountry"></select><small class="note"></small></div></div></div>'+
 '<div id="auLogin" class="aupane aulogin" role="tabpanel" hidden><p class="aulead" id="auLoginHint"></p>'+
  '<div class="auf"><label for="auLU" id="auLLU"></label><span class="aui"><i>@</i><input id="auLU" type="text" maxlength="16" dir="ltr" autocapitalize="off" autocomplete="username" spellcheck="false"></span></div>'+
  '<div class="auf"><label for="auLP" id="auLLP"></label><span class="aui"><input id="auLP" type="password" maxlength="72" dir="ltr" autocomplete="current-password">'+auEye('auLP')+'</span></div></div>'+
 '<div class="aumsg" id="auMsg" role="alert"></div></div>'+
 '<div class="setFoot"><button class="mbtn gold" id="auGo" type="button"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg><span id="auGoT"></span></button></div>'+
 '</div></div></div>';$('#profile').parentNode.insertBefore(d.firstChild,$('#profile'));
 ['#auName','#auUser','#auPass'].forEach(s=>$(s).addEventListener('input',()=>{auVal();if($('#auMsg').classList.contains('bad'))auMsg('');}));
 ['#auLU','#auLP'].forEach(s=>$(s).addEventListener('input',()=>auMsg('')));
 $('#auth').addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();auGo();}});}
function auNote(id,msg,ok){const m=$(id);if(!m)return;m.textContent=msg||'';m.className='note'+(ok===true?' ok':ok===false?' bad':'');}
function auMsg(html,ok){const m=$('#auMsg');m.innerHTML=html||'';m.className='aumsg'+(ok===false?' bad':ok===true?' ok':'');}
function auPaint(){const n=AU.tab==='new';$('#auTitle').textContent=t('au_welcome');$('#auTNew').textContent=t('au_tab_new');$('#auTLogin').textContent=t('au_tab_login');
 $('#auTNew').setAttribute('aria-selected',n);$('#auTLogin').setAttribute('aria-selected',!n);$('#auNew').hidden=!n;$('#auLogin').hidden=n;$('#auGoT').textContent=t(n?'au_create':'au_login');
 $('#auLName').textContent=t('au_name');$('#auLUser').textContent=t('au_user');$('#auLPass').textContent=t('au_pass');$('#auLCountry').textContent=t('au_country');$('#auLAv').textContent=t('au_avatar');
 $('#auLLU').textContent=t('au_user');$('#auLLP').textContent=t('au_pass');$('#auLoginHint').textContent=t('au_login_hint');$('#auUser').placeholder=t('au_user_ph');
 document.querySelectorAll('#auth .aueye').forEach(b=>b.setAttribute('aria-label',t('au_eye')));auMsg('');}
function auGrid(){$('#auGrid').innerHTML=AVATARS.map((a,i)=>PRG.AV_ITEM[i]||PRG.AV_HIDDEN.includes(i)?'':'<button type="button" role="radio" data-av="'+i+'" aria-checked="'+(AU.draft.av===i)+'"><span class="av" style="--s:30px;--avbg:linear-gradient(135deg,'+a[1]+','+a[2]+')">'+a[0]+'</span></button>').join('');Profile.paintAv($('#auAv'),AU.draft);}
function auOpen(tab){auDom();if(tab)AU.tab=tab;['#tap','#menu','#profile','#setup','#exitScr'].forEach(s=>show(s,0));show('#auth',1);auPaint();auGrid();
 $('#auCountry').innerHTML=typeof cOptions==='function'?cOptions($('#auCountry').value||''):'';auVal();}
function auVal(){const n=$('#auName').value.trim();AU.draft.name=n;AU.ok.name=n.length>=2&&n.length<=14;auNote('#auNameMsg',n&&!AU.ok.name?t('pf_n_bad'):'',false);
 const raw=$('#auUser').value,u=raw.trim().toLowerCase().replace(/[^a-z0-9_]/g,'');if(raw!==u)$('#auUser').value=u;
 if(u!==AU.draft.user){AU.draft.user=u;AU.ok.user=false;clearTimeout(AU.tm);
  if(!u)auNote('#auUserMsg',t('pf_u_note'));else{auNote('#auUserMsg',t('pf_u_chk'));AU.tm=setTimeout(async()=>{const r=await ProfileService.check(u);if(AU.draft.user!==u)return;AU.ok.user=r.ok;auNote('#auUserMsg',r.ok?t('pf_u_ok'):t(r.why),r.ok);},300);}}
 const p=$('#auPass').value;auNote('#auPassMsg',p&&p.length<6?t('au_bad_pass'):t('au_pass_hint'),p&&p.length<6?false:null);}
function auBusy(on,txt){AU.busy=on;const g=$('#auGo');g.disabled=on;g.classList.toggle('busy',on);$('#auGoT').textContent=on?txt:t(AU.tab==='new'?'au_create':'au_login');
 document.querySelectorAll('#auth input,#auth select,#auth .autabs button').forEach(i=>i.disabled=on);}
function auErr(e){const c=e&&e.code;if(c==='exists'||c==='taken'){AU.ok.user=false;auNote('#auUserMsg',t('au_taken'),false);auMsg(esc(t('au_taken')),false);return;}
 if(c==='badlogin'){auMsg(esc(t('au_bad_login')),false);return;}if(c==='rate'){auMsg(esc(t('au_rate')),false);return;}if(c==='weak'){auMsg(esc(t('au_bad_pass')),false);return;}
 const det=(e&&(e.detail||e.message))||'';console.warn('account',e);
 auMsg(esc(t('au_net'))+' <button type="button" class="aulink" id="auRetry">'+esc(t('au_retry'))+'</button>'+(AU.tab==='new'?' · <button type="button" class="aulink" id="auOffline">'+esc(t('au_offline'))+'</button>':'')+(det?'<small dir="ltr">'+esc(String(det).slice(0,140))+'</small>':''),false);}
function auGo(){if(AU.busy)return;SND.play('click');AU.tab==='new'?auCreate():auLogin();}
async function auCreate(){auVal();const pw=$('#auPass').value,p={name:AU.draft.name,user:AU.draft.user,av:AU.draft.av};
 if(!AU.ok.name||!p.user||pw.length<6){auMsg(esc(t(!AU.ok.name?'pf_n_bad':!p.user?'pf_u_note':'au_bad_pass')),false);return;}
 auBusy(true,t('au_busy_new'));auMsg('');
 try{if(!AU.ok.user){const r=await ProfileService.check(p.user);if(!r.ok)throw BErr('exists');}
  const b=auB();await b.register(p,pw);const c=$('#auCountry').value;if(c)try{await b.setCountry(c);}catch(e){}
  auClearAccountData(true);await ProfileService.save(p);auSetSec(true);
  TR.ready=false;TR.initP=null;auBusy(false);SND.play('claim');toast(t('au_done_new'),1800);show('#auth',0);show('#menu',1);renderMenu();
  trInit().then(()=>typeof pgRefresh==='function'&&pgRefresh()).catch(()=>{});
 }catch(e){auBusy(false);auErr(e);}}
async function auLogin(){const u=$('#auLU').value.trim().toLowerCase(),pw=$('#auLP').value;if(!u||!pw){auMsg(esc(t('au_fill')),false);return;}
 auBusy(true,t('au_busy_login'));auMsg('');
 try{const me=await auB().login(u,pw);if(!me||!me.username)throw BErr('badlogin');auClearAccountData(true);
  try{localStorage.setItem(Profile.key,JSON.stringify({name:me.name,user:me.username,av:me.av==null?0:me.av}));localStorage.setItem('kc-acct','1');sessionStorage.setItem('kc-title','1');}catch(e){}
  SND.play('claim');toast(t('au_done_login'),1500);$('#auGoT').textContent=t('au_done_login');setTimeout(()=>location.reload(),450);   // fresh start under the logged-in account
 }catch(e){auBusy(false);auErr(e);}}
// connection failed on first launch: let the player in as a local guest; they can secure the account later from the profile
async function auOffline(){auVal();const p={name:AU.draft.name,user:AU.draft.user,av:AU.draft.av};if(!AU.ok.name||!p.user){auMsg(esc(t('au_fill')),false);return;}
 await ProfileService.save(p);auSetSec(false);show('#auth',0);show('#menu',1);renderMenu();}

// ---------- profile: "Edit profile" drop-down + account & security box ----------
function acBox(){const s=AU.sec,pw=(k,ac,ph)=>'<span class="aui"><input type="password" data-ac="'+k+'" maxlength="72" dir="ltr" autocomplete="'+ac+'" placeholder="'+esc(ph)+'"><button type="button" class="aueye" data-eye="1" aria-label="'+esc(t('au_eye'))+'"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 5C6.5 5 2.7 9.3 1.5 12c1.2 2.7 5 7 10.5 7s9.3-4.3 10.5-7C21.3 9.3 17.5 5 12 5zm0 11.5A4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 0 1 0 9z" fill="currentColor"/></svg></button></span>';
 if(s===true)return'<div class="acbox"><h3>🔐 '+esc(t('ac_title'))+'</h3><p class="acline">'+esc(t('ac_login_as'))+' <b dir="ltr">@'+esc(Profile.data.user)+'</b></p>'+
  '<details class="acdet"><summary>'+esc(t('ac_change'))+'</summary><div class="acgrid">'+pw('old','current-password',t('ac_old'))+pw('new','new-password',t('ac_new'))+'<button type="button" class="mbtn navy sm" data-ac="chg">'+esc(t('ac_save_pw'))+'</button></div></details>'+
  '<small class="note" data-ac="msg"></small><button type="button" class="mbtn navy sm acout" data-ac="out">'+esc(t('ac_logout'))+'</button></div>';
 if(s===false)return'<div class="acbox warn"><h3>🛡️ '+esc(t('ac_guest_t'))+'</h3><p>'+esc(t('ac_guest_d'))+'</p><div class="acgrid">'+pw('pw','new-password',t('ac_new_ph'))+'<button type="button" class="mbtn gold sm" data-ac="sec">'+esc(t('ac_secure'))+'</button></div><small class="note" data-ac="msg"></small></div>';
 return'<div class="acbox"><small class="note">'+esc(t('ac_need_net'))+'</small></div>';}
function acMsg(box,m,ok){const n=box.querySelector('[data-ac=msg]');if(n){n.textContent=m||'';n.className='note'+(ok===true?' ok':ok===false?' bad':'');}}
async function acOnline(){await trInit();if(TR.off&&KC_ONLINE)throw BErr('off');return TR.off?LocalBackend:NB;}
async function acSecure(box,btn){const pw=(box.querySelector('[data-ac=pw]')||{}).value||'';if(pw.length<6){acMsg(box,t('au_bad_pass'),false);return;}
 btn.disabled=true;try{const r=await (await acOnline()).secure(pw);
  if(r&&(r.ok||r.error==='already')){auSetSec(true);SND.play('claim');toast(t('ac_secured'),1800);if(!$('#acModal')||$('#acModal').hidden)acRender();else show('#acModal',0);}
  else acMsg(box,t(r&&r.error==='weak'?'au_bad_pass':r&&r.error==='taken'?'au_taken':'au_net'),false);
 }catch(e){acMsg(box,t('ac_need_net'),false);}finally{btn.disabled=false;}}
async function acChange(box,btn){const o=box.querySelector('[data-ac=old]').value,n=box.querySelector('[data-ac=new]').value;if(n.length<6){acMsg(box,t('au_bad_pass'),false);return;}
 btn.disabled=true;try{const r=await (await acOnline()).changePassword(o,n);
  if(r&&r.ok){acMsg(box,t('ac_changed'),true);SND.play('claim');box.querySelectorAll('input').forEach(i=>i.value='');box.querySelector('details').open=false;}
  else acMsg(box,t(r&&r.error==='wrong'?'ac_wrong':r&&r.error==='rate'?'ac_rate':r&&r.error==='weak'?'au_bad_pass':'au_net'),false);
 }catch(e){acMsg(box,t('ac_need_net'),false);}finally{btn.disabled=false;}}
async function acLogout(btn){if(!btn.dataset.arm){btn.dataset.arm='1';btn.textContent=t('ac_logout_sure');btn.classList.add('arm');setTimeout(()=>{if(btn.isConnected){delete btn.dataset.arm;btn.textContent=t('ac_logout');btn.classList.remove('arm');}},3500);return;}
 btn.disabled=true;try{await auB().logout();}catch(e){}auClearAccountData(true);try{sessionStorage.setItem('kc-title','1');sessionStorage.removeItem('kc-acp');}catch(e){}location.reload();}
function acRender(){const ed=$('#pfEd');if(!ed)return;let a=$('#pfAcc');if(!a){a=document.createElement('div');a.id='pfAcc';ed.appendChild(a);}a.innerHTML=Profile.exists()?acBox():'';}
// the rewards/edit tabs become: reward track by default + an "Edit profile" drop-down; the save button only shows while editing
// the edit button lives on the profile card (top corner); while editing, the right column shows the edit form under its own header
const PF_PEN='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 17.2V20h2.8l8.3-8.3-2.8-2.8zM19.7 7.6a1 1 0 0 0 0-1.4l-1.9-1.9a1 1 0 0 0-1.4 0l-1.5 1.5 2.8 2.8z" fill="currentColor"/></svg>';
function acTabsUi(){const tabs=$('#pfTabs');if(!tabs)return;tabs.hidden=true;const old=$('.pfmain>#pfEdT');if(old)old.remove();
 const has=Profile.exists(),open=RW.tab==='ed',C=$('#pfCard');let tg=$('#pfEdT');
 if(C&&has&&(!tg||tg.parentNode!==C)){if(tg)tg.remove();tg=document.createElement('button');tg.type='button';tg.id='pfEdT';tg.className='pfedt';C.appendChild(tg);}
 if(tg){tg.hidden=!has;tg.setAttribute('aria-expanded',open);tg.classList.toggle('open',open);
  tg.innerHTML=PF_PEN+'<span>'+esc(t('ac_edit_s'))+'</span>'+(AU.sec===false?'<i class="acdot"></i>':'');tg.setAttribute('aria-label',t('ac_edit'));}
 let hd=$('#pfEdHead');const ed=$('#pfEd');
 if(ed&&!hd){hd=document.createElement('div');hd.id='pfEdHead';hd.className='pfedhead';ed.insertBefore(hd,ed.firstChild);}
 if(hd){hd.hidden=!has;hd.innerHTML='<h3>'+PF_PEN+'<span>'+esc(t('ac_edit'))+'</span></h3><button type="button" class="pfedx" id="pfEdX">'+esc(t('ac_close_ed'))+' ✕</button>';}
 const sv=$('#pfSave');if(sv){sv.hidden=has&&!open;const sp=sv.querySelector('span');if(sp)sp.textContent=t(has?'ac_save_ed':'pf_save');}
 if(open){acRender();if(typeof pfCountryInit==='function')pfCountryInit();}}
function acPaint(){const m=$('#mProfile');if(m)m.classList.toggle('needsec',AU.sec===false&&Profile.exists());if($('#pfEdT')&&!$('#profile').hidden)acTabsUi();}
async function acRefresh(){if(!Profile.exists())return;try{await trInit();if(TR.off&&KC_ONLINE)return;const s=await (TR.off?LocalBackend:NB).accountState();if(s)auSetSec(!!s.secured);}catch(e){}acPrompt();}
// older accounts made before passwords existed: ask once per session to add one
function acPrompt(){if(window.__kcNoAuto||AU.sec!==false||!Profile.exists())return;let k='';try{k=sessionStorage.getItem('kc-acp')||'';}catch(e){}
 if(k||!$('#menu')||$('#menu').hidden||modalOpen())return;try{sessionStorage.setItem('kc-acp','1');}catch(e){}
 if(!$('#acModal')){const d=document.createElement('div');d.innerHTML='<div id="acModal" class="modal" hidden><div class="sheet tsheet acsheet"><div class="shead"><h2></h2><button class="ibtn" id="acX" type="button" aria-label="close">✕</button></div><div class="tbody" id="acBody"></div></div></div>';$('#qmodal').parentNode.appendChild(d.firstChild);}
 $('#acModal h2').textContent='🛡️ '+t('ac_guest_t');$('#acBody').innerHTML=acBox().replace('<h3>🛡️ '+esc(t('ac_guest_t'))+'</h3>','')+'<button type="button" class="mbtn navy sm aclater" id="acLater">'+esc(t('ac_later'))+'</button>';show('#acModal',1);}
document.addEventListener('click',e=>{const x=e.target;
 const tb=x.closest('#auth [data-at]');if(tb){if(AU.busy)return;AU.tab=tb.dataset.at;SND.play('click');auPaint();return;}
 if(x.closest('#auGo')){auGo();return;}
 const av=x.closest('#auGrid [data-av]');if(av){AU.draft.av=+av.dataset.av;SND.play('avatar');auGrid();return;}
 const eye=x.closest('.aueye');if(eye){const i=eye.parentNode.querySelector('input');if(i){i.type=i.type==='password'?'text':'password';eye.setAttribute('aria-pressed',i.type==='text');}return;}
 if(x.closest('#auRetry')){auGo();return;}if(x.closest('#auOffline')){auOffline();return;}
 if(x.closest('#pfEdT')||x.closest('#pfEdX')){RW.tab=RW.tab==='ed'?'rw':'ed';SND.play('click');rwTabs();const m=$('#profile .setBody');if(m)m.scrollTop=0;return;}
 const box=x.closest('.acbox');if(box){const b=x.closest('[data-ac]');if(b&&b.tagName==='BUTTON'){const k=b.dataset.ac;if(k==='sec')acSecure(box,b);else if(k==='chg')acChange(box,b);else if(k==='out')acLogout(b);}return;}
 if(x.closest('#acX')||x.closest('#acLater')){show('#acModal',0);return;}
 if(x.closest('#akX'))setTimeout(acPrompt,600);});   // show the secure-account prompt after the daily-reward window closes
// hooks into the existing profile code
const _acOpenProfile=openProfile;openProfile=function(){if(!Profile.exists()){auOpen();return;}const r=_acOpenProfile.apply(this,arguments);acRefresh();return r;};
const _acRwTabs=rwTabs;rwTabs=function(){_acRwTabs.apply(this,arguments);acTabsUi();};
const _acRenderMenu=renderMenu;renderMenu=function(){_acRenderMenu.apply(this,arguments);acPaint();setTimeout(acPrompt,1500);};
// saving profile edits goes to the server first, so a taken username can never leave the device and the server out of step
(function(){const pf=$('#pfSave');if(!pf)return;const prev=pf.onclick;pf.onclick=async function(){if(pf.disabled||AU.saving)return;
 if(Profile.exists()){AU.saving=true;pf.disabled=true;let okToGo=false;
  try{const b=await acOnline();TR.me=Object.assign(TR.me||{},await b.saveProfile(Object.assign({},PF.draft)));okToGo=true;}
  catch(e){const taken=e&&e.code==='exists';if(taken)pfSet('#pfUserMsg',t('au_taken'),false);toast(t(taken?'au_taken':'ac_need_net'),2600);}
  finally{AU.saving=false;pf.disabled=false;}if(!okToGo)return;}
 return prev.apply(this,arguments);};})();
if(Profile.exists())setTimeout(acRefresh,1500);
// bootFlow() ran earlier (07-ui) with the old profile form; without an account the right first screen is the account screen
if(!document.getElementById('ktTitle')&&!Profile.exists())auOpen();

const _acRwCard=rwCard;rwCard=function(){const r=_acRwCard.apply(this,arguments);acTabsUi();return r;};
Object.assign(I18N.ar,{ac_edit_s:'تعديل',ac_editing:'يتم التعديل',ac_close_ed:'إغلاق'});Object.assign(I18N.en,{ac_edit_s:'Edit',ac_editing:'Editing',ac_close_ed:'Close'});
