// ---- Android app offline copy: if the app had to fall back to its bundled copy (no internet at launch), keep checking for the live game and switch to it when it is reachable and no match is running ----
(function(){if(location.href.indexOf('file:///android_asset')!==0)return;const LIVE='https://mahdi-ph.github.io/-_-/';let busy=false;
 const idle=()=>{const h=document.getElementById('hudTop'),q=document.getElementById('qmodal');return(!h||h.hidden)&&(!q||q.hidden);};
 async function check(){if(busy||!navigator.onLine||!idle())return;busy=true;
  try{const c=new AbortController(),tm=setTimeout(()=>c.abort(),8000);await fetch(LIVE+'?ping='+Date.now(),{mode:'no-cors',cache:'no-store',signal:c.signal});clearTimeout(tm);location.replace(LIVE);}catch(e){}busy=false;}
 setTimeout(check,2500);setInterval(check,12000);window.addEventListener('online',()=>setTimeout(check,800));})();
