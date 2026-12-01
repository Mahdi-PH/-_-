// ---- Ranked mode: rank emblems, matchmaking queue UI, result confirmation + rating display ----
Object.assign(I18N.ar,{mode_rk:'مصنف',rk_find:'ابحث عن مباراة',rk_cancel:'إلغاء البحث',rk_search:'جارٍ البحث عن خصوم…',rk_range:'نطاق التصنيف ±{0}',rk_wait:'في الانتظار: {0}',rk_season:'الموسم {0}',rk_uncal:'غير مصنَّف {0}/{1}',rk_need_net:'المصنف يحتاج حسابًا واتصالًا بالإنترنت',rk_rating:'التصنيف',rk_rules:'إعدادات ثابتة: حتى 4 لاعبين · 14 جولة · متوسط · 30ث سؤال · 20ث دور',rk_leave_q:'مغادرة المباراة المصنفة تُحسب خسارة (آخر مركز). هل تريد المغادرة؟',rk_confirm:'جارٍ تأكيد النتيجة…',rk_void:'أُلغيت النتيجة لعدم اتفاق اللاعبين، ولم يتغير تصنيفك.',rk_late:'تعذّر تأكيد النتيجة الآن. سيُحسب التصنيف عند اكتمال التقارير.',rk_up:'ترقية إلى {0}!',rk_down:'هبوط إلى {0}',rk_new:'تصنيفك الجديد',rk_wl:'{0} فوز من {1}',rk_found:'تم العثور على مباراة!',rk_demo:'وضع تجريبي محلي: افتح نافذتين على الجهاز نفسه للتجربة.'});
Object.assign(I18N.en,{mode_rk:'Ranked',rk_find:'Find match',rk_cancel:'Cancel search',rk_search:'Searching for opponents…',rk_range:'Rating range ±{0}',rk_wait:'In queue: {0}',rk_season:'Season {0}',rk_uncal:'Unranked {0}/{1}',rk_need_net:'Ranked needs an account and an internet connection',rk_rating:'Rating',rk_rules:'Fixed settings: up to 4 players · 14 rounds · medium · 30s question · 20s turn',rk_leave_q:'Leaving a ranked match counts as a loss (last place). Leave anyway?',rk_confirm:'Confirming result…',rk_void:'Result voided (players disagreed). Your rating is unchanged.',rk_late:'Could not confirm the result yet. Rating will update once reports arrive.',rk_up:'Promoted to {0}!',rk_down:'Dropped to {0}',rk_new:'Your new rating',rk_wl:'{0} wins of {1}',rk_found:'Match found!',rk_demo:'Local demo mode: open two windows on this device to try it.'});
// ---------- six original rank emblems (inline SVG; one shield family, ornament grows with rank) ----------
let _eb=0;
const EBM=[['#f0b27a','#8a4a1c','#5b2f10'],['#fafbff','#96a1b5','#59647a'],['#fff0a0','#d4a017','#8a5a00'],['#effcff','#6ec3de','#2f6f8f'],['#d6f4ff','#4f93e8','#2446a8'],['#fff3b0','#e0b030','#b3261e']];
function emblemSVG(tier,div,size){tier=Math.max(0,Math.min(5,tier|0));const s=size||48,id='eb'+(++_eb),m=EBM[tier],S='M50 16 L88 28 V64 C88 88 69 104 50 114 C31 104 12 88 12 64 V28 Z';
 const g=(n,a,b,v)=>'<linearGradient id="'+id+n+'" x1="0" y1="0" x2="'+(v?0:1)+'" y2="'+(v?1:1)+'"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
 let defs=g('m',m[0],m[1],1)+g('d',m[1],m[2],1)+'<linearGradient id="'+id+'n" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#17407f"/><stop offset="1" stop-color="#071a3d"/></linearGradient>';
 const M='url(#'+id+'m)',D='url(#'+id+'d)',N='url(#'+id+'n)';let back='',front='';
 const wing=(k)=>'<g transform="'+(k?'translate(100 0) scale(-1 1)':'')+'"><path d="M13 36 C-4 28 -12 52 -4 76 C2 62 8 56 14 58Z" fill="'+M+'" stroke="'+m[2]+'" stroke-width="1.5"/><path d="M12 46 C2 44 -2 56 2 68 C5 60 9 56 12 56Z" fill="'+D+'"/>'+(tier>=3?'<path d="M14 30 C0 18 -14 34 -12 58 C-8 46 -2 40 8 40Z" fill="'+M+'" stroke="'+m[2]+'" stroke-width="1.5"/>':'')+'</g>';
 const crown='<path d="M33 26 L35 7 L43 15 L50 3 L57 15 L65 7 L67 26 Z" fill="'+M+'" stroke="'+m[2]+'" stroke-width="2" stroke-linejoin="round"/><rect x="33" y="22" width="34" height="5" rx="1.5" fill="'+D+'"/>'+(tier>=3?'<circle cx="50" cy="15" r="3.6" fill="'+(tier>=4?'#7fe3ff':'#4aa8ff')+'" stroke="#fff" stroke-width=".8"/>':'<circle cx="50" cy="15" r="2" fill="#fff6c8"/>');
 const spikes=[[26,30,30,6,36,26],[44,22,50,0,56,22],[64,26,70,6,74,30]].map(p=>'<path d="M'+p[0]+' '+p[1]+' L'+p[2]+' '+p[3]+' L'+p[4]+' '+p[5]+'Z" fill="'+M+'" stroke="'+m[2]+'" stroke-width="1.5" stroke-linejoin="round"/>').join('');
 const castle='<path d="M32 84 V58 h7 v5 h5 v-5 h12 v5 h5 v-5 h7 v26 Z" fill="'+M+'" stroke="'+m[2]+'" stroke-width="1.6" stroke-linejoin="round"/><path d="M46 84 v-9 a4 4 0 0 1 8 0 v9Z" fill="'+m[2]+'"/>';
 const crystal='<g class="eb-anim eb-glow"><polygon points="50,44 68,62 50,96 32,62" fill="url(#'+id+'m)" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/><polygon points="50,44 59,62 50,96 41,62" fill="#ffffff" opacity=".35"/><path d="M32 62 H68 M41 62 L50 44 L59 62" stroke="#fff" stroke-width="1.2" fill="none" opacity=".8"/></g>';
 const book='<path d="M34 90 Q42 86 50 90 Q58 86 66 90 V97 Q58 93 50 97 Q42 93 34 97Z" fill="#fff6dc" stroke="'+m[2]+'" stroke-width="1.2"/>';
 let laurel='';if(tier===5){for(let i=0;i<8;i++){const a=i/7,y=100-a*64,x=14-Math.sin(a*1.6)*10-(a>.85?0:0),r=-20-a*60;laurel+='<ellipse cx="'+(x)+'" cy="'+y+'" rx="3.2" ry="8" transform="rotate('+(r)+' '+x+' '+y+')" fill="'+M+'" stroke="'+m[2]+'" stroke-width=".8"/><ellipse cx="'+(100-x)+'" cy="'+y+'" rx="3.2" ry="8" transform="rotate('+(-r)+' '+(100-x)+' '+y+')" fill="'+M+'" stroke="'+m[2]+'" stroke-width=".8"/>';}}
 if(tier===5)back+='<circle cx="50" cy="66" r="52" fill="#ffd24a" opacity=".16" class="eb-anim eb-glow"/>'+laurel;
 if(tier===4)back+='<circle cx="50" cy="66" r="48" fill="#6fd6ff" opacity=".18" class="eb-anim eb-glow"/>';
 if(tier>=1&&tier<=3)back+=wing(0)+wing(1);
 if(tier===4)back+='<path d="M10 40 L-6 56 L8 62Z M90 40 L106 56 L92 62Z M8 70 L-4 86 L12 82Z M92 70 L104 86 L88 82Z" fill="'+M+'" stroke="'+m[2]+'" stroke-width="1.4" stroke-linejoin="round"/>';
 if(tier===2||tier===3||tier===5)front+=crown;if(tier===4)front+=spikes;
 const body='<path d="'+S+'" fill="'+M+'" stroke="'+m[2]+'" stroke-width="2.5" stroke-linejoin="round"/><path d="'+S+'" transform="translate(50 66) scale(.8) translate(-50 -66)" fill="'+N+'"/>'+(tier>=3?'<circle cx="19" cy="40" r="3" fill="#7fe3ff" stroke="#fff" stroke-width=".7"/><circle cx="81" cy="40" r="3" fill="#7fe3ff" stroke="#fff" stroke-width=".7"/>':'')+(tier===4?crystal:castle)+(tier===5?book:'');
 let sp='';if(tier===5)sp=[[16,22],[84,26],[8,70],[92,74],[50,6]].map((p,i)=>'<circle class="eb-anim eb-spark" style="animation-delay:'+(i*.45)+'s" cx="'+p[0]+'" cy="'+p[1]+'" r="1.8" fill="#fff6b0"/>').join('');
 let pips='';if(div>0&&s>=30){for(let i=0;i<3;i++)pips+='<path d="M'+(38+i*12)+' 122 l4 4 l-4 4 l-4 -4Z" fill="'+(i<4-div?m[0]:'rgba(255,255,255,.25)')+'" stroke="'+m[2]+'" stroke-width=".8"/>';}
 return'<svg class="emblem" viewBox="-14 0 128 134" width="'+s+'" height="'+Math.round(s*134/128)+'" role="img" aria-label="'+TIERS_AR[tier]+'"><defs>'+defs+'</defs>'+back+body+front+sp+pips+'</svg>';}
const TIERS_AR=['برونز','فضة','ذهب','بلاتين','ماسي','أسطوري'];
const rkName=rt=>PRG.rankName(rt,LANG);
// ---------- state ----------
const RKS={q:false,iv:null,t0:0,busy:false};
const rkMe=()=>PGS.me||{};
function rkCard(){const m=rkMe(),r=m.rating==null?1000:m.rating,rt=PRG.tierOf(r),cal=(m.rankedMatches||0)>=PRG.CAL;
 return'<div class="rkcard">'+emblemSVG(rt.tier,cal?rt.div:0,64)+'<div class="rkmid"><b>'+(cal?esc(rkName(rt)):t('rk_uncal',m.rankedMatches||0,PRG.CAL))+'</b><span>'+t('rk_rating')+' <em>'+r+'</em></span><small>'+t('rk_season',PRG.seasonOf())+' · '+t('rk_wl',m.rankedWins||0,m.rankedMatches||0)+'</small></div></div>';}
async function rkPaint(){const P=$('#frPane');await pgRefresh();const bad=TR.off||!Profile.exists();
 if(RKS.q){P.innerHTML=rkCard()+'<div class="rkq"><div class="spin"></div><div><b>'+t('rk_search')+'</b><small id="rkInfo"></small></div><b id="rkTime" class="rkt">0:00</b></div><button class="gbtn ghost" id="rkCancel" type="button">'+t('rk_cancel')+'</button>';return;}
 P.innerHTML=rkCard()+'<p class="tdemo">'+(bad?t('rk_need_net'):t('rk_rules'))+'</p>'+(NB.kind==='local'&&!bad?'<p class="tdemo">'+t('rk_demo')+'</p>':'')+'<button class="gbtn" id="rkFind" type="button"'+(bad?' disabled':'')+'>'+t('rk_find')+'</button>';}
async function rkStart(){if(RKS.q||RKS.busy)return;RKS.busy=true;try{await NB.rankedJoin();RKS.q=true;RKS.t0=Date.now();rkPaint();rkTick();RKS.iv=setInterval(rkTick,2000);RKS.clk=setInterval(()=>{const e=$('#rkTime');if(e){const s=Math.floor((Date.now()-RKS.t0)/1000);e.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}},500);}catch(e){trErr(e);}RKS.busy=false;}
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
