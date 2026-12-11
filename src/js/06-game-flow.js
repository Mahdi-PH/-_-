// ---------- game flow ----------
let GID=0;
const PGLYPH=['●','▲','■','◆'];
const esc=s=>String(s).replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));
function buzz(p){if(ST.haptics&&navigator.vibrate){try{navigator.vibrate(p);}catch(e){}}}
function toast(s,ms){const e=$('#toast');e.textContent=s;e.classList.add('show');clearTimeout(toast.h);toast.h=setTimeout(()=>e.classList.remove('show'),ms||1800);}
function sleep(ms){const id=G.id;return new Promise((res,rej)=>{let left=ms*ST.speed;const f=()=>{if(!G||G.id!==id)return rej('abort');if(!G.paused)left-=50;if(left<=0)res();else setTimeout(f,50);};f();});}
function waitUser(){return new Promise((res,rej)=>{G.pending={res,rej};});}
const SAVE_KEY='qk-save',SAVE_V=14;
// ---- multiplayer hook: every action is one small JSON record {turnNo,p,kind,tile,ok,c,n}; remote clients feed Net.receive() ----
const Net={on:false,send:null,
 emit(a){if(!this.on||!this.send)return;try{this.send(JSON.stringify(a));}catch(e){}},
 receive(raw){try{const a=typeof raw==='string'?JSON.parse(raw):raw;if(!G||G.demo||a.turnNo!==G.turnNo||a.p!==G.turn||!G.remoteWait)return false;const r=G.remoteWait;G.remoteWait=null;r(a);return true;}catch(e){return false;}},
 snapshot(){return snapG();}};
window.Net=Net;
const terrCount=p=>G.map.tiles.reduce((a,x)=>a+(x.owner===p.id&&x.kind!=='home'?1:0),0);
function snapG(){return{v:SAVE_V,round:G.round,turn:G.turn,turnNo:G.turnNo,maxRounds:G.maxRounds,cats:G.cats,asked:[...G.asked].slice(-400),owners:G.map.tiles.map(x=>x.owner),
 players:G.players.map(p=>({human:p.human,remote:!!p.remote,name:p.name,correct:p.correct,asked:p.asked,atk:p.atk,chal:p.chal,pow:p.pow}))};}
function saveGame(){if(!G||G.demo||G.over||G.win||ONLINE)return;try{localStorage.setItem(SAVE_KEY,JSON.stringify(snapG()));}catch(e){}}
function loadSave(){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(s&&s.v===SAVE_V&&s.owners&&s.owners.length===TERR.length&&s.players&&s.players.length>=2)return s;}catch(e){}return null;}
function clearSave(){try{localStorage.removeItem(SAVE_KEY);}catch(e){}}
let ONLINE=null;const CFG=k=>ONLINE?ONLINE.s[k]:ST[k];const seatOf=j=>ONLINE?(ONLINE.k+j)%ONLINE.n:j;
function newGame(sv){const np=ONLINE?ONLINE.n:sv?sv.players.length:ST.opps+1,an=t('ai_names').split('|');
 const g=newState({id:++GID,demo:false,map:buildMap(np),round:1,turn:0,turnNo:0,maxRounds:ONLINE?ONLINE.s.rounds:sv?sv.maxRounds:ST.rounds,asked:new Set(),cats:(ONLINE?ONLINE.s.cats:sv?sv.cats:ST.cats).slice(),hist:[],win:null,over:false,crown:null,remoteWait:null,onTimeout:null,tLeft:0,timerOn:false});
 g.players=Array.from({length:np},(_,i)=>({id:i,human:i===0,remote:ONLINE?i!==0:false,alive:true,color:PCOL[seatOf(i)],name:ONLINE?ONLINE.names[i]:i===0?(ST.name||t('commander')):an[i-1],correct:0,asked:0,atk:0,chal:0,pow:{fifty:1,time:1,skip:1}}));
 setMap(g);if(ONLINE){g.map.caps.forEach((j,s)=>{g.map.tiles[j].owner=(s-ONLINE.k+ONLINE.n)%ONLINE.n;});g.turn=(ONLINE.n-ONLINE.k)%ONLINE.n;}else g.map.caps.forEach((j,i)=>{g.map.tiles[j].owner=i;});
 if(sv){g.round=sv.round;g.turn=sv.turn;g.turnNo=sv.turnNo;sv.asked.forEach(q=>g.asked.add(q));sv.owners.forEach((o,i)=>{g.map.tiles[i].owner=o;});
  sv.players.forEach((q,i)=>Object.assign(g.players[i],{human:q.human,remote:q.remote,name:q.name,correct:q.correct,asked:q.asked,atk:q.atk,chal:q.chal,pow:q.pow}));}
 return g;}
// difficulty: fixed level if chosen, otherwise it rises with game progress (round 1 easy ... last rounds hard); enemy land is a notch harder
function progress(){return G.maxRounds>1?clamp((G.round-1)/(G.maxRounds-1),0,1):0;}
// fixed question level: friends rooms only (AI and ranked matches always scale with the match)
const fixedQ=()=>ONLINE&&!ONLINE.ranked?(+(ONLINE.s&&ONLINE.s.qdiff)||0):0;
function tileDiff(tt){if(fixedQ())return fixedQ();const e=1+2*progress()+(tt&&tt.owner>=0?.35:0);const w=[1,2,3].map(d=>Math.max(.04,1-Math.abs(d-e)*.95));let r=Math.random()*(w[0]+w[1]+w[2]),a=0;for(let i=0;i<3;i++){a+=w[i];if(r<a)return i+1;}return 2;}
// Green Castle challenge: follows the match difficulty (a friends-room fixed level, or the scaled level for this point of the match)
function chalSteps(){const f=fixedQ();if(f)return CHAL_DIFF.map(()=>f);const b=1+2*progress();return[-.3,-.3,0,0,.4].map(o=>clamp(Math.round(b+o),1,3));}
function pickQ(diff){const cats=qCats(G.cats),BY=qBy(),GEN=qGen();
 for(let n=0;n<40;n++){const cat=pick(cats),gens=GEN[cat],cur=BY[cat];let q=null;
  if(gens&&(!cur||Math.random()<.5))q=pick(gens)(diff);
  else if(cur){for(const d of [diff,diff-1,diff+1,diff-2,diff+2]){if(d<1||d>3)continue;const pool=cur[d].filter(r=>!G.asked.has(r[2]));if(pool.length){const r=pick(pool);q=mk(r[0],r[1],r[2],r[3],r.slice(4));break;}}}
  if(q&&!G.asked.has(q.q)){G.asked.add(q.q);return q;}}
 const q=qMath(diff);G.asked.add(q.q);return q;}
// legality of an action for player p on tile i ('' = allowed)
function whyNot(p,i){const T=G.map.tiles,tt=T[i];if(tt.kind==='home')return'w_home';if(tt.owner===p.id)return'w_own';if(!tt.nb.some(n=>T[n].owner===p.id))return'w_adj';
 if(tt.kind==='center'&&terrCount(p)<NEED_TERR)return'w_need';return'';}
function targetsFor(p){const out=[];G.map.tiles.forEach((tt,i)=>{if(!whyNot(p,i))out.push(i);});return out;}
function aiPick(p,tg){const T=G.map.tiles,agg=[.45,.75,1][ST.ai],ci=T.findIndex(x=>x.kind==='center'),C=T[ci];
 if(tg.includes(ci)){const pr=terrCount(p)>=WIN_TERR?1:[.25,.45,.65][ST.ai]*(1+.15*(terrCount(p)-NEED_TERR));if(Math.random()<pr)return ci;}
 let best=tg[0],bw=-9;
 tg.forEach(i=>{const tt=T[i];if(tt.kind==='center')return;const d=Math.hypot(tt.x-C.x,(tt.y-C.y)*1.7)/300;let w=1+Math.random()*1.2-d*.35+.15*tt.nb.filter(n=>T[n].owner===p.id).length;
  if(tt.owner>=0){w+=agg*.9;if(tt.owner===0)w+=.2;}
  if(w>bw){bw=w;best=i;}});return best;}
function aiAnswer(d){const L=ST.ai,p=clamp([.5,.68,.86][L]+({1:.12,2:0,3:-.2})[d],.1,.95),ok=Math.random()<p;return{ok,time:ok?rnd(3,12-L*2.5)+(d-1)*1.5:Infinity};}
function scoreOf(p){return terrCount(p)*10+p.atk*5+p.chal*25+(G.map.tiles.some(x=>x.kind==='center'&&x.owner===p.id)?40:0);}
function updateHud(){if(!G||G.demo)return;
 $('#cards').innerHTML=G.players.map(panelHTML).join('');
 $('#roundTxt').textContent=t('round',Math.min(G.round,G.maxRounds),G.maxRounds);$('#roundChip').hidden=!ST.showProgress;}
function setStatus(s){const e=$('#statusTx'),st=$('#status');if(e.textContent!==s){e.textContent=s;st.classList.remove('sw');void st.offsetWidth;st.classList.add('sw');}}
function setTurnStatus(p){$('#status').style.setProperty('--tc',p.color);setStatus(p.human?(!ST.hints?t('st_pick_s'):ST.confirmTap?t('st_pick'):t('st_pick1')):p.remote?t('turn_of',p.name):t('st_ai',p.name));}
function showCard(i,info){const c=$('#tilecard');if(i==null){c.hidden=true;return;}const tt=G.map.tiles[i],me=G.players[0],tn=t('team_names').split('|');
 const kind=tt.kind==='home'?t('home_castle',tn[tt.seat]):tt.kind==='center'?t('green_castle'):t('land_n',tt.id.slice(1)),own=tt.owner<0?t('neutral'):t('owned',G.players[tt.owner].name);
 let extra='';if(G.mode!=='pick')extra=t('w_turn');else{const w=whyNot(me,i);extra=w?t(w):t(tt.kind==='center'?'ok_chal':tt.owner>=0?'ok_atk':'ok_claim');}
 $('#tcText').innerHTML='<b>'+esc(kind)+'</b> · '+esc(own)+'<br>'+esc(extra);
 const b=$('#tcGo');b.hidden=!!info;b.textContent=tt.kind==='center'?t('challenge'):tt.owner<0?t('claim'):t('attack');c.hidden=false;}
window.onTileTap=function(i){if(!G||G.demo||G.mode==='q'||G.mode==='end')return;
 if(G.mode!=='pick'){SND.play('click');toast(t('w_turn'),1200);showCard(i,true);return;}
 if(G.selectable.has(i)){if(G.selected===i||!ST.confirmTap){G.selected=i;buzz(15);confirmPick();return;}G.selected=i;SND.play('select');buzz(10);showCard(i);}
 else{SND.play('click');G.selected=null;showCard(i,true);}};
function confirmPick(){if(G.mode==='pick'&&G.selected!=null&&G.pending){const r=G.pending.res;G.pending=null;r(G.selected);}}
function skipTurn(){if(G&&G.mode==='pick'&&G.pending){const r=G.pending.res;G.pending=null;r(null);}}
function cycleTarget(){const l=[...G.selectable];if(!l.length)return;const n=l[(l.indexOf(G.selected)+1)%l.length];G.selected=n;const tt=G.map.tiles[n];cam.tx=tt.x;cam.ty=tt.cy;SND.play('select');showCard(n);}
async function humanPick(tg){G.mode='pick';G.selectable=new Set(tg);G.selected=null;$('#skipBtn').disabled=false;showCard(null);
 G.onTimeout=()=>{toast(t('t_timeout'),1800);skipTurn();};
 const r=await waitUser();G.mode=null;G.selectable=new Set();G.selected=null;showCard(null);$('#skipBtn').disabled=true;return r;}
// question modal
function ask(q,o){return new Promise((resolve,reject)=>{
 const me=G.players[0],m=$('#qmodal');let cur=q,total=CFG('timer'),left=total,elapsed=0,done=false,last=performance.now(),lastTick=99,sel=null;const gone=new Set();
 G.mode='q';m.hidden=false;$('#qres').hidden=true;$('#qNext').hidden=true;$('#qConfirm').hidden=true;$('#pows').hidden=!ST.showHints;
 $('#qmode').textContent=o.mode==='attack'?t('mode_attack',o.def.name):o.mode==='defend'?t('mode_def',o.att.name):o.mode==='challenge'?t('mode_chal',o.step,o.of):t('mode_claim');if(o.mode==='challenge')$('#qmode').insertAdjacentHTML('afterbegin',kcCrown()+' ');
 const iv=setInterval(()=>{const now=performance.now(),dt=(now-last)/1000;last=now;if(G.paused||done||(G.q&&G.q.hold))return;left-=dt;elapsed+=dt;
  $('#qbar').style.width=clamp(left/total*100,0,100)+'%';$('#qbar').className=left<=5?'low':'';$('#qtime').textContent=Math.max(0,Math.ceil(left))+' '+t('sec');
  if(left<=5&&Math.ceil(left)!==lastTick){lastTick=Math.ceil(left);SND.play('tick');}
  if(left<=0)fin(-1,true);},100);
 G.pending={rej:e=>{clearInterval(iv);m.hidden=true;reject(e);}};
 const kh=k=>ST.hints?' ('+k+')':'';
 function pw(){const B={fifty:[$('#pFifty'),'p_fifty','H'],time:[$('#pTime'),'p_time','T'],skip:[$('#pSkip'),'p_skip','N']};
  Object.keys(B).forEach(k=>{const[b,l,key]=B[k],n=me.pow[k],ak=!n&&typeof akToolTag==='function'?akToolTag(k):null;
   if(ak){b.innerHTML=esc(t(l)+kh(key))+' '+ak.html;b.classList.toggle('akarm',!!ak.armed);}else if(n>0&&typeof akToolTag==='function'){b.innerHTML=esc(t(l)+kh(key))+' <span class="aktag free"><b>'+esc(t('ak_free'))+'</b></span>';b.classList.remove('akarm');}else{b.textContent=t(l)+kh(key)+' ×'+n;b.classList.remove('akarm');}
   b.disabled=done||(G.q&&G.q.hold)||(k==='fifty'&&gone.size>0)||(!n&&!ak);});
  if(typeof akQPaint==='function')akQPaint();}
 function render(){$('#qcat').textContent=CATS[cur.cat][1]+' '+catName(cur.cat);$('#qdiff').textContent='★'.repeat(cur.diff)+'☆'.repeat(3-cur.diff);const qt=$('#qtext');qt.textContent=cur.q;const lt=cur.ltr||qEn();qt.className=lt?'ltr':'';qt.dir=lt?'ltr':'rtl';   // English questions read left to right
  const box=$('#qopts');box.innerHTML='';sel=null;$('#qConfirm').hidden=true;cur.opts.forEach((tx,i)=>{const b=document.createElement('button');b.className='opt';b.dir=qEn()?'ltr':'rtl';const n=document.createElement('i');n.textContent=i+1;const s=document.createElement('span');s.textContent=tx;b.append(n,s);b.onclick=()=>choose(i);box.appendChild(b);});gone.clear();pw();if(typeof calcSync==='function')calcSync(cur);if(typeof qrReset==='function')qrReset();}
 function choose(i){if(done||gone.has(i)||(G.q&&G.q.hold))return;if(!ST.confirmAns){fin(i);return;}sel=i;SND.play('select');[...$('#qopts').children].forEach((b,k)=>b.classList.toggle('sel',k===i));const c=$('#qConfirm');c.textContent=t('confirm');c.hidden=false;}
 function confirmA(){if(sel!=null&&!done)fin(sel);}
 function fin(i,timeout){if(done)return;done=true;clearInterval(iv);const ok=i===cur.ans;$('#qConfirm').hidden=true;
  [...$('#qopts').children].forEach((b,k)=>{b.disabled=true;b.classList.remove('sel');const bd=b.firstChild;
   if(k===cur.ans&&(ok||ST.showCorrect)){b.classList.add('good');if(ST.symbols)bd.textContent='✓';}else if(k===i){b.classList.add('bad');if(ST.symbols)bd.textContent='✗';}});
  SND.play(ok?'correct':'wrong');buzz(ok?25:[40,50,40]);pw();
  const L=[[ok?'g':'b',timeout?t('r_to'):ok?t('r_ok',elapsed.toFixed(1)):t('r_bad')]].concat(o.afterAnswer?o.afterAnswer({correct:ok,time:ok?elapsed:Infinity}):[]);
  const r=$('#qres');r.innerHTML=L.map(x=>'<div class="'+x[0]+'">'+esc(x[1])+'</div>').join('');r.hidden=false;
  const nb=$('#qNext');nb.textContent=t('next');nb.hidden=false;nb.focus();if(typeof qrAnswered==='function')qrAnswered(cur);
  G.qnext=()=>{G.qnext=null;G.q=null;m.hidden=true;G.mode=null;G.pending=null;resolve({correct:ok,time:elapsed});};}
 const EFF={fifty:()=>{shuffle([0,1,2,3].filter(x=>x!==cur.ans)).slice(0,2).forEach(x=>{gone.add(x);const b=$('#qopts').children[x];b.disabled=true;b.classList.add('gone');if(sel===x){sel=null;$('#qConfirm').hidden=true;}});},
  time:()=>{left+=10;total=Math.max(total,left);},skip:()=>{cur=pickQ(cur.diff);render();}};
 G.q={hold:false,refresh:()=>pw(),choose:i=>choose(i),confirm:confirmA,power:k=>{if(done||!ST.showHints||G.q.hold||!EFF[k])return;if(k==='fifty'&&gone.size)return;
  if(me.pow[k]>0){me.pow[k]--;EFF[k]();SND.play('power');pw();return;}
  // match charges used up: buy one more use with ARKAN (server-validated; first purchase of each tool is free)
  if(typeof akBuy!=='function'){pw();return;}
  const q=G.q;akBuy(k,{hold:v=>{q.hold=v;pw();}}).then(ok=>{if(ok&&!done&&G.q===q){EFF[k]();SND.play('power');}pw();});}};
 render();});}
function runNext(){const f=G&&G.qnext;if(f)f();}
function runNext(){const f=G&&G.qnext;if(f)f();}
// ---------- turns ----------
const skipAct=p=>({turnNo:G.turnNo,p:p.id,kind:'skip',tile:null,ok:false,c:0,n:0});
// one main action per turn: claim a neutral hex / attack an enemy hex / challenge the Green Castle
async function resolveAction(att,idx){const tt=G.map.tiles[idx],def=tt.owner>=0?G.players[tt.owner]:null,isC=tt.kind==='center',kind=isC?'challenge':def?'attack':'claim',steps=isC?chalSteps():[tileDiff(tt)];let c=0,n=0;
 G.focus=idx;cam.tx=tt.x;cam.ty=tt.cy;
 let dc=0,dn=0,ok=null;
 if(kind==='attack'&&!(def.remote&&Net.on)&&!att.remote){ // duel: both contenders answer the SAME question, the faster correct answer wins the land
  const q=pickQ(steps[0]),hA=att.human,hD=def.human,sa=hA?null:aiAnswer(q.diff),sd=hD?null:aiAnswer(q.diff);let ra=sa,rd=sd;
  if(hA||hD){await sleep(300);const other=hA?def:att,simO=hA?sd:sa;
   await ask(q,{mode:hA?'attack':'defend',att,def,afterAnswer:r=>{const me={ok:r.correct,time:r.correct?r.time:Infinity};if(hA)ra=me;else rd=me;const A=ra,D=rd;ok=A.ok&&(!D.ok||A.time<D.time);
    const L=[['',simO.ok?t('r_opp_ok',other.name,simO.time.toFixed(1)):t('r_opp_bad',other.name)]];
    if(hA)L.push(ok?['g',t('r_atk_ok')]:['b',t(A.ok?'r_duel_slow':'r_atk_fail')]);else L.push(ok?['b',t('r_def_lost')]:['g',t('r_def_won')]);return L;}});}
  else{ok=ra.ok&&(!rd.ok||ra.time<rd.time);toast(t('t_atk_pre',att.name,def.name),1500);await sleep(1300);}
  n=1;c=ra.ok?1:0;dn=1;dc=rd.ok?1:0;}
 else if(att.human){await sleep(300);
  for(let k=0;k<steps.length;k++){const q=pickQ(steps[k]),last=k===steps.length-1;
   const r=await ask(q,{mode:kind,def,att,step:k+1,of:steps.length,afterAnswer:r=>[r.correct?(last?['g',t(kind==='claim'?'r_new':'r_chal_win')]:['g',t('r_chal_next',k+2,steps.length)]):['b',t(kind==='claim'?'r_nonew':'r_chal_fail')]]});
   n++;if(r.correct)c++;else break;}}
 else{toast(isC?t('t_chal_try',att.name):t('t_try0',att.name),1500);
  for(let k=0;k<steps.length;k++){n++;if(aiAnswer(steps[k]).ok)c++;else break;}await sleep(1300);}
 return{turnNo:G.turnNo,p:att.id,kind,tile:idx,ok:ok===null?c===steps.length:ok,c,n,dc,dn};}
// the ONLY place where an action changes game state (local, AI and remote actions all go through here)
function commit(a){const p=G.players[a.p],tt=a.tile!=null?G.map.tiles[a.tile]:null;p.correct+=a.c||0;p.asked+=a.n||0;a.prevOwner=tt?tt.owner:-1;if(a.dn&&a.prevOwner>=0){const d=G.players[a.prevOwner];d.correct+=a.dc||0;d.asked+=a.dn;}const before=terrCount(p);
 if(tt&&a.ok){tt.prev=tt.owner;tt.chg=performance.now();tt.owner=p.id;if(a.kind==='attack')p.atk++;else if(a.kind==='challenge')p.chal++;
  if(a.kind==='challenge'&&before>=WIN_TERR)G.win={type:'strategic',p:p.id};}
 G.hist.push({turnNo:a.turnNo,p:a.p,kind:a.kind,tile:a.tile,ok:a.ok});}
function announce(a,p,tt){const def=a.prevOwner>=0?G.players[a.prevOwner]:null,me=G.players[0];
 if(a.kind==='skip'){toast(t('n_skip',p.name),1300);return;}
 if(a.ok){burst(tt,p.color,a.kind==='challenge'?64:28);buzz(60);Voice.capture(p,def);if(a.kind!=='challenge')floatText(tt,'+10','#ffd24a');
  if(a.kind==='challenge'){G.crown={i:a.tile,col:p.color,t0:performance.now()};SND.play('win');toast(t('n_chal_ok',p.name),2800);$('#toast').insertAdjacentHTML('afterbegin',kcCrown()+' ');}
  else if(a.kind==='attack')toast(p===me?t('n_win_atk'):def===me?t('n_lost',p.name):t('n_atk_ok',p.name,def.name),2200);
  else toast(p===me?t('r_new'):t('n_claim_ok',p.name),1800);}
 else{SND.play('wrong');floatText(tt,'✗','#ff6a5a');
  if(a.kind==='challenge')toast(t('n_chal_no',p.name),2200);
  else if(a.kind==='attack')toast(p===me?t('r_atk_fail'):def===me?t('n_def',p.name):t('n_atk_no',p.name,def.name),2200);
  else toast(p===me?t('r_nonew'):t('n_claim_no',p.name),1600);}}
async function applyAct(a){const p=G.players[a.p],tt=a.tile!=null?G.map.tiles[a.tile]:null;commit(a);if(!a.remote)Net.emit(a);G.focus=-1;updateHud();announce(a,p,tt);saveGame();await sleep(a.kind==='challenge'&&a.ok?2600:900);}
async function playTurn(p){G.turn=p.id;G.tLeft=CFG('turnTime')+(p.remote&&Net.on?5:0);G.timerOn=true;updateHud();setTurnStatus(p);SND.play('turn');const tg=targetsFor(p);let act;
 if(p.remote&&Net.on){act=await new Promise(res=>{G.remoteWait=res;G.onTimeout=()=>{G.remoteWait=null;res(skipAct(p));};if(window.__netPoll)setTimeout(window.__netPoll,0);});act.remote=true;}
 else if(!tg.length){toast(t('notargets',p.name));await sleep(900);act=skipAct(p);}
 else if(p.human){const idx=await humanPick(tg);G.timerOn=false;act=idx==null?skipAct(p):await resolveAction(p,idx);}
 else{await sleep(900);const idx=aiPick(p,tg);G.focus=idx;const tt=G.map.tiles[idx];cam.tx=tt.x;cam.ty=tt.cy;await sleep(800);G.timerOn=false;act=await resolveAction(p,idx);}
 G.timerOn=false;G.onTimeout=null;await applyAct(act);}
function advance(){G.turnNo++;G.turn=(G.turn+1)%G.players.length;if(seatOf(G.turn)===0)G.round++;if(G.round>G.maxRounds)G.over=true;}
async function gameLoop(){const id=G.id;try{saveGame();
 while(G&&G.id===id){await playTurn(G.players[G.turn]);if(G.win)return endGame();advance();if(G.over)return endGame();saveGame();updateHud();}
 }catch(e){if(e!=='abort')console.error(e);}}
// turn countdown (auto-advance when it reaches zero)
let _tcT=performance.now();
setInterval(()=>{const now=performance.now(),dt=Math.min(.5,(now-_tcT)/1000);_tcT=now;if(!G||G.demo)return;const e=$('#turnClock');
 if(G.timerOn&&!G.paused&&G.mode!=='q'&&G.mode!=='end'){G.tLeft-=dt;if(G.tLeft<=0&&G.onTimeout){const f=G.onTimeout;G.onTimeout=null;G.tLeft=0;f();}}
 if(e){const v=G.timerOn?Math.max(0,Math.ceil(G.tLeft)):0;e.textContent=G.timerOn?'⏱ '+v:'';e.classList.toggle('low',G.timerOn&&v<=5);}},250);
// ---------- stats (separate from settings) ----------
function loadStats(){try{return Object.assign({games:0,wins:0,best:0,correct:0,asked:0},JSON.parse(localStorage.getItem('qk-stats')||'null')||{});}catch(e){return{games:0,wins:0,best:0,correct:0,asked:0};}}
function saveStats(s){try{localStorage.setItem('qk-stats',JSON.stringify(s));}catch(e){}}
function ranking(){return G.players.map(p=>({p,s:scoreOf(p),n:terrCount(p)})).sort((a,b)=>b.s-a.s||b.n-a.n||a.p.id-b.p.id);}
function endGame(){G.mode='end';G.timerOn=false;G.selectable=new Set();G.focus=-1;showCard(null);updateHud();clearSave();
 const rk=ranking(),me=G.players[0],win=G.win?G.players[G.win.p]:rk[0].p,won=win===me,ms=scoreOf(me);
 const S=loadStats();S.games++;if(won)S.wins++;S.best=Math.max(S.best,ms);S.correct+=me.correct;S.asked+=me.asked;saveStats(S);
 $('#endTitle').textContent=won?t('e_win'):t('e_end');
 $('#endBody').innerHTML='<p class="sub endsub">'+esc(G.win?t('e_strat',win.name):t('e_points',win.name))+'</p>'+rk.map((r,i)=>'<div class="rk" style="--c:'+r.p.color+'"><div class="rank"><span>'+(i+1)+'</span><b>'+(ST.symbols?PGLYPH[r.p.id]+' ':'')+esc(r.p.name)+'</b><span>'+t('pts',r.s)+'</span></div><p class="sub">'+t('pts_break',r.n,r.p.atk,r.p.chal)+'</p></div>').join('')+'<p class="sub endsub">'+t('e_stat',me.correct,me.asked)+'</p>';
 SND.play(won?'win':'lose');$('#endModal').hidden=false;if(!G.demo&&window.pgEnd)window.pgEnd(rk,me,won,ms).then(()=>{if(ONLINE&&window.onlineEnd)window.onlineEnd(rk,me,won,ms);},()=>{if(ONLINE&&window.onlineEnd)window.onlineEnd(rk,me,won,ms);});else if(ONLINE&&window.onlineEnd)window.onlineEnd(rk,me,won,ms);}
