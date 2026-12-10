// ---- Play → game modes (Dec 2026 proposal) ----
// «ابدأ اللعب» drops down a panel with the three game modes as tiles, each drawn after its idea; the tiles arrive one after
// another from the reading side (right in Arabic, left in English). A tile drops down the battle setup of that mode.
// Back always goes one step: setup → modes → main menu. The old mode switch inside the setup stays (code uses it) but is hidden;
// a small chip in the setup header names the chosen mode.
Object.assign(I18N.ar,{md_title:'أطوار اللعب',md_ai_s:'مباراة فورية',md_fr_s:'غرفة خاصة',md_rk_s:'التصنيف {0}'});
Object.assign(I18N.en,{md_title:'Game modes',md_ai_s:'Quick match',md_fr_s:'Private room',md_rk_s:'Rating {0}'});
const MD={busy:false};
// mode art (original drawings): a robot knight for the computer, two shields over crossed swords for friends; ranked shows
// the player's own rank badge over golden rays
const MD_ART={
 ai:'<svg viewBox="0 0 120 100" aria-hidden="true"><defs><linearGradient id="mdAiH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f9ff"/><stop offset=".55" stop-color="#a9c9ea"/><stop offset="1" stop-color="#55779f"/></linearGradient>'+
  '<radialGradient id="mdAiE"><stop offset="0" stop-color="#e8ffff"/><stop offset=".45" stop-color="#5ff2ff"/><stop offset="1" stop-color="#5ff2ff" stop-opacity="0"/></radialGradient></defs>'+
  '<g fill="none" stroke="#5fdcff" stroke-width="2" stroke-linecap="round" opacity=".55"><path d="M6 34h16l6 6v12M114 34H98l-6 6v12M10 74h14l6-6M110 74H96l-6-6"/></g>'+
  '<g fill="#5fdcff" opacity=".8"><circle cx="6" cy="34" r="2.6"/><circle cx="114" cy="34" r="2.6"/><circle cx="10" cy="74" r="2.6"/><circle cx="110" cy="74" r="2.6"/></g>'+
  '<path d="M60 7v11" stroke="#8a5d0b" stroke-width="5" stroke-linecap="round"/><path d="M60 7v11" stroke="#f6c443" stroke-width="3" stroke-linecap="round"/><circle cx="60" cy="7" r="4.5" fill="#ff5a5a" stroke="#8a5d0b" stroke-width="1.5"/>'+
  '<path d="M36 80V47c0-15.5 10.8-28 24-28s24 12.5 24 28v33z" fill="url(#mdAiH)" stroke="#1d3558" stroke-width="3" stroke-linejoin="round"/>'+
  '<path d="M60 19v61" stroke="#1d3558" stroke-width="2" opacity=".35"/>'+
  '<rect x="42" y="43" width="36" height="14" rx="7" fill="#0a1a33" stroke="#1d3558" stroke-width="2"/>'+
  '<circle cx="51.5" cy="50" r="7" fill="url(#mdAiE)"/><circle cx="68.5" cy="50" r="7" fill="url(#mdAiE)"/><circle cx="51.5" cy="50" r="2.6" fill="#effeff"/><circle cx="68.5" cy="50" r="2.6" fill="#effeff"/>'+
  '<g stroke="#1d3558" stroke-width="2.4" stroke-linecap="round" opacity=".7"><path d="M50 64v8M56.7 64v8M63.3 64v8M70 64v8"/></g>'+
  '<circle cx="36" cy="57" r="5" fill="#f6c443" stroke="#8a5d0b" stroke-width="1.5"/><circle cx="84" cy="57" r="5" fill="#f6c443" stroke="#8a5d0b" stroke-width="1.5"/>'+
  '<path d="M28 92l6-12h52l6 12z" fill="#f6c443" stroke="#8a5d0b" stroke-width="2" stroke-linejoin="round"/></svg>',
 fr:'<svg viewBox="0 0 120 100" aria-hidden="true"><defs><linearGradient id="mdFrS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7fb"/><stop offset="1" stop-color="#9aa8ba"/></linearGradient>'+
  '<linearGradient id="mdFrA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f9bff"/><stop offset="1" stop-color="#1747a8"/></linearGradient><linearGradient id="mdFrB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fe08a"/><stop offset="1" stop-color="#14814a"/></linearGradient></defs>'+
  '<g stroke-linecap="round"><path d="M20 14l78 72" stroke="#3a2a10" stroke-width="7"/><path d="M20 14l78 72" stroke="url(#mdFrS)" stroke-width="4"/><path d="M100 14L22 86" stroke="#3a2a10" stroke-width="7"/><path d="M100 14L22 86" stroke="url(#mdFrS)" stroke-width="4"/></g>'+
  '<g stroke="#8a5d0b" stroke-width="2"><path d="M84 72l12-12M36 72L24 60" stroke="#f6c443" stroke-width="5"/></g>'+
  '<path d="M18 30l22-7 22 7v20c0 15-9 26-22 32C27 76 18 65 18 50z" fill="url(#mdFrA)" stroke="#f6c443" stroke-width="3" stroke-linejoin="round"/>'+
  '<path d="M40 38l3.6 7.4 8.1 1.2-5.9 5.7 1.4 8.1L40 56.6l-7.2 3.8 1.4-8.1-5.9-5.7 8.1-1.2z" fill="#ffe28a" stroke="#8a5d0b" stroke-width="1.2" stroke-linejoin="round"/>'+
  '<path d="M58 30l22-7 22 7v20c0 15-9 26-22 32C67 76 58 65 58 50z" fill="url(#mdFrB)" stroke="#f6c443" stroke-width="3" stroke-linejoin="round"/>'+
  '<path d="M71 60V45h4v4h3v-4h4v4h3v-4h4v15z" fill="#ffe28a" stroke="#8a5d0b" stroke-width="1.2" stroke-linejoin="round"/></svg>',
 rays:'<svg class="mdrays" viewBox="0 0 120 100" aria-hidden="true"><g fill="#ffd75a" opacity=".5">'+
  Array.from({length:12},(_,i)=>'<path d="M60 50L'+(60+70*Math.cos((i*30-4)*Math.PI/180)).toFixed(1)+' '+(50+70*Math.sin((i*30-4)*Math.PI/180)).toFixed(1)+'L'+(60+70*Math.cos((i*30+4)*Math.PI/180)).toFixed(1)+' '+(50+70*Math.sin((i*30+4)*Math.PI/180)).toFixed(1)+'z"/>').join('')+
  '</g></svg>'};
function mdRk(){const m=(typeof PGS!=='undefined'&&PGS.me)||{},r=m.rating==null?1000:m.rating,rt=PRG.tierOf(r),cal=(m.rankedMatches||0)>=PRG.CAL;return{r,rt,cal};}
function mdTiles(){const k=mdRk();
 const tile=(m,i,art,sub)=>'<button class="mdcard md-'+m+'" data-md="'+m+'" type="button" style="--i:'+i+'"><span class="mdart">'+art+'</span><span class="mdname"><b>'+esc(t('mode_'+m))+'</b><small>'+sub+'</small></span></button>';
 return tile('ai',0,MD_ART.ai,esc(t('md_ai_s')))+tile('fr',1,MD_ART.fr,esc(t('md_fr_s')))+
  tile('rk',2,MD_ART.rays+'<span class="mdbadge"></span>','<span class="mdrk">'+esc(t('md_rk_s',k.r))+'</span>');}
// the rank badge is drawn at the size the tile's art area has (it keeps its own proportions)
function mdBadge(){const a=document.querySelector('#mdGrid .md-rk .mdart'),b=a&&a.querySelector('.mdbadge');if(!b||!a.clientHeight)return;const k=mdRk(),cs=getComputedStyle(a);
 const h=a.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom),w=a.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);
 b.innerHTML=emblemSVG(k.rt.tier,k.cal?k.rt.div:0,Math.max(40,Math.floor(Math.min(w*.9,h*.96*128/134))));}
function mdDom(){if($('#modes'))return;const d=document.createElement('div');
 d.innerHTML='<div id="modes" class="screen" hidden><div class="box"><div class="setsheet mdsheet">'+
  '<div class="setHead"><div class="crop cL" aria-hidden="true"></div><div class="crop cR" aria-hidden="true"></div><h2 class="plaque"><span data-i="md_title"></span></h2></div>'+
  '<div class="mdgrid" id="mdGrid"></div>'+
  '<div class="setFoot"><button class="mbtn navy" id="mdBack" type="button" data-i="back"></button></div></div></div></div>';
 $('#setup').insertAdjacentElement('beforebegin',d.firstChild);
 const h=document.querySelector('#setup .setHead');if(h&&!$('#mdChip')){const c=document.createElement('span');c.id='mdChip';c.className='mdchip';h.appendChild(c);}
 if(typeof applyAll==='function')try{document.querySelectorAll('#modes [data-i]').forEach(e=>e.textContent=t(e.dataset.i));}catch(e){}}
// the sheet of a screen: drop down when it opens, roll up before it closes
function mdDrop(scr){const s=$(scr+' .setsheet');if(!s)return;s.classList.remove('mdup','mddrop');void s.offsetWidth;s.classList.add('mddrop');}
function mdUp(scr){return new Promise(res=>{const s=$(scr+' .setsheet');if(!s||$(scr).hidden||matchMedia('(prefers-reduced-motion: reduce)').matches){res();return;}
 s.classList.remove('mddrop');void s.offsetWidth;s.classList.add('mdup');setTimeout(()=>{s.classList.remove('mdup');res();},230);});}
function mdChip(){const c=$('#mdChip');if(!c)return;const s=$('#setup'),m=s.classList.contains('fr')?'fr':s.classList.contains('rk')?'rk':'ai';
 c.className='mdchip md-'+m;c.textContent=t('mode_'+m);}
function mdOpen(){if(MD.busy)return;mdDom();SND.init();SND.resume();
 $('#mdGrid').classList.remove('nomove');$('#mdGrid').innerHTML=mdTiles();document.querySelectorAll('#modes [data-i]').forEach(e=>e.textContent=t(e.dataset.i));
 show('#menu',0);show('#setup',0);show('#modes',1);mdBadge();mdDrop('#modes');
 if(typeof pgRefresh==='function')Promise.resolve(pgRefresh()).then(()=>{const e=document.querySelector('#mdGrid .md-rk');if(!e||$('#modes').hidden)return;const k=mdRk();
  mdBadge();e.querySelector('.mdrk').textContent=t('md_rk_s',k.r);}).catch(()=>{});}
async function mdPick(m){if(MD.busy)return;MD.busy=true;try{SND.play('click');await mdUp('#modes');show('#modes',0);show('#setup',1);try{setMode(m);}catch(e){}syncUI();mdChip();mdDrop('#setup');}finally{MD.busy=false;}}
async function mdToMenu(){if(MD.busy)return;MD.busy=true;try{await mdUp('#modes');show('#modes',0);show('#menu',1);renderMenu();}finally{MD.busy=false;}}
async function mdFromSetup(){if(MD.busy)return;MD.busy=true;try{await mdUp('#setup');show('#setup',0);saveST();}finally{MD.busy=false;}mdOpen();}
mdDom();addEventListener('resize',()=>{if(!$('#modes').hidden)requestAnimationFrame(mdBadge);});
$('#mPlay').onclick=mdOpen;$('#sBack').onclick=mdFromSetup;
document.addEventListener('click',e=>{const x=e.target;const c=x.closest&&x.closest('#mdGrid .mdcard');if(c){mdPick(c.dataset.md);return;}if(x.closest&&x.closest('#mdBack')){SND.play('click');mdToMenu();}});
// Escape (keyboard): one step back, like the buttons
document.addEventListener('keydown',e=>{if(e.code!=='Escape')return;const m=$('#modes');
 if(m&&!m.hidden&&$('#dlg').hidden){e.stopImmediatePropagation();mdToMenu();return;}
 if(!$('#setup').hidden&&$('#dlg').hidden&&(!$('#helpModal')||$('#helpModal').hidden)&&$('#setModal').hidden&&!inGame()){e.stopImmediatePropagation();mdFromSetup();}},true);
{const _sm=setMode;setMode=function(){const r=_sm.apply(this,arguments);mdChip();return r;};}
{const _aa=applyAll;applyAll=function(){const r=_aa.apply(this,arguments);mdChip();const g=$('#mdGrid');if(g&&!$('#modes').hidden){g.innerHTML=mdTiles();g.classList.add('nomove');mdBadge();}document.querySelectorAll('#modes [data-i]').forEach(e=>e.textContent=t(e.dataset.i));return r;};}
