// ---- Report a wrong question: a flag icon in the question window, shown only after answering (never costs answer time);
// reasons in one tap + optional short note; questions that 3 different players reported stop being asked until reviewed ----
Object.assign(I18N.ar,{qr_flag:'الإبلاغ عن خطأ في السؤال',qr_title:'الإبلاغ عن السؤال',qr_wrong:'الإجابة الصحيحة خاطئة',qr_unclear:'السؤال غير واضح',
 qr_typo:'خطأ إملائي',qr_other:'سبب آخر',qr_note:'ملاحظة (اختيارية)',qr_send:'إرسال',qr_cancel:'إلغاء',qr_thanks:'شكرًا، وصل البلاغ ✓',
 qr_already:'أبلغت عن هذا السؤال من قبل',qr_limit:'وصلت حد البلاغات اليوم',qr_fail:'تعذّر إرسال البلاغ',qr_pick:'اختر السبب'});
Object.assign(I18N.en,{qr_flag:'Report a mistake in this question',qr_title:'Report question',qr_wrong:'The correct answer is wrong',qr_unclear:'The question is unclear',
 qr_typo:'Spelling mistake',qr_other:'Other reason',qr_note:'Note (optional)',qr_send:'Send',qr_cancel:'Cancel',qr_thanks:'Thanks, report sent ✓',
 qr_already:'You already reported this question',qr_limit:'You reached today\'s report limit',qr_fail:'Could not send the report',qr_pick:'Choose a reason'});
const QR={cur:null,reason:'',sent:new Set(),hidden:new Set()};
const QR_FLAG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M7 4h11l-3 4 3 4H7z" fill="currentColor"/></svg>';
function qrReset(){const b=$('#qFlag');if(b){b.hidden=true;b.classList.remove('done');}qrClose();}
function qrAnswered(q){QR.cur=q;const b=$('#qFlag');if(!b||!q||!q.q)return;b.hidden=false;b.classList.toggle('done',QR.sent.has(q.q));b.title=t('qr_flag');b.setAttribute('aria-label',t('qr_flag'));}
function qrOpen(){const q=QR.cur;if(!q)return;if(QR.sent.has(q.q)){toast(t('qr_already'),1600);return;}QR.reason='';
 const p=$('#qrPop');p.innerHTML='<div class="qrh"><b>'+QR_FLAG+esc(t('qr_title'))+'</b></div><div class="qrr" role="radiogroup">'+
  ['wrong','unclear','typo','other'].map(k=>'<button type="button" role="radio" aria-checked="false" data-qr="'+k+'">'+esc(t('qr_'+k))+'</button>').join('')+'</div>'+
  '<input type="text" id="qrNote" maxlength="200" placeholder="'+esc(t('qr_note'))+'">'+
  '<div class="qrf"><button type="button" class="mbtn navy sm" id="qrCancel">'+esc(t('qr_cancel'))+'</button><button type="button" class="mbtn gold sm" id="qrSend" disabled>'+esc(t('qr_send'))+'</button></div>';
 p.hidden=false;$('#qrDim').hidden=false;}
function qrClose(){const p=$('#qrPop');if(p)p.hidden=true;const d=$('#qrDim');if(d)d.hidden=true;}
async function qrSend(){const q=QR.cur,b=$('#qrSend');if(!q||!QR.reason){toast(t('qr_pick'),1200);return;}b.disabled=true;
 const r={q:q.q,cat:q.cat,diff:q.diff,answer:(q.opts||[])[q.ans],opts:(q.opts||[]).slice(0,4),reason:QR.reason,note:($('#qrNote').value||'').trim()};
 let res=null;try{await trInit();res=await (TR.off?LocalBackend:NB).reportQuestion(r);}catch(e){}
 if(res&&(res.ok||res.error==='already')){QR.sent.add(q.q);qrClose();const f=$('#qFlag');if(f)f.classList.add('done');toast(t(res.ok?'qr_thanks':'qr_already'),1600);if(res.ok)SND.play('claim');return;}
 b.disabled=false;toast(t(res&&res.error==='limit'?'qr_limit':'qr_fail'),1800);}
// hidden questions are fetched once per match start and skipped by pickQ (see 0898)
async function qrLoadHidden(){try{await trInit();const l=await (TR.off?LocalBackend:NB).hiddenQuestions();QR.hidden=new Set(l||[]);}catch(e){}}
(function(){
 const b=document.createElement('button');b.id='qFlag';b.type='button';b.className='qflag';b.hidden=true;b.innerHTML=QR_FLAG;
 const anchor=$('#qCalc')||$('#qdiff');anchor.after(b);
 const sh=$('#qmodal .sheet');const d=document.createElement('div');d.id='qrDim';d.hidden=true;const p=document.createElement('div');p.id='qrPop';p.hidden=true;p.setAttribute('role','dialog');
 sh.appendChild(d);sh.appendChild(p);
 b.addEventListener('click',qrOpen);d.addEventListener('click',qrClose);
 p.addEventListener('click',e=>{const r=e.target.closest('[data-qr]');if(r){QR.reason=r.dataset.qr;p.querySelectorAll('[data-qr]').forEach(x=>x.setAttribute('aria-checked',String(x===r)));$('#qrSend').disabled=false;return;}
  if(e.target.closest('#qrCancel')){qrClose();return;}if(e.target.closest('#qrSend'))qrSend();});
 // while the report box is open, keys belong to it (Enter must not jump to the next question)
 document.addEventListener('keydown',e=>{const p=$('#qrPop');if(!p||p.hidden)return;if(e.key==='Escape'){qrClose();e.preventDefault();e.stopImmediatePropagation();return;}
  if(e.target&&e.target.id==='qrNote'&&e.key!=='Enter')return;if(e.key==='Enter'&&!$('#qrSend').disabled)qrSend();e.preventDefault();e.stopImmediatePropagation();},true);
 const _sg=startGame;startGame=function(){qrLoadHidden();return _sg.apply(this,arguments);};
 qrLoadHidden();
})();
