// ---- No repeats between matches: each account remembers the last 300 questions it was shown (on this device).
// A question is chosen from unseen ones of the same category and difficulty first; seen ones come back only when those run out.
// Questions hidden by player reports (QR.hidden) are never asked. ----
const QS={max:300,key:'',list:[],set:new Set()};
function qsHash(s){let h=5381;s=String(s||'');for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return h.toString(36);}
function qsLoad(){const k='kc-seen-q-'+(((typeof Profile!=='undefined'&&Profile.data)||{}).user||'guest');if(QS.key===k)return;QS.key=k;QS.list=[];
 try{const a=JSON.parse(localStorage.getItem(k)||'[]');if(Array.isArray(a))QS.list=a.slice(-QS.max);}catch(e){}QS.set=new Set(QS.list);}
function qsSeen(text){qsLoad();return QS.set.has(qsHash(text));}
function qsMark(text){qsLoad();const h=qsHash(text);if(QS.set.has(h)){QS.list.splice(QS.list.indexOf(h),1);}QS.list.push(h);
 while(QS.list.length>QS.max)QS.list.shift();QS.set=new Set(QS.list);try{localStorage.setItem(QS.key,JSON.stringify(QS.list));}catch(e){}}
pickQ=function(diff){const cats=qCats(G.cats),BY=qBy(),GEN=qGen(),hidden=(typeof QR!=='undefined'&&QR.hidden)||new Set();
 const free=s=>!G.asked.has(s)&&!hidden.has(s);
 const take=q=>{G.asked.add(q.q);qsMark(q.q);return q;};
 for(let n=0;n<60;n++){const relax=n>=40,cat=pick(cats),gens=GEN[cat],cur=BY[cat];let q=null;
  if(gens&&(!cur||Math.random()<.5)){q=pick(gens)(diff);if(!free(q.q)||(!relax&&qsSeen(q.q)))q=null;}
  else if(cur){for(const d of [diff,diff-1,diff+1,diff-2,diff+2]){if(d<1||d>3)continue;const all=cur[d].filter(r=>free(r[2]));if(!all.length)continue;
    // unseen of this category and difficulty first; already-seen ones only when none are left
    const fresh=all.filter(r=>!qsSeen(r[2])),r=pick(fresh.length?fresh:all);q=mk(r[0],r[1],r[2],r[3],r.slice(4));break;}}
  if(q)return take(q);}
 return take(qMath(diff));};
