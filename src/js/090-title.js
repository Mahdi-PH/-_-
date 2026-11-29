// ---------- animated title screen (supplied artwork + animation, unmodified; only ids prefixed and a stop hook added) ----------
function enterLobby(){['#tap','#setup','#exitScr'].forEach(s=>show(s,0));if(Profile.exists()){show('#menu',1);renderMenu();}else openProfile('tap');}
function bootFlow(){['#tap','#menu','#profile','#setup','#exitScr'].forEach(s=>show(s,0));if(!document.getElementById('ktTitle'))enterLobby();}
window.__kcOrient=function(){try{const d=document.documentElement,r=d.requestFullscreen&&d.requestFullscreen();const lk=()=>{try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{});}catch(e){}};if(r&&r.then)r.then(lk).catch(lk);else lk();}catch(e){}};
window.onEnterGame=function(){const o=document.getElementById('ktTitle');if(!o||o.dataset.leaving)return;o.dataset.leaving='1';try{sessionStorage.setItem('kc-title','1');}catch(e){}
 enterLobby();o.style.pointerEvents='none';o.style.transition='opacity .6s ease';o.style.opacity='0';
 setTimeout(()=>{const w=document.getElementById('ktw');try{w&&w.__stop&&w.__stop();}catch(e){}o.remove();},600);};
// layout: the game is landscape-only, so the artwork always fills the screen (cover); a slice of the top/bottom is cropped when the screen is wider than 16:9
function ktLayout(){const o=document.getElementById('ktTitle'),w=document.getElementById('ktw');if(!o||!w)return;const W=innerWidth,H=innerHeight,AW=1672,AH=941,s=Math.min(W/AW,H/AH),iw=AW*s,ih=AH*s;ktFill(o,W,H,iw,ih);
 Object.assign(w.style,{width:iw+'px',height:ih+'px',left:(W-iw)/2+'px',top:(H-ih)/2+'px'});o.style.setProperty('--ktfs',(66*s).toFixed(1)+'px');}
let KTSAMP=null;
function ktSample(cb){if(KTSAMP)return cb(KTSAMP);const im=document.getElementById('ktbg');if(!im)return;const go=()=>{try{const c=document.createElement('canvas'),w=64,h=36;c.width=w;c.height=h;const x=c.getContext('2d');x.drawImage(im,0,0,w,h);const d=x.getImageData(0,0,w,h).data,px=(i,j)=>{const k=(j*w+i)*4;return[d[k],d[k+1],d[k+2]]};
 const avg=(arr)=>arr.reduce((a,v)=>[a[0]+v[0]/arr.length,a[1]+v[1]/arr.length,a[2]+v[2]/arr.length],[0,0,0]);
 const rows=[],cols=[];for(let j=0;j<h;j++)rows.push(avg([px(0,j),px(1,j),px(w-1,j),px(w-2,j)]));for(let i=0;i<w;i++)cols.push([avg([px(i,0),px(i,1)]),avg([px(i,h-1),px(i,h-2)])]);
 KTSAMP={rows,cols};cb(KTSAMP);}catch(e){}};if(im.complete&&im.naturalWidth)go();else im.addEventListener('load',go,{once:true});}
function ktFill(o,W,H,iw,ih){let f=document.getElementById('ktfill');if(!f){f=document.createElement('canvas');f.id='ktfill';f.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none';o.insertBefore(f,o.firstChild);}
 const w=document.getElementById('ktw'),side=iw<W-2,vert=ih<H-2;w.style.webkitMaskImage=w.style.maskImage=side&&!vert?'linear-gradient(to right,transparent 0,#000 3.5%,#000 96.5%,transparent 100%)':vert&&!side?'linear-gradient(to bottom,transparent 0,#000 6%,#000 94%,transparent 100%)':'';
 ktSample(S=>{f.width=W;f.height=H;const x=f.getContext('2d'),rgb=c=>'rgb('+c.map(Math.round)+')';
  // base sky: vertical gradient built from the artwork's own edge colours (smooth, no pixel stretching)
  const g=x.createLinearGradient(0,0,0,H),n=S.rows.length;
  if(vert&&!side){const t=S.cols.reduce((a,c)=>[a[0]+c[0][0]/S.cols.length,a[1]+c[0][1]/S.cols.length,a[2]+c[0][2]/S.cols.length],[0,0,0]),b=S.cols.reduce((a,c)=>[a[0]+c[1][0]/S.cols.length,a[1]+c[1][1]/S.cols.length,a[2]+c[1][2]/S.cols.length],[0,0,0]);g.addColorStop(0,rgb(t));g.addColorStop(1,rgb(b));}
  else{const top=(H-ih)/2;for(let k=0;k<n;k+=2){const c=S.rows[k];g.addColorStop(Math.max(0,Math.min(1,(top+(k+.5)/n*ih)/H)),rgb(c));}}
  x.fillStyle=g;x.fillRect(0,0,W,H);
  // soft procedural clouds in the empty areas
  let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const cloud=(cx,cy,r,a)=>{for(let i=0;i<7;i++){const px=cx+(rnd()-.5)*r*1.6,py=cy+(rnd()-.5)*r*.45,pr=r*(.35+rnd()*.35),rg=x.createRadialGradient(px,py,0,px,py,pr);rg.addColorStop(0,'rgba(255,255,255,'+a+')');rg.addColorStop(.6,'rgba(255,255,255,'+a*.55+')');rg.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=rg;x.beginPath();x.ellipse(px,py,pr*1.3,pr*.8,0,0,7);x.fill();}};
  const L=(W-iw)/2,T=(H-ih)/2,u=Math.max(40,Math.min(W,H)/5);
  if(side)for(const sx of[0,1]){const x0=sx?W-L:0;for(let i=0;i<6;i++){const yy=i<3?H*(.04+rnd()*.28):H*(.62+rnd()*.34);cloud(x0+rnd()*L,yy,u*(.45+rnd()*.6),.3+rnd()*.3);}}
  if(vert)for(const sy of[0,1]){const y0=sy?H-T:0;for(let i=0;i<7;i++)cloud(W*rnd(),y0+rnd()*T,u*(.5+rnd()*.7),.3+rnd()*.3);}
 });}
function ktLang(){const o=document.getElementById('ktTitle');if(!o)return;const en=(typeof LANG!=='undefined'&&LANG==='en');o.classList.toggle('en',en);const l=en?'Tap to play':'اضغط للعب';['ktw','kttap'].forEach(i=>{const e=document.getElementById(i);if(e)e.setAttribute('aria-label',l);});}
if(document.getElementById('ktTitle')){ktLayout();ktLang();addEventListener('resize',ktLayout);addEventListener('orientationchange',()=>setTimeout(ktLayout,150));
 document.getElementById('ktTitle').addEventListener('pointerdown',e=>{const w=document.getElementById('ktw');if(w&&!w.contains(e.target))w.dispatchEvent(new Event('pointerdown'));});}
if(document.getElementById('ktw')){
(()=>{const W=1672,H=941,R=(a,b)=>a+Math.random()*(b-a),$=i=>document.getElementById(i),w=$('ktw'),cam=$('ktcam'),cv=$('ktc'),ctx=cv.getContext('2d'),img=$('ktbg'),fx=$('ktfx');
const mob=matchMedia('(pointer:coarse)').matches,Q=matchMedia('(prefers-reduced-motion: reduce)').matches?.25:(mob?.6:1);let s=1;
function rs(){const d=Math.min(devicePixelRatio||1,mob?1.5:2),r=w.getBoundingClientRect();cv.width=Math.round(r.width*d);cv.height=Math.round(r.height*d);s=cv.width/W}addEventListener('resize',rs);rs();
const spr=(n,f)=>{const o=document.createElement('canvas');o.width=o.height=n;f(o.getContext('2d'),n/2);return o};
const glow=c=>spr(64,(g,h)=>{const r=g.createRadialGradient(h,h,0,h,h,h);r.addColorStop(0,c);r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)});
const gW=glow('rgba(255,255,255,1)'),gG=glow('rgba(255,210,90,1)'),gB=glow('rgba(110,200,255,1)'),gP=glow('rgba(210,140,255,1)');
const cloud=spr(256,(g)=>{for(let i=0;i<12;i++){const x=R(60,196),y=R(90,150),r=R(30,56),q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}});
// exclusion zones (title + button) so text is never covered
const clipOut=()=>{ctx.beginPath();ctx.rect(0,0,W,H);ctx.rect(395,10,880,215);ctx.rect(520,675,630,180);ctx.clip('evenodd')};
const clouds=[];for(let l=0;l<3;l++)for(let i=0;i<Math.round(5*Q);i++)clouds.push({x:R(-300,W),y:R(0,H-120),sp:5+l*8,sc:1+l*.7,a:.12+l*.06});
const rays=[];for(let i=0;i<7;i++)rays.push({a:R(-.9,.9),wd:R(.05,.12),ph:R(0,6),al:R(.05,.1)});
const flags=[[380,176,36,18],[836,196,50,22],[722,243,36,14],[915,243,34,14],[1262,180,40,16],[1340,244,22,12],[328,372,40,14],[413,438,34,14],[1336,388,40,14]];
const falls=[[475,420,495,38],[662,500,588,50],[1010,500,578,44],[1198,420,492,56],[240,655,818,48],[1435,690,832,58],[102,455,540,18]];
const streaks=[],mist=[];falls.forEach(f=>{for(let i=0;i<Math.round(7*Q);i++)streaks.push({f,x:R(-.5,.5)*f[3],y:R(f[1],f[2]),v:R(70,150)});for(let i=0;i<Math.round(9*Q);i++)mist.push({f,t:R(0,2),l:R(1.4,2.4),x:0})});
const sea=[[0,300,55,520],[1590,300,82,520]],sparks=[];for(let i=0;i<50*Q;i++){const z=sea[i%2];sparks.push({x:z[0]+R(0,z[2]),y:z[1]+R(0,z[3]),t:R(0,5),sp:R(.5,1.4)})}
const birds=[];for(let i=0;i<5;i++)birds.push({x:R(-200,W),y:R(235,330),v:R(30,55),ph:R(0,6),z:R(4,8)});
const wins=[];[[835,320],[760,360],[915,360],[350,305],[430,300],[1245,290],[1320,300],[330,520],[420,530],[1320,540],[1400,545],[1260,590]].forEach(p=>{for(let i=0;i<3;i++)wins.push({x:p[0]+R(-18,18),y:p[1]+R(-14,14),ph:R(0,6),sp:R(.7,1.6)})});
const dust=[];for(let i=0;i<90*Q;i++)dust.push({x:R(0,W),y:R(150,H),v:R(4,14),ph:R(0,6),z:R(.12,.34),g:i%3});
const stars=[];for(let i=0;i<30*Q;i++)stars.push({x:R(0,W),y:R(0,240),ph:R(0,6),sp:R(1,3)});
const leaves=[];for(let i=0;i<16*Q;i++)leaves.push({x:R(0,W),y:R(260,700),v:R(6,16),ph:R(0,6)});
const paths=[[[835,520],[760,560],[600,580],[420,590],[330,570]],[[835,520],[950,560],[1130,590],[1260,600],[1335,590]],[[800,400],[700,360],[580,340],[470,330]],[[870,400],[980,360],[1100,345],[1225,345]]];
const smoke=[];[[205,395],[1480,395]].forEach(c=>{for(let i=0;i<5*Q;i++)smoke.push({c,t:i/5*4})});
let T=0,E=0,eT=-1,go=false,last=performance.now(),run=true,burst=[];
let mx=.5,my=.5;w.addEventListener('pointermove',e=>{const r=w.getBoundingClientRect();mx=(e.clientX-r.left)/r.width;my=(e.clientY-r.top)/r.height});
const sp=(g,x,y,z,a)=>{ctx.globalAlpha=a;ctx.drawImage(g,x-z/2,y-z/2,z,z)};
const star=(x,y,z,a,g)=>{sp(g||gW,x,y,z*2.2,a*.6);ctx.globalAlpha=a;ctx.fillStyle='#fff';ctx.fillRect(x-z,y-.5,z*2,1);ctx.fillRect(x-.5,y-z,1,z*2)};
const rr=(x,y,w2,h,r)=>{ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w2,y,x+w2,y+h,r);ctx.arcTo(x+w2,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w2,y,r);ctx.closePath()};
function fr(n){if(!run)return;requestAnimationFrame(fr);const dt=Math.min((n-last)/1000,.05);last=n;T+=dt;
// camera: seamless 14s loop + push-in on enter
const L=(1-Math.cos(T/14*6.283))/2,ee=E*E*(3-2*E),sc=1+.045*L;cam.style.transform=`translate(${(.5-mx)*8*(1-ee)}px,${(.5-my)*5*(1-ee)}px) scale(${sc})`;
ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);ctx.setTransform(s,0,0,s,0,0);
const wind=.55+.45*Math.sin(T*.5)*Math.sin(T*.17+1);
// flags
if(img.naturalWidth){const k=img.naturalWidth/W;ctx.globalAlpha=1;flags.forEach((f,j)=>{const amp=(.7+.9*wind);for(let i=0;i<f[2];i+=2){const t=i/f[2],o=Math.sin(T*4+i*.25+j)*amp*t;ctx.drawImage(img,(f[0]+i)*k,f[1]*k,2*k,f[3]*k,f[0]+i,f[1]+o,2.2,f[3])}})}
ctx.globalCompositeOperation='source-over';
ctx.save();clipOut();
clouds.forEach(c=>{c.x+=c.sp*dt;if(c.x>W+50)c.x=-260*c.sc;ctx.globalAlpha=c.a;ctx.drawImage(cloud,c.x,c.y,256*c.sc,256*c.sc*.7)});
birds.forEach(b=>{b.x+=b.v*dt;if(b.x>W+30){b.x=-40;b.y=R(235,330)}const y=b.y+Math.sin(T*.8+b.ph)*8,f=Math.sin(T*8+b.ph)*b.z*.7;ctx.globalAlpha=.9;ctx.strokeStyle='#fff';ctx.lineWidth=1.6;ctx.beginPath();ctx.moveTo(b.x-b.z,y-f);ctx.quadraticCurveTo(b.x-b.z/2,y-b.z*.4,b.x,y);ctx.quadraticCurveTo(b.x+b.z/2,y-b.z*.4,b.x+b.z,y-f);ctx.stroke()});
ctx.globalCompositeOperation='lighter';
rays.forEach(r=>{const a=r.a+Math.sin(T*.25+r.ph)*.08,len=900;ctx.save();ctx.translate(835,25);ctx.rotate(a);const g=ctx.createLinearGradient(0,0,0,len);g.addColorStop(0,'rgba(255,245,200,1)');g.addColorStop(1,'rgba(255,245,200,0)');ctx.globalAlpha=r.al*(.6+.4*Math.sin(T*.7+r.ph));ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(-6,0);ctx.lineTo(6,0);ctx.lineTo(len*r.wd,len);ctx.lineTo(-len*r.wd,len);ctx.fill();ctx.restore()});
ctx.restore();ctx.globalCompositeOperation='lighter';
// stars
stars.forEach(p=>{const a=Math.max(0,Math.sin(T*p.sp+p.ph));if(a>.2&&!(p.x>395&&p.x<1275&&p.y>10&&p.y<225))star(p.x,p.y,2+a*2,a*.8)});
// sea glints
sparks.forEach(p=>{const k=Math.max(0,Math.sin((T*p.sp+p.t)*2));sp(gW,p.x,p.y,14,k*k*.7)});
// waterfalls
ctx.globalCompositeOperation='source-over';streaks.forEach(p=>{p.y+=p.v*dt;if(p.y>p.f[2])p.y=p.f[1];ctx.globalAlpha=.3;ctx.fillStyle='#fff';ctx.fillRect(p.f[0]+p.x,p.y,1.6,R(8,15))});
ctx.globalCompositeOperation='lighter';
mist.forEach(p=>{p.t+=dt;if(p.t>p.l){p.t=0;p.l=R(1.4,2.4);p.x=R(-.6,.6)*p.f[3]}const k=p.t/p.l;sp(gW,p.f[0]+p.x*(1+k),p.f[2]-k*26,12+k*38,(1-k)*.38)});
falls.forEach((f,i)=>{for(let q=0;q<2;q++){const k=(T*.5+q/2+i*.17)%1,rx=6+k*(18+f[3]*.6);ctx.globalAlpha=(1-k)*.5;ctx.lineWidth=1.5;ctx.strokeStyle='#fff';ctx.beginPath();ctx.ellipse(f[0],f[2]+4,rx,rx*.26,0,0,6.3);ctx.stroke()}});
// window lights, castle pulses
wins.forEach(p=>sp(gG,p.x,p.y,9,.25+.35*Math.sin(T*p.sp+p.ph)));
[[835,330,230],[390,290,150],[1245,290,150],[330,520,160],[1330,540,170]].forEach((c,i)=>sp(gG,c[0],c[1],c[2],.07+.07*Math.sin(T*.9+i*1.7)));
// central castle: pulse + bursts
sp(gB,835,430,120+20*Math.sin(T*2),.45+.2*Math.sin(T*2));
if(Math.random()<dt/3.5)burst.push({t:0});
for(let i=burst.length-1;i>=0;i--){const b=burst[i];b.t+=dt;if(b.t>1.4){burst.splice(i,1);continue}const k=b.t/1.4;sp(gB,835,430-k*20,100+k*300,(1-k)*.55);for(let j=0;j<8;j++){const a=j/8*6.283+b.t;star(835+Math.cos(a)*k*130,430+Math.sin(a)*k*70-k*30,2.5,(1-k)*.9,gG)}}
// energy motes along paths
paths.forEach((pl,j)=>{for(let q=0;q<4;q++){const u=((T*.07+q/4+j*.13)%1)*(pl.length-1),i=Math.floor(u),f=u-i,a=pl[i],b=pl[Math.min(i+1,pl.length-1)];if(!a||!b)continue;sp(gG,a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,14,.55*Math.sin(Math.PI*((u)/(pl.length-1))))}});
// magic around castles
[[835,300],[390,290],[1245,290],[330,500],[1330,520]].forEach((c,j)=>{for(let i=0;i<4;i++){const a=T*.4*(j%2?-1:1)+i*1.57+j,x=c[0]+Math.cos(a)*(60+j*6),y=c[1]+Math.sin(a)*22-10+Math.sin(T+i)*6;star(x,y,1.8,.4+.4*Math.sin(T*2+i+j),j%2?gP:gG)}});
// dust + leaves
dust.forEach(p=>{p.y-=p.v*dt;p.x+=Math.sin(T*.6+p.ph)*6*dt;if(p.y<120){p.y=H+10;p.x=R(0,W)}if(p.y>230||p.x<395||p.x>1275)sp(p.g==0?gG:gW,p.x,p.y,p.z*40,.25+.25*Math.sin(T*2+p.ph))});
ctx.globalCompositeOperation='source-over';leaves.forEach(p=>{p.x+=(p.v*wind+4)*dt;p.y+=(4+Math.sin(T+p.ph)*4)*dt;if(p.x>W||p.y>760){p.x=R(-40,W*.4);p.y=R(260,600)}ctx.globalAlpha=.65;ctx.fillStyle=p.ph>3?'#a6d94d':'#6fb03a';ctx.save();ctx.translate(p.x,p.y);ctx.rotate(T*2+p.ph);ctx.scale(1,.5);ctx.beginPath();ctx.arc(0,0,2,0,6.3);ctx.fill();ctx.restore()});
ctx.globalCompositeOperation='lighter';
// title: moving highlight + crown pulse
ctx.save();ctx.beginPath();ctx.rect(535,88,605,118);ctx.clip();const sx=480+((T/6)%1)*820;ctx.transform(1,0,-.4,1,0,0);const g=ctx.createLinearGradient(sx-70,0,sx+70,0);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.3)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.globalAlpha=1;ctx.fillStyle=g;ctx.fillRect(sx-70,80,140,140);ctx.restore();
sp(gG,835,45,150+30*Math.sin(T*1.8),.3+.2*Math.sin(T*1.8));
for(let i=0;i<4;i++){const u=(T*.15+i/4)%1;star(540+u*600,90+((i*37)%110),2,.7*Math.sin(Math.PI*u),gG)}
// energy rings
[[395,62,1,.55],[330,48,-1,.45],[255,36,1,.4]].forEach(([rx,ry,d,al],i)=>{ctx.setLineDash([26,44]);ctx.lineDashOffset=-T*55*d;ctx.globalAlpha=al*(.7+.3*Math.sin(T*1.5+i));ctx.lineWidth=2;ctx.strokeStyle='#ffe29a';ctx.beginPath();ctx.ellipse(835,838,rx,ry,0,0,6.3);ctx.stroke();ctx.setLineDash([]);for(let q=0;q<2;q++){const a=T*.7*d+q*3.14+i;star(835+Math.cos(a)*rx,838+Math.sin(a)*ry,2.4,.85,gG)}});
// button: breathing glow, travelling border highlight, book glow, sparkles
const br=.5+.5*Math.sin(T*2);sp(gG,835,778,700+60*br,.16+.1*br);sp(gG,835,838,560,.12+.08*br);
ctx.save();ctx.setLineDash([90,900]);ctx.lineDashOffset=-T*260;ctx.lineWidth=4;ctx.strokeStyle='#fff6c8';ctx.shadowColor='#ffd060';ctx.shadowBlur=14;ctx.globalAlpha=.9;rr(572,722,526,108,52);ctx.stroke();ctx.restore();
sp(gG,835,695,90+16*br,.35+.25*br);
for(let i=0;i<6;i++){const u=(T*.25+i/6)%1;star(570+((i*97)%530),725+((i*53)%100),2,.9*Math.sin(Math.PI*u),gG)}
ctx.globalCompositeOperation='source-over';ctx.globalAlpha=1;
// smoke
smoke.forEach(p=>{p.t=(p.t+dt)%4;const k=p.t/4;sp(gW,p.c[0]+k*30*wind,p.c[1]-k*45,8+k*22,(1-k)*.22)});
ctx.globalAlpha=1}
let dead=false;w.__stop=()=>{dead=true;run=false;cv.width=cv.height=1;};requestAnimationFrame(fr);document.addEventListener('visibilitychange',()=>{if(dead)return;run=!document.hidden;last=performance.now();if(run)requestAnimationFrame(fr)});
const flash=p=>{fx.animate([{opacity:.55*p},{opacity:0}],{duration:350});burst.push({t:0})};
function enter(){if(go)return;go=true;try{window.__kcOrient&&window.__kcOrient();}catch(e){}flash(1);setTimeout(()=>{w.dispatchEvent(new CustomEvent('enter-game'));if(typeof window.onEnterGame==='function')window.onEnterGame();else go=false},350)}
w.addEventListener('pointerdown',enter);w.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' ')enter()});
})();
}
