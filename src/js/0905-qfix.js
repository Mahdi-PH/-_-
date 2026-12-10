// ---- Question fixes from the admin page: a fixed question is asked with its corrected text and answers, a deleted one is never asked.
// The list comes with the hidden questions at each match start and is kept on this device for offline play. ----
const QF={map:new Map(),key:'kc-qfix'};
function qfSet(list){QF.map=new Map();(list||[]).forEach(f=>{if(f&&f.q)QF.map.set(f.q,f);});}
try{qfSet(JSON.parse(localStorage.getItem(QF.key)||'[]'));}catch(e){}
async function qfLoad(){try{await trInit();const l=await (TR.off?LocalBackend:NB).questionFixes();if(Array.isArray(l)){qfSet(l);try{localStorage.setItem(QF.key,JSON.stringify(l));}catch(e){}}}catch(e){}qfHide();}
// deleted questions join the hidden ones, so the bank never offers them
function qfHide(){if(typeof QR==='undefined')return;QF.map.forEach(f=>{if(f.del)QR.hidden.add(f.q);});}
function qfApply(q,f){const old=q.opts||[],right=f.a,oldRight=old[q.ans];
 const wrongs=Array.isArray(f.w)&&f.w.length===3?f.w:(old.includes(right)?old.filter(x=>x!==right):old.filter(x=>x!==oldRight));
 const m=mk(q.cat,q.diff,f.nq||q.q,right,wrongs);return Object.assign({},q,{q:m.q,opts:m.opts,ans:m.ans,fixed:true});}
(function(){
 const _pq=pickQ;pickQ=function(){for(let n=0;n<8;n++){let q=_pq.apply(this,arguments),seen=new Set();
   while(q&&QF.map.has(q.q)&&!seen.has(q.q)){const f=QF.map.get(q.q);seen.add(q.q);if(f.del){q=null;break;}q=qfApply(q,f);}
   if(q)return q;}
  return genMath(arguments[0]);};
 const _qh=qrLoadHidden;qrLoadHidden=async function(){await Promise.all([_qh.apply(this,arguments),qfLoad()]);qfHide();};
 qfLoad();
})();
