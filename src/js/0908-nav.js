// ---- Back and forward (Dec 2026) ----
// Every screen and window has one way back: a round arrow at the top, on the reading-start side (right in Arabic, pointing
// right; left in English, pointing left). It is the old back / close button itself, restyled and moved, so every handler,
// Escape and the code that hides it keep working; the old «Back» bars and ✕ buttons are gone. The forward button (the
// screen's main action) stays as it was, without an arrow, smaller, in the bottom corner on the reading-end side.
// Windows with pages inside (tribes) use the one arrow for both: a page back first, then close.
const NV_ARW='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4.5 3 12l7.5 7.5 2.1-2.1L8.7 13.5H21v-3H8.7l3.9-3.9z" fill="currentColor"/></svg>';
function nvArrow(b){if(!b||b.classList.contains('nvBk'))return;b.classList.add('nvBk');b.removeAttribute('data-i');b.innerHTML=NV_ARW;b.dataset.ia='back';
 b.setAttribute('aria-label',t('back'));b.dataset.l=t('back');}
// full screens: the back button goes into the panel, level with the title plaque (the account screen's «back to sign in»
// shows only on the recovery page; the goodbye screen's «back to the game» too)
const NV_SCR=[['#modes','#mdBack','.setsheet'],['#setup','#sBack','.setsheet'],['#profile','#pfBack','.setsheet'],['#auth','#auRecBack','.setsheet'],['#exitScr','#exBack','.exbox',1]];
function nvScreens(){NV_SCR.forEach(([s,id,ps,fixed])=>{const b=$(id),sh=fixed?$(s):$(s+' '+ps);if(!b||!sh)return;nvArrow(b);b.classList.add('nvTop');if(b.parentElement!==sh)sh.appendChild(b);});}
function nvPlace(){NV_SCR.forEach(([s,,ps,fixed])=>{const sc=$(s);if(!sc||sc.hidden||fixed)return;const sh=sc.querySelector(ps),b=sh&&sh.querySelector('.nvTop'),pl=sh&&sh.querySelector('.plaque');
 if(!b||!pl||!sh.clientHeight)return;const r=sh.getBoundingClientRect(),p=pl.getBoundingClientRect(),k=sh.offsetHeight?r.height/sh.offsetHeight:1;b.style.top=((p.top+p.height/2-r.top)/k).toFixed(1)+'px';});}
// windows: their ✕ becomes the arrow
function nvWindows(){document.querySelectorAll('.shead>.ibtn:not(#tBack),.tch>.ibtn,#puPop .puh>.ibtn').forEach(nvArrow);}
// forward: the main action of the screen, the other buttons of its footer stay or go
const NV_FW=['#sGo','#pfSave','#setSave','#helpClose'];
function nvForward(){NV_FW.forEach(s=>{const b=$(s);if(b){b.classList.add('nvFw');b.parentElement.classList.add('nvFoot');}});const r=$('#setReset');if(r)r.classList.add('nvSec');}
function nvScan(){nvScreens();nvWindows();nvForward();}
nvScan();
{const _show=show;show=function(s,v){const r=_show.apply(this,arguments);if(v)requestAnimationFrame(nvPlace);return r;};}
{const _aa=applyAll;applyAll=function(){const r=_aa.apply(this,arguments);document.querySelectorAll('.nvBk').forEach(b=>{b.setAttribute('aria-label',t('back'));b.dataset.l=t('back');});requestAnimationFrame(nvPlace);return r;};}
addEventListener('resize',()=>requestAnimationFrame(nvPlace));
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(nvPlace);
// windows made later (they build their markup on first use) get the arrow too
// (the small player / invite popup redraws its header each time it opens)
if(window.MutationObserver){let q=0;new MutationObserver(()=>{if(q)return;q=requestAnimationFrame(()=>{q=0;nvWindows();});}).observe(document.body,{childList:true,subtree:true});}
// the account screen is built on first use and repaints its words: keep its back arrow an arrow, shown on the recovery page only
if(typeof auPaint==='function'){const _ap=auPaint;auPaint=function(){const r=_ap.apply(this,arguments);nvScreens();const b=$('#auRecBack');
 if(b){if(!b.querySelector('svg'))b.innerHTML=NV_ARW;b.setAttribute('aria-label',t('rc_back'));b.hidden=AU.tab!=='rec';requestAnimationFrame(nvPlace);}return r;};}
// tribes: one arrow — back a page while there is one (the old ‹ button, now hidden), otherwise close
document.addEventListener('click',e=>{const x=e.target.closest&&e.target.closest('#tX'),b=$('#tBack');if(x&&b&&!b.hidden){e.stopImmediatePropagation();e.preventDefault();b.click();}},true);
