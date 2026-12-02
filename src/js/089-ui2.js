// ---- UI v2 behaviour: pressed feel (+ light vibration when enabled), sliding gold pill in tab bars, menu entrance ----
(function(){
 const PRESS='.mbtn,.gbtn,.fbtn,.opt,.shead>.ibtn,.ibtn.rb';
 const up=()=>document.querySelectorAll('.kdown').forEach(b=>b.classList.remove('kdown'));
 addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest(PRESS);if(!b||b.disabled)return;b.classList.add('kdown');if(typeof buzz==='function')buzz(8);},{passive:true});
 ['pointerup','pointercancel','pointerleave','blur'].forEach(ev=>addEventListener(ev,up,{passive:true}));
 // tab bars and single-choice groups: one gold pill that slides to the selected option (works when options wrap to 2 rows)
 const SLIDE='#lbTabs,#setNav,#helpNav,.autabs,#modeSeg,#setup .seg:not(.catgrid)';
 const SEL=':scope>button:is([aria-selected=true],[aria-checked=true],[aria-pressed=true],.on,.sel)';
 function place(c,anim){const b=c.querySelector(SEL);if(!c.classList.contains('kslide'))c.classList.add('kslide','knoanim');
  if(!b||!b.offsetWidth){c.style.setProperty('--iw','0px');return;}
  c.style.setProperty('--ix',b.offsetLeft+'px');c.style.setProperty('--iy',b.offsetTop+'px');c.style.setProperty('--iw',b.offsetWidth+'px');c.style.setProperty('--ih',b.offsetHeight+'px');
  if(anim)requestAnimationFrame(()=>c.classList.remove('knoanim'));}
 let q=0;function scan(anim){if(q)return;q=requestAnimationFrame(()=>{q=0;document.querySelectorAll(SLIDE).forEach(c=>{if(c.offsetParent)place(c,anim!==false);});});}
 window.kcSlideScan=scan;
 addEventListener('click',()=>setTimeout(scan,0),true);addEventListener('resize',()=>scan(false));
 const mo=new MutationObserver(()=>scan());const watch=()=>document.querySelectorAll(SLIDE).forEach(c=>{if(!c.__kw){c.__kw=1;mo.observe(c,{attributes:true,subtree:true,attributeFilter:['aria-selected','aria-checked','aria-pressed','class'],childList:true});}});
 const _show=show;show=function(s,v){const r=_show.apply(this,arguments);if(v){watch();scan(false);setTimeout(()=>scan(false),60);}return r;};
 // main menu: buttons and stat cards enter one after another
 const _rm=renderMenu;renderMenu=function(){const r=_rm.apply(this,arguments);const m=$('#menu');if(m&&!m.hidden&&!m.__kent){m.__kent=1;m.classList.add('kenter');setTimeout(()=>{m.classList.remove('kenter');m.__kent=0;},1100);}watch();scan(false);return r;};
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>scan(false));
 setTimeout(()=>{watch();scan(false);},300);
})();
