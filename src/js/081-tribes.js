// ---- Tribes UI, tribe chat, friends rooms and synchronized online matches ----
Object.assign(I18N.ar,{tr_btn:'القبائل',tr_title:'القبائل',tr_create:'إنشاء قبيلة',tr_code:'انضمام برمز',tr_link:'انضمام برابط',tr_search:'بحث عن قبيلة',tr_name:'اسم القبيلة',tr_desc:'وصف قصير (اختياري)',tr_emblem:'الشعار',tr_priv:'الخصوصية',tr_open:'مفتوحة',tr_pcode:'بالرمز فقط',tr_do_create:'إنشاء القبيلة',tr_code_ph:'رمز القبيلة',tr_join:'انضمام',tr_paste:'ألصق رابط الدعوة هنا',tr_members:'الأعضاء',tr_xp:'الخبرة',tr_matches:'مباريات',tr_wins:'انتصارات',tr_level:'المستوى',tr_leave:'مغادرة',tr_leave_q:'هل تريد مغادرة القبيلة؟',tr_invite:'نسخ الدعوة',tr_copied:'تم النسخ',tr_mkroom:'إنشاء غرفة',tr_chat:'الدردشة',tr_demo:'وضع تجريبي محلي: يعمل بين نافذتين على نفس الجهاز. اربط Supabase للعب الحقيقي.',tr_back:'رجوع',tr_leader:'قائد',tr_kick:'طرد',tr_kick_q:'طرد هذا العضو من القبيلة؟',tr_xfer:'نقل القيادة',tr_xfer_q:'نقل قيادة القبيلة لهذا العضو؟',tr_rename:'تعديل',tr_none:'لا توجد نتائج',tr_nrooms:'غرف القبيلة المفتوحة',tr_noroom:'لا توجد غرف مفتوحة الآن',tr_joined:'تم الانضمام إلى القبيلة',tr_link_ask:'الانضمام إلى القبيلة صاحبة الدعوة؟',e_notfound:'غير موجود',e_full:'ممتلئ',e_member:'أنت عضو في قبيلة بالفعل',e_exists:'الاسم مستخدم',e_invalid:'اسم غير صالح (3–20 حرفًا)',e_forbidden:'غير مسموح',e_net:'تعذّر الاتصال بالخادم',e_started:'بدأت المباراة',e_few:'يلزم لاعبان على الأقل',e_notready:'ليس كل اللاعبين جاهزين',rm_title:'غرفة',rm_ready:'جاهز',rm_unready:'إلغاء الجاهزية',rm_start:'ابدأ المباراة',rm_send:'إرسال للدردشة',rm_leave:'مغادرة الغرفة',rm_cfg:'إعدادات الغرفة',rm_do:'إنشاء الغرفة',rm_players:'اللاعبون',rm_wait:'بانتظار اللاعبين…',rm_host:'المضيف',mode_ai:'ضد الذكاء الاصطناعي',mode_fr:'مع الأصدقاء',mode_t:'نوع المباراة',fr_enter:'رمز الغرفة',fr_join:'دخول الغرفة',fr_need:'انضم إلى قبيلة لتلعب مع أصدقائك',fr_open:'فتح القبائل',chat_ph:'اكتب رسالة…',chat_send:'إرسال',chat_empty:'لا رسائل بعد',chat_room:'دعوة إلى غرفة',chat_in:'انضم',s_join:'انضم إلى القبيلة',xp_gain:'+%1 نقطة خبرة',e_cheat:'تم تجاهل حركة غير صالحة'});
Object.assign(I18N.en,{tr_btn:'Tribes',tr_title:'Tribes',tr_create:'Create tribe',tr_code:'Join by code',tr_link:'Join by link',tr_search:'Find a tribe',tr_name:'Tribe name',tr_desc:'Short description (optional)',tr_emblem:'Emblem',tr_priv:'Privacy',tr_open:'Open',tr_pcode:'Code only',tr_do_create:'Create tribe',tr_code_ph:'Tribe code',tr_join:'Join',tr_paste:'Paste the invite link here',tr_members:'Members',tr_xp:'XP',tr_matches:'Matches',tr_wins:'Wins',tr_level:'Level',tr_leave:'Leave',tr_leave_q:'Leave the tribe?',tr_invite:'Copy invite',tr_copied:'Copied',tr_mkroom:'Create room',tr_chat:'Chat',tr_demo:'Local demo mode: works between two windows on this device. Connect Supabase for real online play.',tr_back:'Back',tr_leader:'Leader',tr_kick:'Kick',tr_kick_q:'Remove this member?',tr_xfer:'Make leader',tr_xfer_q:'Transfer leadership to this member?',tr_rename:'Edit',tr_none:'No results',tr_nrooms:'Open tribe rooms',tr_noroom:'No open rooms right now',tr_joined:'Joined the tribe',tr_link_ask:'Join the tribe from this invite?',e_notfound:'Not found',e_full:'Full',e_member:'You are already in a tribe',e_exists:'Name already used',e_invalid:'Invalid name (3–20 chars)',e_forbidden:'Not allowed',e_net:'Cannot reach the server',e_started:'Match already started',e_few:'At least two players needed',e_notready:'Not everyone is ready',rm_title:'Room',rm_ready:'Ready',rm_unready:'Not ready',rm_start:'Start match',rm_send:'Send to chat',rm_leave:'Leave room',rm_cfg:'Room settings',rm_do:'Create room',rm_players:'Players',rm_wait:'Waiting for players…',rm_host:'Host',mode_ai:'Vs AI',mode_fr:'With friends',mode_t:'Match type',fr_enter:'Room code',fr_join:'Join room',fr_need:'Join a tribe to play with friends',fr_open:'Open tribes',chat_ph:'Type a message…',chat_send:'Send',chat_empty:'No messages yet',chat_room:'Room invite',chat_in:'Join',s_join:'joined the tribe',xp_gain:'+%1 XP',e_cheat:'An invalid move was ignored'});
const TR={ready:false,off:false,me:null,tribe:null,view:'home',unread:0,room:null,msgs:[],unsubs:[],chatOpen:false,roomUn:[],q:'',cfg:null};
const avOf=(i,s)=>{const a=AVATARS[i==null?0:i]||AVATARS[0];return'<span class="av" style="--s:'+(s||28)+'px;--avbg:linear-gradient(135deg,'+a[1]+','+a[2]+')">'+a[0]+'</span>';};
// small line icons for the tribe screen
const TR_PEN='<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 17.2V20h2.8l8.3-8.3-2.8-2.8zM19.7 7.6a1 1 0 0 0 0-1.4l-1.9-1.9a1 1 0 0 0-1.4 0l-1.5 1.5 2.8 2.8z" fill="currentColor"/></svg>',
 TR_COPY='<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M8 8V5.5A1.5 1.5 0 0 1 9.5 4h9A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H16M5.5 8h9A1.5 1.5 0 0 1 16 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 18.5v-9A1.5 1.5 0 0 1 5.5 8z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
 TR_LOCK='<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z" fill="currentColor"/></svg>',
 TR_GLOBE='<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm6.9 8h-3a14 14 0 0 0-1.3-5.4A7 7 0 0 1 18.9 11zM12 5c.9 1.2 1.7 3.3 1.9 6h-3.8c.2-2.7 1-4.8 1.9-6zM9.4 5.6A14 14 0 0 0 8.1 11h-3a7 7 0 0 1 4.3-5.4zM5.1 13h3a14 14 0 0 0 1.3 5.4A7 7 0 0 1 5.1 13zm6.9 6c-.9-1.2-1.7-3.3-1.9-6h3.8c-.2 2.7-1 4.8-1.9 6zm2.6-.6a14 14 0 0 0 1.3-5.4h3a7 7 0 0 1-4.3 5.4z" fill="currentColor"/></svg>',
 TR_I={mem:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm7.5 0a3 3 0 1 0 0-6M2 20c0-3.3 3.1-6 7-6s7 2.7 7 6zm15.5-5.6c2.5.4 4.5 2.4 4.5 5.6h-4" fill="currentColor"/></svg>',
  xp:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="currentColor"/></svg>',
  match:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l7 7-2 2-1.5-1.5L4 15V4zm16 0v11l-3.5-3.5L15 13l-2-2zM5.5 17.5 8 15l1 1-2.5 2.5L8 20H4v-4zm13 0L20 16v4h-4l1.5-1.5L15 16l1-1z" fill="currentColor"/></svg>',
  win:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4h10v4a5 5 0 0 1-10 0zM5 5H3v2a3 3 0 0 0 3 3M19 5h2v2a3 3 0 0 1-3 3M10 13.5h4l.5 3.5h-5zM8 18h8v2.5H8z" fill="currentColor"/></svg>',
  rate:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 1 0 9 9h-9z" fill="currentColor"/><path d="M14 2.2V10h7.8A9 9 0 0 0 14 2.2z" fill="currentColor" opacity=".55"/></svg>'};
const emOf=(i,s)=>{const a=EMBLEMS[i|0]||EMBLEMS[0];return'<span class="av emb" style="--s:'+(s||30)+'px;--avbg:linear-gradient(135deg,'+a[1]+','+a[2]+')">'+a[0]+'</span>';};
const trErr=e=>{const m=t(e&&e.code&&I18N[LANG]['e_'+e.code]?'e_'+e.code:'e_net'),d=e&&(e.detail||(e.code&&!I18N[LANG]['e_'+e.code]?e.code:''));console.warn('online error',e);toast(d?m+' — '+d:m,d?6000:2200);};
const baseUrl=()=>(/^https?:$/.test(location.protocol)&&!/localhost|127\.0|claudeusercontent|claude\.ai/.test(location.host))?location.origin+location.pathname:'https://mahdi-ph.github.io/-_-/';
const inviteUrl=c=>baseUrl()+'?tribe='+c;
function trDom(){if($('#tribeModal'))return;const d=document.createElement('div');d.innerHTML=
'<div id="tribeModal" class="modal" hidden><div class="sheet wide tsheet"><div class="shead"><button class="ibtn" id="tBack" type="button" aria-label="back">‹</button><h2 id="tTitle"></h2><button class="ibtn" id="tX" type="button" aria-label="close">✕</button></div><div id="tBody" class="tbody"></div><div class="sfoot" id="tFoot"></div></div></div>'+
'<div id="roomModal" class="modal" hidden><div class="sheet wide tsheet"><div class="shead"><h2 id="rTitle"></h2><button class="ibtn" id="rX" type="button" aria-label="close">✕</button></div><div id="rBody" class="tbody"></div><div class="sfoot" id="rFoot"></div></div></div>'+
'<aside id="tchat" class="tchat" hidden><div class="tch"><b id="tcName"></b><button class="ibtn" id="tcX" type="button">✕</button></div><div id="tcList" class="tcl"></div><form id="tcForm" class="tcf"><input id="tcIn" maxlength="300" autocomplete="off"><button class="gbtn" type="submit" id="tcSend"></button></form></aside>';
const HOST=$('#qmodal').parentNode;while(d.firstChild)HOST.appendChild(d.firstChild);
// menu additions
const mb=$('#mPlay');const b=document.createElement('button');b.className='mbtn navy';b.id='mTribes';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l8 3v6c0 5-3.4 9-8 11-4.6-2-8-6-8-11V5z" fill="currentColor"/></svg><span data-i="tr_btn"></span>';mb.insertAdjacentElement('afterend',b);
const m=$('#menu');const chip=document.createElement('button');chip.id='tribeChip';chip.className='tchip';chip.hidden=true;chip.type='button';m.appendChild(chip);
const tab=document.createElement('button');tab.id='chatTab2';tab.className='ctab';tab.hidden=true;tab.type='button';tab.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M4 4h16v12H8l-4 4z" fill="currentColor"/></svg><i class="bdg" hidden></i>';m.appendChild(tab);
// setup: match type switch + friends pane
const body=document.querySelector('#setup .setBody');const ms=document.createElement('div');ms.className='set';ms.id='modeSet';ms.innerHTML='<label data-i="mode_t"></label><div class="seg" id="modeSeg"><button data-m="ai" data-i="mode_ai"></button><button data-m="fr" data-i="mode_fr"></button><button data-m="rk" data-i="mode_rk"></button></div>';body.insertBefore(ms,body.firstChild);
const fp=document.createElement('div');fp.id='frPane';fp.className='set';body.appendChild(fp);
// ranked has its own pane: the friends and ranked setups never share (or flash) each other's content
const rp=document.createElement('div');rp.id='rkPane';rp.className='set';body.appendChild(rp);}
function trT(){document.querySelectorAll('#tribeModal [data-i],#roomModal [data-i],#modeSet [data-i],#mTribes [data-i]').forEach(e=>e.textContent=t(e.dataset.i));$('#tcSend').textContent=t('chat_send');$('#tcIn').placeholder=t('chat_ph');}
// ---------- init / sync ----------
function trInit(){if(TR.ready)return TR.initP||Promise.resolve();if(!Profile.exists())return Promise.resolve();TR.initP=trInit2();return TR.initP;}
async function trInit2(){TR.ready=true;TR.done=false;TR.off=false;TR.err='';trDom();trT();
 try{await NB.init(Profile.data);TR.me=await NB.me();if(TR.me&&TR.me.tribeId)await trLoadTribe();setInterval(()=>{try{NB.beat();}catch(e){}},8000);}catch(e){TR.off=true;TR.err=(e&&(e.detail||e.message))||String(e);console.warn('tribes offline',e);}
 TR.done=true;trPaint();trLink();}
async function trLoadTribe(){TR.unsubs.forEach(f=>f());TR.unsubs=[];const id=TR.me&&TR.me.tribeId;if(!id){TR.tribe=null;TR.msgs=[];return;}
 TR.tribe=await NB.tribeGet(id);if(!TR.tribe){TR.me.tribeId=null;return;}TR.msgs=await NB.msgList(id);
 TR.unsubs.push(NB.msgSub(id,m=>{if(TR.msgs.some(x=>x.id===m.id))return;TR.msgs.push(m);if(TR.chatOpen)tcRender();else if(m.uid!==TR.me.uid){TR.unread++;trPaint();}}));
 TR.unsubs.push(NB.tribeSub(id,async()=>{TR.me=await NB.me();if(!TR.me||TR.me.tribeId!==id){await trLoadTribe();trPaint();if(!$('#tribeModal').hidden)trView(TR.tribe?'tribe':'home');return;}TR.tribe=await NB.tribeGet(id);trPaint();if(!$('#tribeModal').hidden&&TR.view==='tribe')trView('tribe');}));}
function trPaint(){const c=$('#tribeChip'),tb=$('#chatTab2');if(!c)return;const has=!!TR.tribe;c.hidden=!has;tb.hidden=!has;if(has){c.innerHTML=emOf(TR.tribe.emblem,22)+'<b>'+esc(TR.tribe.name)+'</b>';const g=tb.querySelector('.bdg');g.hidden=!TR.unread;g.textContent=TR.unread>9?'9+':TR.unread;}
 if(!has&&TR.chatOpen)tcClose();}
async function trSyncProfile(){if(!TR.ready||TR.off)return;try{TR.me=await NB.saveProfile(Profile.data);}catch(e){}}
// invite links: ?tribe=CODE
function trLink(){const c=new URLSearchParams(location.search).get('tribe');if(!c||TR.off)return;history.replaceState(null,'',location.pathname);if(TR.tribe)return;setTimeout(async()=>{const tb=await NB.tribeByCode(c);if(!tb)return toast(t('e_notfound'));if(await confirmDlg(t('tr_link_ask')+' «'+tb.name+'»'))try{await NB.tribeJoin({code:c});TR.me=await NB.me();await trLoadTribe();trPaint();toast(t('tr_joined'));}catch(e){trErr(e);}},1200);}
// ---------- tribes modal ----------
function trOpen(view){trDom();if(!TR.done){trInit().then(()=>{if(TR.done)trOpen(view);});return;}show('#tribeModal',1);trView(view||(TR.tribe?'tribe':'home'));if(inGame&&inGame())G.paused=true;}
function trClose(){show('#tribeModal',0);}
async function trView(v){TR.view=v;const B=$('#tBody'),F=$('#tFoot'),T=$('#tTitle');F.innerHTML='';$('#tBack').hidden=(v==='home'||v==='tribe');const demo=NB.kind==='local'?'<p class="tdemo">'+t('tr_demo')+'</p>':'';
 if(TR.off){T.textContent=t('tr_title');B.innerHTML=netErrBox();return;}
 if(v==='home'){T.textContent=t('tr_title');B.innerHTML=demo+'<div class="tgrid">'+[['create','🛡️','tr_create'],['code','🔑','tr_code'],['link','🔗','tr_link'],['search','🔍','tr_search']].map(x=>'<button class="tcard" data-v="'+x[0]+'" type="button"><span>'+x[1]+'</span><b>'+t(x[2])+'</b></button>').join('')+'</div>';}
 else if(v==='create'){T.textContent=t('tr_create');TR.cfg=TR.cfg||{emblem:0,privacy:'open'};B.innerHTML='<div class="tform"><label>'+t('tr_name')+'<input id="tfName" maxlength="20" autocomplete="off"></label><label>'+t('tr_desc')+'<input id="tfDesc" maxlength="80" autocomplete="off"></label><div class="tfl">'+t('tr_emblem')+'<div class="emrow" id="tfEm">'+EMBLEMS.map((e,i)=>'<button type="button" data-e="'+i+'" aria-checked="'+(TR.cfg.emblem===i)+'">'+emOf(i,34)+'</button>').join('')+'</div></div><div class="tfl">'+t('tr_priv')+'<div class="seg" id="tfPr"><button data-p="open" aria-checked="'+(TR.cfg.privacy==='open')+'">'+t('tr_open')+'</button><button data-p="code" aria-checked="'+(TR.cfg.privacy==='code')+'">'+t('tr_pcode')+'</button></div></div></div>';F.innerHTML='<button class="gbtn" id="tfGo">'+t('tr_do_create')+'</button>';}
 else if(v==='code'){T.textContent=t('tr_code');B.innerHTML='<div class="tform one"><input id="tfCode" maxlength="8" placeholder="'+t('tr_code_ph')+'" autocomplete="off" style="text-transform:uppercase;text-align:center;letter-spacing:.25em"></div>';F.innerHTML='<button class="gbtn" id="tfJoin">'+t('tr_join')+'</button>';}
 else if(v==='link'){T.textContent=t('tr_link');B.innerHTML='<div class="tform one"><input id="tfLink" placeholder="'+t('tr_paste')+'" autocomplete="off" dir="ltr"></div>';F.innerHTML='<button class="gbtn" id="tfJoinL">'+t('tr_join')+'</button>';}
 else if(v==='search'){T.textContent=t('tr_search');B.innerHTML='<div class="tform one"><input id="tfQ" placeholder="'+t('tr_search')+'" autocomplete="off" value="'+esc(TR.q)+'"></div><div id="tfRes" class="tlist"></div>';trSearch();}
 else if(v==='tribe'&&TR.tribe){const tb=TR.tribe,mem=await NB.tribeMembers(tb.id),me=TR.me,lead=tb.leader===me.uid,L=PRG.level(tb.xp||0),
   wr=tb.matches?Math.round((tb.wins||0)/tb.matches*100)+'%':'—',on=mem.filter(m=>m.online).length,cnt=mem.length||tb.members||0;
  T.textContent=t('tr_mine');
  mem.sort((x,y)=>(y.role==='leader')-(x.role==='leader')||(y.online?1:0)-(x.online?1:0)||(y.xp||0)-(x.xp||0));
  B.innerHTML='<section class="thero">'+
    '<div class="themb">'+emOf(tb.emblem,64)+'<b class="tlv" title="'+esc(t('tr_level'))+'">'+L.level+'</b></div>'+
    '<div class="tid"><div class="tnm"><h3><bdi>'+esc(tb.name)+'</bdi></h3><span class="tpriv '+(tb.privacy==='code'?'lock':'open')+'">'+(tb.privacy==='code'?TR_LOCK:TR_GLOBE)+esc(tb.privacy==='code'?t('tr_pcode'):t('tr_open'))+'</span>'+
     '<button type="button" class="tidchip" data-a="copyid" aria-label="'+esc(t('tr_copyid'))+'"><span>ID</span><b dir="ltr">'+esc(tb.code)+'</b>'+TR_COPY+'</button></div>'+
     '<p class="tdesc'+(tb.desc?'':' empty')+'">'+(tb.desc?esc(tb.desc):esc(t(lead?'tr_desc_add':'tr_desc_none')))+'</p></div>'+
    (lead?'<button type="button" class="tedit" data-a="edit">'+TR_PEN+'<span>'+esc(t('tr_rename'))+'</span></button>':'')+
    '<div class="txp"><span>'+esc(t('tr_level'))+' <b>'+L.level+'</b></span><div class="xpb"><i style="width:'+(L.max?100:L.pct)+'%"></i></div><small dir="ltr">'+(L.max?'MAX':L.into+' / '+L.need)+'</small></div>'+
   '</section>'+
   '<div class="tstrip">'+[[TR_I.mem,cnt+'<small>/50</small>',t('tr_members')],[TR_I.xp,tb.xp||0,t('tr_xp')],[TR_I.match,tb.matches||0,t('tr_matches')],[TR_I.win,tb.wins||0,t('tr_wins')],[TR_I.rate,wr,t('tr_wr')]]
    .map(x=>'<div class="tsi"><i>'+x[0]+'</i><b>'+x[1]+'</b><span>'+esc(x[2])+'</span></div>').join('')+'</div>'+
   '<div class="tmh"><b>'+esc(t('tr_members'))+'</b><span class="tcnt">'+cnt+'/50</span><span class="ton"><i></i>'+esc(t('tr_online',on))+'</span></div>'+
   '<div class="tlist tmem">'+mem.map(m=>{const lv=XPL.level(m.xp);return'<div class="mrow'+(m.role==='leader'?' lead':'')+(m.uid===me.uid?' me':'')+'">'+
    '<span class="mav">'+avOf(m.av,34)+'<i class="od '+(m.online?'on':'')+'"></i></span>'+
    '<div class="mi"><b><bdi>'+esc(m.name)+'</bdi>'+(m.role==='leader'?' <em>'+kcCrown()+' '+t('tr_leader')+'</em>':'')+'</b><small dir="ltr">@'+esc(m.username||'')+'</small></div>'+
    '<span class="mlv" title="'+esc(t('tr_level'))+'">'+lv+'</span><span class="mxp"><b>'+(m.xp||0)+'</b><small>'+esc(t('tr_xp'))+'</small></span>'+
    (lead&&m.uid!==me.uid?'<span class="macts"><button class="mini" data-a="xfer" data-u="'+m.uid+'" type="button">'+t('tr_xfer')+'</button><button class="mini bad" data-a="kick" data-u="'+m.uid+'" type="button">'+t('tr_kick')+'</button></span>':'')+'</div>';}).join('')+'</div>';
  F.innerHTML='<button class="gbtn" data-a="room">'+t('tr_mkroom')+'</button><button class="gbtn ghost" data-a="inv">'+t('tr_invite')+'</button><button class="gbtn ghost" data-a="chat">'+t('tr_chat')+'</button><button class="gbtn ghost bad" data-a="leave">'+t('tr_leave')+'</button>';}
 else if(v==='tedit'&&TR.tribe){const tb=TR.tribe;$('#tBack').hidden=false;T.textContent=t('tr_edit_t');TR.cfg={emblem:tb.emblem|0,privacy:tb.privacy==='code'?'code':'open'};
  B.innerHTML='<div class="tform tedform"><div class="tedprev">'+emOf(TR.cfg.emblem,56)+'</div><div class="tedf">'+
   '<label>'+t('tr_name')+'<input id="teName" maxlength="20" autocomplete="off" value="'+esc(tb.name)+'"></label>'+
   '<label>'+t('tr_desc_l')+'<span class="tedta"><textarea id="teDesc" maxlength="80" rows="2" placeholder="'+esc(t('tr_desc_ph'))+'">'+esc(tb.desc||'')+'</textarea><small id="teCnt" dir="ltr">'+(tb.desc||'').length+'/80</small></span></label>'+
   '<div class="tfl">'+t('tr_emblem')+'<div class="emrow" id="tfEm">'+EMBLEMS.map((e,i)=>'<button type="button" data-e="'+i+'" aria-checked="'+(TR.cfg.emblem===i)+'">'+emOf(i,34)+'</button>').join('')+'</div></div>'+
   '<div class="tfl">'+t('tr_priv')+'<div class="seg" id="tfPr"><button type="button" data-p="open" aria-checked="'+(TR.cfg.privacy==='open')+'">'+t('tr_open')+'</button><button type="button" data-p="code" aria-checked="'+(TR.cfg.privacy==='code')+'">'+t('tr_pcode')+'</button></div></div></div></div>';
  F.innerHTML='<button class="gbtn" id="teSave" type="button">'+t('tr_save')+'</button><button class="gbtn ghost" id="teCancel" type="button">'+t('tr_cancel')+'</button>';}}
async function trSearch(){const q=($('#tfQ')||{}).value||'';TR.q=q;let l=[];try{l=await NB.tribeSearch(q);}catch(e){}const R=$('#tfRes');if(!R)return;R.innerHTML=l.length?l.map(x=>'<div class="mrow">'+emOf(x.emblem,30)+'<div class="mi"><b>'+esc(x.name)+'</b><small>'+x.members+' · '+t('tr_level')+' '+XPL.level(x.xp)+(x.privacy==='code'?' · 🔒':'')+'</small></div>'+(x.privacy==='code'?'':'<button class="mini" data-a="jid" data-id="'+x.id+'" type="button">'+t('tr_join')+'</button>')+'</div>').join(''):'<p class="tdemo">'+t('tr_none')+'</p>';}
async function trDoJoin(args){try{await NB.tribeJoin(args);TR.me=await NB.me();await trLoadTribe();trPaint();toast(t('tr_joined'));trView('tribe');}catch(e){trErr(e);}}
document.addEventListener('click',async e=>{const x=e.target;
 if(x.closest('#mTribes')){SND.play('click');trOpen();return;}
 if(x.closest('#tribeChip')){SND.play('click');trOpen('tribe');return;}
 if(x.closest('#chatTab2')){SND.play('click');tcToggle();return;}
 if(x.closest('#tX')){trClose();return;}if(x.closest('#tBack')){trView(TR.tribe?'tribe':'home');return;}
 if(x.closest('#tcX')){tcClose();return;}
 const mm=x.closest('#modeSeg button');if(mm){setMode(mm.dataset.m);return;}
 if(!$('#tribeModal'))return;
 const T=x.closest('#tribeModal');if(T){
  const card=x.closest('.tcard');if(card){trView(card.dataset.v);return;}
  const em=x.closest('#tfEm button');if(em){TR.cfg.emblem=+em.dataset.e;document.querySelectorAll('#tfEm button').forEach(b=>b.setAttribute('aria-checked',b===em));const pv=$('.tedprev');if(pv)pv.innerHTML=emOf(TR.cfg.emblem,56);return;}
  if(x.closest('#teCancel')){trView('tribe');return;}
  if(x.closest('#teSave')){const b=x.closest('#teSave');if(b.disabled)return;b.disabled=true;try{TR.tribe=await NB.tribeUpdate({name:$('#teName').value,desc:$('#teDesc').value,emblem:TR.cfg.emblem,privacy:TR.cfg.privacy});trPaint();SND.play('claim');toast(t('tr_saved'));trView('tribe');}catch(er){trErr(er);}finally{b.disabled=false;}return;}
  const pr=x.closest('#tfPr button');if(pr){TR.cfg.privacy=pr.dataset.p;document.querySelectorAll('#tfPr button').forEach(b=>b.setAttribute('aria-checked',b===pr));return;}
  if(x.closest('#tfGo')){try{await NB.tribeCreate({name:$('#tfName').value,desc:$('#tfDesc').value,emblem:TR.cfg.emblem,privacy:TR.cfg.privacy});TR.me=await NB.me();await trLoadTribe();trPaint();toast(t('tr_joined'));trView('tribe');}catch(er){trErr(er);}return;}
  if(x.closest('#tfJoin')){const c=($('#tfCode').value||'').trim();if(c)trDoJoin({code:c});return;}
  if(x.closest('#tfJoinL')){const v=($('#tfLink').value||'').trim(),m=v.match(/[?&]tribe=([A-Za-z0-9]+)/)||v.match(/^([A-Za-z0-9]{4,8})$/);if(m)trDoJoin({code:m[1]});else toast(t('e_notfound'));return;}
  const a=x.closest('[data-a]');if(a){const k=a.dataset.a;
   if(k==='jid')trDoJoin({id:a.dataset.id});
   else if(k==='room')roomCfg();
   else if(k==='inv'){const u=inviteUrl(TR.tribe.code);try{await navigator.clipboard.writeText(t('tr_title')+' «'+TR.tribe.name+'»\n'+u+'\n'+TR.tribe.code);}catch(er){}toast(t('tr_copied')+' · '+TR.tribe.code);}
   else if(k==='chat'){trClose();tcOpen();}
   else if(k==='leave'){if(await confirmDlg(t('tr_leave_q'))){await NB.tribeLeave();TR.me=await NB.me();await trLoadTribe();trPaint();trView('home');}}
   else if(k==='kick'){if(await confirmDlg(t('tr_kick_q'))){try{await NB.tribeKick(a.dataset.u);trView('tribe');}catch(er){trErr(er);}}}
   else if(k==='xfer'){if(await confirmDlg(t('tr_xfer_q'))){try{await NB.tribeTransfer(a.dataset.u);TR.tribe=await NB.tribeGet(TR.tribe.id);trView('tribe');}catch(er){trErr(er);}}}
   else if(k==='edit')trView('tedit');
   else if(k==='copyid'){const c=TR.tribe.code;let ok=false;try{await navigator.clipboard.writeText(c);ok=true;}catch(er){}a.classList.add('done');setTimeout(()=>a.classList.remove('done'),1200);toast((ok?t('tr_copied'):'ID')+' · '+c);}
   return;}}
 const ra=x.closest('#roomModal [data-r]');if(ra){roomAct(ra.dataset.r,ra.dataset.u);return;}
 const rj=x.closest('[data-rjoin]');if(rj){const c=rj.dataset.rjoin;if(!$('#tchat').hidden)tcClose();roomJoin(c);return;}
 const rlist=x.closest('#frPane [data-rc]');if(rlist){roomJoin(rlist.dataset.rc);return;}
 if(x.closest('#frJoin')){const c=($('#frCode').value||'').trim();if(c)roomJoin(c);return;}
 if(x.closest('#frMk')){roomCfg();return;}
 if(x.closest('#frTribes')){trOpen();return;}
});
document.addEventListener('input',e=>{if(e.target.id==='tfQ'){clearTimeout(trSearch.h);trSearch.h=setTimeout(trSearch,250);}});
function promptName(){return new Promise(res=>{const v=window.prompt?window.prompt(t('tr_name'),TR.tribe.name):null;res(v&&v.trim()||null);});}
// ---------- setup: AI vs friends ----------
Object.assign(I18N.ar,{md_load:'جارٍ التحميل…'});Object.assign(I18N.en,{md_load:'Loading…'});
function setMode(m){const s=$('#setup');s.classList.toggle('fr',m==='fr');s.classList.toggle('rk',m==='rk');
 // a pane not painted yet shows a small loading mark until its own content arrives
 const P=m==='fr'?$('#frPane'):m==='rk'?$('#rkPane'):null;if(P&&!P.childElementCount)P.innerHTML='<div class="mdload" role="status" aria-label="'+t('md_load')+'"><i></i></div>';
 if(m!=='rk')rkCancel();document.querySelectorAll('#modeSeg button').forEach(b=>b.setAttribute('aria-checked',b.dataset.m===m));if(m==='fr')frPaint();else if(m==='rk')rkPaint();}
async function frPaint(){await trInit();const P=$('#frPane');if(!P||!$('#setup').classList.contains('fr'))return;if(!TR.tribe){P.innerHTML='<p class="tdemo">'+t('fr_need')+'</p><button class="gbtn" id="frTribes" type="button">'+t('fr_open')+'</button>';return;}
 let rooms=[];try{rooms=await NB.roomList(TR.tribe.id);}catch(e){}
 P.innerHTML='<div class="frrow"><input id="frCode" maxlength="6" placeholder="'+t('fr_enter')+'" autocomplete="off" style="text-transform:uppercase;text-align:center;letter-spacing:.2em"><button class="gbtn" id="frJoin" type="button">'+t('fr_join')+'</button><button class="gbtn ghost" id="frMk" type="button">'+t('tr_mkroom')+'</button></div><div class="frl"><b>'+t('tr_nrooms')+'</b>'+(rooms.length?rooms.map(r=>'<button class="rcard2" data-rc="'+r.code+'" type="button"><span dir="ltr">'+r.code+'</span><small>'+r.players.length+'/'+r.settings.players+' · '+esc(r.players[0].name)+'</small></button>').join(''):'<small>'+t('tr_noroom')+'</small>')+'</div>';}
// ---------- rooms ----------
function roomCfg(){TR.rfrom=!$('#setup').hidden?'setup':($('#tribeModal')&&!$('#tribeModal').hidden)?'tribe':null;trClose();show('#setup',0);TR.rc=TR.rc||{players:Math.min(4,Math.max(2,ST.opps+1)),rounds:ST.rounds,qdiff:0,timer:ST.timer,turnTime:ST.turnTime,cats:ST.cats.slice()};const c=TR.rc;
 $('#rTitle').textContent=t('rm_cfg');const B=$('#rBody');
 B.innerHTML='<div class="rcfg"><div class="set"><label>'+t('rm_players')+'</label><div class="seg" id="rcP">'+[2,3,4].map(n=>'<button data-n="'+n+'" aria-checked="'+(c.players===n)+'">'+n+'</button>').join('')+'</div></div>'+
 '<div class="set"><label><span>'+t('rounds')+'</span><b class="val" id="rcRv">'+c.rounds+'</b></label><input type="range" id="rcR" min="6" max="30" value="'+c.rounds+'"></div>'+
 '<div class="set"><label>'+t('qdiff')+'</label><div class="seg" id="rcD">'+[0,1,2,3].map(n=>'<button data-n="'+n+'" aria-checked="'+(c.qdiff===n)+'">'+t('d'+n)+'</button>').join('')+'</div></div>'+
 '<div class="set"><label><span>'+t('timer')+'</span><b class="val" id="rcTv">'+c.timer+'</b></label><input type="range" id="rcT" min="10" max="45" value="'+c.timer+'"></div>'+
 '<div class="set"><label><span>'+t('turnTime')+'</span><b class="val" id="rcUv">'+c.turnTime+'</b></label><input type="range" id="rcU" min="15" max="60" value="'+c.turnTime+'"></div></div>';
 const F=$('#rFoot');F.innerHTML='<button class="gbtn nvFw" data-r="create">'+t('rm_do')+'</button>';F.classList.add('nvFoot');show('#roomModal',1);TR.rview='cfg';}
document.addEventListener('input',e=>{const i=e.target,c=TR.rc;if(!c||!i.closest('#roomModal'))return;if(i.id==='rcR'){c.rounds=+i.value;$('#rcRv').textContent=i.value;}if(i.id==='rcT'){c.timer=+i.value;$('#rcTv').textContent=i.value;}if(i.id==='rcU'){c.turnTime=+i.value;$('#rcUv').textContent=i.value;}});
document.addEventListener('click',e=>{const b=e.target.closest('#rcP button,#rcD button');if(!b||!TR.rc)return;const g=b.parentNode;g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',x===b));if(g.id==='rcP')TR.rc.players=+b.dataset.n;else TR.rc.qdiff=+b.dataset.n;});
async function roomJoin(code){try{const r=await NB.roomJoin(code);roomOpen(r);}catch(e){trErr(e);}}
function roomOpen(r){roomWatchStop();TR.room=r;TR.rview='lobby';show('#roomModal',1);show('#setup',0);trClose();roomPaint();
 TR.roomUn=[NB.roomSub(r.code,async nr=>{if(!nr){TR.room=null;roomClose(true);toast(t('e_notfound'));return;}TR.room=nr;if(nr.state==='playing'&&!ONLINE){roomWatchStop();startOnline(nr);return;}roomPaint();})];}
function roomWatchStop(){TR.roomUn.forEach(f=>f());TR.roomUn=[];}
function roomClose(silent){roomWatchStop();show('#roomModal',0);TR.room=null;TR.rview=null;}
function roomPaint(){const r=TR.room;if(!r||TR.rview!=='lobby')return;const me=TR.me.uid,host=r.host===me,mine=r.players.find(p=>p.uid===me),s=r.settings;
 $('#rTitle').innerHTML=t('rm_title')+' <span dir="ltr" class="rcode">'+r.code+'</span>';
 $('#rBody').innerHTML='<div class="rchips"><span>👥 '+r.players.length+'/'+s.players+'</span><span>🔁 '+s.rounds+'</span><span>🎯 '+t('d'+(s.qdiff||0))+'</span><span>⏱ '+s.timer+' '+t('sec')+'</span><span>⌛ '+s.turnTime+' '+t('sec')+'</span></div><div class="tlist rplayers">'+r.players.map(p=>'<div class="mrow">'+avOf(p.av,30)+'<div class="mi"><b>'+esc(p.name)+(p.uid===r.host?' <em>'+kcCrown()+' '+t('rm_host')+'</em>':'')+'</b></div><span class="rd '+(p.ready?'ok':'')+'">'+(p.ready?'✓ '+t('rm_ready'):'…')+'</span>'+(host&&p.uid!==me?'<button class="mini bad" data-r="kick" data-u="'+p.uid+'" type="button">'+t('tr_kick')+'</button>':'')+'</div>').join('')+(r.players.length<s.players?'<p class="tdemo">'+t('rm_wait')+'</p>':'')+'</div>';
 $('#rFoot').classList.remove('nvFoot');$('#rFoot').innerHTML=(host?'<button class="gbtn" data-r="start">'+t('rm_start')+'</button>':'<button class="gbtn" data-r="ready">'+(mine&&mine.ready?t('rm_unready'):t('rm_ready'))+'</button>')+'<button class="gbtn ghost" data-r="send">'+t('rm_send')+'</button><button class="gbtn ghost bad" data-r="leave">'+t('rm_leave')+'</button>';}
async function roomAct(k,u){try{const r=TR.room;
 if(k==='cancel'){roomClose();trOpen('tribe');}
 else if(k==='create'){const nr=await NB.roomCreate(TR.tribe?TR.tribe.id:null,Object.assign({},TR.rc,{cats:ST.cats.slice()}));roomOpen(nr);if(TR.tribe)await NB.msgSend(TR.tribe.id,{type:'room',text:nr.code,data:{code:nr.code,s:nr.settings}});}
 else if(k==='ready'){const p=r.players.find(x=>x.uid===TR.me.uid);await NB.roomReady(r.code,!(p&&p.ready));}
 else if(k==='kick')await NB.roomKick(r.code,u);
 else if(k==='start')await NB.roomStart(r.code);
 else if(k==='send'){await NB.msgSend(TR.tribe.id,{type:'room',text:r.code,data:{code:r.code,s:r.settings}});toast(t('tr_copied'));}
 else if(k==='leave'){const c=r.code;roomClose();await NB.roomLeave(c);}
 }catch(e){trErr(e);}}
$('#rX')&&0;document.addEventListener('click',e=>{if(e.target.closest('#rX')){if(TR.rview==='cfg'){const f=TR.rfrom;roomClose();if(f==='tribe')trOpen('tribe');else if(f==='setup'){show('#setup',1);try{setMode('fr');}catch(_){}}return;}const r=TR.room;if(TR.rview==='lobby'&&r){NB.roomLeave(r.code).catch(()=>{});}roomClose();}});
// ---------- synchronized match ----------
function startOnline(room){const uid=NB.uid(),k=room.players.findIndex(p=>p.uid===uid);if(k<0)return;const n=room.players.length;
 ONLINE={code:room.code,k,n,s:room.settings,names:room.players.map((_,j)=>room.players[(k+j)%n].name),host:room.host===uid,queue:[],tribeId:room.tribeId,ranked:!!(room.settings&&room.settings.ranked),uids:room.players.map(p=>p.uid)};
 Net.on=true;Net.send=raw=>{const a=JSON.parse(raw);a.p=(k+a.p)%n;NB.gameSend(room.code,{t:'act',a,from:uid});};
 ONLINE.unsub=NB.gameSub(room.code,m=>{if(!m||m.t!=='act'||m.from===uid||!ONLINE)return;const a=m.a;a.p=((a.p-k)%n+n)%n;ONLINE.queue.push(a);window.__netPoll();});
 window.__netPoll=netPoll;roomClose();trClose();startGame(false);}
function saneAct(a){const p=G.players[a.p];if(!p)return false;if(a.kind==='skip')return true;const T=G.map.tiles[a.tile];if(!T||whyNot(p,a.tile))return false;const kind=T.kind==='center'?'challenge':T.owner>=0?'attack':'claim';if(a.kind!==kind)return false;const st=kind==='challenge'?chalSteps().length:1;if(!(a.n>=1&&a.n<=st&&a.c>=0&&a.c<=a.n))return false;return !!a.ok===(a.c===st&&a.n===st);}
function netPoll(){if(!ONLINE||!G||G.demo||!G.remoteWait)return;ONLINE.queue=ONLINE.queue.filter(a=>a.turnNo>=G.turnNo);const i=ONLINE.queue.findIndex(a=>a.turnNo===G.turnNo&&a.p===G.turn);if(i<0)return;let a=ONLINE.queue.splice(i,1)[0];if(!saneAct(a)){toast(t('e_cheat'),1800);a=skipAct(G.players[a.p]);}Net.receive(a);}
window.onlineEnd=async function(rk,me,won,ms){
 if(ONLINE&&ONLINE.ranked&&window.rkEnd)window.rkEnd(rk,me);
 try{if(ONLINE&&ONLINE.tribeId){if(ONLINE.host)await NB.matchReport(ONLINE.tribeId,{win:won,count:true});else if(won)await NB.matchReport(ONLINE.tribeId,{win:true,count:false});}if(ONLINE&&ONLINE.host&&!ONLINE.ranked)await NB.roomEnd(ONLINE.code);TR.me=await NB.me();}catch(e){}};
window.onlineLeave=function(){if(ONLINE&&ONLINE.ranked&&!ONLINE.reported){try{NB.rankedForfeit(ONLINE.code).catch(()=>{});}catch(e){}}if(ONLINE&&ONLINE.unsub)try{ONLINE.unsub();}catch(e){}ONLINE=null;Net.on=false;Net.send=null;window.__netPoll=null;};
// ---------- tribe chat ----------
function tcToggle(){TR.chatOpen?tcClose():tcOpen();}
function tcOpen(){if(!TR.tribe)return;TR.chatOpen=true;TR.unread=0;trPaint();$('#tcName').textContent=TR.tribe.name;$('#tcSend').textContent=t('chat_send');$('#tcIn').placeholder=t('chat_ph');show('#tchat',1);tcRender();}
function tcClose(){TR.chatOpen=false;show('#tchat',0);}
function tcRender(){const L=$('#tcList');const me=TR.me&&TR.me.uid;L.innerHTML=TR.msgs.length?TR.msgs.map(m=>{if(m.type==='sys')return'<div class="msys">'+esc(m.data&&m.data.name||'')+' '+t('s_join')+'</div>';const mine=m.uid===me,tm=new Date(m.t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  if(m.type==='room'){const s=m.data.s||{};return'<div class="mg '+(mine?'me':'')+'"><div class="mh">'+avOf(m.av,18)+'<b>'+esc(m.name)+'</b><small>'+tm+'</small></div><div class="rcard"><b>'+t('chat_room')+'</b><span dir="ltr" class="rcode">'+esc(m.data.code)+'</span><small>👥 '+(s.players||'')+' · 🔁 '+(s.rounds||'')+'</small><button class="mini" data-rjoin="'+esc(m.data.code)+'" type="button">'+t('chat_in')+'</button></div></div>';}
  return'<div class="mg '+(mine?'me':'')+'"><div class="mh">'+avOf(m.av,18)+'<b>'+esc(m.name)+'</b><small>'+tm+'</small></div><p>'+esc(m.text)+'</p></div>';}).join(''):'<p class="tdemo">'+t('chat_empty')+'</p>';L.scrollTop=L.scrollHeight;}
let _lastSend=0;const BAD=/(?:fuck|shit|bitch)/gi;
$('#tcForm')&&0;document.addEventListener('submit',async e=>{if(e.target.id!=='tcForm')return;e.preventDefault();const v=$('#tcIn').value.trim();if(!v||!TR.tribe)return;if(Date.now()-_lastSend<700)return;_lastSend=Date.now();$('#tcIn').value='';try{await NB.msgSend(TR.tribe.id,{type:'text',text:v});}catch(er){trErr(er);}});
// hooks: init after the menu is shown; keep profile in sync
const _rm=renderMenu;renderMenu=function(){_rm.apply(this,arguments);pgPaint();trInit().then(()=>trSyncProfile()).then(()=>pgRefresh());};

Object.assign(I18N.ar,{net_fail:'تعذّر الاتصال بخادم اللعب الأونلاين',net_retry:'إعادة المحاولة',net_detail:'تفاصيل الخطأ (أرسلها للمطوّر):'});
Object.assign(I18N.en,{net_fail:'Could not connect to the online server',net_retry:'Retry',net_detail:'Error details (send to the developer):'});
function netErrBox(){return'<div class="neterr"><p class="tdemo">'+t('net_fail')+'</p>'+(TR.err?'<small>'+t('net_detail')+'</small><code dir="ltr">'+esc(TR.err)+'</code>':'')+'<button class="gbtn" type="button" data-netretry>'+t('net_retry')+'</button></div>';}
async function netRetry(){TR.ready=false;TR.initP=null;TR.off=false;TR.err='';if(typeof pgBackend!=='undefined')pgBackend.l=false;await trInit();try{await pgRefresh();}catch(e){}if(!$('#tribeModal').hidden)trView('home');if($('#lbModal')&&!$('#lbModal').hidden)lbLoad();if($('#frPane')&&document.querySelector('#setup.rk,.rk #frPane'))try{rkPaint();}catch(e){}toast(TR.off?t('net_fail'):'✓',2000);}
document.addEventListener('click',e=>{if(e.target.closest('[data-netretry]'))netRetry();});

Object.assign(I18N.ar,{tr_mine:'قبيلتي',tr_copyid:'نسخ رقم القبيلة',tr_desc_add:'أضف وصفًا لقبيلتك ليعرف الآخرون من أنتم.',tr_desc_none:'لا يوجد وصف بعد.',tr_wr:'نسبة الفوز',tr_online:'{0} متصل',tr_edit_t:'تعديل القبيلة',tr_desc_l:'الوصف',tr_desc_ph:'مثال: نجمع أذكى اللاعبين للفوز بكل التحديات',tr_save:'حفظ التعديلات',tr_cancel:'إلغاء',tr_saved:'تم حفظ التعديلات ✓'});Object.assign(I18N.en,{tr_mine:'My tribe',tr_copyid:'Copy tribe ID',tr_desc_add:'Add a description so others know who you are.',tr_desc_none:'No description yet.',tr_wr:'Win rate',tr_online:'{0} online',tr_edit_t:'Edit tribe',tr_desc_l:'Description',tr_desc_ph:'e.g. The sharpest minds, winning every challenge',tr_save:'Save changes',tr_cancel:'Cancel',tr_saved:'Changes saved ✓'});
document.addEventListener('input',e=>{if(e.target&&e.target.id==='teDesc'){const c=$('#teCnt');if(c)c.textContent=e.target.value.length+'/80';}});
