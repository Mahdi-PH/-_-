// ---- Web site only: start the map at once if a match begins before it finished loading; register the service worker
// (fast repeat opens, offline play) and tell it which picture/voice files this release uses ----
(function(){if(!window.__kcSite)return;
 // pictures that load on demand (rewards, frames, avatars) show a soft pulsing tile until they arrive
 const mark=i=>{if(i.tagName==='IMG'&&/(^|\/)a\//.test(i.getAttribute('src')||'')&&!(i.complete&&i.naturalWidth)){i.classList.add('kcld');}};
 const done=e=>{const i=e.target;if(i&&i.classList&&i.classList.contains('kcld'))i.classList.remove('kcld');};
 document.addEventListener('load',done,true);document.addEventListener('error',done,true);
 new MutationObserver(ms=>ms.forEach(m=>{if(m.type==='attributes')mark(m.target);else m.addedNodes.forEach(n=>{if(n.nodeType!==1)return;mark(n);n.querySelectorAll&&n.querySelectorAll('img').forEach(mark);});}))
  .observe(document.documentElement,{subtree:true,childList:true,attributes:true,attributeFilter:['src']});
 const _sg=startGame;startGame=function(){kcLoadDeferred();return _sg.apply(this,arguments);};
 if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
 const reg=()=>navigator.serviceWorker.register('sw.js').then(r=>{const send=w=>w&&w.postMessage({type:'keep',files:window.__kcAssets||[]});
   send(r.active||r.waiting||r.installing);navigator.serviceWorker.ready.then(x=>send(x.active));}).catch(()=>{});
 if(document.readyState==='complete')setTimeout(reg,1500);else addEventListener('load',()=>setTimeout(reg,1500));})();
