// ---- gameplay control customisation: per-button size, position, layout editor ----
const HBTNS=[['gear','#gearBtn','b_gear',[48,48]],['skip','#skipBtn','b_skip',[104,48]],['help','#helpBtn','b_help',[48,48]],['chat','#chatBtn','b_chat',[48,48]],['zin','#zIn','b_zin',[44,44]],['zout','#zOut','b_zout',[44,44]],['zfit','#zFit','b_zfit',[44,44]]];
document.documentElement.style.setProperty('--menuurl','url("'+kcBlobUrl('__MENU_DATA_URI__')+'")');
// web site: the menu background is fetched as soon as the code runs; the map and tile texture follow only after it (and after the page load)
if(window.__kcSite){const mi=new Image();let n=0;const go=()=>{if(++n===2)setTimeout(kcLoadDeferred,200);};mi.onload=mi.onerror=go;mi.src='__MENU_DATA_URI__';
 if(document.readyState==='complete')go();else addEventListener('load',go);setTimeout(kcLoadDeferred,15000);}document.documentElement.style.setProperty('--mapurl','url("'+MAP_URL+'")');
function hScale(k){const v=ST.btnScale&&ST.btnScale[k];return Math.max(.6,Math.min(1.5,+v||1));}
function safeIns(){const d=document.createElement('div');d.style.cssText='position:fixed;left:0;top:0;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)';document.body.appendChild(d);const c=getComputedStyle(d),r={t:parseFloat(c.paddingTop)||0,r:parseFloat(c.paddingRight)||0,b:parseFloat(c.paddingBottom)||0,l:parseFloat(c.paddingLeft)||0};d.remove();return r;}
function clampC(k,cx,cy){const W=innerWidth,H=innerHeight,I=safeIns(),b=HBTNS.find(x=>x[0]===k)[3],s=hScale(k),hw=b[0]*s/2+4,hh=b[1]*s/2+4;return[Math.max(I.l+hw,Math.min(W-I.r-hw,cx)),Math.max(I.t+hh,Math.min(H-I.b-hh,cy))];}
function applyHudBtns(){if(!ST.btnScale||typeof ST.btnScale!=='object')ST.btnScale={};if(!ST.btnPos||typeof ST.btnPos!=='object')ST.btnPos={};const W=innerWidth,H=innerHeight;
 HBTNS.forEach(([k,sel,,b])=>{const e=$(sel);if(!e)return;e.style.setProperty('--bs',hScale(k));const p=ST.btnPos[k];
  if(p&&isFinite(p.x)&&isFinite(p.y)){const[cx,cy]=clampC(k,p.x*W,p.y*H);e.style.left=(cx-b[0]/2)+'px';e.style.top=(cy-b[1]/2)+'px';e.style.right='auto';e.style.bottom='auto';}
  else{['left','top','right','bottom'].forEach(s=>e.style[s]='');}});}
addEventListener('resize',()=>{try{applyHudBtns();}catch(e){}});
function hudBtnsHTML(){const rows=HBTNS.map(([k,sel,nm])=>{const e=$(sel),svg=e?e.querySelector('svg'):null,cls=e?e.className.replace(/\bgold\b/,'').trim():'ibtn rb',v=Math.round(hScale(k)*100);
  return'<div class="item bitem"><div class="bprev"><span class="'+cls+'" style="--ps:'+hScale(k)+'">'+(svg?svg.outerHTML:'')+'</span></div><div class="bm"><b>'+t(nm)+'</b><div class="rowv"><input type="range" min="60" max="150" step="5" value="'+v+'" data-bk="'+k+'" aria-label="'+esc(t(nm))+'"><span class="val">'+v+'%</span></div></div></div>';}).join('');
 return'<div class="bsec">'+t('bsec')+'</div>'+rows+'<div class="bbtns"><button class="gbtn" data-lay="1" type="button">'+t('lay_edit')+'</button><button class="gbtn ghost" data-layreset="1" type="button">'+t('lay_reset')+'</button></div>';}
function layCenters(){const hs=['#hudTop','#hudBot','#zoomBtns'].map(s=>{const e=$(s);return[e,e.hidden];});hs.forEach(([e])=>e.hidden=false);const o={};HBTNS.forEach(([k,sel])=>{const r=$(sel).getBoundingClientRect();o[k]=[r.left+r.width/2,r.top+r.height/2];});hs.forEach(([e,h])=>e.hidden=h);return o;}
function openLayEd(){if($('#layEd'))return;const orig=JSON.parse(JSON.stringify(ST.btnPos||{}));let tmp=JSON.parse(JSON.stringify(orig));
 const ov=document.createElement('div');ov.id='layEd';ov.dir=document.documentElement.dir||'rtl';
 ov.innerHTML='<div class="lgrid"></div><div class="lbar"><span>✥ '+t('lay_title')+'</span><button class="gbtn" data-a="save" type="button">'+t('lay_save')+'</button><button class="gbtn ghost" data-a="def" type="button">'+t('lay_def')+'</button><button class="gbtn ghost" data-a="cancel" type="button">'+t('lay_cancel')+'</button></div>';
 document.body.appendChild(ov);const bar=ov.querySelector('.lbar'),px={};
 function place(){const c=layCenters();HBTNS.forEach(([k,sel,,b])=>{let p=px[k];if(!p){p=px[k]=$(sel).cloneNode(true);p.removeAttribute('id');p.removeAttribute('data-ia');p.removeAttribute('hidden');p.classList.add('lb');p.dataset.k=k;p.style.width=b[0]+'px';p.style.height=b[1]+'px';ov.appendChild(p);}
   p.style.setProperty('--bs',hScale(k));const q=tmp[k],ce=q?clampC(k,q.x*innerWidth,q.y*innerHeight):c[k];p.style.left=(ce[0]-b[0]/2)+'px';p.style.top=(ce[1]-b[1]/2)+'px';p.style.right='auto';p.style.bottom='auto';p.classList.remove('bad');});}
 function box(el){const r=el.getBoundingClientRect();return r;}
 function hits(k,r){const o=[bar,...HBTNS.filter(x=>x[0]!==k).map(x=>px[x[0]])];return o.some(e=>{const a=box(e),w=Math.min(a.right,r.right)-Math.max(a.left,r.left),h=Math.min(a.bottom,r.bottom)-Math.max(a.top,r.top);return w>2&&h>2&&(w*h)>.3*Math.min(a.width*a.height,r.width*r.height);});}
 let dr=null;
 ov.addEventListener('pointerdown',e=>{const b=e.target.closest('.lb');if(!b)return;e.preventDefault();const k=b.dataset.k,r=b.getBoundingClientRect();dr={b,k,sx:e.clientX,sy:e.clientY,c0:[r.left+r.width/2,r.top+r.height/2],c:null};b.setPointerCapture(e.pointerId);b.classList.add('drag');});
 ov.addEventListener('pointermove',e=>{if(!dr)return;const bs=HBTNS.find(x=>x[0]===dr.k)[3],c=clampC(dr.k,dr.c0[0]+e.clientX-dr.sx,dr.c0[1]+e.clientY-dr.sy);dr.c=c;dr.b.style.left=(c[0]-bs[0]/2)+'px';dr.b.style.top=(c[1]-bs[1]/2)+'px';dr.b.classList.toggle('bad',hits(dr.k,dr.b.getBoundingClientRect()));});
 const end=()=>{if(!dr)return;const{b,k}=dr,bs=HBTNS.find(x=>x[0]===k)[3];b.classList.remove('drag');if(dr.c){if(hits(k,b.getBoundingClientRect())){const c=dr.c0;b.style.left=(c[0]-bs[0]/2)+'px';b.style.top=(c[1]-bs[1]/2)+'px';toast(t('lay_ovl'),1200);}else tmp[k]={x:dr.c[0]/innerWidth,y:dr.c[1]/innerHeight};}b.classList.remove('bad');dr=null;};
 ov.addEventListener('pointerup',end);ov.addEventListener('pointercancel',end);
 ov.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(!a)return;SND.play('click');
  if(a.dataset.a==='save'){ST.btnPos=tmp;saveST();applyHudBtns();ov.remove();toast(t('lay_saved'),1400);}
  else if(a.dataset.a==='def'){ST.btnPos={};tmp={};applyHudBtns();place();}
  else{ST.btnPos=orig;applyHudBtns();ov.remove();}});
 place();}
