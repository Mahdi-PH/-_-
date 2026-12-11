// ---- Play → game modes (Dec 2026 proposal) ----
// «ابدأ اللعب» drops down a panel with the three game modes as tiles, each drawn after its idea; the tiles arrive one after
// another from the reading side (right in Arabic, left in English). A tile drops down the battle setup of that mode.
// The tiles are the designer's mode cards (Dec 2026); the ranked card's line shows the player's rating.
// Back always goes one step: setup → modes → main menu. The old mode switch inside the setup stays (code uses it) but is hidden;
// a small chip in the setup header names the chosen mode.
Object.assign(I18N.ar,{md_title:'أطوار اللعب',md_ai_s:'مباراة فورية',md_fr_s:'غرفة خاصة',md_rk_s:'التصنيف {0}'});
Object.assign(I18N.en,{md_title:'Game modes',md_ai_s:'Quick match',md_fr_s:'Private room',md_rk_s:'Rating {0}'});
const MD={busy:false};
// mode cards: the designer's artwork (tools/cut_modes.py takes the Arabic words off the name plates); the game writes the mode
// name and its line on the plate in the player's language, each shrunk to fit its line
const MD_IMG={ai:kcBlobUrl('__ASSET_rw_md_ai__'),fr:kcBlobUrl('__ASSET_rw_md_fr__'),rk:kcBlobUrl('__ASSET_rw_md_rk__')};
const MD_AR={ai:569/808,fr:569/808,rk:552/799};   // width / height of each card picture
function mdRk(){const m=(typeof PGS!=='undefined'&&PGS.me)||{},r=m.rating==null?1000:m.rating,rt=PRG.tierOf(r),cal=(m.rankedMatches||0)>=PRG.CAL;return{r,rt,cal};}
function mdTiles(){const k=mdRk();
 const tile=(m,i,sub)=>'<button class="mdcard md-'+m+'" data-md="'+m+'" type="button" style="--i:'+i+';--ar:'+MD_AR[m].toFixed(4)+'"><img class="mdimg" src="'+MD_IMG[m]+'" alt="" draggable="false">'+
  '<span class="mdname"><b><span>'+esc(t('mode_'+m))+'</span></b><small><span>'+sub+'</span></small></span></button>';
 return tile('ai',0,esc(t('md_ai_s')))+tile('fr',1,esc(t('md_fr_s')))+tile('rk',2,'<span class="mdrk">'+esc(t('md_rk_s',k.r))+'</span>');}
// each line of a plate starts at its full size and shrinks until the words fit the plate
function mdFit(){document.querySelectorAll('#mdGrid .mdname>b,#mdGrid .mdname>small').forEach(l=>{const x=l.firstChild;l.style.fontSize='';const cs=getComputedStyle(l),w=l.clientWidth-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight);if(!(w>0)||!x)return;
 let fs=parseFloat(cs.fontSize);for(let i=0;i<6&&fs>4;i++){const over=x.scrollWidth;if(over<=w)break;fs*=Math.max(.6,w*.97/over);l.style.fontSize=fs.toFixed(2)+'px';}});}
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
 show('#menu',0);show('#setup',0);show('#modes',1);mdFit();mdDrop('#modes');
 if(typeof pgRefresh==='function')Promise.resolve(pgRefresh()).then(()=>{const e=document.querySelector('#mdGrid .md-rk');if(!e||$('#modes').hidden)return;const k=mdRk();
  e.querySelector('.mdrk').textContent=t('md_rk_s',k.r);mdFit();}).catch(()=>{});}
async function mdPick(m){if(MD.busy)return;MD.busy=true;try{SND.play('click');await mdUp('#modes');show('#modes',0);show('#setup',1);try{setMode(m);}catch(e){}syncUI();mdChip();mdDrop('#setup');}finally{MD.busy=false;}}
async function mdToMenu(){if(MD.busy)return;MD.busy=true;try{await mdUp('#modes');show('#modes',0);show('#menu',1);renderMenu();}finally{MD.busy=false;}}
async function mdFromSetup(){if(MD.busy)return;MD.busy=true;try{await mdUp('#setup');show('#setup',0);saveST();}finally{MD.busy=false;}mdOpen();}
mdDom();addEventListener('resize',()=>{if(!$('#modes').hidden)requestAnimationFrame(mdFit);});
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{if(!$('#modes').hidden)mdFit();});
$('#mPlay').onclick=mdOpen;$('#sBack').onclick=mdFromSetup;
document.addEventListener('click',e=>{const x=e.target;const c=x.closest&&x.closest('#mdGrid .mdcard');if(c){mdPick(c.dataset.md);return;}if(x.closest&&x.closest('#mdBack')){SND.play('click');mdToMenu();}});
// Escape (keyboard): one step back, like the buttons
document.addEventListener('keydown',e=>{if(e.code!=='Escape')return;const m=$('#modes');
 if(m&&!m.hidden&&$('#dlg').hidden){e.stopImmediatePropagation();mdToMenu();return;}
 if(!$('#setup').hidden&&$('#dlg').hidden&&(!$('#helpModal')||$('#helpModal').hidden)&&$('#setModal').hidden&&!inGame()){e.stopImmediatePropagation();mdFromSetup();}},true);
{const _sm=setMode;setMode=function(){const r=_sm.apply(this,arguments);mdChip();return r;};}
{const _aa=applyAll;applyAll=function(){const r=_aa.apply(this,arguments);mdChip();const g=$('#mdGrid');if(g&&!$('#modes').hidden){g.innerHTML=mdTiles();g.classList.add('nomove');mdFit();}document.querySelectorAll('#modes [data-i]').forEach(e=>e.textContent=t(e.dataset.i));return r;};}
