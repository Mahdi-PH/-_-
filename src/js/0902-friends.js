// ---- Friends outside the tribe, direct room invites, "Play again" (stage 5b) ----
// Friends live in Start playing → With friends: add by username, accept / decline requests, online now, remove.
// A friend can be invited straight into a room (from that list or from the room lobby); the invite reaches the bell with "Join".
// Friends' rooms no longer need a tribe. At the end of a friends' match "Play again" makes a room with the same settings and
// invites the same players; it starts when everyone is in (they join ready) or when the host starts with whoever came.
Object.assign(I18N.ar,{fd_title:'الأصدقاء',fd_add:'إضافة صديق',fd_user:'اسم المستخدم',fd_sendreq:'أرسل الطلب',fd_sent:'أُرسل طلب الصداقة ✓',fd_now:'أصبحتما صديقين ✓',
 e_self:'هذا اسم المستخدم الخاص بك',e_already:'صديقك بالفعل',e_pending:'أرسلت له طلبًا من قبل',e_unavailable:'لا يمكن إرسال طلب لهذا اللاعب',e_limit:'وصلت الحد المسموح',
 fd_in:'يريد أن يكون صديقك',fd_out:'بانتظار الرد',fd_accept:'قبول',fd_reject:'رفض',fd_cancel:'إلغاء',fd_online:'متصل الآن',fd_offline:'غير متصل',
 fd_invite:'ادعُ',fd_invited:'أُرسلت ✓',fd_inroom:'في الغرفة',fd_remove:'إزالة',fd_sure:'متأكد؟',fd_none:'لا أصدقاء بعد. أضف صديقًا باسم المستخدم.',
 fd_inv_title:'دعوة الأصدقاء',rm_invite:'دعوة الأصدقاء',rm_again:'مباراة ثانية',rm_again_join:'انضم للمباراة الثانية',rm_again_wait:'بانتظار اللاعبين: {0}/{1}',
 nt_freq:'«{0}» يريد أن يكون صديقك',nt_finv:'«{0}» يدعوك إلى غرفة',nt_rematch:'«{0}» يدعوك لمباراة ثانية',nt_view:'عرض',nt_k_finv:'دعوات الأصدقاء',nt_k_freq:'طلبات الصداقة'});
Object.assign(I18N.en,{fd_title:'Friends',fd_add:'Add friend',fd_user:'Username',fd_sendreq:'Send request',fd_sent:'Friend request sent ✓',fd_now:'You are now friends ✓',
 e_self:'That is your own username',e_already:'Already your friend',e_pending:'You already sent a request',e_unavailable:'You can\'t send a request to this player',e_limit:'You reached the limit',
 fd_in:'wants to be your friend',fd_out:'Waiting for reply',fd_accept:'Accept',fd_reject:'Decline',fd_cancel:'Cancel',fd_online:'Online now',fd_offline:'Offline',
 fd_invite:'Invite',fd_invited:'Sent ✓',fd_inroom:'In the room',fd_remove:'Remove',fd_sure:'Sure?',fd_none:'No friends yet. Add one by username.',
 fd_inv_title:'Invite friends',rm_invite:'Invite friends',rm_again:'Play again',rm_again_join:'Join the rematch',rm_again_wait:'Waiting for players: {0}/{1}',
 nt_freq:'{0} wants to be your friend',nt_finv:'{0} invites you to a room',nt_rematch:'{0} invites you to play again',nt_view:'View',nt_k_finv:'Friend invites',nt_k_freq:'Friend requests'});
const FR={list:[],inv:[],loaded:false,un:null,add:false,sent:new Set(),arm:null,last:null,busy:false,tm:0};
const FR_USER='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.2" fill="currentColor"/><path d="M3.8 20.5c.6-4.3 4-6.8 8.2-6.8s7.6 2.5 8.2 6.8z" fill="currentColor"/></svg>';
const frOff=()=>typeof TR==='undefined'||(TR.off&&KC_ONLINE)||!Profile.exists();
// one load at a time; a request for a fresh load during one runs once more right after it
function frLoad(){if(FR.lp){FR.again=true;return FR.lp;}FR.lp=frLoad1().finally(()=>{FR.lp=null;if(FR.again){FR.again=false;frLoad();}});return FR.lp;}
async function frLoad1(){if(frOff())return;try{await trInit();if(frOff())return;
  const [l,i]=await Promise.all([NB.friends(),NB.roomInvites()]);FR.list=l||[];FR.inv=i||[];FR.loaded=true;
  if(!FR.un&&NB.socialSub)FR.un=NB.socialSub(()=>{clearTimeout(FR.tm);FR.tm=setTimeout(frLoad,250);});}catch(e){console.warn('friends',e);}
 try{ntRefresh();}catch(e){}frRepaint();frEndBtn();}
function frRepaint(){const P=$('#frPane');if(P&&!$('#setup').hidden&&$('#setup').classList.contains('fr')&&P.querySelector('.frf'))frPaintList();const w=$('#puWrap');if(w&&!w.hidden&&$('#puPop .frpick'))frPick();}
// ---------- Start playing → With friends ----------
frPaint=async function(){await trInit();
 let rooms=[];if(TR.tribe){try{rooms=await NB.roomList(TR.tribe.id);}catch(e){}}
 const P=$('#frPane');if(!P||!$('#setup').classList.contains('fr'))return;   // painted only if the player is still on the friends setup
 P.innerHTML='<div class="frrow"><input id="frCode" maxlength="6" placeholder="'+t('fr_enter')+'" autocomplete="off" style="text-transform:uppercase;text-align:center;letter-spacing:.2em"><button class="gbtn" id="frJoin" type="button">'+t('fr_join')+'</button><button class="gbtn ghost" id="frMk" type="button">'+t('tr_mkroom')+'</button></div>'+
  '<div class="frcols'+(TR.tribe?'':' one')+'"><div class="frf"></div>'+(TR.tribe?'<div class="frl"><b>'+t('tr_nrooms')+'</b>'+(rooms.length?rooms.map(r=>'<button class="rcard2" data-rc="'+r.code+'" type="button"><span dir="ltr">'+r.code+'</span><small>'+r.players.length+'/'+r.settings.players+' · '+esc(r.players[0].name)+'</small></button>').join(''):'<small>'+t('tr_noroom')+'</small>')+'</div>':'')+'</div>';
 frPaintList();if(!frOff())frLoad();};
function frRow(f){const av=avOf(f.av,26),nm='<bdi>'+esc(f.name||f.username||'')+'</bdi>';
 if(f.kind==='in')return'<div class="frr in">'+av+'<span class="frn">'+nm+'<small>'+esc(t('fd_in'))+'</small></span><button type="button" class="mini good" data-fa="accept" data-u="'+esc(f.uid)+'">'+esc(t('fd_accept'))+'</button><button type="button" class="mini" data-fa="reject" data-u="'+esc(f.uid)+'">'+esc(t('fd_reject'))+'</button></div>';
 if(f.kind==='out')return'<div class="frr out">'+av+'<span class="frn">'+nm+'<small>'+esc(t('fd_out'))+'</small></span><button type="button" class="mini" data-fa="remove" data-u="'+esc(f.uid)+'">'+esc(t('fd_cancel'))+'</button></div>';
 const arm=FR.arm===f.uid;
 return'<div class="frr">'+av+'<span class="frn">'+nm+'<small class="'+(f.online?'on':'')+'"><i class="frdot"></i>'+esc(t(f.online?'fd_online':'fd_offline'))+'</small></span>'+
  '<button type="button" class="mini good" data-fa="invite" data-u="'+esc(f.uid)+'">'+esc(t('fd_invite'))+'</button>'+
  '<button type="button" class="mini'+(arm?' bad':' frx')+'" data-fa="'+(arm?'remove':'arm')+'" data-u="'+esc(f.uid)+'" aria-label="'+esc(t('fd_remove'))+'">'+(arm?esc(t('fd_sure')):'✕')+'</button></div>';}
function frPaintList(){const B=document.querySelector('#frPane .frf');if(!B)return;const L=FR.list,fr=L.filter(x=>x.kind==='friend');
 B.innerHTML='<div class="frh">'+FR_USER+'<b>'+esc(t('fd_title'))+'</b><span class="frc">'+fr.length+'</span><button type="button" class="mini" id="frAddB" aria-expanded="'+FR.add+'">+ '+esc(t('fd_add'))+'</button></div>'+
  (FR.add?'<div class="fradd"><input id="frUser" maxlength="16" dir="ltr" autocomplete="off" placeholder="'+esc(t('fd_user'))+'"><button type="button" class="mini good" id="frAddGo">'+esc(t('fd_sendreq'))+'</button></div>':'')+
  '<div class="frlist">'+(L.length?L.filter(x=>x.kind==='in').concat(fr,L.filter(x=>x.kind==='out')).map(frRow).join(''):'<small class="tdemo">'+esc(t('fd_none'))+'</small>')+'</div>';}
async function frAct(k,u){try{await trInit();
 if(k==='accept'){await NB.friendRespond(u,true);toast(t('fd_now'),1600);SND.play('claim');}
 else if(k==='reject')await NB.friendRespond(u,false);
 else if(k==='arm'){FR.arm=u;frPaintList();setTimeout(()=>{if(FR.arm===u){FR.arm=null;frPaintList();}},3000);return;}
 else if(k==='remove'){FR.arm=null;await NB.friendRemove(u);}
 else if(k==='invite'){if(TR.room&&TR.rview==='lobby'){await frInvite(u);return;}FR.after=[u];roomCfg();return;}
 await frLoad();}catch(e){trErr(e);}}
async function frAdd(){const i=$('#frUser');const v=(i&&i.value||'').trim().replace(/^@/,'');if(!v)return;const b=$('#frAddGo');b.disabled=true;
 try{await trInit();const r=await NB.friendRequest(v);toast(t(r.status==='friends'?'fd_now':'fd_sent'),1800);SND.play('claim');FR.add=false;await frLoad();}catch(e){trErr(e);if(b.isConnected)b.disabled=false;}}
async function frInvite(u){const R=TR.room;if(!R)return;try{const r=await NB.roomInvite(R.code,[u]);if(r&&r.sent)FR.sent.add(R.code+'|'+u);toast(t('fd_invited'),1200);frPick();}catch(e){trErr(e);}}
// ---------- room lobby: "Invite friends" picker ----------
function frPick(){puDom();const R=TR.room,fr=FR.list.filter(x=>x.kind==='friend'),inR=u=>R&&R.players.some(p=>p.uid===u);
 $('#puPop').innerHTML='<div class="puh"><b>'+FR_USER+esc(t('fd_inv_title'))+'</b><button type="button" class="ibtn" data-pu="close" aria-label="'+esc(t('pu_cancel'))+'">✕</button></div><div class="bll frpick">'+
  (fr.length?fr.map(f=>{const sent=R&&FR.sent.has(R.code+'|'+f.uid),ir=inR(f.uid);return'<div class="blr">'+avOf(f.av,24)+'<span class="frn"><bdi>'+esc(f.name)+'</bdi><small class="'+(f.online?'on':'')+'"><i class="frdot"></i>'+esc(t(f.online?'fd_online':'fd_offline'))+'</small></span>'+
   (ir?'<small class="frok">'+esc(t('fd_inroom'))+'</small>':'<button type="button" class="mbtn '+(sent?'navy':'gold')+' sm" data-fi="'+esc(f.uid)+'"'+(sent?' disabled':'')+'>'+esc(t(sent?'fd_invited':'fd_invite'))+'</button>')+'</div>';}).join(''):'<p class="tdemo">'+esc(t('fd_none'))+'</p>')+'</div>';
 $('#puWrap').hidden=false;}
// ---------- "Play again" on the end screen of a friends' match ----------
function frEndBtn(){const b=$('#endAgain'),L=FR.last;if(!b)return;if(!L){if(b.classList.contains('frrm')){b.classList.remove('frrm','pulse');b.textContent=t('again');}return;}b.classList.add('frrm');
 const inv=FR.inv.find(i=>i.settings&&i.settings.rematchOf===L.code);b.textContent=t(inv?'rm_again_join':'rm_again');b.classList.toggle('pulse',!!inv);}
async function frRematch(){const L=FR.last;if(!L||FR.busy)return;FR.busy=true;try{await trInit();const r=await NB.roomRematch(L.code);FR.last=null;
  show('#endModal',0);toMenu();TR.navRoom='menu';roomOpen(r);}catch(e){trErr(e);}finally{FR.busy=false;}}
(function(){
 document.addEventListener('click',e=>{const x=e.target;
  const a=x.closest('#frPane [data-fa]');if(a){SND.play('click');frAct(a.dataset.fa,a.dataset.u);return;}
  if(x.closest('#frAddB')){SND.play('click');FR.add=!FR.add;frPaintList();if(FR.add)setTimeout(()=>{const i=$('#frUser');if(i)i.focus();},30);return;}
  if(x.closest('#frAddGo')){SND.play('click');frAdd();return;}
  const fi=x.closest('#puPop [data-fi]');if(fi){SND.play('click');fi.disabled=true;frInvite(fi.dataset.fi);return;}
  if(x.closest('#rFoot [data-r=finv]')){SND.play('click');frPick();if(!FR.loaded)frLoad();return;}},true);
 document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target&&e.target.id==='frUser'){e.preventDefault();frAdd();}});
 // the room lobby: "Invite friends"; "Send to chat" only for a tribe room; a rematch room shows who is still expected and starts by itself
 const _rp=roomPaint;roomPaint=function(){const r=_rp.apply(this,arguments);const R=TR.room;if(!R||TR.rview!=='lobby')return r;const f=$('#rFoot');
  const snd=f.querySelector('[data-r=send]');if(snd&&!(R.tribeId&&TR.tribe&&R.tribeId===TR.tribe.id))snd.remove();
  if(!f.querySelector('[data-r=finv]')&&!(R.settings&&R.settings.ranked)){const b=document.createElement('button');b.className='gbtn ghost';b.dataset.r='finv';b.type='button';b.textContent=t('rm_invite');const lv=f.querySelector('[data-r=leave]');f.insertBefore(b,lv||null);}
  const s=R.settings||{};if(s.rematchOf&&s.invited){const w=document.querySelector('#rBody .rplayers .tdemo');const tx=t('rm_again_wait',R.players.length,s.invited);if(w)w.textContent=tx;
   const me=TR.me&&TR.me.uid;if(R.host===me&&R.state==='lobby'&&R.players.length>=s.invited&&R.players.every(p=>p.ready)&&!FR.autoStart){FR.autoStart=R.code;NB.roomStart(R.code).catch(er=>{FR.autoStart=null;trErr(er);});}}
  return r;};
 // after creating a room from a friend's "Invite" button, the invite goes out at once
 const _ro=roomOpen;roomOpen=function(r){const x=_ro.apply(this,arguments);if(FR.after&&r&&TR.me&&r.host===TR.me.uid){const u=FR.after;FR.after=null;NB.roomInvite(r.code,u).then(v=>{if(v&&v.sent){u.forEach(id=>FR.sent.add(r.code+'|'+id));toast(t('fd_invited'),1200);}}).catch(trErr);}return x;};
 const _rc=roomClose;roomClose=function(){FR.after=null;FR.autoStart=null;return _rc.apply(this,arguments);};
 // remember the friends' match that just ended (its room code) for "Play again"
 const _oe=window.onlineEnd;window.onlineEnd=async function(){if(ONLINE&&!ONLINE.ranked)FR.last={code:ONLINE.code};const r=await _oe.apply(this,arguments);setTimeout(frEndBtn,50);return r;};
 const ea=$('#endAgain');if(ea)ea.addEventListener('click',e=>{if(FR.last&&!$('#endModal').hidden){e.preventDefault();e.stopImmediatePropagation();SND.play('click');frRematch();}},true);
 const _es=esRender;esRender=function(){const r=_es.apply(this,arguments);frEndBtn();return r;};
 const _tm=toMenu;toMenu=function(){const r=_tm.apply(this,arguments);if(!$('#endModal')||$('#endModal').hidden)FR.last=null;return r;};
 const _sg=startGame;startGame=function(){const r=_sg.apply(this,arguments);if(!ONLINE||ONLINE.ranked)FR.last=null;return r;};
 // the bell: friend requests ("View") and direct room invites ("Join")
 NT_KINDS.splice(1,0,'finv','freq');Object.assign(NT_TAB,{finv:'play',freq:'play'});
 const _nc=ntCollect;ntCollect=function(){const out=_nc.apply(this,arguments),s=ntLoad(),add=[];
  FR.inv.forEach(i=>add.push({id:'finv-'+i.code,k:'finv',ic:'play',c:'g',ti:t(i.rematch?'nt_rematch':'nt_finv',i.name||''),sub:'👥 '+i.players+'/'+((i.settings||{}).players||'')+' · '+ntAgo(i.at),act:'nt_join',go:()=>roomJoin(i.code),t:i.at}));
  FR.list.filter(f=>f.kind==='in').forEach(f=>add.push({id:'freq-'+f.uid+'-'+(f.at||0),k:'freq',ic:'user',c:'b',ti:t('nt_freq',f.name||f.username||''),sub:ntAgo(f.at||Date.now()),act:'nt_view',go:()=>frOpen(),t:f.at||0}));
  const pr={finv:-2,freq:-1};return add.filter(x=>!s.off[x.k]).sort((a,b)=>pr[a.k]-pr[b.k]||b.t-a.t).concat(out);};
 NT_ICO.user=FR_USER;
 const _ti=trInit;trInit=function(){const p=_ti.apply(this,arguments);Promise.resolve(p).then(()=>{if(!FR.loaded&&!FR.loading&&Date.now()-(FR.at||0)>30000&&!frOff()){FR.loading=true;FR.at=Date.now();frLoad().finally(()=>{FR.loading=false;});}}).catch(()=>{});return p;};   // one at a time; after a failure, retry every 30 s
 // keep "online now" and invites fresh while the menu or the friends list is open
 setInterval(()=>{if(frOff()||!FR.loaded)return;if(!$('#menu').hidden||(!$('#setup').hidden&&$('#setup').classList.contains('fr'))||(TR.room&&TR.rview==='lobby'))frLoad();},25000);
})();
function frOpen(){if(inGame())return;show('#menu',0);show('#setup',1);try{setMode('fr');}catch(e){}}
