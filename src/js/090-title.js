// ---------- intro screen: supplied knowledge-castles-intro (artwork + animation unmodified; ids prefixed with kt, stop hook added) ----------
function enterLobby(){['#tap','#setup','#exitScr'].forEach(s=>show(s,0));if(Profile.exists()){show('#menu',1);renderMenu();}else openProfile('tap');}
function bootFlow(){['#tap','#menu','#profile','#setup','#exitScr'].forEach(s=>show(s,0));if(!document.getElementById('ktTitle'))enterLobby();}
window.__kcOrient=function(){try{const d=document.documentElement,r=d.requestFullscreen&&d.requestFullscreen();const lk=()=>{try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{});}catch(e){}};if(r&&r.then)r.then(lk).catch(lk);else lk();}catch(e){}};
window.onEnterGame=function(){const o=document.getElementById('ktTitle');if(!o||o.dataset.leaving)return;o.dataset.leaving='1';try{sessionStorage.setItem('kc-title','1');}catch(e){}
 try{enterLobby();}catch(e){console.error('enterLobby',e);try{show('#menu',1);}catch(_){}}o.style.pointerEvents='none';o.style.transition='opacity .6s ease';o.style.opacity='0';
 setTimeout(()=>{const w=document.getElementById('ktw');try{w&&w.__stop&&w.__stop();}catch(e){}o.remove();},600);};
if(document.getElementById('ktw')){
(()=>{const REF=1870,CAM=1,R=(a,b)=>a+Math.random()*(b-a),$=i=>document.getElementById(i),w=$('ktw'),cam=$('ktcam'),cv=$('ktc'),ctx=cv.getContext('2d'),img=$('ktbg'),fx=$('ktfx');
const mob=matchMedia('(pointer:coarse)').matches,Q=mob?.6:1;let s=1;
function rs(){if(img.naturalWidth)w.style.setProperty('--ar',img.naturalWidth/img.naturalHeight);const d=Math.min(devicePixelRatio||1,mob?1.5:2),r=w.getBoundingClientRect();cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d);s=cv.width/REF}
img.addEventListener('load',rs);addEventListener('resize',rs);addEventListener('orientationchange',()=>setTimeout(rs,150));rs();
const spr=(n,f)=>{const o=document.createElement('canvas');o.width=o.height=n;f(o.getContext('2d'),n/2);return o};
const glow=c=>spr(64,(g,h)=>{const r=g.createRadialGradient(h,h,0,h,h,h);r.addColorStop(0,c);r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const gW=glow('rgba(255,255,255,1)'),gG=glow('rgba(255,210,90,1)'),gB=glow('rgba(110,200,255,1)'),gP=glow('rgba(210,140,255,1)');
const cloud=spr(256,g=>{for(let i=0;i<12;i++){const x=R(60,196),y=R(90,150),r=R(30,56),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}});
const sp=(g,x,y,z,a)=>{ctx.globalAlpha=a;ctx.drawImage(g,x-z/2,y-z/2,z,z)};
const star=(x,y,z,a,g)=>{sp(g||gW,x,y,z*2.2,a*.6);ctx.globalAlpha=a;ctx.fillStyle='#fff';ctx.fillRect(x-z,y-.5,z*2,1);ctx.fillRect(x-.5,y-z,1,z*2)};
const clipSky=()=>{ctx.beginPath();ctx.rect(0,0,REF,900);ctx.rect(330,80,1210,720);ctx.clip('evenodd')};
const clouds=[];for(let l=0;l<3;l++)for(let i=0;i<Math.round(5*Q);i++)clouds.push({x:R(-300,REF),y:R(-20,780),sp:5+l*8,sc:1.1+l*.7,a:.12+l*.05});
const rays=[];for(let i=0;i<8;i++)rays.push({a:-.55+i*.155,ph:R(0,6),wd:R(.03,.06),al:R(.07,.12)});
const flags=[[704,96,68,36],[1160,95,64,36],[640,290,50,26],[935,183,46,26],[1222,272,52,26]];
const falls=[[500,490,665,50],[657,632,750,52],[1372,482,660,56],[1212,648,758,50]];
const streaks=[],mist=[];falls.forEach(f=>{for(let i=0;i<Math.round(8*Q);i++)streaks.push({f,x:R(-.5,.5)*f[3]*.8,y:R(f[1],f[2]),v:R(80,150)});for(let i=0;i<Math.round(9*Q);i++)mist.push({f,t:R(0,2),l:R(1.5,2.6),x:0})});
const isl=[[405,335],[520,245],[345,495],[1365,245],[1465,320],[1520,475]],drops=[];isl.forEach(p=>{for(let i=0;i<2;i++)drops.push({p,t:R(0,3),x:R(-25,25)})});
const birds=[];for(let i=0;i<5;i++)birds.push({x:R(-200,REF),y:R(110,250),v:R(30,55),ph:R(0,6),z:R(4,8)});
const wins=[[690,250],[740,255],[665,235],[760,225],[1130,235],[1190,240],[1235,225],[615,395],[660,400],[700,390],[1185,395],[1235,395],[1275,385],[905,275],[960,280]].flatMap(p=>[0,1].map(()=>({x:p[0]+R(-12,12),y:p[1]+R(-10,10),ph:R(0,6),sp:R(.7,1.6)})));
const roofs=[[705,135],[648,168],[790,172],[1160,148],[1092,178],[1250,185],[635,330],[690,344],[720,358],[1225,305],[1290,330],[935,215],[890,240],[1002,250]];
const casts=[[935,255,230],[705,210,170],[1170,210,170],[650,360,150],[1235,340,160]];
const paths=[[[935,300],[860,285],[790,275],[745,265]],[[935,300],[1010,285],[1090,265],[1190,255]],[[900,330],[820,350],[740,380],[650,415]],[[970,330],[1060,350],[1150,375],[1230,400]]];
const dust=[];for(let i=0;i<90*Q;i++)dust.push({x:R(330,1540),y:R(120,800),v:R(4,12),ph:R(0,6),z:R(.12,.32),g:i%3});
const stars=[];for(let i=0;i<30*Q;i++)stars.push({x:R(0,REF),y:R(0,260),ph:R(0,6),sp:R(1,3)});
const leaves=[];for(let i=0;i<16*Q;i++)leaves.push({x:R(380,1500),y:R(160,560),v:R(6,16),ph:R(0,6)});
let T=0,last=performance.now(),run=true,dead=false,burst=[],go=false,mx=.5,my=.5;
w.addEventListener('pointermove',e=>{const r=w.getBoundingClientRect();mx=(e.clientX-r.left)/r.width;my=(e.clientY-r.top)/r.height});
function fr(n){if(!run)return;requestAnimationFrame(fr);const dt=Math.min((n-last)/1000,.05);last=n;T+=dt;
const L=(1-Math.cos(T/14*6.283))/2;cam.style.transform=CAM?`translate(${(.5-mx)*8}px,${(.5-my)*5}px) scale(${1+.04*L})`:'none';
ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(s,0,0,s,0,0);ctx.globalCompositeOperation='source-over';
const wind=.55+.45*Math.sin(T*.5)*Math.sin(T*.17+1);
if(img.naturalWidth){const k=img.naturalWidth/REF;ctx.globalAlpha=1;flags.forEach((f,j)=>{const amp=.8+1.2*wind;for(let i=0;i<f[2];i+=2){const t=i/f[2],o=Math.sin(T*4+i*.22+j)*amp*t;ctx.drawImage(img,(f[0]+i)*k,f[1]*k,2*k,f[3]*k,f[0]+i,f[1]+o,2.2,f[3])}})}
ctx.save();clipSky();clouds.forEach(c=>{c.x+=c.sp*dt;if(c.x>REF+50)c.x=-260*c.sc;ctx.globalAlpha=c.a;ctx.drawImage(cloud,c.x,c.y,256*c.sc,256*c.sc*.7)});
birds.forEach(b=>{b.x+=b.v*dt;if(b.x>REF+30){b.x=-40;b.y=R(110,250)}const y=b.y+Math.sin(T*.8+b.ph)*8,f=Math.sin(T*8+b.ph)*b.z*.7;ctx.globalAlpha=.9;ctx.strokeStyle='#fff';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(b.x-b.z,y-f);ctx.quadraticCurveTo(b.x-b.z/2,y-b.z*.4,b.x,y);ctx.quadraticCurveTo(b.x+b.z/2,y-b.z*.4,b.x+b.z,y-f);ctx.stroke()});ctx.restore();
ctx.globalCompositeOperation='lighter';
ctx.save();ctx.beginPath();ctx.rect(520,0,830,170);ctx.clip();const pu=.5+.5*Math.sin(T*.6);
rays.forEach(r=>{ctx.save();ctx.translate(935,150);ctx.rotate(Math.PI+r.a+Math.sin(T*.25+r.ph)*.04);const Ln=330,g=ctx.createLinearGradient(0,0,0,Ln);g.addColorStop(0,'rgba(255,248,215,1)');g.addColorStop(1,'rgba(255,248,215,0)');ctx.globalAlpha=r.al*(.55+.45*Math.sin(T*.6+r.ph))*(.8+.4*pu);ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-5,0);ctx.lineTo(5,0);ctx.lineTo(Ln*r.wd*4,Ln);ctx.lineTo(-Ln*r.wd*4,Ln);ctx.fill();ctx.restore()});ctx.restore();
sp(gW,935,60,520,.1+.08*pu);
stars.forEach(p=>{const a=Math.max(0,Math.sin(T*p.sp+p.ph));if(a>.2&&(p.x<330||p.x>1540||p.y<70))star(p.x,p.y,2+a*2,a*.8)});
ctx.globalCompositeOperation='source-over';streaks.forEach(p=>{p.y+=p.v*dt;if(p.y>p.f[2])p.y=p.f[1];ctx.globalAlpha=.3;ctx.fillStyle='#fff';ctx.fillRect(p.f[0]+p.x,p.y,1.6,R(8,16))});
ctx.globalCompositeOperation='lighter';
mist.forEach(p=>{p.t+=dt;if(p.t>p.l){p.t=0;p.l=R(1.5,2.6);p.x=R(-.6,.6)*p.f[3]}const k=p.t/p.l;sp(gW,p.f[0]+p.x*(1+k),p.f[2]-k*26,14+k*42,(1-k)*.36)});
falls.forEach((f,i)=>{for(let q=0;q<2;q++){const k=(T*.5+q/2+i*.19)%1,rx=8+k*(20+f[3]*.6);ctx.globalAlpha=(1-k)*.5;ctx.lineWidth=1.6;ctx.strokeStyle='#fff';ctx.beginPath();ctx.ellipse(f[0],f[2]+6,rx,rx*.25,0,0,6.3);ctx.stroke()}});
drops.forEach(d=>{d.t+=dt;if(d.t>3.2){d.t=0;d.x=R(-25,25)}const k=d.t/3.2;sp(gB,d.p[0]+d.x,d.p[1]+28+k*95,6,(1-k)*.5*Math.min(1,k*8))});
wins.forEach(p=>sp(gG,p.x,p.y,9,.25+.35*Math.sin(T*p.sp+p.ph)));
casts.forEach((c,i)=>sp(gG,c[0],c[1],c[2],.08+.07*Math.sin(T*.9+i*1.7)));
roofs.forEach((p,i)=>{const a=Math.max(0,Math.sin(T*.8+i*2.3));if(a>.5)star(p[0],p[1],2.4,(a-.5)*2,i%3?gG:gB)});
sp(gB,935,290,110+16*Math.sin(T*2),.28+.14*Math.sin(T*2));
if(Math.random()<dt/3.5)burst.push({t:0});
for(let i=burst.length-1;i>=0;i--){const b=burst[i];b.t+=dt;if(b.t>1.4){burst.splice(i,1);continue}const k=b.t/1.4;sp(gB,935,290-k*15,90+k*260,(1-k)*.5);for(let j=0;j<8;j++){const a=j/8*6.283+b.t;star(935+Math.cos(a)*k*110,290+Math.sin(a)*k*55-k*25,2.5,(1-k)*.9,gG)}}
paths.forEach((pl,j)=>{for(let q=0;q<4;q++){const u=((T*.07+q/4+j*.13)%1)*(pl.length-1),i=Math.floor(u),f=u-i,a=pl[i],b=pl[Math.min(i+1,pl.length-1)];if(!a||!b)continue;sp(gG,a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,13,.5*Math.sin(Math.PI*u/(pl.length-1)))}});
[[935,230],[705,190],[1170,190],[650,340],[1235,320]].forEach((c,j)=>{for(let i=0;i<4;i++){const a=T*.4*(j%2?-1:1)+i*1.57+j,x=c[0]+Math.cos(a)*(60+j*6),y=c[1]+Math.sin(a)*22-10+Math.sin(T+i)*6;star(x,y,1.8,.4+.4*Math.sin(T*2+i+j),j%2?gP:gG)}});
ctx.save();ctx.beginPath();ctx.rect(0,0,REF,900);ctx.rect(640,380,600,230);ctx.clip('evenodd');
dust.forEach(p=>{p.y-=p.v*dt;p.x+=Math.sin(T*.6+p.ph)*6*dt;if(p.y<100){p.y=820;p.x=R(330,1540)}sp(p.g==0?gG:(p.g==1?gB:gW),p.x,p.y,p.z*44,.22+.25*Math.sin(T*2+p.ph))});
ctx.globalCompositeOperation='source-over';leaves.forEach(p=>{p.x+=(p.v*wind+4)*dt;p.y+=(4+Math.sin(T+p.ph)*4)*dt;if(p.x>1500||p.y>600){p.x=R(380,700);p.y=R(160,450)}ctx.globalAlpha=.65;ctx.fillStyle=p.ph>3?'#a6d94d':'#6fb03a';ctx.save();ctx.translate(p.x,p.y);ctx.rotate(T*2+p.ph);ctx.scale(1,.5);ctx.beginPath();ctx.arc(0,0,2.2,0,6.3);ctx.fill();ctx.restore()});ctx.restore();
ctx.globalCompositeOperation='lighter';
sp(gG,935,500,780,.07+.05*Math.sin(T*.9));
ctx.save();ctx.beginPath();ctx.rect(660,395,560,195);ctx.clip();const sx=560+((T/6)%1)*820;ctx.transform(1,0,-.35,1,0,0);const g=ctx.createLinearGradient(sx-80,0,sx+80,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,248,220,.32)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.globalAlpha=1;ctx.fillStyle=g;ctx.fillRect(sx-80,380,160,230);ctx.restore();
sp(gG,930,335,200+34*Math.sin(T*1.8),.22+.14*Math.sin(T*1.8));
[[470,160,1,.4],[410,128,-1,.32]].forEach(([rx,ry,d,al],i)=>{ctx.setLineDash([26,46]);ctx.lineDashOffset=-T*50*d;ctx.globalAlpha=al*(.7+.3*Math.sin(T*1.5+i));ctx.lineWidth=2;ctx.strokeStyle='#ffe29a';ctx.beginPath();ctx.ellipse(935,520,rx,ry,0,0,6.3);ctx.stroke();ctx.setLineDash([]);for(let q=0;q<2;q++){const a=T*.6*d+q*3.14+i;star(935+Math.cos(a)*rx,520+Math.sin(a)*ry,2.4,.8,gG)}});
const br=.5+.5*Math.sin(T*2);sp(gG,940,630,110+16*br,.3+.2*br);
for(let i=0;i<6;i++){const u=(T*.22+i/6)%1;star(680+((i*113)%520),400+((i*61)%190),2,.9*Math.sin(Math.PI*u),gG)}
ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1}
w.__stop=()=>{dead=true;run=false;cv.width=cv.height=1;};requestAnimationFrame(fr);document.addEventListener('visibilitychange',()=>{if(dead)return;run=!document.hidden;last=performance.now();if(run)requestAnimationFrame(fr)});
function enter(){if(go)return;if(typeof window.onEnterGame!=='function'){window.__kcWantEnter=1;return;}go=true;try{window.__kcOrient&&window.__kcOrient();}catch(e){}fx.animate([{opacity:.55},{opacity:0}],{duration:350});burst.push({t:0});setTimeout(()=>{w.dispatchEvent(new CustomEvent('enter-game'));if(typeof window.onEnterGame==='function')window.onEnterGame();else go=false},350)}
w.addEventListener('pointerdown',enter);w.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')enter()});
})();
document.getElementById('ktTitle').addEventListener('pointerdown',e=>{const w=document.getElementById('ktw');if(w&&!w.contains(e.target))w.dispatchEvent(new Event('pointerdown'));});
}

window.__kcReady=1;try{const n=document.getElementById('ktWait');n&&n.remove();}catch(e){}if(window.__kcWantEnter&&document.getElementById('ktTitle'))setTimeout(()=>window.onEnterGame&&window.onEnterGame(),50);
