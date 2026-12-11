// ---- UI v2 behaviour: pressed feel (+ light vibration when enabled), sliding gold pill in tab bars, menu entrance ----
// the game's official crown (cut from the logo artwork) replaces the old drawn crown everywhere
const KC_CROWN_URL=kcBlobUrl('__ASSET_rw_crown__'),KC_CROWN_IMG=new Image();KC_CROWN_IMG.src=KC_CROWN_URL;
const kcCrown=(cls)=>'<img class="kcrown'+(cls?' '+cls:'')+'" src="'+KC_CROWN_URL+'" alt="" draggable="false">';
(function(){const st=document.createElement('style');st.id='kcCrownCss';st.textContent=
 '#app .shead h2::before,#app .plaque span::before,#app .sheet.pad>h2.kc-crowned::before{-webkit-mask:none!important;mask:none!important;background:url("'+KC_CROWN_URL+'") center/contain no-repeat!important;width:1.55em!important;height:1em!important;vertical-align:-.14em!important;filter:drop-shadow(0 1px 1.5px rgba(0,0,0,.55))}'+
 '.kcrown{display:inline-block;height:1.05em;width:auto;vertical-align:-.16em;filter:drop-shadow(0 1px 1px rgba(0,0,0,.5))}';
 document.head.appendChild(st);
 // drawn SVG crowns on the title plaques -> official crown image (same box, so positions stay)
 document.querySelectorAll('svg.crown,svg.pcrown').forEach(v=>{const i=document.createElement('img');i.className=v.getAttribute('class');i.src=KC_CROWN_URL;i.alt='';i.setAttribute('aria-hidden','true');v.replaceWith(i);});})();
(function(){
 const PRESS='.mbtn,.gbtn,.fbtn,.opt,.shead>.ibtn,.ibtn.rb';
 const up=()=>document.querySelectorAll('.kdown').forEach(b=>b.classList.remove('kdown'));
 addEventListener('pointerdown',e=>{const b=e.target.closest&&e.target.closest(PRESS);if(!b||b.disabled)return;b.classList.add('kdown');if(typeof buzz==='function')buzz(8);},{passive:true});
 ['pointerup','pointercancel','pointerleave','blur'].forEach(ev=>addEventListener(ev,up,{passive:true}));
 // tab bars and single-choice groups: one gold pill that slides to the selected option (works when options wrap to 2 rows)
 const SLIDE='#lbTabs,#setNav,#helpNav,.autabs,#modeSeg,#setup .seg:not(.catgrid)';
 const SEL=':scope>button:is([aria-selected=true],[aria-checked=true],[aria-pressed=true],.on,.sel)';
 function place(c,anim){const b=c.querySelector(SEL);if(!c.classList.contains('kslide'))c.classList.add('kslide','knoanim');
  if(!b||!b.offsetWidth){if(c.style.getPropertyValue('--iw')!=='0px')c.style.setProperty('--iw','0px');return;}
  const sp=(k,v)=>{if(c.style.getPropertyValue(k)!==v)c.style.setProperty(k,v);};sp('--ix',b.offsetLeft+'px');sp('--iy',b.offsetTop+'px');sp('--iw',b.offsetWidth+'px');sp('--ih',b.offsetHeight+'px');
  if(anim&&c.classList.contains('knoanim'))requestAnimationFrame(()=>{if(c.classList.contains('knoanim'))c.classList.remove('knoanim');});}
 let q=0;function scan(anim){if(q)return;q=requestAnimationFrame(()=>{q=0;document.querySelectorAll(SLIDE).forEach(c=>{if(c.offsetParent)place(c,anim!==false);});});}
 window.kcSlideScan=scan;
 addEventListener('click',()=>setTimeout(scan,0),true);addEventListener('resize',()=>scan(false));
 const mo=new MutationObserver(()=>scan());const watch=()=>document.querySelectorAll(SLIDE).forEach(c=>{if(!c.__kw){c.__kw=1;mo.observe(c,{attributes:true,subtree:true,attributeFilter:['aria-selected','aria-checked','aria-pressed','class'],childList:true});}});
 const _show=show;show=function(s,v){const r=_show.apply(this,arguments);if(v){watch();scan(false);setTimeout(()=>scan(false),60);}return r;};
 // main menu: buttons and stat cards enter one after another
 const _rm=renderMenu;renderMenu=function(){const r=_rm.apply(this,arguments);const m=$('#menu');if(m&&!m.hidden&&m.__kreq&&!m.__kent){m.__kreq=0;m.__kent=1;m.classList.add('kenter');setTimeout(()=>{m.classList.remove('kenter');m.__kent=0;},600);}watch();scan(false);return r;};
 {const _sh=show;show=function(s,v){const m=$('#menu');if(v&&m&&(s==='#menu'||s===m)&&m.hidden)m.__kreq=1;return _sh.apply(this,arguments);};}
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>scan(false));
 setTimeout(()=>{watch();scan(false);},300);
})();
// ---- main menu top bar: wide profile card in a gold frame, with the trophy and ARKAN right under it ----
const KC_TROPHY='<svg class="ktrophy" viewBox="0 0 48 48" aria-hidden="true"><defs>'+
 '<linearGradient id="ktg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff7cf"/><stop offset=".35" stop-color="#ffd45c"/><stop offset=".75" stop-color="#e9a225"/><stop offset="1" stop-color="#a8650e"/></linearGradient>'+
 '<linearGradient id="ktb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe9ff"/><stop offset=".5" stop-color="#3a9bff"/><stop offset="1" stop-color="#1446a8"/></linearGradient></defs>'+
 '<path d="M13 11H7.5a1.5 1.5 0 0 0-1.5 1.6c.4 6 3.6 9.6 8.6 10.4M35 11h5.5a1.5 1.5 0 0 1 1.5 1.6c-.4 6-3.6 9.6-8.6 10.4" fill="none" stroke="#7a4606" stroke-width="5" stroke-linecap="round"/>'+
 '<path d="M13 11H7.5a1.5 1.5 0 0 0-1.5 1.6c.4 6 3.6 9.6 8.6 10.4M35 11h5.5a1.5 1.5 0 0 1 1.5 1.6c-.4 6-3.6 9.6-8.6 10.4" fill="none" stroke="url(#ktg)" stroke-width="2.6" stroke-linecap="round"/>'+
 '<path d="M12 6h24v9c0 8.3-5.2 14-12 14S12 23.3 12 15z" fill="url(#ktg)" stroke="#7a4606" stroke-width="1.6" stroke-linejoin="round"/>'+
 '<path d="M15.5 8.5h3v7c0 4.6 1.7 8 4 9.6-4.4-.8-7-4.6-7-9.6z" fill="#fff" opacity=".45"/>'+
 '<path d="M24 11.5l4.2 4.6L24 20.7l-4.2-4.6z" fill="url(#ktb)" stroke="#fff" stroke-width=".9" stroke-linejoin="round"/>'+
 '<path d="M21 28.5h6l1 6h-8z" fill="url(#ktg)" stroke="#7a4606" stroke-width="1.4" stroke-linejoin="round"/>'+
 '<path d="M15 34.5h18l2 6.5H13z" fill="url(#ktg)" stroke="#7a4606" stroke-width="1.6" stroke-linejoin="round"/>'+
 '<rect x="17.5" y="36.6" width="13" height="2.4" rx="1" fill="#7a4606" opacity=".55"/></svg>';
function kcTopbar(){const m=$('#menu .mtop'),p=$('#mProfile');if(!m||!p)return;let r=$('#mRight');
 if(!r){r=document.createElement('div');r.id='mRight';m.insertBefore(r,p);r.appendChild(p);const s=document.createElement('div');s.id='mSub';r.appendChild(s);}
 const s=$('#mSub'),lb=$('#mLb'),ak=$('#mArk');if(lb&&lb.parentNode!==s)s.appendChild(lb);
 // ARKAN sits on its own under the settings button (a gold book, see the CSS)
 let d=$('#akDock');if(!d){d=document.createElement('div');d.id='akDock';m.appendChild(d);}if(ak&&ak.parentNode!==d)d.appendChild(ak);
 if(lb&&!lb.__kt){lb.__kt=1;lb.innerHTML=KC_TROPHY;}}
(function(){const _rm=renderMenu;renderMenu=function(){const r=_rm.apply(this,arguments);kcTopbar();return r;};setTimeout(kcTopbar,0);})();
