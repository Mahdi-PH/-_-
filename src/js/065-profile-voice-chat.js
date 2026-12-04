// ===== Profile / Tap screen / Hero voices / Quick chat =====
const AVATARS=[['🦁','#c9302c','#7a1410'],['🐺','#5b6b86','#2a3447'],['🦅','#c58a2a','#6b4208'],['🐉','#2e9e5b','#115a2f'],['🛡️','#2a74e8','#0d3f9e'],['⚔️','#7b7f8a','#383c46'],['👑','#e6b422','#8a5d0b'],['🏰','#8e6bd8','#47267f'],['🏹','#3aa17e','#145a43'],['🧙','#7a4cc2','#33156b'],['🔥','#ef7a1a','#8f3306'],['🌟','#26a7c9','#0c5875']];
const Profile={key:'qk-profile',data:null,
 load(){try{this.data=JSON.parse(localStorage.getItem(this.key)||'null');}catch(e){this.data=null;}return this.data;},
 exists(){return !!(this.data&&this.data.name&&this.data.user);},
 paintAv(el,p){p=p||this.data||{};el.textContent='';el.style.removeProperty('--avbg');
  if(p.img){const i=new Image();i.alt='';i.src=p.img;el.appendChild(i);}
  else{const a=AVATARS[p.av==null?0:p.av]||AVATARS[0];if(a[3]){const i=new Image();i.alt='';i.className=(a[4]||'avart')+(a[5]?' avw':'');if(a[5])i.style.setProperty('--w','url("'+a[5]+'")');i.src=a[3];el.appendChild(i);}else el.textContent=a[0];el.style.setProperty('--avbg','linear-gradient(135deg,'+a[1]+','+a[2]+')');}},
 mini(){const p=this.data;if(!p)return'';const a=AVATARS[p.av==null?0:p.av]||AVATARS[0];
  return'<span class="av" style="--s:20px;'+(p.img?'':'--avbg:linear-gradient(135deg,'+a[1]+','+a[2]+')')+'">'+(p.img?'<img alt="" src="'+p.img+'">':a[0])+'</span> ';},
 paint(){const p=this.data;if(!p)return;this.paintAv($('#mAv'),p);$('#mName').textContent=p.name;$('#mUser').textContent='@'+p.user;}};
// Server hook: assign ProfileService.remote={check(u),save(p)} later for real uniqueness.
const ProfileService={remote:null,reserved:['admin','root','system','moderator','null','castles','knowledge','qk','support'],
 async check(u){if(!/^[a-z][a-z0-9_]{2,15}$/.test(u))return{ok:false,why:'pf_u_bad'};
  if(this.remote)try{return await this.remote.check(u);}catch(e){}
  if(this.reserved.includes(u))return{ok:false,why:'pf_u_taken'};return{ok:true};},
 async save(p){if(this.remote)try{await this.remote.save(p);}catch(e){}try{localStorage.setItem(Profile.key,JSON.stringify(p));}catch(e){}Profile.data=p;ST.name=p.name;saveST();}};
Profile.load();if(Profile.data)ST.name=Profile.data.name;
const PF={draft:null,from:'tap',tm:0,ok:{name:false,user:false}};
function openProfile(from){PF.from=from;const d=Profile.data||{};PF.draft={name:d.name||'',user:d.user||'',av:d.av==null?0:d.av,img:d.img||null};
 show('#tap',0);show('#menu',0);show('#profile',1);$('#pfName').value=PF.draft.name;$('#pfUser').value=PF.draft.user;
 $('#pfBack').hidden=!Profile.exists();pfGrid();pfAv();pfValidate();}
function pfGrid(){$('#pfGrid').innerHTML=AVATARS.map((a,i)=>'<button type="button" role="radio" data-av="'+i+'" aria-checked="'+(!PF.draft.img&&PF.draft.av===i)+'"><span class="av" style="--avbg:linear-gradient(135deg,'+a[1]+','+a[2]+')">'+a[0]+'</span></button>').join('');}
function pfAv(){Profile.paintAv($('#pfAv'),PF.draft);}
function pfSet(id,msg,ok){const m=$(id);m.textContent=msg||'';m.className='note '+(ok===true?'ok':ok===false?'bad':'');}
function pfValidate(){const n=$('#pfName').value.trim();PF.draft.name=n;PF.ok.name=n.length>=2&&n.length<=14;
 pfSet('#pfNameMsg',PF.ok.name||!n?'':t('pf_n_bad'),PF.ok.name?null:(n?false:null));
 const u=$('#pfUser').value.trim().toLowerCase().replace(/[^a-z0-9_]/g,'');$('#pfUser').value=u;PF.draft.user=u;
 clearTimeout(PF.tm);PF.ok.user=false;pfBtn();
 if(!u){pfSet('#pfUserMsg',t('pf_u_note'));return;}pfSet('#pfUserMsg',t('pf_u_chk'));
 PF.tm=setTimeout(async()=>{const r=await ProfileService.check(u);if($('#pfUser').value!==u)return;PF.ok.user=r.ok;pfSet('#pfUserMsg',r.ok?t('pf_u_ok'):t(r.why),r.ok);pfBtn();},260);}
function pfBtn(){$('#pfSave').disabled=!(PF.ok.name&&PF.ok.user);}
$('#pfName').oninput=pfValidate;$('#pfUser').oninput=pfValidate;
$('#pfGrid').onclick=e=>{const b=e.target.closest('[data-av]');if(!b)return;PF.draft.av=+b.dataset.av;PF.draft.img=null;SND.play('avatar');pfGrid();pfAv();};
$('#pfUpload').onclick=()=>$('#pfFile').click();
$('#pfFile').onchange=e=>{const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),s=Math.min(im.width,im.height);x.drawImage(im,(im.width-s)/2,(im.height-s)/2,s,s,0,0,128,128);PF.draft.img=c.toDataURL('image/jpeg',.82);SND.play('avatar');pfGrid();pfAv();};im.src=r.result;};r.readAsDataURL(f);e.target.value='';};
$('#pfSave').onclick=async()=>{if($('#pfSave').disabled)return;await ProfileService.save(Object.assign({},PF.draft));SND.play('claim');toast(t('pf_saved'));show('#profile',0);show('#menu',1);renderMenu();};
$('#pfBack').onclick=()=>{show('#profile',0);show('#menu',1);};
$('#mProfile').onclick=()=>openProfile('menu');
function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),1800);}
// ---------- Tap to Play ----------
const TAP={t0:performance.now(),run:false,clouds:Array.from({length:7},(_,i)=>({x:Math.random(),y:.06+Math.random()*.5,s:.6+Math.random()*.9,v:.004+Math.random()*.008})),sp:Array.from({length:26},()=>({x:Math.random(),y:Math.random(),r:.6+Math.random()*1.6,p:Math.random()*6})),
 start(){if(this.run)return;this.run=true;requestAnimationFrame(f=>this.loop(f));},
 loop(now){if($('#tap').hidden){this.run=false;return;}this.draw(now);requestAnimationFrame(f=>this.loop(f));},
 draw(now){const cv=$('#tapBg'),dpr=Math.min(devicePixelRatio||1,2),w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;
  if(cv.width!==Math.round(w*dpr)||cv.height!==Math.round(h*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
  const x=cv.getContext('2d');x.setTransform(dpr,0,0,dpr,0,0);const t=(now-this.t0)/1000;
  const g=x.createLinearGradient(0,0,0,h);g.addColorStop(0,'#2b86e6');g.addColorStop(.55,'#78c4f5');g.addColorStop(1,'#d9f1ff');x.fillStyle=g;x.fillRect(0,0,w,h);
  if(MAP_IMG.complete&&MAP_IMG.naturalWidth){const iw=MAP_IMG.naturalWidth,ih=MAP_IMG.naturalHeight,sc=Math.max(w/iw,h/ih)*1.18,dw=iw*sc,dh=ih*sc,ox=Math.sin(t*.12)*w*.025,oy=Math.cos(t*.09)*h*.012-h*.04;
   x.save();x.globalAlpha=.95;x.drawImage(MAP_IMG,(w-dw)/2+ox,(h-dh)/2+oy,dw,dh);x.restore();}
  // light rays
  x.save();x.globalCompositeOperation='screen';const cx=w*.5,cy=h*.46;for(let i=0;i<12;i++){const a=i/12*Math.PI*2+t*.08,wd=.09;x.fillStyle='rgba(255,230,150,'+(.06+.03*Math.sin(t*1.3+i))+')';x.beginPath();x.moveTo(cx,cy);x.arc(cx,cy,Math.max(w,h),a,a+wd);x.fill();}x.restore();
  // clouds
  this.clouds.forEach(c=>{c.x+=c.v*.016;if(c.x>1.25)c.x=-.25;const px=c.x*w,py=c.y*h+Math.sin(t*.5+c.s*5)*5,r=34*c.s*(w<500?.7:1);x.fillStyle='rgba(255,255,255,.88)';x.beginPath();[[0,0,1],[.9,.2,.8],[-.9,.25,.75],[.35,-.45,.8],[-.4,-.3,.7]].forEach(q=>{x.moveTo(px+q[0]*r+r*q[2],py+q[1]*r);x.arc(px+q[0]*r,py+q[1]*r,r*q[2],0,6.3);});x.fill();});
  this.sp.forEach(s=>{const a=.4+.6*Math.abs(Math.sin(t*1.8+s.p));x.fillStyle='rgba(255,236,170,'+a*.8+')';x.beginPath();x.arc(s.x*w,((s.y*h-t*8*s.r)%h+h)%h,s.r,0,6.3);x.fill();});
  // birds
  for(let i=0;i<4;i++){const bx=((t*.03*(1+i*.2)+i*.27)%1.2-.1)*w,by=h*(.16+i*.05)+Math.sin(t*2+i)*8,fl=Math.sin(t*9+i*2)*5;x.strokeStyle='rgba(30,50,90,.7)';x.lineWidth=2;x.beginPath();x.moveTo(bx-9,by+fl);x.quadraticCurveTo(bx-4,by-4,bx,by);x.quadraticCurveTo(bx+4,by-4,bx+9,by+fl);x.stroke();}
  const v=x.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.max(w,h)*.75);v.addColorStop(0,'rgba(5,20,45,0)');v.addColorStop(1,'rgba(5,20,45,.55)');x.fillStyle=v;x.fillRect(0,0,w,h);}};
function bootAudio(){try{SND.init();SND.resume();SND.musicStart();}catch(e){}}
['pointerdown','touchstart','keydown','click'].forEach(ev=>document.addEventListener(ev,function f(e){if(e&&e.target&&e.target.closest&&e.target.closest('#ktTitle'))return;bootAudio();if(SND.ctx&&SND.ctx.state==='running')document.removeEventListener(ev,f,true);},true));
function showTap(){bootAudio();['#menu','#profile','#setup','#exitScr'].forEach(s=>show(s,0));show('#tap',1);TAP.start();}
$('#tapPlay').onclick=()=>{SND.init();SND.resume();SND.musicStart();SND.play('tap');setTimeout(()=>{if(Profile.exists()){show('#tap',0);show('#menu',1);renderMenu();}else openProfile('tap');},260);};
$('#exBack').onclick=()=>{showTap();SND.musicStart();};
function openStats(){const S=loadStats();const rows=[['games',t('st_games'),S.games],['wins',t('st_wins'),S.wins],['best',t('st_best'),S.best],['acc',t('st_acc'),S.asked?Math.round(S.correct/S.asked*100)+'%':'—'],['rate',t('stx_rate'),S.games?Math.round(S.wins/S.games*100)+'%':'—'],['ans',t('stx_ans'),S.correct],['tot',t('stx_total'),S.asked]];
 $('#statsBody').innerHTML='<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px">'+rows.map(r=>'<div class="stat">'+(STIC[r[0]]||'')+'<b>'+r[2]+'</b><span>'+r[1]+'</span></div>').join('')+'</div>';show('#statsModal',1);}
$('#statsX').onclick=$('#statsClose').onclick=()=>show('#statsModal',0);
// ---------- Hero voices ----------
const HEROES=[
{id:'knight',icon:'🛡️',pitch:.7,rate:.92,f0:105,vw:'o',ar:'الفارس الشجاع',en:'Brave Knight',dAr:'صوت عميق وحازم',dEn:'Deep and steady',
 L:{claim:{ar:['هذه الأرض صارت لنا!','رفعنا الراية هنا!','أرض جديدة للمملكة!'],en:['This land is ours!','The banner flies here!','New ground for the realm!']},
    conquer:{ar:['سقطت قلعتكم!','لا مفرّ أمام سيفي!','انتصرنا يا رجال!'],en:['Your stronghold has fallen!','None can face my blade!','Victory, men!']}}},
{id:'queen',icon:'👸',pitch:1.45,rate:1.02,f0:300,vw:'e',ar:'الملكة الحكيمة',en:'Wise Queen',dAr:'صوت ملكي هادئ',en:'Wise Queen',dEn:'Calm and regal',
 L:{claim:{ar:['بحكمةٍ نتوسّع.','أرض جديدة تحت رايتنا.','المملكة تكبر!'],en:['We grow with wisdom.','New land beneath our crown.','The realm expands!']},
    conquer:{ar:['خضع العرش لنا!','العلم تنتصر!','سلّموا الراية!'],en:['The throne yields to us!','Knowledge prevails!','Surrender your banner!']}}},
{id:'archer',icon:'🏹',pitch:1.15,rate:1.12,f0:200,vw:'a',ar:'الرامي السريع',en:'Swift Archer',dAr:'صوت خفيف وسريع',dEn:'Light and quick',
 L:{claim:{ar:['أصبت الهدف!','وصلنا قبلهم!','الأرض لي!'],en:['Right on target!','We got there first!','Mine now!']},
    conquer:{ar:['سهمي لا يخطئ!','سقطوا من أول رمية!','انسحبوا الآن!'],en:['My arrow never misses!','Down in one shot!','Fall back now!']}}},
{id:'wizard',icon:'🧙',pitch:.9,rate:.85,f0:150,vw:'u',ar:'الساحر العليم',en:'Wise Wizard',dAr:'صوت غامض ومهيب',dEn:'Mysterious and grand',
 L:{claim:{ar:['بسحر المعرفة تُفتح الأبواب.','الأرض تنحني للعلم.','تمّت التعويذة!'],en:['Knowledge opens every gate.','The land bows to wisdom.','The spell is cast!']},
    conquer:{ar:['اختفت قلعتكم كالدخان!','تعويذتي أقوى!','انحنوا للمعرفة!'],en:['Your castle vanishes like smoke!','My spell is stronger!','Bow to knowledge!']}}}];
HEROES[1].dAr='صوت ملكي هادئ';
function flashFx(c){const f=$('#flash');if(!f||(typeof reduced==='function'&&reduced()))return;f.style.setProperty('--fc',c);f.classList.remove('on');void f.offsetWidth;f.classList.add('on');}
const Voice={vs:[],init(){if(!('speechSynthesis' in window))return;const f=()=>{this.vs=speechSynthesis.getVoices()||[];};f();try{speechSynthesis.addEventListener('voiceschanged',f);}catch(e){}},
 hero(id){return HEROES.find(h=>h.id===(id||ST.hero))||HEROES[0];},
 voice(){const p=LANG==='en'?'en':'ar';return this.vs.find(v=>v.lang&&v.lang.toLowerCase().startsWith(p))||null;},
 say(h,kind,force){if(!force&&(!ST.voiceOn||ST.mute))return;SND.init();SND.resume();const ar=h.L[kind][LANG]||h.L[kind].ar,line=ar[Math.floor(Math.random()*ar.length)],v=this.voice();
  if(v&&'speechSynthesis' in window){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(line);u.voice=v;u.lang=v.lang;u.pitch=h.pitch;u.rate=h.rate*(kind==='conquer'?1.08:1);u.volume=Math.min(1,ST.voiceVol*(ST.masterVol==null?1:ST.masterVol));speechSynthesis.speak(u);return;}catch(e){}}
  if(SND.ctx){const t=SND.ctx.currentTime+.05,v2=.3*ST.voiceVol;SND.shout(h.f0,t,.38,v2,h.vw);if(kind==='conquer')SND.shout(h.f0*1.25,t+.34,.5,v2,h.vw==='a'?'o':'a');}},
 capture(att,def){if(!att.human){SND.play('capture');if(def&&def.human)flashFx('rgba(255,90,90,.45)');Chat.react(att,def,false);return;}SND.play(def?'conquer':'claim');flashFx(def?'rgba(255,120,90,.5)':'rgba(255,214,102,.55)');Chat.react(att,def,true);},
 preview(id){const h=this.hero(id);this.say(h,'claim',true);},
 listHTML(){const note=this.voice()?t('v_note_ok'):t('v_note_none');
  return'<div class="item col"><div class="tx"><b>'+t('s_hero')+'</b><small>'+t('d_hero')+'</small></div><div class="heroes" role="radiogroup">'+HEROES.map(h=>'<div class="hero" role="radio" aria-checked="'+(ST.hero===h.id)+'"><span class="hi">'+h.icon+'</span><span class="ht"><b>'+h[LANG]+'</b><small>'+(LANG==='en'?h.dEn:h.dAr)+'</small></span><button type="button" data-hp="'+h.id+'">▶ '+t('h_preview')+'</button><button type="button" class="'+(ST.hero===h.id?'':'pick')+'" data-hs="'+h.id+'">'+(ST.hero===h.id?t('h_picked'):t('h_pick'))+'</button></div>').join('')+'</div><small class="note">'+note+'</small></div>';}};
Voice.init();
document.addEventListener('click',e=>{const p=e.target.closest('[data-hp]'),s=e.target.closest('[data-hs]');if(p){SND.init();SND.resume();Voice.preview(p.dataset.hp);}if(s){setVal('hero',s.dataset.hs);renderSettings(true);Voice.preview(s.dataset.hs);}});
// ---------- Quick chat (transport-ready for online) ----------
const CHAT={greet:[['hi','مرحبًا بالجميع! 👋','Hello everyone! 👋'],['gl','بالتوفيق للجميع!','Good luck all!'],['rdy','أنا جاهز!','I am ready!']],
 taunt:[['bring','أرني ما عندك!','Show me what you have!'],['mine','هذه الأرض لي!','That land is mine!'],['fear','احذروا قلعتي!','Beware my castle!']],
 cheer:[['go','هيا، تستطيع!','Come on, you can do it!'],['nice','محاولة جيدة!','Nice try!'],['again','لا تستسلم!','Never give up!']],
 react:[['wow','😮 واو!','😮 Wow!'],['haha','😂 ههه','😂 Haha'],['oops','😅 يا للأسف','😅 Oops']],
 congrats:[['gg','أحسنت! 👏','Well played! 👏'],['wp','فوز مستحق!','Well deserved!'],['gj','عمل رائع!','Great job!']]};
// ---------- Voice-line library (user-supplied recordings, played as-is) ----------
const VL={items:__VOICE_LIB__,buf:{},cur:null,ld:{},
 get(id){return this.items.find(v=>v.id===id);},
 list(g){return this.items.filter(v=>v.gender===g);},
 dec(id){const v=this.get(id);if(!v)return Promise.reject();if(this.buf[id])return Promise.resolve(this.buf[id]);if(this.ld[id])return this.ld[id];
  SND.init();
  // inlined builds carry the voice as base64; the web site loads the file on first use (then it is cached)
  const raw=v.src.startsWith('data:')?Promise.resolve().then(()=>{const bin=atob(v.src.split(',')[1]),u=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u[i]=bin.charCodeAt(i);return u.buffer;})
   :fetch(v.src).then(r=>{if(!r.ok)throw new Error('voice '+r.status);return r.arrayBuffer();});
  return this.ld[id]=raw.then(buf=>new Promise((res,rej)=>SND.ctx.decodeAudioData(buf,x=>{this.buf[id]=x;res(x);},rej))).catch(e=>{delete this.ld[id];throw e;});},
 async play(id,force){if(ST.mute&&!force)return 0;try{SND.init();SND.resume();const b=await this.dec(id);this.stop();const c=SND.ctx,src=c.createBufferSource(),g=c.createGain();src.buffer=b;g.gain.value=Math.max(.15,Math.min(1,ST.voiceVol*1.1));src.connect(g);g.connect(SND.sfx);src.start();this.cur=src;src.onended=()=>{if(this.cur===src)this.cur=null;document.querySelectorAll('.vplay.on').forEach(e=>e.classList.remove('on'));};return b.duration;}catch(e){return 0;}},
 stop(){if(this.cur){try{this.cur.stop();}catch(e){}this.cur=null;}}};
const Chat={transport:null,tab:'greet',open:false,last:0,lastV:-9999,lastAiV:0,seq:0,
 find(id){for(const c in CHAT){const m=CHAT[c].find(x=>x[0]===id);if(m)return m;}return null;},
 apply(){const on=!!ST.chatOn&&inGame();$('#chatBtn').hidden=!on;if(!on){this.close();$('#chatFeed').innerHTML='';}},
 render(){$('#chatTabs').innerHTML=Object.keys(CHAT).concat(['vm','vf']).map(c=>'<button role="tab" data-ct="'+c+'" aria-selected="'+(c===this.tab)+'">'+t('ch_'+c)+'</button>').join('');
  if(this.tab==='vm'||this.tab==='vf'){const cd=performance.now()-this.lastV<4000;$('#chatMsgs').innerHTML=VL.list(this.tab==='vm'?'m':'f').map(v=>'<div class="vrow"><button type="button" class="vplay" data-vp="'+v.id+'" aria-label="'+t('v_prev')+'">▶</button><button type="button" class="vsend" data-vs="'+v.id+'"'+(cd?' disabled':'')+' title="'+t('v_send')+'"><b dir="auto">'+esc(v.title)+'</b>'+(v.voice?'<small>'+esc(v.voice)+'</small>':'')+'</button></div>').join('');return;}
  const cd=performance.now()-this.last<2500;$('#chatMsgs').innerHTML=CHAT[this.tab].map(m=>'<button type="button" data-cm="'+m[0]+'"'+(cd?' disabled':'')+'>'+(LANG==='en'?m[2]:m[1])+'</button>').join('');},
 toggle(){this.open?this.close():(this.open=true,this.render(),show('#chatPanel',1));},close(){this.open=false;show('#chatPanel',0);},
 send(id){if(performance.now()-this.last<2500){toast(t('ch_cool'));return;}this.last=performance.now();const m={uid:'l'+(++this.seq),from:0,id,cat:this.tab,ts:Date.now()};
  if(this.transport)try{this.transport.send(m);}catch(e){}this.receive(m);this.close();SND.play('chat');
  // AI answers sometimes
  if(G&&!G.demo&&Math.random()<.5){const ai=G.players.filter(p=>!p.human&&p.alive);if(ai.length){const p=ai[Math.floor(Math.random()*ai.length)],ans={greet:['hi','gl'],taunt:['bring','fear','haha'],cheer:['nice','gj'],react:['haha','wow'],congrats:['gg','wp']}[this.tab]||['gl'];setTimeout(()=>this.receive({from:p.id,id:ans[Math.floor(Math.random()*ans.length)]}),1100+Math.random()*900);}}},
 sendVoice(id){if(performance.now()-this.lastV<4000){toast(t('ch_cool'));return;}this.lastV=performance.now();VL.stop();
  const m={uid:'v'+(++this.seq),from:0,kind:'voice',id,ts:Date.now(),at:Date.now()};if(this.transport)try{this.transport.send(m);}catch(e){}this.receive(m);this.close();},
 receive(m){if(!ST.chatOn||!G||G.demo)return;
  if(m.kind==='voice'){const v=VL.get(m.id),p=G.players[m.from];if(!v||!p)return;const d=m.at?Math.max(0,m.at-Date.now()):0;
   setTimeout(()=>{VL.play(m.id);this.bubble(p,'🔊 '+v.title,true);},d);return;}const x=this.find(m.id),p=G.players[m.from];if(!x||!p)return;
  const f=$('#chatFeed'),d=document.createElement('div');d.className='cbub';d.style.setProperty('--c',p.color);
  const av=document.createElement('span');av.className='av';if(p.human)Profile.paintAv(av);else{av.textContent=['🤖','🦊','🐻'][p.id%3];av.style.setProperty('--avbg','linear-gradient(135deg,'+p.color+',#0b2a52)');}
  const b=document.createElement('b');b.textContent=p.name+':';const s=document.createElement('span');s.textContent=LANG==='en'?x[2]:x[1];d.append(av,b,s);f.appendChild(d);while(f.children.length>3)f.firstChild.remove();
  if(!p.human){SND.play('chat');const cb=$('#chatBtn');cb.classList.remove('ping');void cb.offsetWidth;cb.classList.add('ping');}setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),400);},3600);},
 bubble(p,text){const f=$('#chatFeed'),d=document.createElement('div');d.className='cbub';d.style.setProperty('--c',p.color);
  const av=document.createElement('span');av.className='av';if(p.human)Profile.paintAv(av);else{av.textContent=['🤖','🦊','🐻'][p.id%3];av.style.setProperty('--avbg','linear-gradient(135deg,'+p.color+',#0b2a52)');}
  const b=document.createElement('b');b.textContent=p.name+':';const s=document.createElement('span');s.textContent=text;s.dir='auto';d.append(av,b,s);f.appendChild(d);while(f.children.length>3)f.firstChild.remove();
  setTimeout(()=>{d.classList.add('out');setTimeout(()=>d.remove(),400);},3600);},
 aiVoice(p){const now=Date.now();if(now-this.lastAiV<20000||VL.cur)return;this.lastAiV=now;const pool=VL.list(p.id%2?'f':'m'),v=pool[Math.floor(Math.random()*pool.length)];if(v)setTimeout(()=>this.receive({from:p.id,kind:'voice',id:v.id,at:Date.now()}),900);},
 react(att,def,human){if(!G||G.demo||!ST.chatOn||Math.random()>.35)return;const ai=G.players.filter(p=>!p.human&&p.alive);if(!ai.length)return;
  let from,id;if(human&&def&&def.alive!==false&&!def.human){from=def;id=['oops','wow','taunt'][Math.floor(Math.random()*3)];if(id==='taunt')id='mine';}
  else if(!human){from=att;id=def&&def.human?'fear':['gl','haha','mine'][Math.floor(Math.random()*3)];}else{from=ai[Math.floor(Math.random()*ai.length)];id='wow';}
  if(Math.random()<.3&&from&&!from.human){this.aiVoice(from);return;}
  setTimeout(()=>this.receive({from:from.id,id}),700+Math.random()*600);}};
$('#chatBtn').onclick=e=>{e.stopPropagation();Chat.toggle();};
$('#chatTabs').onclick=e=>{const b=e.target.closest('[data-ct]');if(!b)return;Chat.tab=b.dataset.ct;SND.play('click');Chat.render();};
$('#chatMsgs').onclick=e=>{const b=e.target.closest('[data-cm]');if(b&&!b.disabled)Chat.send(b.dataset.cm);
 const pv=e.target.closest('[data-vp]');if(pv){document.querySelectorAll('.vplay.on').forEach(x=>x.classList.remove('on'));pv.classList.add('on');VL.play(pv.dataset.vp,true);return;}
 const vs=e.target.closest('[data-vs]');if(vs&&!vs.disabled)Chat.sendVoice(vs.dataset.vs);};
document.addEventListener('pointerdown',e=>{if(Chat.open&&!e.target.closest('#chatPanel,#chatBtn'))Chat.close();});

const TEAMS=[{c0:'#7cc4ff',c1:'#2f8cf0',c2:'#0c3b94',e:'<path d="M3 18 2 7l5 4 5-8 5 8 5-4-1 11zM4 20h16v2H4z"/>'},
 {c0:'#ff9a90',c1:'#e0453a',c2:'#7d1410',e:'<path d="M4 3l9 9-1.5 1.5L2.5 4.5zM20 3l-9 9 1.5 1.5L21.5 4.5zM6 14l4 4-2 2-4-4zM18 14l-4 4 2 2 4-4z"/>'},
 {c0:'#d9a8ff',c1:'#9a4be0',c2:'#3d1680',e:'<path d="M12 2c2.2 3 3 5.200 0 9-3-3.800-2.200-6 0-9zM4.500 9c3-1 5.500.2 7.500 3.500-3.200 1-6.200.8-7.500-3.500zM19.500 9c-3-1-5.500.2-7.500 3.500 3.200 1 6.200.8 7.500-3.500zM8 21l4-6 4 6z"/>'},
 {c0:'#ffe28a',c1:'#e8a91c',c2:'#7a4d06',e:'<path d="M12 2l2.9 6.2 6.6.7-5 4.5 1.5 6.6L12 16.6 6 20l1.5-6.6-5-4.5 6.6-.7z"/>'}];
const AI_AV=['🤴','🧔','👸','🧙'],LAND_SVG='<svg viewBox="0 0 24 24"><path d="M3 21V9l3 2V6l3 2V4l3 3 3-3v4l3-2v5l3-2v12z"/></svg>';
const PSC={};
function panelHTML(p){const T=TEAMS[seatOf(p.id)%4];   // the seat decides the colour (same as the castle and the board), not the local list order
 const av=p.human?(()=>{const d=Profile.data||{},a=AVATARS[d.av==null?0:d.av]||AVATARS[0];return'<span class="av" style="'+(d.img?'':'--avbg:linear-gradient(135deg,'+a[1]+','+a[2]+')')+'">'+(d.img?'<img alt="" src="'+d.img+'">':a[0])+'</span>';})()
  :'<span class="av" style="--avbg:linear-gradient(135deg,'+T.c1+','+T.c2+')">'+AI_AV[p.id%4]+'</span>';
 const n=terrCount(p),sc0=scoreOf(p),was=(PSC[p.id]),bump=was!==undefined&&was!==sc0;PSC[p.id]=sc0;
 return'<div class="pn'+(G.turn===p.id&&p.alive?' on':'')+(p.alive?'':' dead')+'" style="--c0:'+T.c0+';--c1:'+T.c1+';--c2:'+T.c2+'" title="'+esc(p.name)+'"><span class="pav">'+av+'<i class="emb"><svg viewBox="0 0 24 24">'+T.e+'</svg></i></span><span class="tx"><span class="nm">'+esc(p.name)+(p.alive?'':' ✕')+'</span><span class="st"><span class="sc">'+scoreOf(p)+'</span><span class="ln" aria-label="'+t('lands',n)+'">'+LAND_SVG+n+'</span></span></span></div>';}
