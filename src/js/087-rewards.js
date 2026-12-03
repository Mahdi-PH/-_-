// ---- Player profile redesign + level reward track + cosmetics ----
// Rewards are claimed and equipped only through the server (kc_claim_level_reward / kc_equip); the client never decides ownership.
Object.assign(I18N.ar,{pf_tab_rw:'المكافآت',pf_tab_ed:'تعديل',rw_claim:'استلم',rw_equip:'تجهيز',rw_unequip:'إزالة',rw_equipped:'مُجهَّز',rw_claimed:'تم الاستلام',rw_lock:'يُفتح في المستوى {0}',rw_lv:'م{0}',
 rw_next:'المكافأة القادمة: م{0}',rw_togo:'بعد {0} مستوى',rw_all:'استلمت كل مكافآت المستويات!',rw_got:'🎁 حصلت على: {0}',rw_av_lock:'تُفتح في المستوى {0}',rw_dot:'مكافآت بانتظارك',rw_title:'لقب',rw_milestone:'محطة كبرى',
 st2_matches:'مباريات',st2_wr:'نسبة الفوز',st2_acc:'دقة الإجابة',st2_best:'أعلى نتيجة',st2_days:'أيام متتالية',rw_xp:'{0} / {1} خبرة',rw_max:'أعلى مستوى',rw_err:'تعذّر الاتصال بالخادم',rw_locked_err:'لم تصل إلى هذا المستوى بعد',
 rwd_avatar:'تظهر ضمن صورك في تبويب «تعديل».',rwd_frame:'يحيط بصورتك في القائمة والمباريات، ويراه خصومك في الأونلاين.',rwd_chat:'يضيف تبويبًا جديدًا في الدردشة السريعة أثناء اللعب.',rwd_flag:'يظهر على أعلام أراضيك في الخريطة.',
 rwd_castle:'يزيّن قلعتك الرئيسية على الخريطة.',rwd_win:'يظهر عند فوزك بالمباراة، ويراه الجميع.',rwd_cap:'يظهر عند استيلائك على أي أرض.',rwd_entry:'يظهر لكل اللاعبين عند بداية المباراة.',rwd_bg:'خلفية لبطاقة ملفك الشخصي.',rwd_badge:'شارة تظهر على بطاقة ملفك.',
 rwd_title:'يُمنح تلقائيًا عند الوصول للمستوى.',ch_pack:'عبارات خاصة',ch_stk:'ملصقات',entry_msg:'{0} يدخل الساحة!'});
Object.assign(I18N.en,{pf_tab_rw:'Rewards',pf_tab_ed:'Edit',rw_claim:'Claim',rw_equip:'Equip',rw_unequip:'Unequip',rw_equipped:'Equipped',rw_claimed:'Claimed',rw_lock:'Unlocks at level {0}',rw_lv:'L{0}',
 rw_next:'Next reward: L{0}',rw_togo:'{0} levels to go',rw_all:'All level rewards claimed!',rw_got:'🎁 Unlocked: {0}',rw_av_lock:'Unlocks at level {0}',rw_dot:'Rewards waiting',rw_title:'Title',rw_milestone:'Milestone',
 st2_matches:'Matches',st2_wr:'Win rate',st2_acc:'Accuracy',st2_best:'Best score',st2_days:'Day streak',rw_xp:'{0} / {1} XP',rw_max:'Max level',rw_err:'Could not reach the server',rw_locked_err:'You have not reached this level yet',
 rwd_avatar:'Appears in your avatars in the Edit tab.',rwd_frame:'Surrounds your avatar in the menu and matches; online opponents see it.',rwd_chat:'Adds a new quick-chat tab during matches.',rwd_flag:'Shown on the flags of your lands.',
 rwd_castle:'Decorates your main castle on the map.',rwd_win:'Plays when you win a match; everyone sees it.',rwd_cap:'Plays when you capture a land.',rwd_entry:'Shown to all players when the match starts.',rwd_bg:'Background for your profile card.',rwd_badge:'A badge on your profile card.',
 rwd_title:'Granted automatically at this level.',ch_pack:'Special',ch_stk:'Stickers',entry_msg:'{0} enters the arena!'});
// --- new level-locked avatars (indices 12..15; 0..11 stay free) ---
(function(){const zwj=(()=>{try{const c=document.createElement('canvas').getContext('2d');c.font='32px sans-serif';return c.measureText('🐦‍🔥').width<c.measureText('🐦').width*1.5;}catch(e){return false;}})();
 AVATARS.push(['🐯','#f5a623','#9a4a00'],['🤺','#9fb3cf','#2c3e57'],['🐲','#ffd34d','#a8740a'],[zwj?'🐦‍🔥':'🦅','#ff7a3d','#7a1a00']);})();
// --- chat packs (data lives for everyone so receivers can always show them; sending needs the reward) ---
CHAT.pack=[['pk_master','ضربة معلم! 🎯','Masterstroke! 🎯'],['pk_castle','قلعتي لا تسقط! 🏰','My castle never falls! 🏰'],['pk_wise','الحكمة سلاحي 📜','Wisdom is my weapon 📜'],['pk_next','الجولة القادمة لي ⚔️','Next round is mine ⚔️']];
CHAT.stk=[['sk_crown','👑','👑'],['sk_fire','🔥🔥','🔥🔥'],['sk_think','🤔💭','🤔💭'],['sk_clap','👏👏','👏👏'],['sk_shield','🛡️✨','🛡️✨'],['sk_party','🎉','🎉']];
const RW={s:null,busy:false,tab:'rw',sel:null,pend:{}};
const rwOwned=()=>RW.s?RW.s.owned||[]:[];
const rwEq=()=>RW.s&&RW.s.equipped||{};
// levels 25-100: illustrated crowned frames (artwork, each with its own animated glow); level 10 keeps the bronze ring
const FRAME_CLS={frame_classic:'fr-img fr-cgold',frame_moon:'fr-img fr-cmoon',frame_royal:'fr-img fr-croyal',frame_bronze:'fr-bronze',frame_silver:'fr-img fr-blue',frame_silver_anim:'fr-img fr-green',frame_gold:'fr-img fr-purple',frame_gold_anim:'fr-img fr-red',frame_legend:'fr-img fr-white'};
const FR_IMG={frame_classic:'__ASSET_rw_fr_classic__',frame_moon:'__ASSET_rw_fr_moon__',frame_royal:'__ASSET_rw_fr_royal__',frame_silver:'__ASSET_rw_fr_blue__',frame_silver_anim:'__ASSET_rw_fr_green__',frame_gold:'__ASSET_rw_fr_purple__',frame_gold_anim:'__ASSET_rw_fr_red__',frame_legend:'__ASSET_rw_fr_white__'};
const FR_URL={};(function(){const css=[];for(const it in FR_IMG){const u=FR_URL[it]=kcBlobUrl(FR_IMG[it]),c=FRAME_CLS[it].split(' ')[1];css.push('.av.'+c+'::before,.av.'+c+'::after{background-image:url("'+u+'")}');}
 [['bg-palace','__ASSET_rw_card_palace__'],['bg-stars','__ASSET_rw_card_stars__']].forEach(([c,d])=>css.push('#app .pfcard.'+c+'{background:linear-gradient(180deg,rgba(6,16,44,.35),rgba(6,16,44,.72)),url("'+kcBlobUrl(d)+'") center/cover no-repeat!important}'));
 const st=document.createElement('style');st.id='frImgCss';st.textContent=css.join('\n');document.head.appendChild(st);})();
const frameCls=it=>FRAME_CLS[it]||'';
function rwApplyFrame(el,it){if(!el)return;el.classList.remove('fr-classic','fr-moon','fr-royal','fr-bronze','fr-silver','fr-gold','fr-legend','fr-anim','fr-img','fr-blue','fr-green','fr-purple','fr-red','fr-white','fr-cgold','fr-cmoon','fr-croyal');const c=frameCls(it);if(c)c.split(' ').forEach(x=>el.classList.add(x));}
async function rwRefresh(){if(!Profile.exists())return null;try{await trInit();if(TR.off&&KC_ONLINE)throw 0;const b=TR.off?LocalBackend:NB;RW.s=await b.rewardsState();}catch(e){RW.s=null;}rwBadge();rwApplyFrame($('#mAv'),rwEq().frame);return RW.s;}
const rwB=async()=>{await trInit();if(TR.off){const e=BErr('off');e.detail=TR.err;throw e;}return NB;};
function rwAvail(){const s=RW.s;if(!s)return[];return PRG.REWARDS.filter(r=>PRG.rewardState(r,s.level,s.claimed)==='available');}
function rwBadge(){const b=$('#mProfile');if(!b)return;let d=$('#mProfile .rwdot');if(!d){d=document.createElement('i');d.className='rwdot';d.hidden=true;d.title=t('rw_dot');b.appendChild(d);}d.hidden=!rwAvail().length;}
// --- item previews ---
// artwork icons for the late milestones (replace previews that duplicated free avatars: lion frames, crown, castle)
const RW_IMG={badge_100:'__ASSET_rw_medallion__',badge_50:'__ASSET_rw_treasure_chest__'};
// picture avatars 16..19 (treasure 50, gem 90, scroll 95, crown 100) — unlocked with those level rewards
// wide versions fill an illustrated frame's window (the picture centred on a soft backdrop of itself)
const RW_WIDE={12:'__ASSET_rw_w_av_tiger__',13:'__ASSET_rw_w_av_knight__',14:'__ASSET_rw_w_av_dragon__',15:'__ASSET_rw_w_av_phoenix__',16:'__ASSET_rw_w_av_chest__',17:'__ASSET_rw_w_av_gem__',18:'__ASSET_rw_w_av_scroll__',19:'__ASSET_rw_w_av_crown__'};
const avImgHtml=(cls,u,w)=>'<img class="'+cls+' avw" alt="" src="'+u+'" style="--w:url(\''+w+'\')">';
[[16,'__ASSET_rw_av_chest__'],[17,'__ASSET_rw_av_gem__'],[18,'__ASSET_rw_av_scroll__'],[19,'__ASSET_rw_av_crown__']].forEach(([i,d])=>{const u=kcBlobUrl(d),w=kcBlobUrl(RW_WIDE[i]);AVATARS[i]=[avImgHtml('avsq',u,w),'#1f5fd0','#0b2a6e',u,'avsq',w];});
const RW_ART={av_tiger:'__ASSET_rw_a_av_tiger__',av_knight:'__ASSET_rw_a_av_knight__',av_dragon:'__ASSET_rw_a_av_dragon__',av_phoenix:'__ASSET_rw_a_av_phoenix__',chat_pack1:'__ASSET_rw_a_chat_pack1__',flag_royal:'__ASSET_rw_a_flag_royal__',win_fireworks:'__ASSET_rw_a_win_fireworks__',bg_palace:'__ASSET_rw_a_bg_palace__',chat_stickers:'__ASSET_rw_a_chat_stickers__',castle_banner:'__ASSET_rw_a_castle_banner__',cap_sparks:'__ASSET_rw_a_cap_sparks__',bg_stars:'__ASSET_rw_a_bg_stars__',title:'__ASSET_rw_a_title__'};
const RW_ART_URL={};for(const k in RW_ART)RW_ART_URL[k]=kcBlobUrl(RW_ART[k]);
[[12,'av_tiger','#8a4a08','#2a0c02'],[13,'av_knight','#0d3f9e','#03102e'],[14,'av_dragon','#5a1a0c','#120303'],[15,'av_phoenix','#9a2008','#2a0402']].forEach(([i,k,c1,c2])=>{const u=RW_ART_URL[k],w=kcBlobUrl(RW_WIDE[i]);AVATARS[i]=[avImgHtml('avsq',u,w),c1,c2,u,'avsq',w];});
function rwIcon(it,size){size=size||34;const k=PRG.ITEMS[it][0];
 if(FR_URL[it])return'<span class="rwfri" style="--s:'+size+'px"><img src="'+FR_URL[it]+'" alt="">'+(it==='frame_legend'?'<img class="rwfin" src="'+RW_IMG.badge_100+'" alt="">':'')+'</span>';
 if(k==='avatar'){const ix=+Object.keys(PRG.AV_ITEM).find(i=>PRG.AV_ITEM[i]===it);if(AVATARS[ix]&&AVATARS[ix][3])return'<img class="rwimg rwsq" src="'+AVATARS[ix][3]+'" width="'+size+'" height="'+size+'" alt="">';}
 if(RW_IMG[it])return'<img class="rwimg" src="'+RW_IMG[it]+'" width="'+size+'" height="'+size+'" alt="">';
 if(RW_ART_URL[it])return'<img class="rwimg'+(PRG.ITEMS[it][0]==='avatar'?' rwsq':'')+'" src="'+RW_ART_URL[it]+'" width="'+size+'" height="'+size+'" alt="">';
 if(it==='castle_banner')return'<span class="rwic k-castle" style="--s:'+size+'px">🎌</span>';
 if(k==='avatar'){const ix=+Object.keys(PRG.AV_ITEM).find(i=>PRG.AV_ITEM[i]===it);return avOf(ix,size);}
 if(k==='frame')return'<span class="av '+frameCls(it)+'" style="--s:'+size+'px;--avbg:linear-gradient(135deg,#2a74e8,#0d3f9e)">'+AVATARS[0][0]+'</span>';
 const ic={chat:it==='chat_stickers'?'😀':'💬',flag:'🚩',castle:it==='castle_throne'?'👑':'🏰',win:'🎆',cap:'✨',entry:'📯',bg:it==='bg_stars'?'🌌':'🏯',badge:it==='badge_100'?'💯':'🏅'}[k]||'🎁';
 return'<span class="rwic k-'+k+'" style="--s:'+size+'px">'+ic+'</span>';}
// --- profile layout (built once around the existing form; the original inputs keep their ids and handlers) ---
function rwDom(){if($('#pfCard'))return;const body=$('#profile .setBody');if(!body)return;
 const wrap=document.createElement('div');wrap.className='pfwrap';wrap.innerHTML='<aside id="pfCard" class="pfcard"></aside><section class="pfmain"><div class="seg pftabs" id="pfTabs"><button type="button" data-pt="rw"></button><button type="button" data-pt="ed"></button></div><div id="pfRw" class="pfrw"></div><div id="pfEd" class="pfed"></div></section>';
 const ed=wrap.querySelector('#pfEd');[...body.children].forEach(c=>ed.appendChild(c));body.appendChild(wrap);}
function rwTabs(){const has=Profile.exists();$('#pfCard').hidden=!has;$('#pfTabs').hidden=!has;if(!has)RW.tab='ed';
 $('#pfTabs').querySelectorAll('button').forEach(b=>{b.textContent=t(b.dataset.pt==='rw'?'pf_tab_rw':'pf_tab_ed')+(b.dataset.pt==='rw'&&rwAvail().length?' •':'');b.setAttribute('aria-checked',b.dataset.pt===RW.tab);});
 $('#pfRw').hidden=RW.tab!=='rw';$('#pfEd').hidden=RW.tab!=='ed';$('#profile').classList.toggle('pfnew',!has);}
function rwCard(){const C=$('#pfCard');if(!C||!Profile.exists())return;const p=Profile.data,m=PGS.me||{},S=loadStats(),xp=RW.s?RW.s.xp:(m.xp||0),L=PRG.level(xp),eq=rwEq();
 const r=m.rating==null?1000:m.rating,cal=(m.rankedMatches||0)>=PRG.CAL,rt=PRG.tierOf(r),title=PRG.titleOf(L.level),nx=PRG.REWARDS.find(x=>x.lv>L.level);
 const wr=m.matches?Math.round((m.wins||0)/m.matches*100)+'%':'—',acc=S.asked?Math.round(S.correct/S.asked*100)+'%':'—';
 C.className='pfcard'+(eq.bg?' '+eq.bg.replace('_','-'):'');
 C.innerHTML='<div class="pcav"><span class="av" id="pcAv" style="--s:clamp(52px,17vh,76px)"></span><b class="pclv">'+L.level+'</b>'+(eq.badge?'<span class="pcbadge">'+(eq.badge==='badge_100'?'100':'80')+'</span>':'')+'</div>'+
  '<div class="pcid"><b><bdi>'+esc(p.name)+'</bdi> '+(m.country?flagOf(m.country):'')+'</b><small dir="ltr">@'+esc(p.user)+'</small><em>'+esc(LANG==='en'?title.en:title.ar)+'</em></div>'+
  '<div class="pcrow"><span class="pcrank">'+emblemSVG(rt.tier,cal?rt.div:0,26)+'<bdi>'+esc(cal?PRG.rankName(rt,LANG):t('rk_uncal',m.rankedMatches||0,PRG.CAL))+'</bdi> <b>'+r+'</b></span><span class="pcak">'+(typeof akCoin==='function'?akCoin(18):'')+'<b>'+(AK.w?AK.w.balance:'—')+'</b></span></div>'+
  '<div class="pcxp"><div class="xpb"><i style="width:'+(L.max?100:L.pct)+'%"></i></div><small>'+(L.max?t('rw_max'):t('lv')+' '+L.level+' → '+(L.level+1)+' · '+t('rw_xp',L.into,L.need))+'</small>'+
  (nx?'<span class="pcnext">'+rwIcon(nx.items[0],20)+esc(t('rw_next',nx.lv))+' · '+esc(t('rw_togo',nx.lv-L.level))+'</span>':'<span class="pcnext">'+esc(t('rw_all'))+'</span>')+'</div>'+
  '<div class="pcstats">'+[[m.matches||0,'st2_matches'],[wr,'st2_wr'],[acc,'st2_acc'],[S.best||0,'st2_best'],[m.streak||0,'st2_days']].map(x=>'<div><b>'+x[0]+'</b><small>'+t(x[1])+'</small></div>').join('')+'</div>';
 Profile.paintAv($('#pcAv'),p);rwApplyFrame($('#pcAv'),eq.frame);}
function rwTrack(){const R=$('#pfRw');if(!R)return;const s=RW.s;
 if(!s){R.innerHTML=(KC_ONLINE&&TR.off&&typeof netErrBox==='function')?netErrBox():'<div class="rkq"><div class="spin"></div></div>';return;}
 if(RW.sel==null){const a=rwAvail()[0],nx=PRG.REWARDS.find(r=>r.lv>s.level);RW.sel=(a||nx||PRG.REWARDS[PRG.REWARDS.length-1]).lv;}
 R.innerHTML='<div class="rwpath">'+PRG.REWARDS.map((r,i)=>{const st=PRG.rewardState(r,s.level,s.claimed);
  return(i?'<i class="rwl'+(s.level>=r.lv?' on':'')+'"></i>':'')+'<button type="button" class="rwn '+st+(r.milestone?' ms':'')+(RW.sel===r.lv?' sel':'')+'" data-lv="'+r.lv+'"><span class="rwi">'+rwIcon(r.items[0],30)+(st==='locked'?'<i class="rwlock">🔒</i>':st==='claimed'?'<i class="rwok">✓</i>':'')+'</span><small>'+t('rw_lv',r.lv)+'</small></button>';}).join('')+'</div><div id="rwDet" class="rwdet"></div>';
 rwDetail();const sel=R.querySelector('.rwn.sel');kcCenterX(sel);}
const PV_EYE='<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M12 5C6.5 5 2.7 9.3 1.5 12c1.2 2.7 5 7 10.5 7s9.3-4.3 10.5-7C21.3 9.3 17.5 5 12 5zm0 11.5A4.5 4.5 0 1 1 12 7.5a4.5 4.5 0 0 1 0 9zm0-2.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" fill="currentColor"/></svg>';
function rwDetail(){const D=$('#rwDet'),s=RW.s;if(!D||!s)return;const r=PRG.REWARDS.find(x=>x.lv===RW.sel);if(!r)return;const st=PRG.rewardState(r,s.level,s.claimed),eq=rwEq();
 const rows=r.items.map(it=>{const k=PRG.ITEMS[it][0],slot=['frame','bg','flag','castle','win','cap','entry','badge'].includes(k)?k:null,on=slot&&eq[slot]===it;
  const btn=st!=='claimed'||!slot?'':on?'<button class="mini on" data-uneq="'+slot+'" type="button">'+t('rw_equipped')+' ✓</button>':'<button class="mini" data-eq="'+it+'" type="button">'+t('rw_equip')+'</button>';
  const pv=(k==='avatar'||k==='frame'||k==='bg')&&!rwOwned().concat(PRG.FREE).includes(it);
  return'<div class="rwit'+(pv?' pvable':'')+'" data-it="'+it+'">'+(pv?'<button type="button" class="pvbtn" data-pv="'+it+'" aria-label="preview">'+rwIcon(it,40)+'<i class="pveye">'+PV_EYE+'</i></button>':rwIcon(it,40))+'<div><b>'+esc(PRG.ITEMS[it][LANG==='en'?2:1])+(k==='frame'&&RW_IMG[it]?' <span class="av '+frameCls(it)+'" style="--s:20px;margin-inline-start:6px;--avbg:linear-gradient(135deg,#2a74e8,#0d3f9e)">'+AVATARS[0][0]+'</span>':'')+'</b></div>'+btn+'</div>';});
 if(r.title)rows.unshift('<div class="rwit"><img class="rwimg" src="'+RW_ART_URL.title+'" width="40" height="40" alt=""><div><b>'+esc(t('rw_title'))+' «'+esc(LANG==='en'?r.title.en:r.title.ar)+'»</b></div></div>');
 D.innerHTML='<div class="rwhead"><b>'+t('rw_lv',r.lv)+(r.milestone?' · '+t('rw_milestone'):'')+'</b>'+(st==='available'?'<button class="gbtn rwclaim" id="rwClaim" type="button">🎁 '+t('rw_claim')+'</button>':st==='claimed'?'<span class="rwst ok">'+t('rw_claimed')+' ✓</span>':'<span class="rwst">🔒 '+t('rw_lock',r.lv)+'</span>')+'</div>'+rows.join('');}
async function rwProfileOpen(){rwDom();RW.sel=null;RW.tab=Profile.exists()?'rw':'ed';const sb=$('#profile .setBody');if(sb)sb.scrollTop=0;rwTabs();rwCard();rwTrack();rwAvGrid();await Promise.all([rwRefresh(),typeof pgRefresh==='function'?pgRefresh():0,typeof akRefresh==='function'&&!AK.w?akRefresh():0]);rwTabs();rwCard();rwTrack();rwAvGrid();}
// --- avatar picker: locked avatars dimmed with padlock + level ---
function rwAvGrid(){const g=$('#pfGrid');if(!g)return;const own=rwOwned();g.querySelectorAll('[data-av]').forEach(b=>{const it=PRG.AV_ITEM[b.dataset.av];if(!it)return;const lv=PRG.REWARDS.find(r=>r.items.includes(it)).lv,lock=!own.includes(it);
 b.classList.toggle('avlock',lock);b.title=lock?t('rw_av_lock',lv):'';let x=b.querySelector('.avlk');if(lock&&!x){x=document.createElement('i');x.className='avlk';b.appendChild(x);}if(x){x.hidden=!lock;x.textContent='🔒'+lv;}});}
(function(){const g=$('#pfGrid');if(!g)return;const orig=g.onclick;g.onclick=function(e){const b=e.target.closest('[data-av]');if(b&&b.classList.contains('avlock')){toast(b.title,1800);SND.play('wrong');return;}return orig&&orig.call(this,e);};
 const og=pfGrid;pfGrid=function(){og.apply(this,arguments);rwAvGrid();};})();
// --- claim / equip ---
async function rwClaim(btn){const s=RW.s;if(RW.busy||!s)return;const lv=RW.sel;RW.busy=true;btn.disabled=true;const ref=RW.pend[lv]||(RW.pend[lv]=akRef());
 try{const b=await rwB();const r=await akCall(()=>b.claimLevelReward(lv,ref));delete RW.pend[lv];
  if(r&&r.ok){const rr=PRG.REWARDS.find(x=>x.lv===lv);SND.play('claim');rwCelebrate(rr);}else if(r&&r.error==='locked')toast(t('rw_locked_err'),2000);else if(r&&r.error==='claimed'){}else toast(t('rw_err'),2000);
 }catch(e){toast(t('rw_err'),2200);}finally{RW.busy=false;await rwRefresh();rwTabs();rwCard();rwTrack();rwAvGrid();}}
async function rwEquip(slot,item){if(RW.busy)return;RW.busy=true;try{const b=await rwB();const r=await akCall(()=>b.equip(slot,item));if(r&&r.ok){RW.s.equipped=r.equipped;SND.play('select');}else toast(t('rw_err'),2000);}catch(e){toast(t('rw_err'),2200);}
 finally{RW.busy=false;rwCard();rwDetail();rwApplyFrame($('#mAv'),rwEq().frame);}}
function rwCelebrate(r){const o=document.createElement('div');o.className='rwcele';o.innerHTML='<div class="rwcbox">'+rwIcon(r.items[0],84)+'<b>'+esc(t('rw_got',LANG==='en'?r.en:r.ar))+'</b></div>';document.body.appendChild(o);
 if(!reduced())rwSparks(o,40);setTimeout(()=>o.classList.add('out'),1900);setTimeout(()=>o.remove(),2400);o.onclick=()=>o.remove();}
function rwSparks(host,n,cols){for(let i=0;i<n;i++){const sp=document.createElement('i');sp.className='rwsp';const a=Math.random()*6.283,d=60+Math.random()*140;sp.style.cssText='--dx:'+Math.cos(a)*d+'px;--dy:'+Math.sin(a)*d+'px;--c:'+(cols?cols[i%cols.length]:['#ffe28a','#ffd34d','#fff3c4','#7fd1ff'][i%4])+';animation-delay:'+(Math.random()*.25)+'s';host.appendChild(sp);}}
document.addEventListener('click',e=>{const x=e.target;
 const tb=x.closest('#pfTabs button');if(tb){RW.tab=tb.dataset.pt;SND.play('click');rwTabs();return;}
 const n=x.closest('.rwn');if(n){RW.sel=+n.dataset.lv;document.querySelectorAll('.rwn').forEach(b=>b.classList.toggle('sel',b===n));rwDetail();return;}
 if(x.closest('#rwClaim')){rwClaim(x.closest('#rwClaim'));return;}
 const eb=x.closest('[data-eq]');if(eb){const it=eb.dataset.eq;rwEquip(PRG.ITEMS[it][0],it);return;}
 const ub=x.closest('[data-uneq]');if(ub){rwEquip(ub.dataset.uneq,null);return;}});
const _op=openProfile;openProfile=function(){const r=_op.apply(this,arguments);rwProfileOpen();return r;};
$('#mProfile').onclick=()=>openProfile('menu');
const _rm4=renderMenu;renderMenu=function(){_rm4.apply(this,arguments);rwRefresh();};
rwDom();if(Profile.exists())setTimeout(rwRefresh,1500);
// ================= cosmetics in matches =================
// G.cos[playerIndex] = equipped items; own from the server state, online opponents from kc_cosmetics (server-validated)
async function rwMatchCos(){if(!G||G.demo)return;const g=G;g.cos={0:Object.assign({},rwEq())};
 // opponents' equipped items come from the server; retry a few times so a slow/failed first request does not hide them
 if(ONLINE&&ONLINE.uids&&NB.cosmetics)for(let i=0;i<3&&G===g;i++){try{const m=await NB.cosmetics(ONLINE.uids)||{};g.players.forEach((p,j)=>{const u=ONLINE.uids[(ONLINE.k+j)%ONLINE.n];if(j&&m[u])g.cos[j]=m[u];});break;}catch(e){await sleep(1500*(i+1));}}
 if(G===g){updateHud();rwEntry();}}
function rwEntry(){if(!G||!G.cos)return;const list=G.players.filter(p=>G.cos[p.id]&&G.cos[p.id].entry);if(!list.length)return;
 list.forEach((p,i)=>setTimeout(()=>{const o=document.createElement('div');o.className='rwentry';o.style.setProperty('--c',p.color);o.innerHTML='<span>'+kcCrown()+' '+esc(t('entry_msg',p.name))+'</span>';document.body.appendChild(o);if(!reduced())rwSparks(o,18);setTimeout(()=>o.remove(),2600);},600+i*1400));}
const _sg2=startGame;startGame=function(){const r=_sg2.apply(this,arguments);rwMatchCos();return r;};
// HUD avatar frames (own + online opponents)
const _ph=panelHTML;panelHTML=function(p){let h=_ph(p);const it=G&&G.cos&&G.cos[p.id]&&G.cos[p.id].frame;if(it)h=h.replace('<span class="av"','<span class="av '+frameCls(it)+'"');return h;};
// capture sparks
const _aa=applyAct;applyAct=async function(a){const r=_aa.apply(this,arguments);try{const p=G.players[a.p],c=G.cos&&G.cos[a.p];if(a.ok&&a.tile!=null&&c&&c.cap&&!reduced()){const tt=G.map.tiles[a.tile];for(let i=0;i<40;i++){const an=Math.random()*6.283,v=80+Math.random()*240;G.parts.push({x:tt.x,y:tt.y-20,vx:Math.cos(an)*v,vy:Math.sin(an)*v-150,r:2+Math.random()*3.5,t:0,d:.9+Math.random()*.7,col:['#ffe28a','#ffffff','#ffd34d','#fff6c8','#ffb347'][i%5]});}}}catch(e){}return r;};
// victory fireworks (winner's cosmetic, shown to everyone at the end screen)
const _eg=endGame;endGame=function(){const r=_eg.apply(this,arguments);try{const rk=ranking(),win=G.win?G.players[G.win.p]:rk[0].p,c=G.cos&&G.cos[win.id];if(c&&c.win&&!reduced())rwFireworks();}catch(e){}return r;};
function rwFireworks(){const o=document.createElement('div');o.className='rwfw';document.body.appendChild(o);for(let k=0;k<6;k++)setTimeout(()=>{const b=document.createElement('div');b.className='rwfb';b.style.left=(15+Math.random()*70)+'%';b.style.top=(12+Math.random()*45)+'%';o.appendChild(b);rwSparks(b,22,['#ffd34d','#ffe28a','#ff9f43','#fff3c4']);},k*350);setTimeout(()=>o.remove(),3600);}
// map overlays: royal flag emblem on lands + home-castle skins (drawn on top of the artwork, never altering it)
function rwMapOverlay(c){if(!G||!G.cos||!G.map)return;const s=clamp(1/cam.z*.85,.9,5),now=performance.now()/1000;
 G.map.tiles.forEach(tt=>{if(tt.owner<0)return;const cz=G.cos[tt.owner];if(!cz)return;
  if(cz.flag&&tt.kind==='land'){const x=tt.x-15*s+12*s,y=tt.y+38-32*s+2*s,k=s*(1+.06*Math.sin(now*3+tt.x*.05));c.save();c.shadowColor='rgba(255,215,90,.95)';c.shadowBlur=7*s;
   const g=c.createLinearGradient(x,y-6*k,x,y+5*k);g.addColorStop(0,'#fff6c8');g.addColorStop(.5,'#ffd34d');g.addColorStop(1,'#b8780f');c.fillStyle=g;c.strokeStyle='#4a2a00';c.lineWidth=1*s;
   c.beginPath();c.moveTo(x-6*k,y+4*k);c.lineTo(x-7*k,y-4*k);c.lineTo(x-3*k,y);c.lineTo(x,y-6.5*k);c.lineTo(x+3*k,y);c.lineTo(x+7*k,y-4*k);c.lineTo(x+6*k,y+4*k);c.closePath();c.fill();c.shadowBlur=0;c.stroke();
   c.fillStyle='#e0182d';c.beginPath();c.arc(x,y+1.2*k,1.4*k,0,7);c.fill();c.restore();}
  if(cz.castle&&tt.kind==='home'&&tt.seat===seatOf(tt.owner)){const x=tt.x,y=tt.y;c.save();
   if(cz.castle==='castle_throne'){const b=Math.sin(now*2)*4;c.translate(x,y-150+b);c.fillStyle='#ffd34d';c.strokeStyle='#6b4a00';c.lineWidth=3;c.beginPath();c.moveTo(-26,14);c.lineTo(-30,-12);c.lineTo(-14,0);c.lineTo(0,-22);c.lineTo(14,0);c.lineTo(30,-12);c.lineTo(26,14);c.closePath();c.fill();c.stroke();c.fillStyle='#3aa0ff';c.beginPath();c.arc(0,4,4,0,7);c.fill();}
   else{const ban=(bx,dir)=>{const top=y-150,len=105,wv=Math.sin(now*2.2+bx*.01)*4;c.save();c.lineCap='round';c.strokeStyle='#4a2a00';c.lineWidth=6;c.beginPath();c.moveTo(bx,y-20);c.lineTo(bx,top-8);c.stroke();c.strokeStyle='#ffd34d';c.lineWidth=3;c.stroke();
     c.fillStyle='#ffe9a8';c.beginPath();c.arc(bx,top-10,5,0,7);c.fill();const g=c.createLinearGradient(bx,top,bx+dir*40,top+len);g.addColorStop(0,'#ff5a4a');g.addColorStop(.55,'#b3101c');g.addColorStop(1,'#5a0008');c.fillStyle=g;c.strokeStyle='#ffd34d';c.lineWidth=3;
     const x1=bx+dir*4,x2=bx+dir*40;c.beginPath();c.moveTo(x1,top);c.lineTo(x2,top);c.quadraticCurveTo(x2+wv*dir,top+len*.5,x2+wv*.5*dir,top+len);c.lineTo((x1+x2)/2+wv*.6*dir,top+len-16);c.lineTo(x1+wv*.5*dir,top+len);c.quadraticCurveTo(x1+wv*dir,top+len*.5,x1,top);c.closePath();c.fill();c.stroke();
     const cx=(x1+x2)/2+wv*.4*dir,cy=top+34;c.fillStyle='#ffd34d';c.strokeStyle='#5a3200';c.lineWidth=1.5;c.beginPath();c.moveTo(cx-11,cy+7);c.lineTo(cx-12,cy-6);c.lineTo(cx-5,cy);c.lineTo(cx,cy-10);c.lineTo(cx+5,cy);c.lineTo(cx+12,cy-6);c.lineTo(cx+11,cy+7);c.closePath();c.fill();c.stroke();c.restore();};
    ban(x-78,-1);ban(x+78,1);c.globalCompositeOperation='lighter';const g=c.createRadialGradient(x,y-40,10,x,y-40,120);g.addColorStop(0,'rgba(255,220,120,'+(.28+.12*Math.sin(now*2.4)).toFixed(2)+')');g.addColorStop(1,'rgba(255,220,120,0)');c.fillStyle=g;c.beginPath();c.ellipse(x,y-40,130,95,0,0,7);c.fill();}
   c.restore();}});}
// chat packs appear only after the matching reward is claimed
(function(){const _cr=Chat.render;Chat.render=function(){const own=rwOwned(),lock={pack:!own.includes('chat_pack1'),stk:!own.includes('chat_stickers')};if(lock[this.tab])this.tab='greet';
 const hold={};for(const k in lock)if(lock[k]&&CHAT[k]){hold[k]=CHAT[k];delete CHAT[k];}try{_cr.call(this);}finally{Object.assign(CHAT,hold);}};})();
