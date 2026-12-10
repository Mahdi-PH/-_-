// ---- main menu fit (stage 8): the button column always starts clearly below the ARKAN book and its ribbon ----
// With «continue the game» shown the column is one button taller, so it moves down; if the screen is too short for that,
// the column, the stats and the line under them shrink together (same proportion) instead of running into the book or off the screen.
function kcMenuFit(){const m=$('#menu');if(!m||m.hidden)return;const mb=m.querySelector('.mbox'),col=m.querySelector('.menubtns'),ak=$('#mArk');if(!mb||!col)return;
 mb.classList.remove('mfit');mb.style.removeProperty('--mfz');col.style.marginTop='';
 if(!ak||ak.hidden||!ak.offsetHeight)return;
 const hud=ak.offsetHeight,a=ak.getBoundingClientRect(),c=col.getBoundingClientRect();
 if(a.right<c.left||a.left>c.right)return;                                   // not above the column (never in this layout, kept for safety)
 const top=a.bottom+hud*.36+Math.max(10,hud*.26);                           // book + ribbon + a clear gap
 if(c.top>=top)return;                                                       // already clear
 mb.classList.add('mfit');col.style.marginTop='0px';
 const t0=col.getBoundingClientRect().top;col.style.marginTop=Math.max(0,top-t0).toFixed(1)+'px';
 const lim=innerHeight-6;
 let z=1;for(let i=0;i<3;i++){const last=[...mb.querySelectorAll('.menubtns,.stats,.sub')].reduce((b,e)=>Math.max(b,e.getBoundingClientRect().bottom),0);
  if(last<=lim)break;z=Math.max(.6,z*(lim-top)/(last-top));mb.style.setProperty('--mfz',z.toFixed(3));
  col.style.marginTop='0px';const t1=col.getBoundingClientRect().top;col.style.marginTop=(Math.max(0,top-t1)/z).toFixed(1)+'px';}   // zoom also scales the margin
}
{const _rm8=renderMenu;renderMenu=function(){const r=_rm8.apply(this,arguments);kcMenuFit();return r;};
 addEventListener('resize',()=>requestAnimationFrame(kcMenuFit));
 if(window.MutationObserver)['#mResume','#menu','#mArk'].forEach(s=>{const e=$(s);if(e)new MutationObserver(()=>kcMenuFit()).observe(e,{attributes:true,attributeFilter:['hidden']});});
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(kcMenuFit);}
