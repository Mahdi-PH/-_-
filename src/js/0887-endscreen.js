// ---- Victory screen v3: winner hero, medal podium rows, confetti, distinct victory / podium / defeat music; uniform framed avatars in the match HUD ----
Object.assign(I18N.ar,{es_win:'انتصرت! القلاع لك',es_end:'انتهت المعركة',es_strat:'نصر استراتيجي',es_points:'فوز بالنقاط',es_winner:'الفائز',es_place:'المركز {0}',es_you:'أنت',
 es_lands:'أراضٍ',es_atk:'هجمات',es_chal:'تحديات',es_correct:'إجابات صحيحة {0}/{1}',es_pts:'نقطة'});
Object.assign(I18N.en,{es_win:'Victory! The castles are yours',es_end:'Battle over',es_strat:'Strategic victory',es_points:'Victory on points',es_winner:'Winner',es_place:'Place {0}',es_you:'You',
 es_lands:'Lands',es_atk:'Attacks',es_chal:'Challenges',es_correct:'Correct answers {0}/{1}',es_pts:'pts'});

// ---------- sound: three distinct endings ----------
Object.assign(SND,{
 duck(sec){if(!this.ctx||!this.mus)return;const g=this.mus.gain,t=this.ctx.currentTime,v=ST.musVol*.9;try{g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v*.12,t+.25);g.setValueAtTime(v*.12,t+sec);g.linearRampToValueAtTime(v,t+sec+1.6);}catch(e){}},
 crash(t,v,d){this.noise(t,d||2.2,v||.16,6500,{ty:'highpass',rv:.55});this.noise(t,.5,(v||.16)*.8,3200,{q:.6});},
 choir(ms,t,d,v){ms.forEach(m=>[-11,0,10].forEach(dt=>this.note(mid2f(m),t,d,{ty:'sawtooth',v:v||.022,a:.45,sus:1,rl:.9,fl:1700,dt,vib:7,rv:.55})));},
 cheer(t,d,v){[[900,.9],[1500,.7],[2400,.5]].forEach(([f,k],i)=>this.noise(t+i*.05,d,(v||.05)*k,f,{q:.8,a:d*.35,rv:.4}));},
 roll(t,d,v0,v1){const n=Math.round(d/.055);for(let i=0;i<n;i++)this.kick(t+i*.055,v0+(v1-v0)*i/n);},
 victory(){if(!this.ctx)return;const t=this.ctx.currentTime+.02;this.duck(5.2);
  this.roll(t,.75,.12,.45);this.noise(t,.8,.05,400,{fe:3500,q:.6,a:.6});
  const h=t+.8;[50,57,62,66,69].forEach(m=>this.brass(m,h,.55,.085));this.kick(h,.8);this.crash(h,.15,1.6);
  [[69,.2,.17],[69,.4,.11],[74,.53,.36],[78,.93,.24],[76,1.18,.16],[78,1.34,.16],[81,1.5,1.5]].forEach(([m,a,d])=>this.brass(m,h+a,d,.12,{vib:a>1.4?6:0}));
  [[62,1.5],[66,1.5],[69,1.5],[50,1.5],[57,1.5]].forEach(([m,a])=>this.brass(m,h+a,1.7,.07));
  this.kick(h+1.5,.85);this.crash(h+1.5,.2,2.6);this.choir([62,66,69,74],h+1.45,2.8,.02);this.cheer(h+1.55,2.6,.06);
  [81,86,90,93,98].forEach((m,i)=>this.bell(mid2f(m),h+1.6+i*.085,.09,1.4,{rv:.5,dl:.25}));
  [0,.22,.44].forEach(a=>this.kick(h+.53+a*.4,.35));},
 podium(){if(!this.ctx)return;const t=this.ctx.currentTime+.02;this.duck(3.2);
  [67,71,74,79].forEach((m,i)=>this.bell(mid2f(m),t+i*.12,.16,1.1,{rv:.45}));[55,62,67].forEach(m=>this.brass(m,t+.5,1.2,.06,{a:.12}));
  this.brass(74,t+.5,.3,.08);this.brass(79,t+.8,1,.08);this.noise(t+.5,1.2,.05,6000,{ty:'highpass',rv:.4});this.kick(t+.5,.4);},
 defeat(){if(!this.ctx)return;const t=this.ctx.currentTime+.02;this.duck(4.6);
  this.kick(t,.45);this.noise(t,2.8,.05,380,{ty:'lowpass',a:1.2,rv:.5});
  [[69,0,.7],[65,.55,.7],[62,1.1,.9],[61,1.85,1.4]].forEach(([m,a,d])=>this.note(mid2f(m),t+a,d,{ty:'sawtooth',v:.07,fl:1100,f0:400,fs:.25,a:.08,sus:1,rl:.4,vib:5,rv:.5}));
  [38,45,50].forEach(m=>this.note(mid2f(m),t+1.85,2.2,{ty:'triangle',v:.12,a:.2,sus:1,rl:1.2,rv:.4}));this.kick(t+1.85,.55);this.kick(t+2.5,.3);
  this.bell(mid2f(74),t+2.2,.05,2.4,{rv:.7});}
});

// ---------- avatars ----------
function esAv(p){const d=document.createElement('div');d.innerHTML=panelHTML(p);const a=d.querySelector('.av');return a?a.outerHTML:'';}
const ES_I={land:typeof LAND_SVG!=='undefined'?LAND_SVG:'',
 atk:'<svg viewBox="0 0 24 24"><path d="M4 3h3l9 9-1.4 1.4 1.4 1.4 1.5-1.5 1.4 1.4-1.5 1.5L21 19l-2 2-2.3-2.3-1.5 1.5-1.4-1.4 1.5-1.5-1.4-1.4L12.5 18 4 9.5zM20 3v3l-5.5 5.5-2.8-2.8L17 3z" fill="currentColor"/></svg>',
 chal:'<svg viewBox="0 0 24 24"><path d="M13.5 2 4 14h6.5L9 22l10-12.5h-6.6z" fill="currentColor"/></svg>'};

// ---------- the screen ----------
function esRender(rk,me,win,won){
 const body=$('#endBody'),keep=[...body.querySelectorAll('.pgbox')];const myIdx=rk.findIndex(r=>r.p===me),place=myIdx+1,last=place===rk.length&&rk.length>1;
 const W=rk.find(r=>r.p===win)||rk[0],kind=G.win?t('es_strat'):t('es_points'),mode=won?'win':(place<=3&&!last?'podium':'lose');
 const title=$('#endTitle');title.className='es-title '+mode;title.innerHTML=(won?KC_TROPHY:'')+'<span>'+esc(won?t('es_win'):t('es_end'))+'</span>'+(won?'':'<em class="es-myplace">'+esc(t('es_place',place))+'</em>');
 const hero='<div class="es-hero '+mode+'" style="--c:'+win.color+'"><div class="es-rays"></div>'+
  '<div class="es-avw">'+kcCrown('es-crown')+esAv(win)+'</div>'+
  '<div class="es-ht"><span class="es-kick">'+esc(kind)+' · '+esc(t('es_winner'))+'</span><b class="es-name"><bdi>'+esc(win.name)+'</bdi>'+(win===me?' <i class="es-you">'+esc(t('es_you'))+'</i>':'')+'</b>'+
  '<span class="es-score"><b data-to="'+W.s+'">'+(reduced()?W.s:0)+'</b> '+esc(t('es_pts'))+'</span></div></div>';
 const rows='<div class="es-list">'+rk.map((r,i)=>{const p=r.p;return'<div class="es-row'+(p===win?' first':'')+(p===me?' me':'')+(p.alive===false?' dead':'')+'" style="--c:'+p.color+';--d:'+(i*.12+.25)+'s">'+
  '<span class="es-medal m'+Math.min(i+1,4)+'">'+(i+1)+'</span><span class="es-av">'+esAv(p)+'</span>'+
  '<span class="es-nm"><b><bdi>'+esc(p.name)+'</bdi>'+(p===me?' <i class="es-you">'+esc(t('es_you'))+'</i>':'')+'</b><span class="es-chips">'+
  '<i title="'+esc(t('es_lands'))+'">'+ES_I.land+r.n+'</i><i title="'+esc(t('es_atk'))+'">'+ES_I.atk+(p.atk||0)+'</i><i title="'+esc(t('es_chal'))+'">'+ES_I.chal+(p.chal||0)+'</i></span></span>'+
  '<span class="es-pts"><b>'+r.s+'</b><small>'+esc(t('es_pts'))+'</small></span></div>';}).join('')+'</div>';
 body.className='es-body';body.innerHTML=hero+rows+'<div class="es-me"><span>✔ '+esc(t('es_correct',me.correct,me.asked))+'</span></div>';keep.forEach(k=>body.appendChild(k));
 $('#endModal').classList.add('es-on');$('#endModal').dataset.es=mode;
 // count-up
 const sc=body.querySelector('.es-score b');if(sc&&!reduced()){const to=+sc.dataset.to,t0=performance.now()+500;const f=n=>{const k=Math.min(1,Math.max(0,(n-t0)/1100));sc.textContent=Math.round(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f);};requestAnimationFrame(f);}
 // confetti for a victory
 const old=$('#endModal .es-fx');if(old)old.remove();
 if(won&&!reduced()){const fx=document.createElement('div');fx.className='es-fx';const cols=['#ffd45c','#fff3c4','#ff9f43','#7cc4ff','#ffffff','#e9a225'];
  fx.innerHTML=Array.from({length:46},(_,i)=>'<i style="left:'+(Math.random()*100).toFixed(1)+'%;--c:'+cols[i%cols.length]+';--dl:'+(Math.random()*1.6).toFixed(2)+'s;--du:'+(2.4+Math.random()*1.8).toFixed(2)+'s;--r:'+(Math.random()*720-360).toFixed(0)+'deg;--x:'+(Math.random()*80-40).toFixed(0)+'px;--w:'+(5+Math.random()*5).toFixed(1)+'px"></i>').join('');
  $('#endModal').appendChild(fx);setTimeout(()=>fx.remove(),5200);}
 // music + row reveal ticks
 SND[mode==='win'?'victory':mode==='podium'?'podium':'defeat']();
 if(!reduced())rk.forEach((r,i)=>setTimeout(()=>{if(SND.ctx&&!$('#endModal').hidden){const c=SND.ctx.currentTime;SND.noise(c,.14,.06,900,{fe:4000,q:.7,dest:SND.ui});if(r.p===win)SND.bell(mid2f(88),c+.05,.08,.6,{dest:SND.ui,rv:.3});}},(i*.12+.25)*1000));}

(function(){const _e=endGame;endGame=function(){const P=SND.play;SND.play=function(n){if(n==='win'||n==='lose')return;return P.apply(this,arguments);};let r;
  try{r=_e.apply(this,arguments);}finally{SND.play=P;}
  try{const rk=ranking(),me=G.players[0],win=G.win?G.players[G.win.p]:rk[0].p;esRender(rk,me,win,win===me);}catch(e){console.warn('end screen',e);SND.play('win');}return r;};
 // every HUD avatar sits in a frame of the same size: players without one get the free classic frame
 const _ph=panelHTML;panelHTML=function(p){let h=_ph.apply(this,arguments);if(!/class="av fr-img/.test(h))h=h.replace('<span class="av"','<span class="av fr-img fr-cgold"');return h;};})();
