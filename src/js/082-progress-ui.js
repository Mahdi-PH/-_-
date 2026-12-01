// ---- Progress UI: level badge + XP bar (menu chip, end-of-match), reward/level-up moment ----
Object.assign(I18N.ar,{lv:'المستوى',lv_max:'أقصى مستوى',xp_gain:'+{0} خبرة',xp_l_complete:'إكمال المباراة',xp_l_correct:'إجابات صحيحة',xp_l_tiles:'أراضٍ',xp_l_place:'المركز',xp_l_firstWin:'أول فوز اليوم',xp_l_streak:'أيام متتالية',xp_mult:'مضاعف الطور ×{0}',xp_cap:'بلغت سقف الخبرة اليومي',xp_zero:'لا خبرة إضافية الآن',lv_up:'ارتقيت إلى المستوى {0}!',lv_reward:'مكافأة جديدة',xp_into:'{0} / {1}',tt_ai:'ضد الذكاء الاصطناعي',tt_friends:'مع الأصدقاء',tt_ranked:'مصنف'});
Object.assign(I18N.en,{lv:'Level',lv_max:'Max level',xp_gain:'+{0} XP',xp_l_complete:'Match completed',xp_l_correct:'Correct answers',xp_l_tiles:'Tiles owned',xp_l_place:'Placement',xp_l_firstWin:'First win today',xp_l_streak:'Day streak',xp_mult:'Mode bonus ×{0}',xp_cap:'Daily XP cap reached',xp_zero:'No extra XP right now',lv_up:'Level {0} reached!',lv_reward:'New reward',xp_into:'{0} / {1}',tt_ai:'Vs AI',tt_friends:'With friends',tt_ranked:'Ranked'});
const PGS={me:null,loaded:false};
async function pgBackend(){if(!TR.ready)await trInit();if(TR.off){if(!pgBackend.l){await LocalBackend.init(Profile.data);pgBackend.l=true;}return LocalBackend;}return NB;}
async function pgRefresh(){if(!Profile.exists())return;try{const b=await pgBackend();PGS.me=await b.me();PGS.loaded=true;}catch(e){}pgPaint();}
const LVCOL=[['#8a6a3b','#4a3516'],['#aeb6c4','#566176'],['#e3b53c','#7a5a10'],['#7fd1e8','#1d6a85'],['#8ee0ff','#2c4fa8'],['#ffd24a','#a8201a']];
const lvBand=l=>l>=85?5:l>=65?4:l>=45?3:l>=25?2:l>=10?1:0;
function lvBadge(l,s){const c=LVCOL[lvBand(l)],s2=s||26;return'<svg class="lvbadge" viewBox="0 0 40 44" width="'+s2+'" height="'+Math.round(s2*1.1)+'" aria-hidden="true"><path d="M20 2l16 7v14c0 9-7 16-16 19C11 39 4 32 4 23V9z" fill="'+c[1]+'" stroke="'+c[0]+'" stroke-width="3" stroke-linejoin="round"/><text x="20" y="27" text-anchor="middle" font-size="'+(l>99?14:l>9?17:20)+'" font-weight="900" fill="#fff" font-family="inherit">'+l+'</text></svg>';}
const pgTitle=l=>{const x=PRG.titleOf(l);return LANG==='en'?x.en:x.ar;};
function pgPaint(){const col=document.querySelector('#mProfile .pcol');if(!col||!PGS.me)return;const L=PRG.level(PGS.me.xp);let r=col.querySelector('.lvrow');if(!r){r=document.createElement('span');r.className='lvrow';col.appendChild(r);}
 const m=PGS.me,cal=(m.rankedMatches||0)>=PRG.CAL,rt=PRG.tierOf(m.rating==null?1000:m.rating);r.innerHTML=(cal&&window.emblemSVG?emblemSVG(rt.tier,0,20):'')+lvBadge(L.level,18)+'<span class="xpb"><i style="width:'+L.pct+'%"></i></span>';r.title=t('lv')+' '+L.level+' · '+pgTitle(L.level)+(L.max?'':'  '+L.into+'/'+L.need);}
async function pgEnd(rk,me,won,ms){const box=document.createElement('div');box.className='pgbox';box.hidden=true;$('#endBody').appendChild(box);
 const idx=rk.findIndex(r=>r.p===me),mode=ONLINE?(ONLINE.ranked?'ranked':'friends'):'ai';
 const args={mode,correct:me.correct,tiles:terrCount(me),place:idx+1,players:G.players.length,won};
 let r;try{const b=await pgBackend();r=await b.awardMatch(args);}catch(e){console.warn('award failed',e);return null;}
 if(!r||r.error)return null;
 const A=PRG.level(r.before),B=PRG.level(r.xp),parts=PRG.matchXp(Object.assign({},args,{first:r.first,firstWin:r.fw,streak:r.streak})).parts;
 const chips=parts.filter(p=>p[1]>0).map(p=>'<span>'+t('xp_l_'+p[0])+' <b>+'+p[1]+'</b></span>').join('')+(parts.length&&PRG.XPC.mult[mode]!==1?'<span>'+t('xp_mult',PRG.XPC.mult[mode])+'</span>':'');
 const up=B.level>A.level,rw=up?PRG.rewardsBetween(A.level,B.level):[];
 box.innerHTML='<div class="pgrow">'+lvBadge(B.level,40)+'<div class="pgmid"><b>'+t('lv')+' '+B.level+' · '+esc(pgTitle(B.level))+'</b><div class="xpb big"><i style="width:'+A.pct+'%"></i></div><small>'+(B.max?t('lv_max'):t('xp_into',B.into,B.need))+'</small></div><div class="pgxp">'+(r.gain?t('xp_gain',r.gain):'0')+'</div></div><div class="pgparts">'+chips+(r.capped?'<em>'+t('xp_cap')+'</em>':'')+(!r.gain&&!r.capped?'<em>'+t('xp_zero')+'</em>':'')+'</div><div class="pgup" hidden></div>';
 box.hidden=false;const bar=box.querySelector('.xpb i'),fast=reduced()||!ST.anim;
 const setUp=()=>{const u=box.querySelector('.pgup');u.hidden=false;u.innerHTML='<b>🎉 '+t('lv_up',B.level)+'</b>'+rw.map(x=>'<span>🎁 '+t('lv_reward')+': '+(LANG==='en'?x.en:x.ar)+'</span>').join('');box.querySelector('.lvbadge').classList.add('pop');};
 if(fast){bar.style.transition='none';bar.style.width=B.pct+'%';if(up)setUp();}
 else{void bar.offsetWidth;setTimeout(()=>{if(up){bar.style.width='100%';setTimeout(()=>{bar.style.transition='none';bar.style.width='0%';void bar.offsetWidth;bar.style.transition='';bar.style.width=B.pct+'%';setUp();},950);}else bar.style.width=B.pct+'%';},350);}
 PGS.me=Object.assign(PGS.me||{},{xp:r.xp});pgPaint();return r;}
window.pgEnd=pgEnd;
