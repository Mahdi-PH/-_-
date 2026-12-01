// ---------- settings ----------
const RMQ=!!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
const DEF={name:'',opps:3,ai:1,map:3,rounds:14,qdiff:0,timer:20,turnTime:30,hudOp:100,psave:0,btnScale:{},btnPos:{},speed:1,cats:Object.keys(CATS),lang:'ar',confirmTap:true,pressFx:true,haptics:true,hints:true,invertPan:false,zoomBtns:true,panSens:100,zoomSens:100,quality:(navigator.hardwareConcurrency||8)<=4?1:2,bgQuality:2,fx:2,shadows:true,anim:true,reduce:RMQ,perf:false,mute:false,hero:'knight',voiceOn:true,voiceVol:.9,chatOn:true,masterVol:.9,musVol:.5,sfxVol:.7,uiVol:.6,showHints:true,confirmAns:false,showCorrect:true,showProgress:true,confirmExit:true,textSize:100,contrast:false,labels:false,symbols:true,font:'cairo'};
let ST=(function(){try{const r=JSON.parse(localStorage.getItem('qk-settings')||'null');const s=Object.assign({},DEF,r||{});if(s.v!==14){s.v=14;s.opps=3;}s.cats=(s.cats||[]).filter(c=>CATS[c]);if(!s.cats.length)s.cats=DEF.cats.slice();return s;}catch(e){return Object.assign({},DEF);}})();
function saveST(){try{localStorage.setItem('qk-settings',JSON.stringify(ST));}catch(e){}}
// ---------- audio ----------
// Procedural score + effects (WebAudio, no files). Music = pad + bass + harp arpeggio + flute melody + soft percussion,
// with reverb/delay; mood switches menu / game / tense (last seconds of a question).
const mid2f=n=>440*Math.pow(2,(n-69)/12);
const CHORDS=[[50,53,57],[46,50,53],[43,46,50],[45,49,52],[53,57,60],[48,52,55],[46,50,53],[45,49,52]]; // Dm Bb Gm A | F C Bb A
const SCALE=[62,64,65,67,69,70,72,74,76,77,79,81,82,84];
const SND={ctx:null,nb:null,on:false,tm:null,next:0,step:0,mood:'menu',tenseUntil:0,mq:[],ph:-1,tickN:0,tickT:0,li:6,
init(){if(this.ctx)return;try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=this.ctx=new C();
 const cp=this.comp=c.createDynamicsCompressor();cp.threshold.value=-16;cp.knee.value=18;cp.ratio.value=4;cp.attack.value=.006;cp.release.value=.25;
 this.master=c.createGain();this.master.connect(cp);cp.connect(c.destination);
 this.sfx=c.createGain();this.ui=c.createGain();this.mus=c.createGain();[this.sfx,this.ui,this.mus].forEach(g=>g.connect(this.master));
 const b=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;this.nb=b;
 // the reverb impulse (~250k samples) is built after the tap, in small slices, so the first touch isn't blocked
 this.revIn=c.createGain();const rv=c.createConvolver();
 {const len=Math.floor(c.sampleRate*2.6),ir=c.createBuffer(2,len,c.sampleRate),A=ir.getChannelData(0),B=ir.getChannelData(1);let i=0;
  const step=()=>{const e=Math.min(len,i+12000);for(;i<e;i++){const k=Math.pow(1-i/len,2.4);A[i]=(Math.random()*2-1)*k;B[i]=(Math.random()*2-1)*k;}if(i<len)setTimeout(step,16);else try{rv.buffer=ir;}catch(x){}};setTimeout(step,60);}const ro=c.createGain();ro.gain.value=.55;this.revIn.connect(rv);rv.connect(ro);ro.connect(this.master);
 this.dlyIn=c.createGain();const dl=c.createDelay(1.2);dl.delayTime.value=60/92*.75;const fb=c.createGain();fb.gain.value=.34;const lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=2400;const dout=c.createGain();dout.gain.value=.5;
 this.dlyIn.connect(dl);dl.connect(lp);lp.connect(fb);fb.connect(dl);lp.connect(dout);dout.connect(this.master);dout.connect(this.revIn);
 this.apply();}catch(e){this.ctx=null;}},
apply(){if(!this.ctx)return;this.master.gain.value=ST.mute?0:ST.masterVol;this.sfx.gain.value=ST.sfxVol;this.ui.gain.value=ST.uiVol;this.mus.gain.value=ST.musVol*.9;},
resume(){if(this.ctx&&this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});},
// --- building blocks ---
note(f,t,d,o){o=o||{};const c=this.ctx,osc=c.createOscillator(),g=c.createGain(),a=o.a||.008,v=o.v||.2;osc.type=o.ty||'sine';osc.frequency.setValueAtTime(f,t);if(o.to)osc.frequency.exponentialRampToValueAtTime(o.to,t+d);if(o.dt)osc.detune.value=o.dt;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+a);if(o.sus)g.gain.setValueAtTime(v,t+Math.max(a+.01,d-(o.rl||.25)));g.gain.exponentialRampToValueAtTime(.0001,t+d);
 let n=osc;if(o.fl){const fl=c.createBiquadFilter();fl.type='lowpass';fl.frequency.setValueAtTime(o.f0||o.fl,t);if(o.f0)fl.frequency.exponentialRampToValueAtTime(o.fl,t+(o.fs||.1));fl.Q.value=o.q||.7;osc.connect(fl);n=fl;}
 n.connect(g);g.connect(o.dest||this.sfx);
 if(o.rv){const s=c.createGain();s.gain.value=o.rv;g.connect(s);s.connect(this.revIn);}
 if(o.dl){const s=c.createGain();s.gain.value=o.dl;g.connect(s);s.connect(this.dlyIn);}
 if(o.vib){const l=c.createOscillator(),lg=c.createGain();l.frequency.value=5.4;lg.gain.value=o.vib;l.connect(lg);lg.connect(osc.detune);l.start(t);l.stop(t+d+.05);}
 osc.start(t);osc.stop(t+d+.06);},
noise(t,d,v,fc,o){o=o||{};const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=this.nb;f.type=o.ty||'bandpass';f.frequency.setValueAtTime(fc,t);if(o.fe)f.frequency.exponentialRampToValueAtTime(o.fe,t+d);f.Q.value=o.q||1;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+(o.a||.004));g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(f);f.connect(g);g.connect(o.dest||this.sfx);
 if(o.rv){const r=c.createGain();r.gain.value=o.rv;g.connect(r);r.connect(this.revIn);}s.start(t,Math.random());s.stop(t+d+.05);},
bell(f,t,v,d,o){o=o||{};[[1,1],[2.76,.45],[5.4,.22],[8.93,.1]].forEach(([m,a],i)=>this.note(f*m,t,d/(1+i*.55),Object.assign({v:v*a,a:.003},o)));},
brass(m,t,d,v,o){o=o||{};const f=mid2f(m);[-7,6].forEach(dt=>this.note(f,t,d,Object.assign({ty:'sawtooth',dt,v:v,a:.035,sus:1,rl:.2,fl:2400,f0:500,fs:.12,q:1.2,rv:.25},o)));},
kick(t,v,dest){this.note(130,t,.28,{v:v||.5,to:42,dest:dest||this.sfx,a:.003});this.noise(t,.03,(v||.5)*.25,1800,{dest:dest||this.sfx});},
// --- sound effects ---
play(n){if(!this.ctx)return;const c=this.ctx,t=c.currentTime+.005,U=this.ui,F=this.sfx;
 switch(n){
 case'click':this.noise(t,.04,.9,2600,{dest:U,q:1.2});this.note(1250,t,.06,{v:.2,ty:'triangle',dest:U,to:800});break;
 case'select':this.bell(880,t,.28,.45,{dest:U,rv:.2});this.bell(1319,t+.07,.24,.5,{dest:U,rv:.25});break;
 case'tick':{if(t-this.tickT>1.6)this.tickN=0;this.tickT=t;this.tickN++;this.tenseUntil=t+2.4;const f=900*Math.pow(2,Math.min(this.tickN,8)/12);this.note(f,t,.07,{v:.2,ty:'square',fl:3200,dest:U});this.note(f/2,t,.12,{v:.3,dest:U});break;}
 case'correct':[72,76,79,84,88].forEach((m,i)=>this.bell(mid2f(m),t+i*.075,.13,.9,{rv:.3}));this.noise(t,.5,.05,9000,{ty:'highpass',rv:.3});[60,64,67].forEach(m=>this.note(mid2f(m),t,.7,{ty:'triangle',v:.07,sus:1,rv:.3,a:.04}));break;
 case'wrong':this.kick(t,.5);[196,185].forEach((f,i)=>this.note(f,t+.02,.55,{ty:'sawtooth',v:.1,to:f*.62,fl:600,dt:i?9:-9,rv:.15}));this.note(70,t,.5,{ty:'square',v:.07,to:45,fl:300});break;
 case'hit':this.noise(t,.3,.4,3800,{q:.7,rv:.2});this.bell(330,t,.2,.7,{rv:.2});this.bell(497,t+.02,.12,.5);this.kick(t,.6);break;
 case'capture':[62,66,69,74].forEach((m,i)=>this.brass(m,t+i*.12,.28+(i==3?.5:0),.1));[50,57].forEach(m=>this.brass(m,t+.36,.8,.07));this.noise(t+.36,.9,.1,7500,{ty:'highpass',rv:.4});this.noise(t,.4,.07,500,{fe:3000,q:.6});this.kick(t+.36,.5);break;
 case'turn':this.bell(392,t,.16,1.4,{rv:.45});this.bell(587,t+.01,.08,1.2,{rv:.45});this.noise(t,.35,.04,500,{fe:2200,q:.5,a:.1});break;
 case'power':[76,79,83,86,91,95].forEach((m,i)=>this.bell(mid2f(m),t+i*.055,.2,.5,{dest:U,rv:.3}));this.noise(t,.45,.07,6000,{ty:'highpass',dest:U});break;
 case'win':{[[62,0,.3],[62,.3,.15],[69,.45,.3],[74,.75,.5],[66,1.3,.15],[69,1.45,.15],[74,1.6,1.1]].forEach(([m,a,d])=>this.brass(m,t+a,d,.11));[50,57,62].forEach(m=>this.brass(m,t+1.6,1.3,.08));[0,.15,.3,.45].forEach((a,i)=>this.kick(t+a+.0,.35+i*.05));this.kick(t+1.6,.7);this.noise(t+1.6,1.6,.12,7000,{ty:'highpass',rv:.5});[74,78,81,86,90,93].forEach((m,i)=>this.bell(mid2f(m),t+1.7+i*.09,.1,1.2,{rv:.4}));break;}
 case'tap':[50,57,62,66,69,74].forEach((m,i)=>this.brass(m,t+i*.05,1.2,.075,{a:.3}));[86,90,93,98].forEach((m,i)=>this.bell(mid2f(m),t+.35+i*.1,.1,1.3,{rv:.5}));this.noise(t,1.3,.12,6000,{ty:'highpass',a:.6,rv:.5});this.kick(t+.45,.5);break;
 case'claim':this.noise(t,.45,.12,300,{fe:2200,q:.5,a:.15});this.brass(62,t+.1,.3,.09);this.brass(69,t+.22,.45,.09);[88,93].forEach((m,i)=>this.bell(mid2f(m),t+.3+i*.08,.1,.9,{rv:.35}));break;
 case'conquer':this.kick(t,.7);this.bell(220,t,.22,1,{rv:.25});this.bell(330,t+.01,.16,.8);this.noise(t,.35,.35,3800,{q:.6});[38,45,50].forEach((m,i)=>this.brass(m,t+.08+i*.07,.6,.1));this.noise(t+.1,.9,.1,900,{ty:'lowpass',a:.2,rv:.3});break;
 case'chat':this.note(700,t,.1,{ty:'triangle',v:.22,to:1100,dest:U});this.bell(1568,t+.05,.12,.4,{dest:U});break;
 case'avatar':this.bell(1046,t,.22,.5,{dest:U,rv:.25});this.bell(1568,t+.05,.14,.5,{dest:U});break;
 case'lose':[62,60,57,53,50].forEach((m,i)=>this.note(mid2f(m),t+i*.34,.6,{ty:'sawtooth',v:.085,fl:900,f0:300,fs:.3,a:.05,sus:1,rv:.4}));this.note(mid2f(38),t+1.4,1.6,{v:.2,a:.1,sus:1,rl:.9});this.kick(t+1.7,.5);break;}},
// --- music ---
shout(f0,t,d,v,vw,o){o=o||{};const c=this.ctx,F={a:[800,1200,2600],o:[500,900,2400],e:[550,1800,2500],u:[330,800,2300]}[vw||'a'],src=c.createOscillator(),g=c.createGain(),sum=c.createGain();src.type='sawtooth';src.frequency.setValueAtTime(f0*.82,t);src.frequency.linearRampToValueAtTime(f0*1.18,t+d*.22);src.frequency.exponentialRampToValueAtTime(f0*.72,t+d);src.connect(sum);
 F.forEach((fc,i)=>{const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=fc;b.Q.value=[6,8,10][i];const gg=c.createGain();gg.gain.value=[2.4,1.5,.8][i];sum.connect(b);b.connect(gg);gg.connect(g);});
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.05);g.gain.setValueAtTime(v,t+d*.55);g.gain.exponentialRampToValueAtTime(.0001,t+d);g.connect(o.dest||this.sfx);const r=c.createGain();r.gain.value=.3;g.connect(r);r.connect(this.revIn);
 src.start(t);src.stop(t+d+.05);this.noise(t,d*.5,v*.3,1500,{q:.8});},
ambOn(){if(this.amb||!this.ctx)return;const c=this.ctx,s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain(),l=c.createOscillator(),lg=c.createGain();s.buffer=this.nb;s.loop=true;f.type='bandpass';f.frequency.value=520;f.Q.value=.6;g.gain.value=.05;l.frequency.value=.11;lg.gain.value=.03;l.connect(lg);lg.connect(g.gain);s.connect(f);f.connect(g);g.connect(this.mus);s.start();l.start();this.amb={s,l};},
ambOff(){if(this.amb){try{this.amb.s.stop();this.amb.l.stop();}catch(e){}this.amb=null;}},
musicMood(m){this.mood=m;},
musicStart(){if(!this.ctx||this.on)return;this.on=true;this.ambOn();this.next=this.ctx.currentTime+.15;this.step=0;this.mq=[];this.ph=-1;this.tm=setInterval(()=>this.sched(),90);},
musicStop(){this.on=false;clearInterval(this.tm);this.ambOff();},
sched(){const c=this.ctx,dur=60/92/2;if(this.next<c.currentTime-.5)this.next=c.currentTime+.05;while(this.next<c.currentTime+.5){this.ms(this.step,this.next,dur);this.step++;this.next+=dur;}},
ms(s,t,dur){const M=this.mus,bar=Math.floor(s/8)%8,st=s%8,ch=CHORDS[bar],tense=t<this.tenseUntil,mood=tense?'tense':this.mood,game=mood!=='menu',acc=bar===3||bar===7;
 if(st===0){ch.forEach((m,i)=>{[-6,6].forEach(dt=>this.note(mid2f(m+12),t,dur*8+.5,{ty:'sawtooth',dt,v:.026,a:.6,sus:1,rl:.9,fl:tense?500:850,dest:M,rv:.6}));});
  this.note(mid2f(ch[0]),t,dur*8,{v:.22,a:.02,dest:M,ty:'triangle',rv:.1});}
 if(st===0||(game&&st===4))this.note(mid2f(ch[0]-12+(st===4?7:0)),t,dur*3.2,{v:st===0?.3:.18,ty:'sine',dest:M,a:.01});
 const pat=[0,1,2,3,2,1,2,1][st],tones=[ch[0]+12,ch[1]+12,ch[2]+12,ch[0]+24];
 if(mood!=='tense'&&Math.random()<(game?.92:.7)){const m=tones[pat],f=mid2f(m);this.note(f,t,.5,{ty:'triangle',v:st===0?.1:.065,dest:M,a:.004,rv:.35,dl:.3});this.note(f*2,t,.22,{v:.025,dest:M,rv:.3});}
 if(mood==='tense'){if(st%2===0)this.note(mid2f(ch[0]+24),t,dur*1.6,{ty:'square',v:.03,fl:1400,dest:M,rv:.2});}
 // melody phrases (flute)
 if(st===0&&bar%2===0){this.mq=[];let pos=0,idx=ch[2]>60?7:5,first=true;while(pos<16){const len=[1,1,2,2,3][Math.floor(Math.random()*5)],l=Math.min(len,16-pos);
   if(!first&&Math.random()<(game?.2:.3)){pos+=l;continue;}
   if(first){idx=SCALE.findIndex(x=>x%12===ch[2]%12&&x>=64);if(idx<0)idx=6;first=false;}else idx=clamp(idx+pick([-2,-1,-1,0,1,1,2,3]),0,SCALE.length-1);
   this.mq.push({at:pos,idx,len:l});pos+=l;}}
 if(mood!=='tense'){const p=(bar%2)*8+st;this.mq.forEach(n=>{if(n.at===p){let m=SCALE[n.idx];if(acc&&m%12===0)m+=1;const f=mid2f(m);this.note(f,t,n.len*dur*.95+.15,{ty:'sine',v:game?.09:.075,a:.05,sus:1,rl:.2,vib:9,dest:M,rv:.5,dl:.22});this.note(f*2,t,n.len*dur*.9,{v:.012,a:.06,dest:M,rv:.4});}});}
 // percussion
 if(game){if(st===0||st===4)this.kick(t,mood==='tense'?.42:.3,M);if(mood==='tense'&&(st===0||st===4))this.kick(t+dur*.55,.25,M);
  if(!tense&&st===6&&bar%2===1)this.note(170,t,.3,{v:.16,to:95,dest:M});
  if(st%2===1)this.noise(t,.05,.035,7000,{ty:'highpass',dest:M});}
 else if(st===2||st===6)this.noise(t,.05,.025,7500,{ty:'highpass',dest:M});
 if(Math.random()<.06&&st===3)this.bell(mid2f(pick([88,91,93,96])),t,.045,1.4,{dest:M,rv:.6});}
};
