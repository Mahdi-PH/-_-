// ---- Tutorial: a short guided practice match, shown once to each new account (stage 4) ----
// A dim layer with a spotlight hole highlights one thing at a time, with an arrow and a one-sentence bubble; "Skip" is always there.
// The practice match: one Rookie opponent, the real map, easy preset questions; it is never saved as a match and never counts in
// stats or rank. Leaving pauses it (the menu offers to continue); Skip cancels it; "Replay tutorial" in How to play starts it again.
// Finishing it the first time gives +50 XP once (server-checked: kc_tutorial_reward).
Object.assign(I18N.ar,{tut_title:'جولة تعليمية',tut_new:'مباراة تدريبية قصيرة تعلّمك اللعب في دقيقتين.',tut_resume:'تابع الشرح من حيث توقفت.',
 tut_start:'ابدأ',tut_cont:'تابع',tut_skip:'تخطي',tut_next:'التالي',tut_menu:'القائمة',tut_done:'تم',tut_replay:'أعد الشرح',tut_bot:'مبتدئ',
 tut_h_tap:'👆 اضغط الأرض',tut_h_ans:'👆 اختر إجابة',
 tut_t1:'اختر أرضًا',tut_s1:'اضغط أرضًا متوهّجة بجانب قلعتك.',
 tut_t2:'أجب بسرعة',tut_s2:'اختر الإجابة الصحيحة قبل أن ينتهي الشريط.',
 tut_t3:'الأرض لك',tut_s3:'كل أرض تزيد نقاطك، وتتابعها هنا.',
 tut_t4:'الهجوم',tut_s4:'اضغط أرض خصمك: سؤال واحد لكما، والأسرع يأخذها.',
 tut_t5:'الأدوات',tut_s5:'حذف إجابتين، و+10 ثوانٍ، وسؤال جديد، والحاسبة. أول استخدام مجاني.',
 tut_t6:'القلعة الخضراء',tut_s6:'تُفتح عندما تملك 4 أراضٍ: أجب عن 5 أسئلة. القلعة مع 6 أراضٍ فوزٌ فوري.',
 tut_t7w:'أحسنت!',tut_t7l:'انتهى الشرح',tut_s7:'أكملت الشرح. هذه المباراة لا تُحسب في إحصاءاتك.',
 tut_t8:'جاهز؟',tut_s8:'اضغط «{0}» لتبدأ مباراتك الأولى.'});
Object.assign(I18N.en,{tut_title:'Quick tutorial',tut_new:'A short practice match that teaches you the game in two minutes.',tut_resume:'Continue where you left off.',
 tut_start:'Start',tut_cont:'Continue',tut_skip:'Skip',tut_next:'Next',tut_menu:'Menu',tut_done:'Done',tut_replay:'Replay tutorial',tut_bot:'Rookie',
 tut_h_tap:'👆 Tap the land',tut_h_ans:'👆 Pick an answer',
 tut_t1:'Pick a land',tut_s1:'Tap a glowing land next to your castle.',
 tut_t2:'Answer fast',tut_s2:'Pick the right answer before the bar runs out.',
 tut_t3:'The land is yours',tut_s3:'Every land raises your score; track it here.',
 tut_t4:'Attack',tut_s4:'Tap an enemy land: you both get one question, and the faster wins it.',
 tut_t5:'Tools',tut_s5:'Remove two answers, +10 s, new question and the calculator. First use is free.',
 tut_t6:'Green Castle',tut_s6:'Opens when you own 4 lands: answer 5 questions. The castle plus 6 lands is an instant win.',
 tut_t7w:'Well done!',tut_t7l:'Tutorial over',tut_s7:'Tutorial complete. This match does not count in your stats.',
 tut_t8:'Ready?',tut_s8:'Tap “{0}” for your first match.'});
// easy preset questions [category, Arabic question, Arabic answer, Arabic wrong answers, English question, English answer, English wrong answers]
const TUT_Q=[
 ['geo','ما عاصمة العراق؟','بغداد',['البصرة','الموصل','أربيل'],'What is the capital of Iraq?','Baghdad',['Basra','Mosul','Erbil']],
 ['gen','كم يومًا في الأسبوع؟','7',['5','6','8'],'How many days are in a week?','7',['5','6','8']],
 ['sci','على أي كوكب نعيش؟','الأرض',['المريخ','زحل','عطارد'],'Which planet do we live on?','Earth',['Mars','Saturn','Mercury']],
 ['gen','أي فصل يأتي بعد الشتاء؟','الربيع',['الصيف','الخريف','الشتاء'],'Which season comes after winter?','Spring',['Summer','Autumn','Winter']],
 ['gen','كم إصبعًا في اليد الواحدة؟','5',['4','6','10'],'How many fingers are on one hand?','5',['4','6','10']],
 ['sci','من أي شجرة نحصل على التمر؟','النخلة',['الزيتون','البرتقال','التفاح'],'Which tree gives us dates?','The palm tree',['Olive','Orange','Apple']],
 ['geo','ما لون السماء في يوم صافٍ؟','أزرق',['أحمر','أخضر','أسود'],'What colour is the sky on a clear day?','Blue',['Red','Green','Black']],
 ['sci','أي حيوان يُلقَّب بملك الغابة؟','الأسد',['الأرنب','القط','الحصان'],'Which animal is called the king of the jungle?','The lion',['The rabbit','The cat','The horse']]];
const TUT={st:null,ov:null,cur:null,raf:0,qi:0,aiTurn:false,waitRc:false,rcSeen:false,t0:0,welcomeT:0,modal:false};
// ---------- saved state (per account, on this device) ----------
// s: 'new' (made on this device, not started) | 'active' (started, step k) | 'done' | 'skip';  rw: reward already given
function tutKey(){return'kc-tut-'+(((typeof Profile!=='undefined'&&Profile.data)||{}).user||'');}
function tutLoad(){try{return JSON.parse(localStorage.getItem(tutKey())||'null');}catch(e){return null;}}
function tutSave(o){try{localStorage.setItem(tutKey(),JSON.stringify(o));}catch(e){}}
function tutSet(p){const o=Object.assign(tutLoad()||{},p);tutSave(o);return o;}
function tutStep(k){TUT.step=k;if(G&&G.tut)tutSet({s:'active',k});}
// ---------- the guide layer ----------
const TUT_HAT='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4 1 9l11 5 9-4.1V16h2V9z" fill="#5a3a06"/><path d="M5 12.2V16c0 1.7 3.1 3 7 3s7-1.3 7-3v-3.8l-7 3.2z" fill="#5a3a06"/></svg>';
const TUT_ARW='<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M14 3h12v17h9L20 37 5 20h9z" fill="#ffd45c" stroke="#7a4d08" stroke-width="2.2" stroke-linejoin="round"/></svg>';
function tutDom(){if(TUT.ov)return TUT.ov;const d=document.createElement('div');d.id='tut';d.hidden=true;
 d.innerHTML='<svg class="tdim" aria-hidden="true"><defs><mask id="tutM"><rect width="100%" height="100%" fill="#fff"/><g class="th"></g></mask></defs><rect width="100%" height="100%" class="tfill" mask="url(#tutM)"/></svg>'+
  '<div class="tblk"></div><div class="tblk"></div><div class="tblk"></div><div class="tblk"></div><div class="trings"></div><div class="tarws"></div>'+
  '<div class="tbub" role="dialog" aria-live="polite"></div>';
 document.body.appendChild(d);TUT.ov=d;
 d.addEventListener('click',e=>{const b=e.target.closest('[data-tut]');if(!b)return;e.stopPropagation();SND.play('click');const k=b.dataset.tut,c=TUT.cur;if(!c)return;
  if(k==='skip')tutSkip();else if(c.on)c.on(k);});
 return d;}
// screen rect of a map tile (follows pan/zoom: recomputed every frame)
function tutTileRect(i,pad){const tt=G.map.tiles[i];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;pad=pad==null?3:pad;
 (tt.poly||[[tt.x,tt.y]]).forEach(p=>{const sx=W/2+(p[0]-cam.x)*cam.z,sy=H/2+(p[1]-cam.y+(G.bob||0))*cam.z;x0=Math.min(x0,sx);y0=Math.min(y0,sy);x1=Math.max(x1,sx);y1=Math.max(y1,sy);});
 return{x:x0-pad,y:y0-pad,w:x1-x0+pad*2,h:y1-y0+pad*2,r:Math.min(x1-x0,y1-y0)/2};}
function tutElRect(e,pad,r){if(typeof e==='string')e=document.querySelector(e);if(!e||e.hidden||!e.getClientRects().length)return null;const b=e.getBoundingClientRect();pad=pad==null?5:pad;
 return{x:b.left-pad,y:b.top-pad,w:b.width+pad*2,h:b.height+pad*2,r:r==null?12:r};}
function tutUnion(a,b){if(!a)return b;if(!b)return a;const x=Math.min(a.x,b.x),y=Math.min(a.y,b.y);return{x,y,w:Math.max(a.x+a.w,b.x+b.w)-x,h:Math.max(a.y+a.h,b.y+b.h)-y,r:a.r};}
// o: {n, title, text, hint, next, nextTx, reward, wel, strip, holes()->[rect], tap()->rect|null, arrows:[{dir,hole}], place()->{x?,y?,bottom?,cx?}, on(k)}
function tutShow(o){const d=tutDom();TUT.cur=o;TUT.modal=!!o.modal;d.hidden=false;d.className=(LANG==='en'?'ltr':'')+(o.wel?' wel':'');
 const dots=o.n?'<span class="tdots">'+Array.from({length:7},(_,i)=>'<i'+(i===o.n-1?' class="on"':'')+'></i>').join('')+'</span>':'';
 const btn=o.next?'<button type="button" class="tnx" data-tut="next">'+esc(o.nextTx||t('tut_next'))+'</button>':'<span class="thint">'+esc(o.hint||'')+'</span>';
 const sk=o.noSkip?'':'<button type="button" class="tsk" data-tut="skip">'+esc(t('tut_skip'))+'</button>';
 const b=d.querySelector('.tbub');b.className='tbub'+(o.strip?' strip':'');
 b.innerHTML='<div class="ttop"><span class="that">'+TUT_HAT+'</span><span class="tttl">'+esc(o.title)+'</span>'+(o.strip?'':dots)+'</div>'+
  (o.reward?'<span class="trw">'+esc(o.reward)+'</span>':'')+'<p>'+esc(o.text)+'</p><div class="trow">'+btn+sk+'</div>';
 d.querySelector('.tarws').innerHTML=(o.arrows||[]).map(a=>'<i class="tarw" data-dir="'+a.dir+'">'+TUT_ARW+'</i>').join('');
 TUT.sig='';cancelAnimationFrame(TUT.raf);const tick=()=>{if(TUT.cur!==o)return;if(!o.modal&&!(G&&G.tut)){tutHide();return;}tutLayout(o);TUT.raf=requestAnimationFrame(tick);};tick();
 const f=b.querySelector('.tnx');if(f)setTimeout(()=>{try{f.focus({preventScroll:true});}catch(e){}},60);}
function tutHide(){cancelAnimationFrame(TUT.raf);TUT.cur=null;TUT.modal=false;if(TUT.ov)TUT.ov.hidden=true;}
function tutLayout(o){const d=TUT.ov,VW=innerWidth,VH=innerHeight,holes=(o.holes?o.holes():[]).filter(Boolean),tap=o.tap?o.tap():null;
 const b=d.querySelector('.tbub'),sig=VW+','+VH+'|'+holes.map(h=>[h.x,h.y,h.w,h.h].map(Math.round).join(',')).join(';')+'|'+(tap?[tap.x,tap.y,tap.w,tap.h].map(Math.round).join(','):'')+'|'+b.offsetWidth+'x'+b.offsetHeight;
 if(sig===TUT.sig)return;TUT.sig=sig;
 d.querySelector('.th').innerHTML=holes.map(h=>'<rect x="'+h.x+'" y="'+h.y+'" width="'+h.w+'" height="'+h.h+'" rx="'+(h.r||12)+'" fill="#000"/>').join('');
 d.querySelector('.trings').innerHTML=holes.filter(h=>!h.plain).map(h=>'<i style="left:'+(h.x-2)+'px;top:'+(h.y-2)+'px;width:'+(h.w+4)+'px;height:'+(h.h+4)+'px;border-radius:'+((h.r||12)+2)+'px"></i>').join('');
 // touches pass only through the tap area (if any); everything else is blocked
 const k=d.querySelectorAll('.tblk'),A=tap||{x:0,y:0,w:0,h:0};const set=(e,x,y,w,h)=>{e.style.cssText='left:'+x+'px;top:'+y+'px;width:'+Math.max(0,w)+'px;height:'+Math.max(0,h)+'px';};
 if(!tap){set(k[0],0,0,VW,VH);set(k[1],0,0,0,0);set(k[2],0,0,0,0);set(k[3],0,0,0,0);}
 else{set(k[0],0,0,VW,A.y);set(k[1],0,A.y+A.h,VW,VH-A.y-A.h);set(k[2],0,A.y,A.x,A.h);set(k[3],A.x+A.w,A.y,VW-A.x-A.w,A.h);}
 // bubble: where the step asks, else beside the first hole on the roomier side, else centred
 const bw=b.offsetWidth,bh=b.offsetHeight,h0=holes[0];let bx,by;const P=o.place?o.place(bw,bh):null;
 if(P){bx=P.cx?(P.cx===true?(VW-bw)/2:P.cx-bw/2):P.x;by=P.bottom!=null?P.bottom-bh:P.cy?(VH-bh)/2:P.y;}
 else if(h0){const cx=h0.x+h0.w/2,cy=h0.y+h0.h/2,right=VW-(h0.x+h0.w),left=h0.x;
  const gap=(o.arrows||[]).some(a=>a.dir==='auto'||a.dir==='left'||a.dir==='right')?50:14;   // room for a sideways arrow, else close beside
  if(Math.max(right,left)>=bw+gap+8){bx=right>=left?h0.x+h0.w+gap:h0.x-gap-bw;by=cy-bh/2;}
  else if(VH-(h0.y+h0.h)>=bh+50){bx=cx-bw/2;by=h0.y+h0.h+46;}else{bx=cx-bw/2;by=h0.y-bh-46;}}
 else{bx=(VW-bw)/2;by=(VH-bh)/2;}
 bx=Math.max(8,Math.min(VW-bw-8,bx));by=Math.max(8,Math.min(VH-bh-8,by));b.style.left=bx+'px';b.style.top=by+'px';
 d.querySelectorAll('.tarw').forEach((a,i)=>{const s=(o.arrows||[])[i],h=holes[s.hole||0];if(!h){a.hidden=true;return;}a.hidden=false;let ax,ay;
  let dir=s.dir;if(dir==='auto'){dir=bx>=h.x+h.w?'left':bx+bw<=h.x?'right':by>=h.y+h.h?'up':'down';}a.dataset.dir=dir;
  if(dir==='down'){ax=h.x+h.w/2-19;ay=h.y-42;}else if(dir==='up'){ax=h.x+h.w/2-19;ay=h.y+h.h+4;}else if(dir==='left'){ax=h.x+h.w+4;ay=h.y+h.h/2-19;}else{ax=h.x-42;ay=h.y+h.h/2-19;}
  a.style.left=ax+'px';a.style.top=ay+'px';});}
// ---------- the welcome card (menu) ----------
function tutWelcome(resume){tutShow({wel:true,modal:true,title:t('tut_title'),text:t(resume?'tut_resume':'tut_new'),next:true,nextTx:t(resume?'tut_cont':'tut_start'),
 on:k=>{if(k==='next'){tutHide();tutStart(false);}}});}
// shown by the menu's own start-up popups (akAuto): first the account's recovery code, then this, then the daily gift
function tutWants(){if(!Profile.exists())return false;const o=tutLoad();return!!o&&(o.s==='new'||o.s==='active');}
function tutAuthUp(){const a=$('#auth');return!!a&&!a.hidden;}
function tutTryWelcome(){if(!tutWants())return false;if(TUT.cur)return true;
 const menuUp=$('#menu')&&!$('#menu').hidden&&!inGame();
 if(inGame())return true;
 if(!menuUp||tutAuthUp()||modalOpen()||(TUT.waitRc&&!TUT.rcSeen&&Date.now()-TUT.t0<6000)){clearTimeout(TUT.welcomeT);TUT.welcomeT=setTimeout(()=>{if(tutTryWelcome()===false&&typeof akAuto==='function')akAuto();},700);return true;}
 tutWelcome(tutLoad().s==='active');return true;}
// ---------- the practice match ----------
function tutStart(replay){const o=tutLoad()||{};let k=replay?1:(o.s==='active'?(o.k|0)||1:1);
 // resume: steps that need an earlier move start from a board that already has it
 k=k<=3?1:k<=5?4:k;TUT.step=k;TUT.qi=0;TUT.aiTurn=false;tutSet({s:'active',k});
 const keep={opps:ST.opps,rounds:ST.rounds},sv=(()=>{try{return localStorage.getItem(SAVE_KEY);}catch(e){return null;}})();
 ST.opps=1;ST.rounds=4;TUT.starting=true;try{startGame();}finally{TUT.starting=false;Object.assign(ST,keep);saveST();}
 try{if(sv)localStorage.setItem(SAVE_KEY,sv);}catch(e){}}   // a saved match of the player's own stays where it was
// the practice match is marked inside newGame: its first turn begins before startGame returns
function tutSetup(g){g.tut={aiClaimed:false};g.players[1].name=t('tut_bot');if(TUT.step<4)return;
 const T=g.map.tiles,h=T.findIndex(x=>x.kind==='home'&&x.owner===0),mine=T[h].nb.find(n=>T[n].kind==='land'&&T[n].owner<0);if(mine!=null)T[mine].owner=0;
 const foe=tutFoeTile(T);if(foe!=null){T[foe].owner=1;g.tut.aiClaimed=true;}}
// a neutral land touching the player's lands (where the Rookie lands, so step 4 has an enemy land to attack)
function tutFoeTile(T){T=T||G.map.tiles;let best=null,bd=1e9;const h=T.find(x=>x.kind==='home'&&x.owner===0);
 T.forEach((tt,i)=>{if(tt.kind!=='land'||tt.owner>=0||!tt.nb.some(n=>T[n].owner===0))return;const d=Math.hypot(tt.x-h.x,tt.y-h.y);if(d<bd){bd=d;best=i;}});return best;}
function tutQ(math){if(math){const q=genMath(1);q.diff=1;return q;}const r=TUT_Q[TUT.qi++%TUT_Q.length],en=LANG==='en';
 return mk(r[0],1,en?r[4]:r[1],en?r[5]:r[2],en?r[6]:r[3],en?{ltr:true}:null);}
function tutSkip(){const inT=!!(G&&G.tut);tutHide();tutSet({s:'skip'});if(inT){G.tut=null;toMenu();}if(typeof akAuto==='function')setTimeout(akAuto,400);}
function tutInfo(o){return new Promise(res=>{tutShow(Object.assign({next:true},o,{on:k=>{if(k==='next'){tutHide();res();}}}));});}
// step 3 (after the first land), step 6 (before the next own turn after the attack)
async function tutBefore(p){if(!G||!G.tut)return;
 if(TUT.step===3&&!p.human){await tutInfo({n:3,title:t('tut_t3'),text:t('tut_s3'),holes:()=>[tutElRect($('#cards .pn'),4,14)],arrows:[{dir:'auto'}]});tutStep(4);}
 if(TUT.step===6&&p.human){const ci=G.map.tiles.findIndex(x=>x.kind==='center');const tt=G.map.tiles[ci];cam.tx=tt.x;cam.ty=tt.cy;
  await tutInfo({n:6,title:t('tut_t6'),text:t('tut_s6'),holes:()=>[tutTileRect(ci,4)],arrows:[{dir:'down'}]});tutStep(7);}}
(function(){
 // hooks into the match (each one does nothing outside the tutorial)
 const _ng=newGame;newGame=function(){const g=_ng.apply(this,arguments);if(TUT.starting)tutSetup(g);return g;};
 const _pt=playTurn;playTurn=async function(p){if(G&&G.tut){await tutBefore(p);TUT.aiTurn=!p.human;}return _pt.apply(this,arguments);};
 const _hp=humanPick;humanPick=async function(tg){if(!G||!G.tut||(TUT.step!==1&&TUT.step!==4))return _hp.apply(this,arguments);
  const T=G.map.tiles,me=G.players[0],atk=TUT.step===4;let i;
  if(atk){i=tg.find(n=>T[n].owner>0&&T[n].kind==='land');if(i==null){tutStep(6);await tutBefore(me);return _hp.apply(this,arguments);}}
  else{const h=T.findIndex(x=>x.kind==='home'&&x.owner===0),c=tg.filter(n=>T[n].owner<0&&T[n].kind==='land');
   c.sort((a,b)=>Math.hypot(T[a].x-T[h].x,T[a].y-T[h].y)-Math.hypot(T[b].x-T[h].x,T[b].y-T[h].y));i=c[0];if(i==null)return _hp.apply(this,arguments);}
  cam.tx=T[i].x;cam.ty=T[i].cy;
  tutShow({n:atk?4:1,title:t(atk?'tut_t4':'tut_t1'),text:t(atk?'tut_s4':'tut_s1'),hint:t('tut_h_tap'),holes:()=>[tutTileRect(i,3)],tap:()=>tutTileRect(i,3),arrows:[{dir:'down'}]});
  const p=_hp.call(this,[i]);G.timerOn=false;           // no turn clock while learning
  const r=await p;tutHide();if(r===i)tutStep(atk?5:2);return r;};
 // a tap on the lit land always counts (no second "confirm" tap while learning)
 const _ot=window.onTileTap;window.onTileTap=function(i){if(G&&G.tut&&G.mode==='pick'&&G.selectable&&G.selectable.has(i)){G.selected=i;buzz(15);confirmPick();return;}return _ot.apply(this,arguments);};
 const _pq=pickQ;pickQ=function(diff){if(!G||!G.tut)return _pq.apply(this,arguments);const q=tutQ(TUT.step===5);G.asked.add(q.q);return q;};
 const _ask=ask;ask=function(q,o){if(!G||!G.tut)return _ask.apply(this,arguments);
  const st=TUT.step,claim=o.mode==='claim'&&st===2,tools=o.mode==='attack'&&st===5,af=o.afterAnswer;
  const o2=Object.assign({},o,{afterAnswer:r=>{if((claim||tools)&&TUT.cur&&(TUT.cur.n===2||TUT.cur.n===5)){tutHide();if(G)G.paused=false;}return af?af(r):[];}});
  const pr=_ask.call(this,q,o2);
  const sheet=()=>tutElRect('#qmodal .sheet',0,18);
  if(claim)setTimeout(()=>{if(G&&G.tut&&G.mode==='q')tutShow({n:2,strip:true,title:t('tut_t2'),text:t('tut_s2'),hint:t('tut_h_ans'),
   holes:()=>{const a=tutUnion(tutElRect($('#qbar')&&$('#qbar').parentNode,4,8),tutElRect('#qtime',4,8)),op=tutElRect('#qopts',6,12);if(op)op.plain=1;return[a,op];},tap:sheet,arrows:[{dir:'down'}],
   place:(bw,bh)=>{const s=sheet();return s?{cx:s.x+s.w/2,bottom:s.y+s.h-8}:{cx:true,bottom:innerHeight-8};}});},350);
  if(tools)setTimeout(()=>{if(!G||!G.tut||G.mode!=='q')return;G.paused=true;
   tutShow({n:5,title:t('tut_t5'),text:t('tut_s5'),next:true,holes:()=>[tutElRect('#pows',4,12),tutElRect('#qCalc',4,20)],arrows:[{dir:'down',hole:0},{dir:'up',hole:1}],
    place:(bw,bh)=>{const s=sheet(),p=tutElRect('#pows',4,12),c=tutElRect('#qCalc',4,20);if(!s||!p)return null;const calcLeft=c&&c.x+c.w/2<innerWidth/2;
     return{x:calcLeft?s.x+s.w-14-bw:s.x+14,bottom:p.y-6};},
    on:k=>{if(k==='next'){tutHide();if(G)G.paused=false;}}});},350);
  return pr;};
 // the Rookie: lands once next to the player (so there is something to attack), then misses; in a duel it answers right but slowly
 const _ap=aiPick;aiPick=function(p,tg){if(!G||!G.tut)return _ap.apply(this,arguments);
  if(!G.tut.aiClaimed){const f=tutFoeTile();if(f!=null)return f;}const T=G.map.tiles,n=tg.filter(i=>T[i].owner<0&&T[i].kind==='land');return n.length?n[0]:tg[0];};
 const _aa=aiAnswer;aiAnswer=function(d){if(!G||!G.tut)return _aa.apply(this,arguments);
  if(TUT.aiTurn)return G.tut.aiClaimed?{ok:false,time:Infinity}:{ok:true,time:6};
  return{ok:true,time:Math.max(8,CFG('timer')*.75)};};
 const _aa2=applyAct;applyAct=async function(a){const r=_aa2.apply(this,arguments);if(G&&G.tut){
   if(a.p===1&&a.kind==='claim'&&a.ok)G.tut.aiClaimed=true;
   if(a.p===0&&a.kind==='claim'&&TUT.step===2)tutStep(a.ok?3:1);
   if(a.p===0&&a.kind==='attack'&&TUT.step===5)tutStep(6);
   if(a.p===0&&a.kind==='skip'&&(TUT.step===2||TUT.step===5))tutStep(TUT.step-1);}
  return r;};
 // the match goes on until every step has been shown (normally 4 rounds)
 const _adv=advance;advance=function(){const r=_adv.apply(this,arguments);if(G&&G.tut&&G.over&&TUT.step<7&&G.round<=12){G.over=false;G.maxRounds=G.round;}return r;};
 const _sg=saveGame;saveGame=function(){if(G&&G.tut)return;return _sg.apply(this,arguments);};
 // end: no stats, no match XP, no rank; the one-time reward instead
 const _eg=endGame;endGame=function(){if(!G||!G.tut)return _eg.apply(this,arguments);
  const ss=saveStats,pe=window.pgEnd;saveStats=function(){};window.pgEnd=null;let r;try{r=_eg.apply(this,arguments);}finally{saveStats=ss;window.pgEnd=pe;}
  tutStep(8);const won=ranking()[0].p===G.players[0]&&!(G.win&&G.win.p!==0);tutFinish(won);return r;};
 // leaving the match pauses the tutorial (the menu offers to continue)
 const _tm=toMenu;toMenu=function(){const was=G&&G.tut;tutHide();const r=_tm.apply(this,arguments);if(was&&typeof akAuto==='function')setTimeout(akAuto,500);return r;};
 // the menu's start-up popups: the welcome card comes before the daily gift
 const _ak=akAuto;akAuto=async function(){if(!window.__kcNoAuto&&tutTryWelcome())return akRefresh();return _ak.apply(this,arguments);};
 const _mo=modalOpen;modalOpen=function(){return _mo.apply(this,arguments)||!!(TUT.cur&&TUT.modal);};
 // new accounts (made on this device) get the tutorial; older ones do not
 const mark=()=>{if(Profile.exists()&&!tutAuthUp()){tutSave({s:'new'});TUT.t0=Date.now();TUT.rcSeen=false;TUT.waitRc=AU.sec===true;}};
 const _cr=auCreate;auCreate=async function(){const r=await _cr.apply(this,arguments);mark();if(typeof akAuto==='function')setTimeout(akAuto,900);return r;};
 if(typeof auOffline==='function'){const _of=auOffline;auOffline=async function(){const r=await _of.apply(this,arguments);mark();return r;};}
 const _rs=rcShow;rcShow=function(){TUT.rcSeen=true;return _rs.apply(this,arguments);};
 // How to play: "Replay tutorial" (not during a match)
 const f=$('#helpModal .sfoot');if(f&&!$('#helpTut')){const b=document.createElement('button');b.type='button';b.id='helpTut';b.className='mbtn navy';
  b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z" fill="currentColor"/></svg><span></span>';f.appendChild(b);
  b.addEventListener('click',()=>{SND.play('click');show('#helpModal',0);tutHide();tutStart(true);});}
 const _rh=renderHelp;renderHelp=function(){const r=_rh.apply(this,arguments);const b=$('#helpTut');if(b){b.hidden=inGame()||!Profile.exists();b.querySelector('span').textContent=t('tut_replay');}return r;};
})();
// start-up: the menu may appear after the title screen, so look once it is there
if(Profile.exists())setTimeout(()=>{if(!window.__kcNoAuto&&tutWants())tutTryWelcome();},1500);
async function tutFinish(won){const o=tutLoad()||{};let gain=0;
 if(!o.rw){try{const b=await pgBackend();const r=b.tutorialReward?await b.tutorialReward():null;if(r&&(r.ok||r.error==='already')){tutSet({rw:1});if(r.ok){gain=r.gain||50;if(typeof PGS!=='undefined'){PGS.me=Object.assign(PGS.me||{},{xp:r.xp});try{pgPaint();}catch(e){}}}}}catch(e){console.warn('tutorial reward',e);}}
 tutSet({s:'done'});
 setTimeout(()=>{if(!G||!G.tut||G.mode!=='end')return;
  tutShow({n:7,strip:true,noSkip:true,title:t(won?'tut_t7w':'tut_t7l'),text:t('tut_s7'),reward:gain?'+'+gain+' XP':'',next:true,nextTx:t('tut_menu'),
   place:(bw,bh)=>{const s=tutElRect($('#endMenu')&&$('#endMenu').closest('.sheet'),0);return{cx:true,bottom:s?Math.min(innerHeight-6,s.y+s.h+bh+8):innerHeight-6};},
   on:k=>{if(k!=='next')return;tutHide();G.tut=null;const ak=akAuto;akAuto=async function(){};try{toMenu();}finally{akAuto=ak;}
    tutShow({n:7,modal:true,noSkip:true,title:t('tut_t8'),text:t('tut_s8',(($('#mPlay span')||{}).textContent||t('play')).trim()),next:true,nextTx:t('tut_done'),
     holes:()=>[tutElRect('#mPlay',5,16)],tap:()=>tutElRect('#mPlay',5,16),arrows:[{dir:'down'}],
     on:k2=>{if(k2==='next'){tutHide();if(typeof akAuto==='function')setTimeout(akAuto,400);}}});
    $('#mPlay').addEventListener('click',()=>{if(TUT.cur&&TUT.cur.n===7&&TUT.cur.modal)tutHide();},{once:true,capture:true});}});},1600);}
