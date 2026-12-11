// ---------- UI layer: menu, settings, help ----------
function show(s,v){$(s).hidden=!v;}
function confirmDlg(msg){return new Promise(res=>{$('#dlgText').textContent=msg;show('#dlg',1);$('#dlgOk').focus();const fin=v=>{show('#dlg',0);$('#dlgOk').onclick=$('#dlgNo').onclick=null;confirmDlg.close=null;res(v);};$('#dlgOk').onclick=()=>fin(true);$('#dlgNo').onclick=()=>fin(false);confirmDlg.close=()=>fin(false);});}
const inGame=()=>!!(G&&!G.demo);
function hudVis(){show('#zoomBtns',inGame()&&ST.zoomBtns&&$('#hudTop').hidden===false);$('#roundChip').hidden=!ST.showProgress;if(typeof Chat!=='undefined')Chat.apply();}
const STIC={'games': '<svg viewBox="0 0 24 24"><path d="M4 3l9 9M20 3l-9 9M3 20l4-4M21 20l-4-4M6.5 14.5l3 3M17.5 14.5l-3 3M7 17l-3 3M17 17l3 3" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>', 'wins': '<svg viewBox="0 0 24 24"><path d="M7 3h10v6a5 5 0 0 1-10 0zM7 5H3c0 4 1.5 5.5 4 6M17 5h4c0 4-1.5 5.5-4 6M12 14v4M8 21h8M9 18h6" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg>', 'best': '<svg viewBox="0 0 24 24"><path d="M3 21h18M5 21V13h4v8M10 21V8h4v13M15 21V3h4v18" fill="currentColor" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>', 'acc': '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="2.4"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/></svg>'};
const STAR_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z" fill="currentColor"/></svg>';
const SOUND_SVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path class="w" d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
function renderMenu(){const S=loadStats();$('#mBest').innerHTML=STAR_SVG+'<span>'+S.best+'</span>';Profile.paint();$('#mSetTop').innerHTML='<svg viewBox="0 0 24 24" width="26" height="26"><path fill-rule="evenodd" d="M9.58 4.17 L10.21 1.55 L13.79 1.55 L14.42 4.17 L15.83 4.75 L18.12 3.34 L20.66 5.88 L19.25 8.17 L19.83 9.58 L22.45 10.21 L22.45 13.79 L19.83 14.42 L19.25 15.83 L20.66 18.12 L18.12 20.66 L15.83 19.25 L14.42 19.83 L13.79 22.45 L10.21 22.45 L9.58 19.83 L8.17 19.25 L5.88 20.66 L3.34 18.12 L4.75 15.83 L4.17 14.42 L1.55 13.79 L1.55 10.21 L4.17 9.58 L4.75 8.17 L3.34 5.88 L5.88 3.34 L8.17 4.75Z M12 8.6a3.4 3.4 0 1 1 0 6.8a3.4 3.4 0 1 1 0-6.8Z" fill="currentColor"/></svg>';
 $('#mStats').innerHTML=[['games',t('st_games'),S.games],['wins',t('st_wins'),S.wins],['best',t('st_best'),S.best],['acc',t('st_acc'),S.asked?Math.round(S.correct/S.asked*100)+'%':'—']].map(x=>'<div class="stat">'+STIC[x[0]]+'<b>'+x[2]+'</b><span>'+x[1]+'</span></div>').join('');
 $('#bankInfo').textContent=t('bank',bankCount());{const r=$('#mResume');if(r)r.hidden=!loadSave();}const b=$('#mSound');b.innerHTML=SOUND_SVG;b.setAttribute('aria-pressed',String(!ST.mute));}
function buildCats(){$('#catSeg').innerHTML=Object.keys(CATS).map(k=>'<button data-c="'+k+'" aria-pressed="'+ST.cats.includes(k)+'"><i>'+CATS[k][1]+'</i><span>'+catName(k)+'</span></button>').join('');}
function syncUI(){document.querySelectorAll('.seg[data-k]').forEach(s=>{const v=ST[s.dataset.k];s.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(parseFloat(b.dataset.v)===v)));});
 $('#catSeg').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(ST.cats.includes(b.dataset.c))));
 $('#sRounds').value=ST.rounds;$('#oRounds').textContent=ST.rounds;$('#sTimer').value=ST.timer;$('#oTimer').textContent=ST.timer+' '+t('sec');document.querySelectorAll('#setup input[type=range]').forEach(fillRange);}
function applyAll(){LANG=ST.lang==='en'?'en':'ar';applyLang();const h=document.documentElement;
 h.classList.toggle('hc',!!ST.contrast);h.classList.toggle('rm',reduced());h.classList.toggle('noanim',!ST.anim);h.classList.toggle('nopress',!ST.pressFx);h.classList.toggle('labels',!!ST.labels);
 h.style.setProperty('--hudop',String(Math.max(.3,Math.min(1,(ST.hudOp==null?100:ST.hudOp)/100))));h.dataset.font=ST.font;h.style.fontSize=(16*ST.textSize/100)+'px';SND.apply();buildCats();syncUI();renderMenu();hudVis();try{applyHudBtns();}catch(e){}if(inGame()){updateHud();}}
// ---------- settings ----------
const SCHEMA=[
{id:'control',icon:'🎮',items:[{k:'confirmTap',t:'sw'},{k:'pressFx',t:'sw'},{k:'haptics',t:'sw'},{k:'hints',t:'sw'},{k:'invertPan',t:'sw'},{k:'zoomBtns',t:'sw'},{k:'panSens',t:'rg',min:50,max:200,u:'%'},{k:'zoomSens',t:'rg',min:50,max:200,u:'%'},{t:'hudbtns'}]},
{id:'graphics',icon:'🖥',items:[{k:'quality',t:'seg',o:[0,1,2],l:['q0','q1','q2']},{k:'bgQuality',t:'seg',o:[0,1,2],l:['q0','q1','q2']},{k:'fx',t:'seg',o:[0,1,2],l:['q0','q1','q2']},{k:'shadows',t:'sw'},{k:'anim',t:'sw'},{k:'reduce',t:'sw'},{k:'psave',t:'seg',o:[0,1,2],l:['ps0','ps1','ps2']},{k:'perf',t:'sw'}]},
{id:'audio',icon:'🔊',items:[{k:'mute',t:'sw'},{k:'masterVol',t:'rg',vol:1},{k:'musVol',t:'rg',vol:1},{k:'sfxVol',t:'rg',vol:1},{k:'uiVol',t:'rg',vol:1},{k:'voiceVol',t:'rg',vol:1}]},
{id:'game',icon:'⚙',items:[{k:'showHints',t:'sw'},{k:'confirmAns',t:'sw'},{k:'showCorrect',t:'sw'},{k:'speed',t:'seg',o:[1.5,1,.5],l:['slow','normal','fast']},{k:'showProgress',t:'sw'},{k:'confirmExit',t:'sw'},{k:'chatOn',t:'sw'},{k:'timer',t:'rg',min:10,max:45,u:'s'},{k:'turnTime',t:'rg',min:10,max:60,u:'s'},{k:'hudOp',t:'rg',min:30,max:100,u:'%'},{k:'quit',t:'btn'}]},
{id:'lang',icon:'🌐',items:[{k:'lang',t:'sel',o:['ar','en'],l:['l_ar','l_en']}]},
{id:'access',icon:'♿',items:[{k:'textSize',t:'rg',min:80,max:140,step:5,u:'%'},{k:'contrast',t:'sw'},{k:'reduce',t:'sw'},{k:'labels',t:'sw'},{k:'symbols',t:'sw'},{k:'font',t:'sel',o:['cairo','tajawal'],l:['f_cairo','f_tajawal']}]}];
let SETCAT='control',SNAP=null;
function itemHTML(it){if(it.t==='hudbtns')return hudBtnsHTML();if(it.t==='hero')return Voice.listHTML();const k=it.k,tx='<div class="tx"><b>'+t('s_'+k)+'</b>'+(it.t==='btn'?'':'<small>'+t('d_'+k)+'</small>')+'</div>';
 if(it.t==='sw')return'<div class="item">'+tx+'<button class="sw" role="switch" aria-checked="'+!!ST[k]+'" data-k="'+k+'" aria-label="'+esc(t('s_'+k))+'"></button></div>';
 if(it.t==='rg'){const v=it.vol?Math.round(ST[k]*100):ST[k],mn=it.vol?0:it.min,mx=it.vol?100:it.max,u=it.vol?'%':it.u==='s'?' '+t('sec'):'%';
  return'<div class="item col">'+tx+'<div class="rowv"><input type="range" min="'+mn+'" max="'+mx+'" step="'+(it.step||1)+'" value="'+v+'" data-k="'+k+'" data-vol="'+(it.vol?1:0)+'" data-u="'+u+'" aria-label="'+esc(t('s_'+k))+'"><span class="val">'+v+u+'</span></div></div>';}
 if(it.t==='seg')return'<div class="item col">'+tx+'<div class="seg" data-sk="'+k+'">'+it.o.map((o,i)=>'<button data-v="'+o+'" aria-pressed="'+(ST[k]===o)+'">'+t(it.l[i])+'</button>').join('')+'</div></div>';
 if(it.t==='sel')return'<div class="item">'+tx+'<select data-k="'+k+'" aria-label="'+esc(t('s_'+k))+'">'+it.o.map((o,i)=>'<option value="'+o+'"'+(ST[k]===o?' selected':'')+'>'+t(it.l[i])+'</option>').join('')+'</select></div>';
 if(it.t==='btn')return inGame()?'<div class="item"><button class="gbtn ghost" data-quit="1" style="width:100%">'+t('quit')+'</button></div>':'';return'';}
function renderSettings(keepScroll){const nav=$('#setNav'),body=$('#setBody'),sc=body.scrollTop;
 nav.innerHTML=SCHEMA.map(c=>'<button role="tab" data-cat="'+c.id+'" aria-selected="'+(c.id===SETCAT)+'"><span class="ic" aria-hidden="true">'+c.icon+'</span>'+t('cat_'+c.id)+'</button>').join('');
 const cat=SCHEMA.find(c=>c.id===SETCAT);body.innerHTML=cat.items.map(itemHTML).join('');if(keepScroll)body.scrollTop=sc;}
function openSet(){SNAP=JSON.parse(JSON.stringify(ST));SETCAT='control';renderSettings();show('#setModal',1);if(inGame())G.paused=true;}
function closeSet(){show('#setModal',0);if(G)G.paused=false;}
function cancelSet(){if(SNAP){Object.keys(SNAP).forEach(k=>ST[k]=SNAP[k]);if(G&&G.map)renderBase(G.map);applyAll();}closeSet();}
function saveSet(){saveST();SNAP=null;closeSet();toast(t('saved'),1400);}
function setVal(k,v){ST[k]=v;if(k==='quality'||k==='perf'||k==='psave'){if(G&&G.map)renderBase(G.map);}applyAll();if(k==='lang'||k==='perf'||k==='reduce'||k==='quality'||k==='bgQuality'||k==='fx')renderSettings(true);}
async function quitGame(){if(ONLINE&&ONLINE.ranked&&!ONLINE.reported&&G&&G.mode!=='end'){if(!(await confirmDlg(t('rk_leave_q'))))return;}else if(ST.confirmExit&&!(await confirmDlg(t('c_exit'))))return;saveST();SNAP=null;closeSet();toMenu();}
$('#setNav').addEventListener('click',e=>{const b=e.target.closest('[data-cat]');if(!b)return;SETCAT=b.dataset.cat;SND.play('click');renderSettings();});
$('#setBody').addEventListener('click',e=>{const sw=e.target.closest('.sw');if(sw){SND.play('click');setVal(sw.dataset.k,!ST[sw.dataset.k]);sw.setAttribute('aria-checked',String(!!ST[sw.dataset.k]));return;}
 const sb=e.target.closest('.seg[data-sk] button');if(sb){SND.play('click');setVal(sb.parentNode.dataset.sk,parseFloat(sb.dataset.v));return;}
 if(e.target.closest('[data-lay]')){SND.play('click');openLayEd();return;}
 if(e.target.closest('[data-layreset]')){SND.play('click');ST.btnScale={};ST.btnPos={};applyHudBtns();renderSettings(true);toast(t('lay_rst'),1400);return;}
 if(e.target.closest('[data-quit]'))quitGame();});
$('#setBody').addEventListener('input',e=>{const r=e.target;if(r.type!=='range')return;if(r.dataset.bk){const v=+r.value;ST.btnScale=ST.btnScale||{};ST.btnScale[r.dataset.bk]=v/100;r.nextElementSibling.textContent=v+'%';const pv=r.closest('.bitem').querySelector('.bprev span');if(pv)pv.style.setProperty('--ps',v/100);applyHudBtns();return;}const v=+r.value;r.nextElementSibling.textContent=v+r.dataset.u;ST[r.dataset.k]=r.dataset.vol==='1'?v/100:v;applyAll();});
$('#setBody').addEventListener('change',e=>{const r=e.target;if(r.type==='range'&&/Vol$/.test(r.dataset.k))SND.play('select');if(r.tagName==='SELECT')setVal(r.dataset.k,r.value);});
$('#setSave').onclick=saveSet;$('#setCancel').onclick=cancelSet;$('#setX').onclick=cancelSet;
$('#setReset').onclick=async()=>{if(!(await confirmDlg(t('c_reset'))))return;const keep={name:ST.name,cats:ST.cats,opps:ST.opps,ai:ST.ai,map:ST.map,rounds:ST.rounds};Object.assign(ST,JSON.parse(JSON.stringify(DEF)),keep);if(G&&G.map)renderBase(G.map);applyAll();renderSettings();toast(t('reset_done'),2200);};
// ---------- help ----------
const ICO={
 1:'<svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="#F6C443"/><path d="M16 12v16l12-8z" fill="#2a1c05"/></svg>',
 2:'<svg viewBox="0 0 40 40"><path d="M20 4l14 8v16l-14 8-14-8V12z" fill="#6fb445" stroke="#F6C443" stroke-width="2.5" stroke-dasharray="4 3"/></svg>',
 3:'<svg viewBox="0 0 40 40"><rect x="5" y="8" width="30" height="24" rx="5" fill="#355B7D"/><text x="20" y="27" text-anchor="middle" font-size="20" font-weight="900" fill="#F6C443">?</text></svg>',
 4:'<svg viewBox="0 0 40 40"><path d="M12 6v30" stroke="#AFC1D2" stroke-width="3" stroke-linecap="round"/><path d="M12 8l20 6-20 8z" fill="#F6C443"/></svg>',
 5:'<svg viewBox="0 0 40 40"><path d="M20 4l14 5v10c0 9-6 15-14 18-8-3-14-9-14-18V9z" fill="#355B7D" stroke="#F6C443" stroke-width="2.5"/><path d="M20 12v18" stroke="#F6C443" stroke-width="2"/></svg>',
 6:'<svg viewBox="0 0 40 40"><path d="M20 4l5 11 12 1-9 8 3 12-11-7-11 7 3-12-9-8 12-1z" fill="#F6C443"/></svg>',
 7:'<svg viewBox="0 0 40 40"><path d="M12 6h16v9a8 8 0 0 1-16 0z" fill="#F6C443"/><path d="M12 9H7v3a6 6 0 0 0 5 6M28 9h5v3a6 6 0 0 1-5 6M20 23v8M13 34h14" fill="none" stroke="#F6C443" stroke-width="3" stroke-linecap="round"/></svg>'};
const SH='<svg viewBox="0 0 40 40" width="22" height="22"><path d="M20 4l14 5v10c0 9-6 15-14 18-8-3-14-9-14-18V9z" fill="#3da5ff" stroke="#fff" stroke-width="3"/></svg>';
function renderHelp(){let p1='<div class="steps">';
 for(let i=1;i<=4;i++)p1+='<div class="step"><div class="ico">'+ICO[i]+'<span class="n">'+i+'</span></div><b>'+t('h'+i+'t')+'</b><p>'+t('h'+i+'d')+'</p></div>';
 p1+='</div>';let p1b='<div class="steps s3">';for(let i=5;i<=7;i++)p1b+='<div class="step"><div class="ico">'+ICO[i]+'<span class="n">'+i+'</span></div><b>'+t('h'+i+'t')+'</b><p>'+t('h'+i+'d')+'</p></div>';p1b+='</div>';
 const p2='<div class="demos">'
 +'<div class="demo"><svg viewBox="0 0 64 64"><circle class="rg" cx="32" cy="32" r="20" fill="none" stroke="#F6C443" stroke-width="3"/><circle class="fg" cx="32" cy="32" r="9" fill="#F5F5F5"/></svg><div><b>'+t('c_tap')+'</b><small>'+t('c_tap_d')+'</small></div></div>'
 +'<div class="demo"><svg viewBox="0 0 64 64"><path d="M12 32h40M44 24l8 8-8 8M20 24l-8 8 8 8" fill="none" stroke="#F6C443" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><circle class="fg" cx="32" cy="32" r="8" fill="#F5F5F5"/></svg><div><b>'+t('c_drag')+'</b><small>'+t('c_drag_d')+'</small></div></div>'
 +'<div class="demo"><svg viewBox="0 0 64 64"><path d="M16 48 28 36M48 16 36 28" stroke="#F6C443" stroke-width="3" stroke-linecap="round"/><circle class="fg" cx="12" cy="52" r="7" fill="#F5F5F5"/><circle class="fg" cx="52" cy="12" r="7" fill="#F5F5F5"/></svg><div><b>'+t('c_pinch')+'</b><small>'+t('c_pinch_d')+'</small></div></div></div>'
 +'<div class="keyrow"><div><b>'+t('c_keys')+'</b><p>'+t('c_keys_d')+'</p></div><div><b>'+t('c_q')+'</b><p>'+t('c_q_d')+'</p></div></div>';
 const p3='<div class="fb">'
 +'<div>'+t('f_ok')+'<button class="opt good" disabled><i>✓</i><span>'+t('f_ok')+'</span></button></div>'
 +'<div>'+t('f_bad')+'<button class="opt bad" disabled><i>✗</i><span>'+t('f_bad')+'</span></button></div>'
 +'<div>'+t('f_score')+'<div class="pc" style="--c:#3da5ff;width:100%"><b>● '+t('commander')+'</b><span>410</span><small>'+t('lands',2)+'</small></div></div>'
 +'<div>'+t('f_round')+'<span class="chip">'+t('round',3,14)+'</span></div>'
 +'<div>'+t('f_shield')+'<span>'+SH+SH+SH+'</span></div>'
 +'<div>'+t('f_timer')+'<div class="timer" style="width:100%"><div style="height:100%;width:60%;background:linear-gradient(90deg,#4fd16b,#F6C443)"></div></div></div></div>';
 const pg=[['h_s1',p1,' ١'],['h_s1',p1b,' ٢'],['h_s2',p2,''],['h_s3',p3,'']];HPAGE=Math.min(HPAGE,3);
 $('#helpBody').innerHTML='<div class="nav" id="helpNav" role="tablist">'+pg.map((x,i)=>'<button role="tab" data-htab="'+i+'" aria-selected="'+(i===HPAGE)+'">'+t(x[0])+x[2]+'</button>').join('')+'</div>'+pg.map((x,i)=>'<div class="hpage" data-hpage="'+i+'"'+(i===HPAGE?'':' hidden')+'>'+x[1]+'</div>').join('');}
let HPAGE=0;
$('#helpBody').addEventListener('click',e=>{const b=e.target.closest('[data-htab]');if(!b)return;HPAGE=+b.dataset.htab;$('#helpBody').querySelectorAll('[data-htab]').forEach(x=>x.setAttribute('aria-selected',String(+x.dataset.htab===HPAGE)));$('#helpBody').querySelectorAll('[data-hpage]').forEach(x=>x.hidden=+x.dataset.hpage!==HPAGE);});
function openHelp(){HPAGE=0;renderHelp();show('#helpModal',1);$('#helpBody').scrollTop=0;}
// ---------- screens ----------
function startGame(resume){setTimeout(()=>{if(typeof frameKick==='function')frameKick();},0);const sv=resume===true?loadSave():null;if(!sv&&!ONLINE)clearSave();saveST();SND.init();SND.resume();SND.apply();SND.musicStart();SND.musicMood('game');G=newGame(sv);show('#menu',0);show('#setup',0);show('#endModal',0);show('#hudTop',1);show('#hudBot',1);$('#skipBtn').disabled=true;showCard(null);updateHud();setStatus(t('ready'));hudVis();fitView(true,true);toast(t('begin'),2000);gameLoop();}
function toMenu(){saveGame();if(window.onlineLeave)onlineLeave();SND.musicMood('menu');if(G&&G.pending)try{G.pending.rej('abort');}catch(e){}G=makeDemo();['#qmodal','#setModal','#endModal','#hudTop','#hudBot','#zoomBtns','#setup','#dlg'].forEach(s=>show(s,0));show('#menu',1);renderMenu();}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;SND.init();SND.resume();SND.musicStart();
 const sg=b.closest('.seg[data-k]');if(sg){ST[sg.dataset.k]=parseFloat(b.dataset.v);SND.play('click');syncUI();saveST();return;}
 if(b.dataset.c){const i=ST.cats.indexOf(b.dataset.c);if(i>=0){if(ST.cats.length>1)ST.cats.splice(i,1);}else ST.cats.push(b.dataset.c);SND.play('click');syncUI();saveST();return;}
 if(b.matches('.gbtn:not(#tcGo),.ibtn')&&!b.closest('#helpModal')&&b.id!=='helpBtn')SND.play('click');});
$('#sRounds').oninput=e=>{ST.rounds=+e.target.value;syncUI();};$('#sTimer').oninput=e=>{ST.timer=+e.target.value;syncUI();};
$('#mPlay').onclick=()=>{SND.init();SND.resume();show('#menu',0);show('#setup',1);syncUI();};
$('#mHelp').onclick=openHelp;$('#helpBtn').onclick=openHelp;$('#helpClose').onclick=()=>show('#helpModal',0);$('#helpX').onclick=()=>show('#helpModal',0);
$('#mSetTop').onclick=openSet;$('#gearBtn').onclick=openSet;
$('#mSound').onclick=()=>{ST.mute=!ST.mute;saveST();SND.init();SND.apply();renderMenu();};
$('#sBack').onclick=()=>{show('#setup',0);show('#menu',1);saveST();};$('#sGo').onclick=()=>startGame();
$('#tcGo').onclick=confirmPick;$('#skipBtn').onclick=skipTurn;$('#qNext').onclick=runNext;$('#qConfirm').onclick=()=>G.q&&G.q.confirm();
$('#pFifty').onclick=()=>G.q&&G.q.power('fifty');$('#pTime').onclick=()=>G.q&&G.q.power('time');$('#pSkip').onclick=()=>G.q&&G.q.power('skip');
$('#zIn').onclick=()=>zoomAt(1.3,W/2,H/2);$('#zOut').onclick=()=>zoomAt(1/1.3,W/2,H/2);$('#zFit').onclick=()=>fitView(false);
$('#endAgain').onclick=()=>{if(ONLINE)toMenu();else startGame();};$('#mResume').onclick=()=>startGame(true);$('#endMenu').onclick=toMenu;
document.addEventListener('keydown',e=>{SND.init();SND.resume();const c=e.code;
 if(!$('#dlg').hidden){if(c==='Escape'&&confirmDlg.close)confirmDlg.close();return;}
 if(!$('#helpModal').hidden){if(c==='Escape'||c==='Enter')show('#helpModal',0);return;}
 if(!$('#setModal').hidden){if(c==='Escape')cancelSet();return;}
 if(c==='Escape'){if(inGame()&&G.mode!=='end')openSet();else if(!$('#setup').hidden){show('#setup',0);show('#menu',1);}return;}
 if(!inGame())return;
 if(G.mode==='q'&&G.q){const n={Digit1:0,Digit2:1,Digit3:2,Digit4:3,Numpad1:0,Numpad2:1,Numpad3:2,Numpad4:3}[c];
  if(n!==undefined)G.q.choose(n);else if(c==='KeyH')G.q.power('fifty');else if(c==='KeyT')G.q.power('time');else if(c==='KeyN')G.q.power('skip');
  else if(c==='Enter'||c==='Space'){if(G.qnext){e.preventDefault();runNext();}else if(ST.confirmAns){e.preventDefault();G.q.confirm();}}return;}
 if(G.mode==='end')return;const st=40;
 if(c==='ArrowLeft'||c==='KeyA')panBy(st,0);else if(c==='ArrowRight'||c==='KeyD')panBy(-st,0);else if(c==='ArrowUp'||c==='KeyW')panBy(0,st);else if(c==='ArrowDown')panBy(0,-st);
 else if(c==='Equal'||c==='NumpadAdd')zoomAt(1.2,W/2,H/2);else if(c==='Minus'||c==='NumpadSubtract')zoomAt(1/1.2,W/2,H/2);else if(c==='KeyF')fitView(false);
 else if(G.mode==='pick'){if(c==='Enter'||c==='Space'){if(G.selected!=null){e.preventDefault();confirmPick();}}else if(c==='KeyS')skipTurn();else if(c==='Tab'){e.preventDefault();cycleTarget();}}});
window.addEventListener('resize',()=>{if(inGame())fitView(true);});
(function(){const s=$('#stars');for(let i=0;i<30;i++){const d=document.createElement('span');d.style.left=Math.random()*100+'%';d.style.top=Math.random()*60+'%';d.style.animationDelay=(Math.random()*3).toFixed(2)+'s';d.style.opacity=(.4+Math.random()*.6).toFixed(2);s.appendChild(d);}})();
G=makeDemo();applyAll();bootFlow();

function fillRange(el){const mn=+el.min,mx=+el.max;el.style.setProperty('--p',((el.value-mn)/(mx-mn)*100)+'%');}
document.addEventListener('input',e=>{if(e.target.matches&&e.target.matches('#setup input[type=range]'))fillRange(e.target);});
try{document.documentElement.style.setProperty('--art','url("'+MAP_URL+'")');}catch(e){}
