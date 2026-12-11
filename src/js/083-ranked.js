// ---- Ranked mode: rank emblems, matchmaking queue UI, result confirmation + rating display ----
Object.assign(I18N.ar,{mode_rk:'مصنف',rk_find:'ابحث عن مباراة',rk_cancel:'إلغاء البحث',rk_search:'جارٍ البحث عن خصوم…',rk_range:'نطاق التصنيف ±{0}',rk_wait:'في الانتظار: {0}',rk_season:'الموسم {0}',rk_uncal:'غير مصنَّف {0}/{1}',rk_need_net:'المصنف يحتاج حسابًا واتصالًا بالإنترنت',rk_rating:'التصنيف',rk_rules:'إعدادات ثابتة: حتى 4 لاعبين · 14 جولة · متوسط · 30ث سؤال · 20ث دور',rk_leave_q:'مغادرة المباراة المصنفة تُحسب خسارة (آخر مركز). هل تريد المغادرة؟',rk_confirm:'جارٍ تأكيد النتيجة…',rk_void:'أُلغيت النتيجة لعدم اتفاق اللاعبين، ولم يتغير تصنيفك.',rk_late:'تعذّر تأكيد النتيجة الآن. سيُحسب التصنيف عند اكتمال التقارير.',rk_up:'ترقية إلى {0}!',rk_down:'هبوط إلى {0}',rk_new:'تصنيفك الجديد',rk_wl:'{0} فوز من {1}',rk_found:'تم العثور على مباراة!',rk_demo:'وضع تجريبي محلي: افتح نافذتين على الجهاز نفسه للتجربة.'});
Object.assign(I18N.en,{mode_rk:'Ranked',rk_find:'Find match',rk_cancel:'Cancel search',rk_search:'Searching for opponents…',rk_range:'Rating range ±{0}',rk_wait:'In queue: {0}',rk_season:'Season {0}',rk_uncal:'Unranked {0}/{1}',rk_need_net:'Ranked needs an account and an internet connection',rk_rating:'Rating',rk_rules:'Fixed settings: up to 4 players · 14 rounds · medium · 30s question · 20s turn',rk_leave_q:'Leaving a ranked match counts as a loss (last place). Leave anyway?',rk_confirm:'Confirming result…',rk_void:'Result voided (players disagreed). Your rating is unchanged.',rk_late:'Could not confirm the result yet. Rating will update once reports arrive.',rk_up:'Promoted to {0}!',rk_down:'Dropped to {0}',rk_new:'Your new rating',rk_wl:'{0} wins of {1}',rk_found:'Match found!',rk_demo:'Local demo mode: open two windows on this device to try it.'});
// ---------- six original rank emblems (inline SVG; one shield family, ornament grows with rank) ----------
let _eb=0;
const EBM=[['#f0b27a','#8a4a1c','#5b2f10'],['#fafbff','#96a1b5','#59647a'],['#fff0a0','#d4a017','#8a5a00'],['#effcff','#6ec3de','#2f6f8f'],['#d6f4ff','#4f93e8','#2446a8'],['#fff3b0','#e0b030','#b3261e']];
// rank badges (Dec 2026): the six scientific ranks drawn by the game's designer (learner → guardian of knowledge), cut out of his
// artwork with clean transparent edges (tools/cut_ranks.py). In Arabic the badge is shown exactly as drawn (the name is part of it);
// in English a copy with the Arabic letters lifted off the plate is used and the English name is written on the plate. The box keeps the old emblem footprint: width = size,
// height = size*134/128, so every screen keeps its layout; division pips (I-III) sit under the badge as before.
const RK_IMG=['__ASSET_rw_rk_bronze__','__ASSET_rw_rk_silver__','__ASSET_rw_rk_gold__','__ASSET_rw_rk_platinum__','__ASSET_rw_rk_diamond__','__ASSET_rw_rk_legend__'],RK_URL=RK_IMG.map(kcBlobUrl);
const RK_URL_EN=['__ASSET_rw_rk_en_bronze__','__ASSET_rw_rk_en_silver__','__ASSET_rw_rk_en_gold__','__ASSET_rw_rk_en_platinum__','__ASSET_rw_rk_en_diamond__','__ASSET_rw_rk_en_legend__'].map(kcBlobUrl);
// inside of the name plate (left, right, top, bottom in % of the picture) and the English name split into its lines
const RK_PLATE=[[12.5,87.15,61.88,83.17],[12.64,87.73,61.07,82.7],[12.73,86.52,61.32,82.44],[12.64,86.99,61.07,82.7],[12.64,87.36,62.31,83.17],[14.63,84.45,60.11,77.78]];
const RK_EN_LINES=[['Learner'],['Seeker of','Knowledge'],['Intellectual'],['Researcher'],['Scientist'],['Guardian of','Knowledge']];
// width of a line in Cairo black at 1px (measured once): the English name is sized to fill the plate without overflowing
// (kept only once the game font has loaded; until then a wide estimate is used). rkFit then checks every name actually shown.
const RK_TW={};function rkTextW(x){if(RK_TW[x])return RK_TW[x];let w=x.length*.62,ok=false;try{ok=!document.fonts||document.fonts.check('900 20px Cairo');const g=(rkTextW.c||(rkTextW.c=document.createElement('canvas').getContext('2d')));g.font='900 100px Cairo,sans-serif';w=Math.max(ok?0:w,g.measureText(x).width/100*1.08);}catch(e){}if(ok)RK_TW[x]=w;return w;}
// shrink any English name that still runs past its plate (other fonts on some phones), wherever a badge is put on screen
function rkFit(root,again){(root||document).querySelectorAll(again?'.rkbn':'.rkbn:not([data-fit])').forEach(b=>{const w=b.clientWidth;if(!w)return;b.dataset.fit='1';let fs=parseFloat(b.style.fontSize)||0;
 for(let i=0;i<6&&fs>2;i++){const over=Math.max(...[...b.children].map(c=>c.scrollWidth));if(over<=w*.96)break;fs*=Math.max(.6,w*.94/over);b.style.fontSize=fs.toFixed(1)+'px';}});}
if(window.MutationObserver){let q=0;new MutationObserver(m=>{if(q)return;q=requestAnimationFrame(()=>{q=0;if(LANG==='en')rkFit();});}).observe(document.documentElement,{childList:true,subtree:true});}
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{for(const k in RK_TW)delete RK_TW[k];rkFit(null,true);});
const RK_AR=[0.7129,0.7048,0.6794,0.6845,0.6759,0.5974];   // width / height of each badge picture
const RK_LABEL={ar:['متعلّم', 'طالب العلم', 'مثقّف', 'الباحث', 'العالِم', 'حارس المعرفة'],en:['Learner', 'Seeker of Knowledge', 'Intellectual', 'Researcher', 'Scientist', 'Guardian of Knowledge']};
const rkLabel=t=>(RK_LABEL[LANG]||RK_LABEL.ar)[t];
function emblemSVG(tier,div,size){tier=Math.max(0,Math.min(5,tier|0));const s=size||48,h=Math.round(s*134/128),pip=div>0&&s>=30,ih=Math.round(pip?h*.86:h),iw=Math.min(s,Math.round(ih*RK_AR[tier])),nm=rkLabel(tier),en=LANG==='en';
 let lab='';if(en){const P=RK_PLATE[tier],L=RK_EN_LINES[tier],bw=iw*(P[1]-P[0])/100*.84,bh=ih*(P[3]-P[2])/100,wm=Math.max(...L.map(rkTextW)),
   fs=Math.min(bh*(L.length>1?.37:.5),bw/wm);
  if(fs>=2.5)lab='<b class="rkbn" lang="en" dir="ltr" style="left:'+P[0]+'%;width:'+(P[1]-P[0]).toFixed(2)+'%;top:'+P[2]+'%;height:'+(P[3]-P[2]).toFixed(2)+'%;font-size:'+fs.toFixed(1)+'px">'+L.map(x=>'<span>'+esc(x)+'</span>').join('')+'</b>';}
 let pips='';if(pip){for(let i=0;i<3;i++)pips+='<i class="'+(i<4-div?'on':'')+'"></i>';pips='<span class="rkpips">'+pips+'</span>';}
 return'<span class="emblem rkb rkb'+tier+'" style="--s:'+s+'px;--h:'+h+'px;--ih:'+ih+'px;--iw:'+iw+'px" role="img" aria-label="'+esc(nm)+'" title="'+esc(nm)+'">'+
  '<span class="rkbi"><img src="'+(en?RK_URL_EN:RK_URL)[tier]+'" alt="" draggable="false">'+lab+'</span>'+pips+'</span>';}
const TIERS_AR=['متعلّم', 'طالب العلم', 'مثقّف', 'الباحث', 'العالِم', 'حارس المعرفة'];
const rkName=rt=>PRG.rankName(rt,LANG);
// ---------- state ----------
Object.assign(I18N.ar,{rk_ends:'ينتهي الموسم بعد {0} يوم',rk_ends1:'ينتهي الموسم اليوم',rk_hist:'المواسم السابقة',rk_hist_none:'لا توجد مواسم سابقة بعد',sr_title:'لقب الموسم: {0}',rk_newseason:'بدأ الموسم {0}! تم تقليص تصنيفك إلى {1}'});Object.assign(I18N.en,{rk_ends:'Season ends in {0} days',rk_ends1:'Season ends today',rk_hist:'Past seasons',rk_hist_none:'No past seasons yet',sr_title:'Season title: {0}',rk_newseason:'Season {0} started! Your rating was soft-reset to {1}'});
const RKS={q:false,iv:null,t0:0,busy:false};
const rkMe=()=>PGS.me||{};
function rkCard(){const m=rkMe(),r=m.rating==null?1000:m.rating,rt=PRG.tierOf(r),cal=(m.rankedMatches||0)>=PRG.CAL;
 return'<div class="rkcard">'+emblemSVG(rt.tier,cal?rt.div:0,64)+'<div class="rkmid"><b>'+(cal?esc(rkName(rt)):t('rk_uncal',m.rankedMatches||0,PRG.CAL))+'</b><span>'+t('rk_rating')+' <em>'+r+'</em></span><small>'+t('rk_season',PRG.seasonOf())+' · '+t('rk_wl',m.rankedWins||0,m.rankedMatches||0)+'</small><small>'+rkEnds()+'</small></div></div>';}
function rkEnds(){const dl=Math.ceil((PRG.seasonEnds(PRG.seasonOf())-Date.now())/864e5);return dl<=1?t('rk_ends1'):t('rk_ends',dl);}
async function rkHist(){let h=[];try{h=await(await pgBackend()).seasons();}catch(e){}
 return'<details class="rkhist"><summary>'+t('rk_hist')+'</summary>'+(h.length?h.map(x=>{const rt=PRG.tierOf(x.final==null?1000:x.final);return'<div class="mrow">'+emblemSVG(rt.tier,rt.div,30)+'<div class="mi"><b>'+t('rk_season',x.season)+'</b><small>'+t('sr_title',esc(PRG.rankName(rt,LANG)))+'</small></div><div class="mx"><b>'+x.final+'</b><small>'+t('rk_rating')+'</small></div></div>';}).join(''):'<p class="tdemo">'+t('rk_hist_none')+'</p>')+'</details>';}
async function rkPaint(){const HST=await rkHist();await pgRefresh();const P=$('#rkPane');if(!P||!$('#setup').classList.contains('rk'))return;   // the player may have left the ranked setup meanwhile
 const bad=TR.off||!Profile.exists();
 if(RKS.q){P.innerHTML=rkCard()+'<div class="rkq"><div class="spin"></div><div><b>'+t('rk_search')+'</b><small id="rkInfo"></small></div><b id="rkTime" class="rkt">0:00</b></div><button class="gbtn ghost" id="rkCancel" type="button">'+t('rk_cancel')+'</button>';return;}
 P.innerHTML=rkCard()+(KC_ONLINE&&TR.off?netErrBox():'<p class="tdemo">'+(bad?t('rk_need_net'):t('rk_rules'))+'</p>')+(NB.kind==='local'&&!bad?'<p class="tdemo">'+t('rk_demo')+'</p>':'')+'<button class="gbtn" id="rkFind" type="button"'+(bad?' disabled':'')+'>'+t('rk_find')+'</button>'+HST;
 try{const cur=PRG.seasonOf(),last=+localStorage.getItem('kc-seen-season')||0;if(last&&last<cur&&!bad)toast(t('rk_newseason',cur,(rkMe().rating==null?1000:rkMe().rating)),3500);localStorage.setItem('kc-seen-season',cur);}catch(e){}}
async function rkStart(){if(RKS.q||RKS.busy)return;RKS.busy=true;try{await trInit();if(TR.off){const e=BErr('error');e.detail=TR.err;throw e;}await NB.rankedJoin();RKS.q=true;RKS.t0=Date.now();rkPaint();rkTick();RKS.iv=setInterval(rkTick,2000);RKS.clk=setInterval(()=>{const e=$('#rkTime');if(e){const s=Math.floor((Date.now()-RKS.t0)/1000);e.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}},500);}catch(e){trErr(e);}RKS.busy=false;}
function rkStop(){clearInterval(RKS.iv);clearInterval(RKS.clk);RKS.iv=RKS.clk=null;RKS.q=false;}
async function rkCancel(){const was=RKS.q;rkStop();if(was)try{await NB.rankedLeave();}catch(e){}if(!$('#setup').hidden&&$('#setup').classList.contains('rk'))rkPaint();}
async function rkTick(){if(!RKS.q)return;if($('#setup').hidden||!$('#setup').classList.contains('rk')){rkCancel();return;}
 let r;try{r=await NB.rankedPoll();}catch(e){return;}if(!RKS.q||!r)return;
 if(r.status==='matched'&&r.room){rkStop();toast(t('rk_found'),1200);setTimeout(()=>{r.room.settings=Object.assign({cats:Object.keys(CATS)},r.room.settings);startOnline(r.room);},700);return;}
 if(r.status==='idle'){rkStop();rkPaint();return;}
 const i=$('#rkInfo');if(i)i.textContent=t('rk_range',r.window||100)+' · '+t('rk_wait',r.waiting||1);}
document.addEventListener('click',e=>{if(e.target.closest('#rkFind'))rkStart();else if(e.target.closest('#rkCancel'))rkCancel();});
// ---------- result confirmation + rating display (after the XP box) ----------
async function rkEnd(rk,me){const ctx=ONLINE;if(!ctx||!ctx.ranked)return;const box=document.createElement('div');box.className='pgbox rkbox';$('#endBody').appendChild(box);box.innerHTML='<div class="rkq"><div class="spin"></div><b>'+t('rk_confirm')+'</b></div>';
 const order=rk.map(r=>ctx.uids[seatOf(r.p.id)]);ctx.reported=true;let r;
 try{r=await NB.rankedSubmit(ctx.code,order);for(let i=0;i<40&&r&&r.status==='pending';i++){await new Promise(z=>setTimeout(z,2500));r=await NB.rankedResult(ctx.code);}}catch(e){r=null;}
 if(!r||r.status==='pending'){box.innerHTML='<p class="tdemo">'+t('rk_late')+'</p>';return;}
 if(r.status==='void'){box.innerHTML='<p class="tdemo">'+t('rk_void')+'</p>';return;}
 const a=PRG.tierOf(r.old),b=PRG.tierOf(r.rating),cal=(r.matches||0)>=PRG.CAL,up=cal&&(b.tier>a.tier||(b.tier===a.tier&&b.div<a.div&&b.div>0)),down=cal&&(b.tier<a.tier||(b.tier===a.tier&&b.div>a.div));
 box.innerHTML='<div class="pgrow">'+emblemSVG(b.tier,cal?b.div:0,52)+'<div class="pgmid"><b>'+(cal?esc(rkName(b)):t('rk_uncal',r.matches||0,PRG.CAL))+'</b><small>'+t('rk_new')+': <b>'+r.rating+'</b></small></div><div class="pgxp '+(r.delta<0?'neg':'')+'">'+(r.delta>0?'+':'')+r.delta+'</div></div>'+(up?'<div class="pgup"><b>🎉 '+t('rk_up',esc(rkName(b)))+'</b></div>':down?'<div class="pgup"><b>'+t('rk_down',esc(rkName(b)))+'</b></div>':'');
 PGS.me=Object.assign(PGS.me||{},{rating:r.rating,rankedMatches:r.matches});}
window.rkEnd=rkEnd;
