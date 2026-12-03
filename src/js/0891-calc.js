// ---- Calculator: an icon button beside the category pills, shown only for math questions (every mode uses ask()); opens a keypad under the question ----
Object.assign(I18N.ar,{calc:'الحاسبة'});Object.assign(I18N.en,{calc:'Calculator'});
const CALC_ICON='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4.5" y="2.5" width="15" height="19" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><rect x="7.5" y="5.5" width="9" height="4" rx="1" fill="currentColor"/>'+
 [[8.6,13],[12,13],[15.4,13],[8.6,17],[12,17],[15.4,17]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="1.35" fill="currentColor"/>').join('')+'</svg>';
const CALC_KEYS=['7','8','9','÷','C','4','5','6','×','⌫','1','2','3','−','x²','0','.','√','+','='];
const CALC={expr:'',prev:'',done:false};
// safe evaluator: + − × ÷, unary minus, √ prefix, ² postfix
function calcEval(s){let i=0;const peek=()=>s[i];
 function num(){let j=i;while(i<s.length&&/[0-9.]/.test(s[i]))i++;if(i===j)throw 0;const v=parseFloat(s.slice(j,i));if(isNaN(v))throw 0;return v;}
 function fac(){let neg=false;if(peek()==='−'){neg=true;i++;}let roots=0;while(peek()==='√'){roots++;i++;}let v=num();while(peek()==='²'){v=v*v;i++;}while(roots--){if(v<0)throw 0;v=Math.sqrt(v);}while(peek()==='²'){v=v*v;i++;}return neg?-v:v;}
 function term(){let v=fac();while(peek()==='×'||peek()==='÷'){const o=s[i++],w=fac();if(o==='×')v*=w;else{if(w===0)throw 0;v/=w;}}return v;}
 let v=term();while(peek()==='+'||peek()==='−'){const o=s[i++],w=term();v=o==='+'?v+w:v-w;}
 if(i!==s.length||!isFinite(v))throw 0;return+v.toPrecision(12);}
function calcFmt(v){return String(v).replace('-','−');}
function calcPress(k){const C=CALC,ops='+−×÷',last=C.expr.slice(-1),isOp=ops.includes(last);
 if(!C.done&&C.expr.length>=22&&!['C','⌫','='].includes(k))return;
 if(k==='C'){C.expr='';C.prev='';C.done=false;}
 else if(k==='⌫'){if(C.done){C.expr='';C.prev='';C.done=false;}else C.expr=C.expr.slice(0,-1);}
 else if(k==='='){if(!C.expr||C.done)return calcPaint();let v;try{v=calcEval(C.expr);}catch(e){C.prev=C.expr;C.expr='';C.done=false;calcPaint(true);return;}C.prev=C.expr+' =';C.expr=calcFmt(v);C.done=true;}
 else if(/^[0-9]$/.test(k)){if(C.done){C.expr='';C.prev='';C.done=false;}if(last==='²')C.expr+='×';C.expr+=k;}
 else if(k==='.'){if(C.done){C.expr='';C.prev='';C.done=false;}const cur=C.expr.split(/[+−×÷√]/).pop();if(cur.includes('.')||last==='²')return;C.expr+=(cur===''?'0':'')+'.';}
 else if(ops.includes(k)){C.done=false;if(!C.expr){if(k==='−')C.expr='−';return calcPaint();}if(last==='√'||last==='.')return;if(isOp){if(C.expr.length===1)return calcPaint();C.expr=C.expr.slice(0,-1);}C.expr+=k;}
 else if(k==='x²'){if(/[0-9²]/.test(last)){C.done=false;C.expr+='²';}}
 else if(k==='√'){if(C.done){C.expr='';C.prev='';C.done=false;}if(/[0-9.²]/.test(C.expr.slice(-1)))C.expr+='×';C.expr+='√';}
 calcPaint();}
function calcPaint(err){const p=$('#qmodal .kcalc');if(!p)return;
 p.querySelector('.cp bdi').textContent=CALC.prev;
 const v=p.querySelector('.cv');v.classList.toggle('err',!!err);v.querySelector('bdi').textContent=err?'—':(CALC.expr||'0');v.classList.toggle('res',CALC.done);}
function calcOpen(on){const sh=$('#qmodal .sheet'),b=$('#qCalc');if(!sh||!b)return;on=on&&!b.hidden;sh.classList.toggle('calc-on',on);b.setAttribute('aria-pressed',on?'true':'false');$('#qmodal .kcalc').hidden=!on;}
function calcSync(q){const b=$('#qCalc');if(!b)return;b.setAttribute('aria-label',t('calc'));b.title=t('calc');b.hidden=!(q&&q.cat==='math');CALC.expr='';CALC.prev='';CALC.done=false;calcPaint();calcOpen(false);}
(function(){
 const b=document.createElement('button');b.id='qCalc';b.type='button';b.className='qcalc';b.hidden=true;b.setAttribute('aria-pressed','false');b.setAttribute('aria-label',t('calc'));b.title=t('calc');b.innerHTML=CALC_ICON;
 $('#qdiff').after(b);
 const p=document.createElement('div');p.className='kcalc';p.hidden=true;p.dir='ltr';
 p.innerHTML='<div class="cd"><div class="cp"><bdi dir="ltr"></bdi></div><div class="cv"><bdi dir="ltr">0</bdi></div></div><div class="ck">'+
  CALC_KEYS.map(k=>'<button type="button" data-k="'+k+'" class="'+('÷×−+'.includes(k)?'op':k==='='?'eq':k==='C'||k==='⌫'?'fn':k==='x²'||k==='√'?'sp':'')+'">'+k+'</button>').join('')+'</div>';
 $('#qtext').after(p);
 b.addEventListener('click',()=>{calcOpen(!$('#qmodal .sheet').classList.contains('calc-on'));try{SND.play('select');}catch(e){}});
 p.addEventListener('pointerdown',e=>{if(e.target.closest('button'))e.preventDefault();});
 p.addEventListener('click',e=>{const k=e.target.closest('button[data-k]');if(!k)return;calcPress(k.dataset.k);
  try{if(SND.ctx&&SND.ui)SND.noise(SND.ctx.currentTime,.035,.035,2600,{q:.9,dest:SND.ui});}catch(_){}
  k.classList.add('kdown');setTimeout(()=>k.classList.remove('kdown'),110);});
 // keyboard: while the keypad is open and the question is unanswered, typing goes to the calculator
 const KM={'+':'+','-':'−','*':'×','x':'×','X':'×','/':'÷','.':'.',',':'.','=':'=','Enter':'=','Backspace':'⌫','Delete':'C','c':'C','C':'C','r':'√','s':'x²'};
 document.addEventListener('keydown',e=>{const sh=$('#qmodal .sheet');if(!sh||!sh.classList.contains('calc-on')||$('#qmodal').hidden||!G||G.qnext||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key==='Escape'){calcOpen(false);}else{const k=/^[0-9]$/.test(e.key)?e.key:KM[e.key];if(!k)return;calcPress(k);const el=$('#qmodal .kcalc button[data-k="'+k+'"]');if(el){el.classList.add('kdown');setTimeout(()=>el.classList.remove('kdown'),110);}}
  e.preventDefault();e.stopImmediatePropagation();},true);
})();
