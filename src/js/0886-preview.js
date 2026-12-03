// ---- Try on locked rewards: shown in full colour on your picture and card, but never saved or equipped until the level is reached ----
const PV={fr:null,card:null};
function pvAvLv(i,img){const it=PRG.AV_ITEM[i];if(img||!it||rwOwned().includes(it))return 0;return PRG.REWARDS.find(r=>r.items.includes(it)).lv;}
function pvFrLv(it){if(!it||PRG.FREE.includes(it)||rwOwned().includes(it))return 0;const x=FR_LEVEL.find(x=>x.it===it);return x?x.lv:0;}
function pvLvOf(it){const r=PRG.REWARDS.find(r=>r.items.includes(it));return r?r.lv:0;}
// lock chip under the editor's big picture while something locked is being tried on
function pvChip(){const a=$('#pfAv');if(!a)return null;let w=a.parentElement;if(!w.classList.contains('pvwrap')){w=document.createElement('span');w.className='pvwrap';a.replaceWith(w);w.appendChild(a);}
 let c=w.querySelector('.pvchip');if(!c){c=document.createElement('i');c.className='frchip lock pvchip';w.appendChild(c);}return{w,c};}
function pvPaint(){const d=PF&&PF.draft;if(!d)return;const k=pvChip();if(!k)return;const lv=Math.max(pvAvLv(d.av,d.img),pvFrLv(PV.fr));
 k.c.hidden=!lv;k.c.innerHTML=lv?FR_LOCK+lv:'';k.w.classList.toggle('pvon',!!lv);
 const pc=$('#pcAv');if(pc&&RW.tab==='ed'&&Profile.exists()){Profile.paintAv(pc,d);rwApplyFrame(pc,PV.fr||rwEq().frame);}}
function pvShake(el){if(!el)return;el.classList.remove('shake');void el.offsetWidth;el.classList.add('shake');}
// avatars: tap a locked one to try it on; a reachable-but-unclaimed one tapped again opens the reward track
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#pfGrid [data-av]');if(!b||!b.classList.contains('avlock'))return;e.stopPropagation();e.preventDefault();
 const i=+b.dataset.av,lv=pvLvOf(PRG.AV_ITEM[i]),claim=b.classList.contains('avclaim');
 if(claim&&PF.draft.av===i&&!PF.draft.img){SND.play('click');toast(t('fr_claim_t',lv),2400);RW.tab='rw';RW.sel=lv;rwTabs();rwTrack();if(typeof rwDetail==='function')rwDetail();return;}
 PF.draft.av=i;PF.draft.img=null;SND.play('avatar');pfGrid();pfAv();toast((claim?'':'🔒 ')+t(claim?'fr_claim_t':'fr_lock',lv),1800);},true);
// frames: tap = try on, tap again = take off; reachable-but-unclaimed tapped again opens the reward track
function pvFrame(b,it,lv){const claim=b.classList.contains('claim');
 if(PV.fr===it){if(claim){SND.play('click');toast(t('fr_claim_t',lv),2400);PV.fr=null;RW.tab='rw';RW.sel=lv;rwTabs();rwTrack();if(typeof rwDetail==='function')rwDetail();return;}
  PV.fr=null;SND.play('click');frRender();return;}
 PV.fr=it;SND.play('select');frRender();toast((claim?'':'🔒 ')+t(claim?'fr_claim_t':'fr_lock',lv),1800);}
(function(){const _pa=pfAv;pfAv=function(){const r=_pa.apply(this,arguments);rwApplyFrame($('#pfAv'),PV.fr||rwEq().frame);pvPaint();return r;};
 // leaving the editor (or the profile) drops anything that was only being tried on
 const _t=acTabsUi;acTabsUi=function(){if(RW.tab!=='ed'&&(PV.fr||(PF.draft&&pvAvLv(PF.draft.av,PF.draft.img)))){PV.fr=null;if(PF.draft&&Profile.data){PF.draft.av=Profile.data.av==null?0:Profile.data.av;PF.draft.img=Profile.data.img||null;}}return _t.apply(this,arguments);};
 const _o=openProfile;openProfile=function(){PV.fr=null;PV.card=null;return _o.apply(this,arguments);};
 // saving a locked picture is refused (the server would refuse it too)
 const sv=$('#pfSave');if(sv){const prev=sv.onclick;sv.onclick=async function(e){const d=PF.draft;const lv=d?pvAvLv(d.av,d.img):0;
  if(lv){SND.play('wrong');toast('🔒 '+t('fr_lock',lv),2000);pvShake($('#pfAv')&&$('#pfAv').parentElement);return;}return prev&&prev.apply(this,arguments);};}
 // reward track: the eye on a locked picture / frame / card background tries it on the profile card; tap again to take it off
 const _c=rwCard;rwCard=function(){const r=_c.apply(this,arguments);const C=$('#pfCard'),p=PV.card;if(C&&p&&RW.tab!=='ed'){const k=PRG.ITEMS[p][0],pc=$('#pcAv');
  if(k==='avatar'&&pc){const i=+Object.keys(PRG.AV_ITEM).find(i=>PRG.AV_ITEM[i]===p);Profile.paintAv(pc,{av:i});rwApplyFrame(pc,rwEq().frame);}
  if(k==='frame'&&pc)rwApplyFrame(pc,p);
  if(k==='bg'){C.classList.remove('bg-palace','bg-stars');C.classList.add(p.replace('_','-'));}
  C.classList.add('pvcard');const ch=document.createElement('i');ch.className='frchip lock pvchip pvcardchip';ch.innerHTML=FR_LOCK+pvLvOf(p);(C.querySelector('.pcav')||C).appendChild(ch);}
  else if(C)C.classList.remove('pvcard');return r;};
 document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#rwDet [data-pv]');if(!b)return;const it=b.dataset.pv;PV.card=PV.card===it?null:it;SND.play(PV.card?'select':'click');rwCard();rwDetail();});
 const _d=rwDetail;rwDetail=function(){const r=_d.apply(this,arguments);const b=PV.card&&document.querySelector('#rwDet [data-pv="'+PV.card+'"]');if(b)b.classList.add('on');return r;};
 const _tb=rwTabs;rwTabs=function(){if(RW.tab==='ed')PV.card=null;return _tb.apply(this,arguments);};})();
