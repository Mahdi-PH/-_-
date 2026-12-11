// ---- Missions, achievements and stats (stage 6) ----
// Daily missions (3, renew at midnight Baghdad) and weekly missions (3, renew Saturday midnight Baghdad); all three weekly ones → +2 ARKAN.
// Mission and achievement XP goes to the level only (not the daily cap, not the weekly ranking). Progress is counted by the server from
// match reports that carry a match ticket (kc_match_begin); the local store below mirrors the same rules for the offline demo and tests.
// Achievements have bronze / silver / gold; up to 3 earned badges show on the profile card. Stats: correct answers per category, wins per mode.
Object.assign(I18N.ar,{m6_title:'المهام',m6_day:'اليومية',m6_week:'الأسبوعية',m6_in:'تتجدد بعد {0}',m6_hm:'{0} س {1} د',m6_dh:'{0} ي {1} س',m6_claim:'استلم',m6_claimed:'استُلمت',
 m6_bonus:'أكمل المهام الأسبوعية الثلاث:',m6_bonus_got:'استلمت مكافأة الأسبوع ✓',m6_xp:'+{0} خبرة',m6_ark:'+{0} أركان',m6_load:'جارٍ التحميل…',
 m6_d_play:'العب 3 مباريات',m6_d_win:'اربح مباراتين',m6_d_correct:'أجب 20 إجابة صحيحة',m6_d_lands:'استولِ على 10 أراضٍ',m6_d_duel:'اربح مبارزة على أرض خصم',
 m6_d_friends:'العب مباراة مع الأصدقاء',m6_d_ranked:'العب مباراة مصنّفة',m6_d_cat:'أجب 5 إجابات صحيحة في «{0}»',
 m6_w_win:'اربح 10 مباريات',m6_w_correct:'أجب 120 إجابة صحيحة',m6_w_lands:'استولِ على 60 أرضًا',m6_w_castle:'استولِ على القلعة الخضراء مرتين',
 m6_w_friends:'العب 5 مباريات مع الأصدقاء',m6_w_rwin:'اربح 3 مباريات مصنّفة',m6_w_duel:'اربح 5 مبارزات',m6_w_days:'العب في 5 أيام مختلفة',
 m6_pt_rw:'الجوائز',m6_pt_ach:'الإنجازات',m6_pt_st:'الإحصائيات',m6_pin:'اضغط شارة لعرضها بملفك (حتى 3).',m6_pin_max:'تظهر 3 شارات فقط',
 m6_t1:'برونزي',m6_t2:'فضي',m6_t3:'ذهبي',m6_rk1:'طالب العلم',m6_rk2:'مثقّف',m6_rk3:'العالِم',m6_goal:'الهدف: {0}',
 m6_a_victor:'المنتصر',m6_a_castle:'سيد القلعة',m6_a_conqueror:'الفاتح',m6_a_scholar:'العلّامة',m6_a_duelist:'المبارز',m6_a_companion:'رفيق الدرب',m6_a_persistent:'المثابر',m6_a_ranked:'المصنّف',
 m6_s_ai:'ضد الذكاء الاصطناعي',m6_s_fr:'مع الأصدقاء',m6_s_rk:'مصنّف',m6_of:'{0} فوز من {1}',m6_best:'الأقوى: {0}',m6_weak:'الأضعف: {0}',
 m6_s_empty:'تبدأ إحصائياتك من مبارياتك القادمة.',nt_mis:'مهمة مكتملة: {0}',nt_misb:'مكافأة المهام الأسبوعية جاهزة',nt_ach:'إنجاز جديد: {0}',nt_k_mis:'المهام والإنجازات'});
Object.assign(I18N.en,{m6_title:'Missions',m6_day:'Daily',m6_week:'Weekly',m6_in:'resets in {0}',m6_hm:'{0}h {1}m',m6_dh:'{0}d {1}h',m6_claim:'Claim',m6_claimed:'Claimed',
 m6_bonus:'Finish all 3 weekly missions:',m6_bonus_got:'Weekly bonus claimed ✓',m6_xp:'+{0} XP',m6_ark:'+{0} ARKAN',m6_load:'Loading…',
 m6_d_play:'Play 3 matches',m6_d_win:'Win 2 matches',m6_d_correct:'Get 20 correct answers',m6_d_lands:'Capture 10 lands',m6_d_duel:'Win a duel for an enemy land',
 m6_d_friends:'Play a match with friends',m6_d_ranked:'Play a ranked match',m6_d_cat:'Get 5 correct answers in {0}',
 m6_w_win:'Win 10 matches',m6_w_correct:'Get 120 correct answers',m6_w_lands:'Capture 60 lands',m6_w_castle:'Take the Green Castle twice',
 m6_w_friends:'Play 5 matches with friends',m6_w_rwin:'Win 3 ranked matches',m6_w_duel:'Win 5 duels',m6_w_days:'Play on 5 different days',
 m6_pt_rw:'Rewards',m6_pt_ach:'Achievements',m6_pt_st:'Stats',m6_pin:'Tap a badge to show it on your profile (up to 3).',m6_pin_max:'Only 3 badges can show',
 m6_t1:'Bronze',m6_t2:'Silver',m6_t3:'Gold',m6_rk1:'Seeker of Knowledge',m6_rk2:'Intellectual',m6_rk3:'Scientist',m6_goal:'Goal: {0}',
 m6_a_victor:'Victor',m6_a_castle:'Castle lord',m6_a_conqueror:'Conqueror',m6_a_scholar:'Scholar',m6_a_duelist:'Duelist',m6_a_companion:'Companion',m6_a_persistent:'Persistent',m6_a_ranked:'Ranked',
 m6_s_ai:'Vs AI',m6_s_fr:'With friends',m6_s_rk:'Ranked',m6_of:'{0} wins of {1}',m6_best:'Best: {0}',m6_weak:'Weakest: {0}',
 m6_s_empty:'Your stats start with your next matches.',nt_mis:'Mission complete: {0}',nt_misb:'Weekly missions bonus is ready',nt_ach:'New achievement: {0}',nt_k_mis:'Missions & achievements'});
// ---------- the same lists as kc_mission_defs / kc_ach_defs on the server ----------
const M6D=[['d_play','d','play',3,50,0],['d_win','d','win',2,80,0],['d_correct','d','correct',20,60,0],['d_lands','d','lands',10,60,0],['d_duel','d','duel',1,50,0],
 ['d_friends','d','friends',1,60,1],['d_ranked','d','ranked',1,60,1],['d_cat','d','cat',5,50,0],['w_win','w','win',10,250,0],['w_correct','w','correct',120,200,0],
 ['w_lands','w','lands',60,200,0],['w_castle','w','castle',2,250,0],['w_friends','w','friends',5,200,1],['w_rwin','w','rankwin',3,250,1],['w_duel','w','duel',5,200,0],['w_days','w','days',5,200,0]]
 .map(([code,period,kind,target,xp,social])=>({code,period,kind,target,xp,social:!!social}));
const M6A=[['victor',10,50,200],['castle',1,10,50],['conqueror',100,500,2000],['scholar',100,300,1000],['duelist',10,50,200],['companion',5,25,100],['persistent',3,7,30],['ranked',1,2,3]];
const M6_CATS=['gen','sci','his','geo','rel','spo','art','tec','math','lang'],M6_RW=[[100,0],[250,1],[500,2]];
// ---------- local store (offline demo / tests): same rules as the server, except the 45-second minimum match length ----------
const M6L={
 today:()=>PRG.dayKey(),
 week(){const t=this.today(),dw=new Date(t+'T00:00:00Z').getUTCDay();return new Date(Date.parse(t+'T00:00:00Z')-((dw+1)%7)*864e5).toISOString().slice(0,10);},
 at:k=>new Date(Date.parse(k+'T00:00:00+03:00')).toISOString(),
 ensure(u){const m=u.m6=u.m6||{d:{},w:{},bonus:{}};[['d',this.today()],['w',this.week()]].forEach(([p,k])=>{if(m[p][k])return;const L=[];let soc=false;
   M6D.filter(x=>x.period===p).sort(()=>Math.random()-.5).forEach(x=>{if(L.length>=3||(x.social&&soc))return;soc=soc||x.social;
    L.push({slot:L.length,code:x.code,cat:x.kind==='cat'?M6_CATS[Math.floor(Math.random()*10)]:null,target:x.target,xp:x.xp,progress:0,claimed:false,last:null});});
   m[p]={[k]:L};});return m;},
 list(d,u){const m=this.ensure(u),t=this.today(),w=this.week();
  return{day:m.d[t],week:m.w[w],bonus:{arkan:2,claimed:!!m.bonus[w]},day_reset:this.at(PRG.dayKey(Date.parse(t+'T12:00:00Z')+864e5)),week_reset:this.at(new Date(Date.parse(w+'T00:00:00Z')+7*864e5).toISOString().slice(0,10)),now:new Date().toISOString()};},
 begin(d,uid,mode,room,put){mode=['ai','friends','ranked'].includes(mode)?mode:'ai';d.tk=d.tk||{};
  if(mode!=='ai'){const r=d.rooms[room];if(!r||!r.players.some(p=>p.uid===uid)||(mode==='ranked')!==!!(r.settings&&r.settings.ranked))return null;
   const ex=Object.entries(d.tk).find(([,x])=>x.uid===uid&&x.room===room);if(ex)return ex[1].used?null:ex[0];}
  const id='t'+Math.random().toString(36).slice(2,12);d.tk[id]={uid,mode,room:mode==='ai'?null:room,at:Date.now(),used:false};put(d);return id;},
 report(d,u,a,st){if(!a||!a.ticket||!d.tk)return;const tk=d.tk[a.ticket];if(!tk||tk.uid!==u.uid||tk.used||tk.mode!==a.mode)return;tk.used=true;
  const s=u.st6=u.st6||{cats:{},modes:{},lands:0,duels:0,castles:0,best:0,aiDay:null,aiN:0},t=this.today();
  if(a.mode==='ai'){if(s.aiDay!==t){s.aiDay=t;s.aiN=0;}if(s.aiN>=15)return;s.aiN++;}
  const correct=Math.max(0,Math.min(a.correct|0,80)),caps=Math.max(0,Math.min(a.caps|0,60)),duels=Math.max(0,Math.min(a.duels|0,caps));
  let cats={},sum=0;Object.entries(a.cats||{}).forEach(([k,v])=>{if(!M6_CATS.includes(k)||!Array.isArray(v))return;const n=Math.max(0,Math.min(v[0]|0,40)),c=Math.max(0,Math.min(v[1]|0,n));sum+=c;cats[k]=[n,c];});
  if(sum>correct)cats={};
  Object.entries(cats).forEach(([k,v])=>{const o=s.cats[k]||[0,0];s.cats[k]=[o[0]+v[0],o[1]+v[1]];});
  const mo=s.modes[a.mode]||[0,0];s.modes[a.mode]=[mo[0]+1,mo[1]+(a.won?1:0)];s.lands+=caps;s.duels+=duels;if(a.castle)s.castles++;s.best=Math.max(s.best,st|0);
  const m=this.ensure(u);[...m.d[t],...m.w[this.week()]].forEach(x=>{if(x.claimed)return;const k=M6D.find(y=>y.code===x.code).kind;
   const dl={play:1,win:a.won?1:0,correct,lands:caps,duel:duels,friends:a.mode==='friends'?1:0,ranked:a.mode==='ranked'?1:0,rankwin:a.mode==='ranked'&&a.won?1:0,
    castle:a.castle?1:0,cat:(cats[x.cat]||[0,0])[1],days:x.last!==t?1:0}[k]||0;if(dl>0){x.progress=Math.min(x.target,x.progress+dl);x.last=t;}});},
 claim(d,u,p,slot){const m=this.ensure(u),L=p==='d'?m.d[this.today()]:m.w[this.week()],x=L&&L.find(y=>y.slot===slot);if(!x)return{error:'notfound'};
  if(x.claimed)return{error:'claimed'};if(x.progress<x.target)return{error:'notdone'};x.claimed=true;u.xp=(u.xp||0)+x.xp;return{ok:true,xp:x.xp,total:u.xp};},
 bonus(u){const m=this.ensure(u),w=this.week();if(!m.w[w].every(x=>x.claimed))return{error:'notdone'};if(m.bonus[w])return{error:'claimed'};m.bonus[w]=1;u.arkan=(u.arkan|0)+2;return{ok:true,arkan:2,balance:u.arkan};},
 vals(u){const s=u.st6||{cats:{},modes:{},lands:0,duels:0,castles:0,best:0};const pk=Math.max(u.peak6|0,(u.rankedMatches|0)>=10?(u.rating|0):0);u.peak6=pk;
  return{victor:u.wins|0,castle:s.castles,conqueror:s.lands,scholar:Math.max(0,...Object.values(s.cats).map(v=>v[1])),duelist:s.duels,companion:((s.modes||{}).friends||[0])[0],
   persistent:Math.max(s.best,u.streak|0),ranked:pk>=1900?3:pk>=1300?2:pk>=1000?1:0};},
 ach(u){const v=this.vals(u),c=u.achc||{};return{list:M6A.map(([code,...tiers])=>({code,value:v[code],tiers,claimed:(c[code]||[]).slice().sort()})),badges:u.badges||[]};},
 achClaim(u,code,tier){const a=M6A.find(x=>x[0]===code);if(!a||!(tier>=1&&tier<=3))return{error:'invalid'};if(this.vals(u)[code]<a[tier])return{error:'notdone'};
  u.achc=u.achc||{};const L=u.achc[code]=u.achc[code]||[];if(L.includes(tier))return{error:'claimed'};L.push(tier);const[xp,ak]=M6_RW[tier-1];u.xp=(u.xp||0)+xp;u.arkan=(u.arkan|0)+ak;return{ok:true,xp,arkan:ak};},
 badges(u,codes){const c=u.achc||{},out=[];(codes||[]).forEach(x=>{if(out.length<3&&(c[x]||[]).length&&!out.includes(x))out.push(x);});u.badges=out;return{ok:true,badges:out};}};
// ---------- shared drawing ----------
const M6={m:null,a:null,s:null,tab:'d',ptab:'rw',at:0,busy:false};
const M6I={
 scroll:'<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 5h15a3 3 0 0 1 3 3v17a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V8" fill="#f6d27a" stroke="#7a4d08" stroke-width="1.6"/><path d="M5 8a3 3 0 0 1 6 0v3H5z" fill="#c98a1d" stroke="#7a4d08" stroke-width="1.4"/><path d="M11 13h11M11 17h11M11 21h7" stroke="#7a4d08" stroke-width="1.8" stroke-linecap="round"/><circle cx="23" cy="23" r="5" fill="#2fbf5a" stroke="#fff" stroke-width="1.5"/><path d="M20.8 23.2l1.6 1.6 3-3.2" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 play:'<path d="M8 5v14l11-7z" fill="#ffd45c"/>',win:'<path d="M7 3h10v5a5 5 0 0 1-10 0zM5 4h2v3a2 2 0 0 1-2-2zM19 4h-2v3a2 2 0 0 0 2-2zM10.5 13h3v4h-3zM7.5 18h9v3h-9z" fill="#ffd45c"/>',
 ok:'<circle cx="12" cy="12" r="9" fill="#2fbf5a"/><path d="M7.5 12.5l3 3 6-6.5" stroke="#fff" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
 land:'<path d="M12 2l8.7 5v10L12 22l-8.7-5V7z" fill="#5fd0ff" stroke="#fff" stroke-width="1.2"/><path d="M9 7v10M9 7h7l-2 2.5 2 2.5H9" fill="#e8453c" stroke="#7a1d18" stroke-width="1"/>',
 duel:'<path d="M4 3l8 8M20 3l-8 8M3 18l3 3M21 18l-3 3M6 16l2 2M18 16l-2 2" stroke="#ffd45c" stroke-width="2.4" stroke-linecap="round"/>',
 fr:'<circle cx="8" cy="8" r="3.4" fill="#8fe0ff"/><circle cx="16.5" cy="8.5" r="3" fill="#ffd45c"/><path d="M2.5 19c.5-3.6 3-5.6 5.5-5.6s5 2 5.5 5.6zM11.5 19c.4-3 2.5-4.8 5-4.8s4.6 1.8 5 4.8z" fill="#8fe0ff"/>',
 castle:'<path d="M4 21V9h3v3h2V7h2v3h2V7h2v5h2V9h3v12z" fill="#3fe06a" stroke="#0e5a2a" stroke-width="1.2"/><path d="M10 21v-4a2 2 0 0 1 4 0v4" fill="#0e5a2a"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="3" fill="#8fe0ff"/><rect x="3" y="5" width="18" height="5" rx="2" fill="#3b7dde"/><path d="M8 3v4M16 3v4" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M7 14h2M11 14h2M15 14h2M7 17h2M11 17h2" stroke="#123a86" stroke-width="2" stroke-linecap="round"/>',
 book:'<path d="M3 5.5c3-1.5 6-1.5 9 .5v14c-3-2-6-2-9-.5zM21 5.5c-3-1.5-6-1.5-9 .5v14c3-2 6-2 9-.5z" fill="#ffd45c" stroke="#7a4d08" stroke-width="1.2"/>',
 crown:'<path d="M3 18l-1-10 5.5 4L12 4l4.5 8L22 8l-1 10z" fill="#ffd45c" stroke="#7a4d08" stroke-width="1.2" stroke-linejoin="round"/><rect x="3" y="18" width="18" height="3" rx="1" fill="#ffd45c" stroke="#7a4d08" stroke-width="1"/>',
 chest:'<svg viewBox="0 0 34 34" aria-hidden="true"><path d="M4 14h26v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z" fill="#b8741a" stroke="#5a3506" stroke-width="1.4"/><path d="M4 14a13 9 0 0 1 26 0z" fill="#e0a52c" stroke="#5a3506" stroke-width="1.4"/><rect x="14" y="13" width="6" height="7" rx="1.5" fill="#ffe07a" stroke="#5a3506" stroke-width="1.2"/><path d="M4 18h26" stroke="#5a3506" stroke-width="1.4"/></svg>'};
const M6_KIND_IC={play:'play',win:'win',correct:'ok',lands:'land',duel:'duel',friends:'fr',ranked:'crown',cat:'book',castle:'castle',rankwin:'crown',days:'cal'};
const M6_ACH_IC={victor:'win',castle:'castle',conqueror:'land',scholar:'book',duelist:'duel',companion:'fr',persistent:'cal',ranked:'crown'};
const m6svg=(g,sz)=>'<svg viewBox="0 0 24 24" width="'+(sz||22)+'" height="'+(sz||22)+'" aria-hidden="true">'+M6I[g]+'</svg>';
const M6_TIER=[['#8d97a8','#4e5868','#2c3440'],['#f3b37a','#b8692c','#6e3a12'],['#f4f7fb','#b8c4d4','#5b6878'],['#fff1a8','#f0b432','#8a5a10']];
let m6n=0;
function m6badge(code,tier,cls){const c=M6_TIER[tier||0],id='m6g'+(++m6n);
 return'<svg class="m6b '+(cls||'')+'" viewBox="0 0 40 44" aria-hidden="true"><defs><linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+c[0]+'"/><stop offset="1" stop-color="'+c[1]+'"/></linearGradient></defs>'+
 '<path d="M20 2l16 6v12c0 10-7 18-16 22C11 38 4 30 4 20V8z" fill="url(#'+id+')" stroke="'+c[2]+'" stroke-width="2"/><path d="M20 7l11 4v9c0 7-5 13-11 16-6-3-11-9-11-16v-9z" fill="#123a86" stroke="'+c[2]+'" stroke-width="1"/>'+
 '<g transform="translate(10,10) scale(.84)">'+M6I[M6_ACH_IC[code]]+'</g>'+(tier===3?'<path d="M14 2.5l2.5 2 3.5-3 3.5 3 2.5-2-1 4h-10z" fill="#ffe07a" stroke="#8a5a10" stroke-width=".8"/>':'')+'</svg>';}
const m6ok=()=>Profile.exists()&&!(typeof TR!=='undefined'&&TR.off&&KC_ONLINE);
const m6cat=c=>CATS[c]?(LANG==='en'?CATS[c][2]:CATS[c][0]):c;
function m6text(x){return t('m6_'+x.code,m6cat(x.cat));}
function m6left(iso){const ms=Date.parse(iso)-Date.now();if(!(ms>0))return t('m6_hm',0,0);const h=Math.floor(ms/36e5),m=Math.floor(ms%36e5/6e4);
 return h>=24?t('m6_dh',Math.floor(h/24),h%24):t('m6_hm',h,m);}
// ---------- data ----------
// one load at a time; a forced load asked for meanwhile runs once more right after
async function m6Load(force){if(!m6ok())return;if(M6.loading){if(force)M6.again=true;return;}if(!force&&Date.now()-M6.at<20000)return;M6.loading=true;M6.at=Date.now();
 try{await trInit();if(!m6ok())return;const[m,a]=await Promise.all([NB.missions(),NB.achievements()]);M6.m=m;M6.a=a;}catch(e){console.warn('missions',e);}finally{M6.loading=false;}
 m6Paint();if(M6.again){M6.again=false;m6Load(true);}}
const m6Ready=()=>{const m=M6.m;if(!m)return 0;const L=[...(m.day||[]),...(m.week||[])];return L.filter(x=>!x.claimed&&x.progress>=x.target).length+(m6BonusReady()?1:0);};
const m6BonusReady=()=>{const m=M6.m;return!!m&&!!m.week&&m.week.length===3&&m.week.every(x=>x.claimed)&&!m.bonus.claimed;};
const m6AchReady=()=>((M6.a&&M6.a.list)||[]).map(a=>{const n=[1,2,3].find(k=>a.value>=a.tiers[k-1]&&!a.claimed.includes(k));return n?{a,n}:null;}).filter(Boolean);
function m6Paint(){const b=$('#mMis');if(b){b.hidden=!Profile.exists();b.querySelector('.mdot').hidden=!m6Ready();
 // today's count on the button: daily missions finished / all daily missions
 const c=b.querySelector('.m6cnt'),D=M6.m&&M6.m.day;if(c){c.hidden=!(D&&D.length);if(D&&D.length)c.textContent=D.filter(x=>x.claimed||x.progress>=x.target).length+'/'+D.length;}}
 if(!$('#misModal').hidden)m6Render();if($('#pf6T')&&!$('#profile').hidden)m6Prof();try{ntRefresh();}catch(e){}}
// ---------- the missions window ----------
function m6Dom(){if($('#misModal'))return;const ak=$('#mArk');const b=document.createElement('button');b.id='mMis';b.type='button';b.className='akpill m6pill';b.hidden=true;
 b.innerHTML=M6I.scroll+'<b data-m6t></b><em class="m6cnt" dir="ltr" hidden></em><i class="mdot" hidden></i>';if(ak)ak.insertAdjacentElement('beforebegin',b);else{const s=$('#mSound');if(s)s.after(b);}
 const d=document.createElement('div');d.innerHTML='<div id="misModal" class="modal" hidden><div class="sheet wide tsheet aksheet m6sheet"><div class="shead"><h2 id="misTitle"></h2><button class="ibtn" id="misX" type="button" aria-label="close">✕</button></div><div id="misBody" class="tbody"></div></div></div>';
 $('#qmodal').parentNode.appendChild(d.firstChild);}
function m6Open(tab){if(tab)M6.tab=tab;show('#misModal',1);m6Render();m6Load(true);}
function m6Row(x,p){const def=M6D.find(y=>y.code===x.code)||{},done=x.progress>=x.target,pct=Math.round(100*x.progress/x.target);
 return'<div class="m6row'+(x.claimed?' got':done?' done':'')+'"><span class="m6ic">'+m6svg(x.claimed?'ok':M6_KIND_IC[def.kind]||'play')+'</span><span class="m6tx"><b>'+esc(m6text(x))+'</b><span class="m6bar"><i style="width:'+pct+'%"></i></span><span class="m6n"><bdi dir="ltr">'+x.progress+' / '+x.target+'</bdi></span></span>'+
 '<span class="m6ch xp">'+esc(t('m6_xp',x.xp))+'</span>'+(x.claimed?'<button type="button" class="mbtn navy sm m6go" disabled>'+esc(t('m6_claimed'))+'</button>':'<button type="button" class="mbtn '+(done?'gold':'navy')+' sm m6go" data-m6c="'+p+':'+x.slot+'"'+(done?'':' disabled')+'>'+esc(t('m6_claim'))+'</button>')+'</div>';}
function m6Render(){$('#misTitle').textContent=t('m6_title');const B=$('#misBody'),m=M6.m;
 if(!m){B.innerHTML=typeof netErrBox==='function'&&TR.off?netErrBox():'<div class="rkq"><div class="spin"></div></div>';return;}
 const w=M6.tab==='w',L=(w?m.week:m.day)||[];
 B.innerHTML='<div class="m6tabs" role="tablist"><button type="button" role="tab" data-m6t="d" aria-selected="'+!w+'">'+esc(t('m6_day'))+' <small>'+esc(t('m6_in',m6left(m.day_reset)))+'</small></button>'+
  '<button type="button" role="tab" data-m6t="w" aria-selected="'+w+'">'+esc(t('m6_week'))+' <small>'+esc(t('m6_in',m6left(m.week_reset)))+'</small></button></div>'+
  '<div class="m6list">'+L.map(x=>m6Row(x,w?'w':'d')).join('')+'</div>'+
  (w?'<div class="m6foot"><span class="m6chest">'+M6I.chest+'</span><b>'+esc(m.bonus.claimed?t('m6_bonus_got'):t('m6_bonus'))+'</b>'+(m.bonus.claimed?'':'<span class="m6ch ak">'+akCoin(16)+'+'+m.bonus.arkan+'</span>')+
   (m6BonusReady()?'<button type="button" class="mbtn gold sm m6go" data-m6b="1">'+esc(t('m6_claim'))+'</button>':'<span class="m6dt">'+L.map(x=>'<i class="'+(x.claimed?'on':'')+'"></i>').join('')+'</span>')+'</div>':'');}
async function m6Claim(p,slot,btn){if(M6.busy)return;M6.busy=true;if(btn)btn.disabled=true;
 try{await trInit();const r=p==='b'?await NB.missionBonus():await NB.missionClaim(p,slot);
  if(r&&r.ok){SND.play('claim');toast(r.arkan?t('m6_ark',r.arkan):t('m6_xp',r.xp),1600);m6After();}}
 catch(e){trErr(e);}finally{M6.busy=false;}await m6Load(true);}
// after XP / ARKAN arrive: level bar, wallet, level rewards
function m6After(){Promise.all([pgRefresh(),akRefresh(),rwRefresh()]).then(()=>{if(!$('#profile').hidden){rwTabs();rwCard();rwTrack();}}).catch(()=>{});}
// ---------- profile: Rewards / Achievements / Stats ----------
function m6ProfDom(){const M=document.querySelector('#profile .pfmain');if(!M||$('#pf6T'))return;
 const T=document.createElement('div');T.id='pf6T';T.className='m6ptabs';T.setAttribute('role','tablist');M.prepend(T);
 const A=document.createElement('div');A.id='pfAch';A.hidden=true;const S=document.createElement('div');S.id='pfSt';S.hidden=true;M.appendChild(A);M.appendChild(S);}
function m6Prof(){m6ProfDom();const on=Profile.exists()&&RW.tab==='rw',T=$('#pf6T');if(!T)return;T.hidden=!on;
 T.innerHTML=['rw','ach','st'].map(k=>'<button type="button" role="tab" data-m6p="'+k+'" aria-selected="'+(M6.ptab===k)+'">'+esc(t('m6_pt_'+k))+(k==='ach'&&m6AchReady().length?' •':'')+'</button>').join('');
 $('#pfRw').hidden=!on||M6.ptab!=='rw';$('#pfAch').hidden=!on||M6.ptab!=='ach';$('#pfSt').hidden=!on||M6.ptab!=='st';
 if(on&&M6.ptab==='ach')m6Ach();if(on&&M6.ptab==='st')m6Stats();m6CardBadges();}
function m6Tier(a){return a.claimed.length?Math.max(...a.claimed):0;}
function m6Ach(){const P=$('#pfAch'),A=M6.a;if(!A){P.innerHTML='<div class="rkq"><div class="spin"></div></div>';return;}const sel=A.badges||[];
 P.innerHTML='<p class="m6hint">'+esc(t('m6_pin'))+'</p><div class="m6g">'+A.list.map(a=>{const tr=m6Tier(a),nx=[1,2,3].find(k=>!a.claimed.includes(k)),ready=nx&&a.value>=a.tiers[nx-1],pin=sel.indexOf(a.code);
  const goal=nx?a.tiers[nx-1]:a.tiers[2],lab=a.code==='ranked'?(nx?t('m6_goal',t('m6_rk'+nx)):t('m6_rk3')+' ✓'):(tr?t('m6_t'+tr)+' · ':'')+(nx?'\u2066'+Math.min(a.value,goal)+'/'+goal+'\u2069':'✓');
  return'<div class="m6a'+(tr?'':' lock')+(pin>=0?' sel':'')+'" data-m6a="'+a.code+'" role="button" tabindex="0">'+(pin>=0?'<span class="m6pin">'+(pin+1)+'</span>':'')+m6badge(a.code,tr||(ready?nx:0))+
   '<b>'+esc(t('m6_a_'+a.code))+'</b>'+(ready?'<button type="button" class="mbtn gold sm m6go" data-m6g="'+a.code+':'+nx+'">'+esc(t('m6_claim'))+'</button>':'<span class="m6mb"><i style="width:'+(nx?Math.min(100,Math.round(100*a.value/goal)):100)+'%"></i></span><small>'+esc(lab)+'</small>')+'</div>';}).join('')+'</div>';}
async function m6AchClaim(code,tier,btn){if(M6.busy)return;M6.busy=true;if(btn)btn.disabled=true;
 try{await trInit();const r=await NB.achievementClaim(code,tier);if(r&&r.ok){SND.play('claim');toast(t('m6_xp',r.xp)+(r.arkan?' · '+t('m6_ark',r.arkan):''),1800);m6After();
   const sel=(M6.a&&M6.a.badges)||[];if(sel.length<3&&!sel.includes(code))await NB.setBadges(sel.concat(code));}}catch(e){trErr(e);}finally{M6.busy=false;}await m6Load(true);}
async function m6Pin(code){const A=M6.a;if(!A)return;const a=A.list.find(x=>x.code===code);if(!a||!a.claimed.length)return;let sel=(A.badges||[]).slice();
 if(sel.includes(code))sel=sel.filter(x=>x!==code);else{if(sel.length>=3){toast(t('m6_pin_max'),1300);return;}sel.push(code);}
 A.badges=sel;m6Ach();m6CardBadges();try{await trInit();const r=await NB.setBadges(sel);if(r&&r.badges)A.badges=r.badges;}catch(e){trErr(e);}m6Ach();m6CardBadges();}
function m6CardBadges(){const C=$('#pfCard');if(!C)return;let r=C.querySelector('.m6pc');const A=M6.a,sel=(A&&A.badges)||[];
 if(!sel.length||!Profile.exists()){if(r)r.remove();return;}if(!r){r=document.createElement('div');r.className='m6pc';C.appendChild(r);}
 r.innerHTML=sel.map(c=>{const a=A.list.find(x=>x.code===c);return a?m6badge(c,m6Tier(a)):'';}).join('');}
async function m6Stats(){const P=$('#pfSt');if(!M6.s){P.innerHTML='<div class="rkq"><div class="spin"></div></div>';try{await trInit();M6.s=await NB.stats();}catch(e){M6.s={cats:{},modes:{}};}}
 const S=M6.s,C=M6_CATS.filter(k=>S.cats[k]&&S.cats[k][0]>0).map(k=>[k,Math.round(100*S.cats[k][1]/S.cats[k][0]),S.cats[k][0]]),M=S.modes||{};
 if(!C.length&&!Object.keys(M).length){P.innerHTML='<p class="tdemo m6empty">'+esc(t('m6_s_empty'))+'</p>';return;}
 const ok=C.filter(c=>c[2]>=5),best=ok.length?ok.reduce((a,b)=>b[1]>a[1]?b:a):null,weak=ok.length>1?ok.reduce((a,b)=>b[1]<a[1]?b:a):null;
 const ring=(m,c)=>{const v=M[m]||[0,0],p=v[0]?Math.round(100*v[1]/v[0]):0;return'<div class="m6m"><svg class="m6r" viewBox="0 0 42 42" aria-hidden="true"><circle cx="21" cy="21" r="17" fill="none" stroke="#0a1d40" stroke-width="6"/>'+(p?'<circle cx="21" cy="21" r="17" fill="none" stroke="'+c+'" stroke-width="6" stroke-linecap="round" stroke-dasharray="'+(p*1.068).toFixed(1)+' 200" transform="rotate(-90 21 21)"/>':'')+'<text x="21" y="25" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">'+(v[0]?p+'%':'—')+'</text></svg><span><b>'+esc(t('m6_s_'+m.replace('friends','fr').replace('ranked','rk')))+'</b><small>'+esc(t('m6_of',v[1],v[0]))+'</small></span></div>';};
 P.innerHTML='<div class="m6st"><div class="m6cs">'+(C.length?C.map(c=>'<div class="m6c'+(best&&c[0]===best[0]?' best':weak&&c[0]===weak[0]?' weak':'')+'"><span>'+CATS[c[0]][1]+' '+esc(m6cat(c[0]))+'</span><span class="m6bar"><i style="width:'+c[1]+'%"></i></span><em>'+c[1]+'%</em></div>').join(''):'<p class="tdemo">'+esc(t('m6_s_empty'))+'</p>')+'</div>'+
  '<div class="m6ms">'+(best?'<div class="m6bw"><span class="g">★ '+esc(m6cat(best[0]))+'</span>'+(weak?'<span class="r">▼ '+esc(m6cat(weak[0]))+'</span>':'')+'</div>':'')+ring('ai','#5fd0ff')+ring('friends','#7dff9b')+ring('ranked','#ffd45c')+'</div></div>';}
// ---------- match tracking: a ticket at the start; captures, duels, the Green Castle and answers per category ----------
(function(){
 m6Dom();
 const _sg=startGame;startGame=function(){const r=_sg.apply(this,arguments);
  if(G&&!G.demo&&!G.tut&&m6ok()){const g=G,mode=ONLINE?(ONLINE.ranked?'ranked':'friends'):'ai',room=ONLINE?ONLINE.code:null;g.m6={caps:0,duels:0,castle:false,cats:{},ticket:null};
   trInit().then(()=>NB.matchBegin(mode,room)).then(id=>{g.m6.ticket=id||null;}).catch(()=>{});}
  return r;};
 const _ask=ask;ask=function(q,o){if(!G||!G.m6||!q)return _ask.apply(this,arguments);const g=G,af=o&&o.afterAnswer;
  const o2=Object.assign({},o,{afterAnswer:r=>{const c=q.cat;if(c&&M6_CATS.includes(c)){const v=g.m6.cats[c]=g.m6.cats[c]||[0,0];v[0]++;if(r&&r.correct)v[1]++;}const qs=g.m6.qs=g.m6.qs||[];if(qs.length<60&&q.q)qs.push([String(q.q).slice(0,300),r&&r.correct?1:0,c||'']);return af?af(r):[];}});
  return _ask.call(this,q,o2);};
 const _aa=applyAct;applyAct=async function(a){const r=await _aa.apply(this,arguments);if(G&&G.m6&&a&&a.p===0&&a.ok){
   if(a.kind==='claim')G.m6.caps++;else if(a.kind==='attack'){G.m6.caps++;G.m6.duels++;}else if(a.kind==='challenge'){G.m6.caps++;G.m6.castle=true;}}return r;};
 // both stores: a match may end while the server is out of reach (then the local store is used and the server ticket is simply not found)
 [NB,LocalBackend].filter((b,i,A)=>A.indexOf(b)===i).forEach(B=>{const _aw=B.awardMatch.bind(B);B.awardMatch=async function(a){
  if(a&&!a.abandoned&&G&&G.m6&&G.m6.ticket)a=Object.assign({},a,{ticket:G.m6.ticket,caps:G.m6.caps,duels:G.m6.duels,castle:G.m6.castle,cats:G.m6.cats,qs:G.m6.qs||[]});
  const r=await _aw(a);M6.s=null;setTimeout(()=>m6Load(true),600);return r;};});
 // UI events
 document.addEventListener('click',e=>{const x=e.target;
  if(x.closest('#mMis')){SND.play('click');m6Open();return;}
  if(x.closest('#misX')){SND.play('click');show('#misModal',0);return;}
  const tb=x.closest('#misBody [data-m6t]');if(tb){SND.play('click');M6.tab=tb.dataset.m6t;m6Render();return;}
  const c=x.closest('#misBody [data-m6c]');if(c){const[p,s]=c.dataset.m6c.split(':');m6Claim(p,+s,c);return;}
  if(x.closest('#misBody [data-m6b]')){m6Claim('b',0,x.closest('[data-m6b]'));return;}
  const pt=x.closest('#pf6T [data-m6p]');if(pt){SND.play('click');M6.ptab=pt.dataset.m6p;m6Prof();if(M6.ptab!=='rw')m6Load(true);return;}
  const g=x.closest('#pfAch [data-m6g]');if(g){e.stopPropagation();const[cd,tr]=g.dataset.m6g.split(':');m6AchClaim(cd,+tr,g);return;}
  const a=x.closest('#pfAch [data-m6a]');if(a){SND.play('click');m6Pin(a.dataset.m6a);return;}});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#misModal').hidden){show('#misModal',0);e.stopImmediatePropagation();}},true);
 // profile tabs follow the profile's own view; the card shows the chosen badges
 const _rt=rwTabs;rwTabs=function(){const r=_rt.apply(this,arguments);m6Prof();return r;};
 if(typeof rwCard==='function'){const _rc=rwCard;rwCard=function(){const r=_rc.apply(this,arguments);m6CardBadges();return r;};}
 const _rpo=rwProfileOpen;rwProfileOpen=async function(){M6.ptab='rw';const r=await _rpo.apply(this,arguments);m6Load(true);return r;};
 // menu: button label, refresh now and then
 const _rm=renderMenu;renderMenu=function(){const r=_rm.apply(this,arguments);const b=$('#mMis');if(b){b.querySelector('[data-m6t]').textContent=t('m6_title');b.hidden=!Profile.exists();const lb=$('#mLb');if(lb&&b.previousElementSibling!==lb)lb.after(b);}m6Load();return r;};
 // the bell: finished missions, the weekly bonus, achievements ready to claim
 NT_KINDS.push('mis');NT_TAB.mis='rw';
 const _nc=ntCollect;ntCollect=function(){const out=_nc.apply(this,arguments),s=ntLoad();if(s.off.mis||!M6.m)return out;const add=[],now=Date.now(),m=M6.m;
  [...(m.day||[]).map(x=>['d',x]),...(m.week||[]).map(x=>['w',x])].forEach(([p,x])=>{if(!x.claimed&&x.progress>=x.target)add.push({id:'mis-'+p+'-'+(p==='d'?m.day_reset:m.week_reset)+'-'+x.code,k:'mis',ic:'gift',c:'y',ti:t('nt_mis',m6text(x)),sub:t('m6_xp',x.xp),act:'nt_claim',go:()=>m6Open(p),t:now-5});});
  if(m6BonusReady())add.push({id:'misb-'+m.week_reset,k:'mis',ic:'coin',c:'y',ti:t('nt_misb'),sub:t('m6_ark',m.bonus.arkan),act:'nt_claim',go:()=>m6Open('w'),t:now-5});
  m6AchReady().forEach(({a,n})=>add.push({id:'ach-'+a.code+'-'+n,k:'mis',ic:'cup',c:'p',ti:t('nt_ach',t('m6_a_'+a.code)),sub:t('m6_t'+n),act:'nt_claim',go:()=>{openProfile('menu');M6.ptab='ach';setTimeout(m6Prof,300);},t:now-6}));
  return add.concat(out);};
 setInterval(()=>{if(!$('#misModal').hidden)m6Render();},30000);
})();
