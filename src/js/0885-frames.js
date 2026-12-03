// ---- Edit profile: frame picker (free frames first, then the level frames in unlock order) + level avatars section ----
Object.assign(I18N.ar,{fr_title:'الإطار',fr_sub:'يظهر حول صورتك في القائمة والمباريات',fr_none:'بدون',fr_free:'مجاني',fr_lock:'يُفتح في المستوى {0}',fr_claim:'استلم',
 fr_claim_t:'وصلت للمستوى {0}! استلم الإطار من مسار المكافآت',fr_on:'تم تجهيز الإطار ✓',fr_off:'تمت إزالة الإطار',fr_lvsec:'إطارات المستويات',fr_freesec:'متاحة الآن',av_lvsec:'صور تُفتح بالمستوى',fr_lv:'م{0}'});
Object.assign(I18N.en,{fr_title:'Frame',fr_sub:'Shown around your avatar in the menu and in matches',fr_none:'None',fr_free:'Free',fr_lock:'Unlocks at level {0}',fr_claim:'Claim',
 fr_claim_t:'You reached level {0}! Claim this frame from the reward track',fr_on:'Frame equipped ✓',fr_off:'Frame removed',fr_lvsec:'Level frames',fr_freesec:'Available now',av_lvsec:'Level avatars',fr_lv:'L{0}'});
const FR_FREE=['','frame_classic','frame_moon','frame_royal'];
const FR_LEVEL=PRG.REWARDS.flatMap(r=>r.items.filter(i=>PRG.ITEMS[i][0]==='frame').map(i=>({it:i,lv:r.lv})));   // track order = unlock order
const FR_LOCK='<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path d="M7 10V8a5 5 0 0 1 10 0v2h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V8a3 3 0 0 0-6 0z" fill="currentColor"/></svg>';
function frLevelNow(){const s=RW.s;return s?s.level:(PGS&&PGS.me?PRG.level(PGS.me.xp||0).level:1);}
function frDom(){if($('#pfFrames'))return;const g=$('#pfGrid');if(!g)return;const set=document.createElement('div');set.className='set frset';
 set.innerHTML='<div class="frhead"><label id="pfFrL"></label></div><div id="pfFrames" class="frgrid" role="radiogroup"></div>';
 g.closest('.set').insertAdjacentElement('afterend',set);}
function frTile(it,state,lv){const nm=it?PRG.ITEMS[it][LANG==='en'?2:1].replace(/^إطار\s*/,'').replace(/ frame$/i,'').replace(/[«»“”]/g,''):t('fr_none');
 const chip=state==='locked'?'<i class="frchip lock">'+FR_LOCK+lv+'</i>':state==='claim'?'<i class="frchip claim">'+esc(t('fr_claim'))+'</i>':'';
 return'<button type="button" role="radio" class="frt '+state+'" data-fr="'+it+'" data-lv="'+(lv||0)+'" aria-checked="'+(state==='on')+'" title="'+esc(state==='locked'?t('fr_lock',lv):nm)+'">'+
  '<span class="frst"><span class="av frav"></span>'+chip+'</span><small>'+esc(nm)+'</small></button>';}
function frRender(){frDom();const box=$('#pfFrames');if(!box)return;const own=rwOwned().concat(PRG.FREE),eq=rwEq().frame||'',L=frLevelNow(),cl=RW.s?RW.s.claimed||[]:[];
 $('#pfFrL').textContent=t('fr_title');
 const st=(it,lv)=>(it===eq)?'on':(!it||own.includes(it))?'own':(lv&&L>=lv&&!cl.includes(lv))?'claim':'locked';
 box.innerHTML=FR_FREE.map(it=>frTile(it,st(it,0),0)).join('')+FR_LEVEL.map(x=>frTile(x.it,st(x.it,x.lv),x.lv)).join('');
 const d=PF&&PF.draft?PF.draft:Profile.data;box.querySelectorAll('.frt').forEach(b=>{const a=b.querySelector('.frav');Profile.paintAv(a,d);rwApplyFrame(a,b.dataset.fr);});
 rwApplyFrame($('#pfAv'),eq);}
async function frPick(b){const it=b.dataset.fr,lv=+b.dataset.lv;
 if(b.classList.contains('locked')){SND.play('wrong');toast(t('fr_lock',lv),1800);b.classList.remove('shake');void b.offsetWidth;b.classList.add('shake');return;}
 if(b.classList.contains('claim')){SND.play('click');toast(t('fr_claim_t',lv),2400);RW.tab='rw';RW.sel=lv;rwTabs();rwTrack();if(typeof rwDetail==='function')rwDetail();return;}
 if(b.classList.contains('on'))return;
 SND.play('select');box_busy(true);await rwEquip('frame',it||null);box_busy(false);frRender();toast(t(it?'fr_on':'fr_off'),1400);}
function box_busy(on){const b=$('#pfFrames');if(b)b.classList.toggle('busy',on);}
// level avatars: own row under a small heading, in unlock order, with the same level chip as the frames
function avSection(){const g=$('#pfGrid');if(!g)return;const lv=Object.keys(PRG.AV_ITEM).map(Number).sort((a,b)=>{const L=i=>PRG.REWARDS.find(r=>r.items.includes(PRG.AV_ITEM[i])).lv;return L(a)-L(b);});
 const sep=g.querySelector('.avsep');if(sep)sep.remove();
 lv.forEach(i=>{const b=g.querySelector('[data-av="'+i+'"]');if(b)g.appendChild(b);});
 const L=frLevelNow(),cl=RW.s?RW.s.claimed||[]:[];
 lv.forEach(i=>{const b=g.querySelector('[data-av="'+i+'"]');if(!b)return;const x=b.querySelector('.avlk'),r=PRG.REWARDS.find(r=>r.items.includes(PRG.AV_ITEM[i])),can=b.classList.contains('avlock')&&L>=r.lv&&!cl.includes(r.lv);
  b.classList.toggle('avclaim',can);if(!x)return;x.classList.toggle('claim',can);x.innerHTML=can?esc(t('fr_claim')):FR_LOCK+r.lv;if(can)b.title=t('fr_claim_t',r.lv);});}
// a reachable but unclaimed avatar opens the reward track at its level
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pfGrid .avclaim');if(!b)return;e.stopPropagation();e.preventDefault();
 const r=PRG.REWARDS.find(r=>r.items.includes(PRG.AV_ITEM[b.dataset.av]));SND.play('click');toast(t('fr_claim_t',r.lv),2400);RW.tab='rw';RW.sel=r.lv;rwTabs();rwTrack();if(typeof rwDetail==='function')rwDetail();},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pfFrames .frt');if(b){frPick(b);}});
(function(){const _g=pfGrid;pfGrid=function(){const r=_g.apply(this,arguments);avSection();if($('#pfFrames')&&RW.tab==='ed')frRender();return r;};
 const _a=rwAvGrid;rwAvGrid=function(){const r=_a.apply(this,arguments);avSection();return r;};
 const _t=acTabsUi;acTabsUi=function(){const r=_t.apply(this,arguments);if(RW.tab==='ed'&&Profile.exists())frRender();else{const f=$('.frset');if(f&&!Profile.exists())f.hidden=true;}return r;};})();
