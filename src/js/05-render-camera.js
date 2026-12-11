// ---------- state / camera / render ----------
const PCOL=['#269BFF','#F15B50','#b36bff','#F5BD35'];const NEUT_GREEN='#3fae4a';
const reduced=()=>!!(ST.reduce||ST.perf);
function psOn(){return ST.psave===1||(ST.psave!==2&&!!(window.matchMedia&&matchMedia('(pointer:coarse)').matches));}
// AUTO_GFX: 0 = full quality; raised automatically (and remembered per device) when this device can't keep frames smooth
let AUTO_GFX=0;try{AUTO_GFX=Math.min(3,Math.max(0,+localStorage.getItem('kc-autogfx')||0));}catch(e){}
function GX(){const p=ST.perf,q=p?0:ST.quality,bg=p?0:ST.bgQuality,fx=p?0:ST.fx,L=AUTO_GFX;
 const g={dpr:Math.min([1,1.5,2][q],psOn()?1.25:2),os:[1,1.5,2][q],bg:bg,cloudN:bg===0?0:bg===1?3:6,motes:bg===2?22:0,shadows:ST.shadows&&!p,fx:[.35,.7,1][fx]};
 if(L>=1){g.shadows=false;g.motes=Math.min(g.motes,8);}if(L>=2){g.cloudN=Math.min(g.cloudN,2);g.dpr=Math.min(g.dpr,1);g.motes=0;}if(L>=3){g.cloudN=0;g.fx=Math.min(g.fx,.35);}return g;}
const cv=$('#map'),cx=cv.getContext('2d');
let G=null,W=0,H=0,dpr=1,lastT=0,clock=0;
const cam={x:0,y:0,z:1,tx:0,ty:0,tz:1,min:.1,max:4,fit:.3};
function hexA(h,a){const n=parseInt(h.slice(1),16);return'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')';}
function makeClouds(){return[];}
function newState(extra){return Object.assign({id:0,mode:null,paused:false,effects:[],parts:[],texts:[],selectable:new Set(),selected:null,focus:-1,pending:null,clouds:[],motes:null,calib:false,drag:null},extra);}
function setMap(g){renderBase(g.map);}
function makeDemo(){return newState({id:++GID,demo:true,players:[]});}
function resize(){const r=cv.getBoundingClientRect();dpr=Math.min(GX().dpr,window.devicePixelRatio||1);const w=Math.max(1,Math.round(r.width)),h=Math.max(1,Math.round(r.height));if(w!==W||h!==H||cv.width!==Math.round(w*dpr)){W=w;H=h;cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}}
function isLand(){return window.matchMedia&&matchMedia('(orientation:landscape) and (max-height:560px)').matches;}
function fitView(snap,start){if(!G||G.demo)return;resize();const B=G.map.core,ww=B.maxX-B.minX,hh=B.maxY-B.minY,land=isLand(),wide=W>=700;
 const a=$('#hudTop'),b=$('#hudBot');let pt=land?6:(a.hidden?0:a.offsetHeight+10),pb=b.hidden?0:b.offsetHeight+10,pl=land?170:(wide&&ST.zoomBtns?70:0),pr=(land||wide)?96:78;
 // big screens (tablets, desktop): the HUD is an overlay with the player cards in a top corner, so keep the map clear of the cards instead of reserving the whole HUD height
 if(!land&&!a.hidden&&a.offsetHeight>H*.4){pt=6;const c=$('#cards');if(c&&c.offsetWidth){const r=c.getBoundingClientRect();if(r.left<W/2)pl=Math.max(pl,r.right+12);else pr=Math.max(pr,W-r.left+12);}}
 let z=Math.min((W-pl-pr)/ww,(H-pt-pb)/hh);if(!(z>0))z=Math.min(W/ww,H/hh)*.9;cam.fit=z;cam.min=z*.9;cam.max=Math.max(z*7,1.8);let zz=z,cx0=(B.minX+B.maxX)/2,cy0=(B.minY+B.maxY)/2;const sy=pt+(H-pt-pb)/2;
 if(start&&W<H){zz=Math.max(z,Math.min((H-pt-pb)/hh,z*3.2));const c0=G.map.tiles[G.map.caps[0]];if(c0){cx0=c0.x;cy0=c0.y;}}
 cam.tz=zz;cam.tx=cx0-((pl-pr)/2)/zz;cam.ty=cy0-(sy-H/2)/zz;if(snap){cam.x=cam.tx;cam.y=cam.ty;cam.z=cam.tz;}}
function zoomAt(f,sx,sy){f=Math.pow(f,ST.zoomSens/100);const nz=clamp(cam.tz*f,cam.min,cam.max),wx=cam.tx+(sx-W/2)/cam.tz,wy=cam.ty+(sy-H/2)/cam.tz;cam.tz=nz;cam.tx=wx-(sx-W/2)/nz;cam.ty=wy-(sy-H/2)/nz;}
function panBy(dx,dy){const k=ST.panSens/100*(ST.invertPan?-1:1);cam.tx-=dx*k/cam.tz;cam.ty-=dy*k/cam.tz;}
function toWorld(sx,sy){return[cam.x+(sx-W/2)/cam.z,cam.y+(sy-H/2)/cam.z-(G&&G.bob||0)];}
function tileAt(sx,sy){const[wx,wy]=toWorld(sx,sy),T=G.map.tiles;for(let i=0;i<T.length;i++)if(pointInPoly(wx,wy,T[i].poly))return i;let b=-1,bd=150;for(let i=0;i<T.length;i++){const d=Math.hypot(wx-T[i].x,(wy-T[i].y)*SYK);if(d<bd){bd=d;b=i;}}return b;}
function polyPath(c,P,cx,cy,k){c.beginPath();P.forEach((p,i)=>{const x=cx+(p[0]-cx)*k,y=cy+(p[1]-cy)*k;i?c.lineTo(x,y):c.moveTo(x,y);});c.closePath();}
function drawPips(c,x,y,n,col,s){for(let i=0;i<n;i++){const px=x+(i-(n-1)/2)*11*s;c.fillStyle=col;c.strokeStyle='#fff';c.lineWidth=1.5*s;c.beginPath();c.moveTo(px-4*s,y-4*s);c.lineTo(px+4*s,y-4*s);c.lineTo(px+4*s,y+1*s);c.lineTo(px,y+6*s);c.lineTo(px-4*s,y+1*s);c.closePath();c.fill();c.stroke();}}

// ---- living-world helpers (everything below is an overlay; the artwork itself is never altered) ----
let FEA=null,SKYP=null;
let FEA_ISL=false;const islReady=()=>ISL_IMG.complete&&ISL_IMG.naturalWidth>0;
function prepFeather(){if((FEA&&(FEA_ISL||!islReady()))||!(MAP_IMG.complete&&MAP_IMG.naturalWidth))return;
 const f=document.createElement('canvas');f.width=MAP_W;f.height=MAP_H;const g=f.getContext('2d');g.drawImage(MAP_IMG,0,0,MAP_W,MAP_H);
 try{ // sky colour profile taken from the left/right edges of the artwork itself -> the surrounding sky is the same sky
  const N=26,hh=Math.floor(MAP_H/N),out=[];let last=[110,176,238];
  for(let r=0;r<N;r++){let R=0,G2=0,B2=0,n=0;[0,MAP_W-30].forEach(x0=>{const d=g.getImageData(x0,Math.min(MAP_H-hh,r*hh),30,hh).data;for(let k=0;k<d.length;k+=4){const rr=d[k],gg=d[k+1],bb=d[k+2];if((bb>=rr+10&&bb>=gg)||(rr>205&&gg>205&&bb>215)){R+=rr;G2+=gg;B2+=bb;n++;}}});
   if(n>40)last=[R/n,G2/n,B2/n];out.push(last.slice());}
  for(let p=0;p<2;p++)for(let r=1;r<N-1;r++)for(let k=0;k<3;k++)out[r][k]=(out[r-1][k]+out[r][k]*2+out[r+1][k])/4;
  SKYP=out.map(c=>'rgb('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+')');}catch(e){}
 const ramp=(vert,a,b)=>{g.globalCompositeOperation='destination-in';const L=vert?MAP_H:MAP_W,gr=vert?g.createLinearGradient(0,0,0,L):g.createLinearGradient(0,0,L,0),sm=[[0,0],[.35,.12],[.7,.55],[1,1]];
  sm.forEach(([q,al])=>gr.addColorStop(q*a/L,'rgba(0,0,0,'+al+')'));sm.slice().reverse().forEach(([q,al])=>gr.addColorStop(1-q*b/L,'rgba(0,0,0,'+al+')'));g.fillStyle=gr;g.fillRect(0,0,MAP_W,MAP_H);};
 // the island picture (tools/make_island.py): painted sky already faded out around the island, castle flags lifted out
 if(islReady()){g.globalCompositeOperation='copy';g.drawImage(ISL_IMG,0,0,MAP_W,MAP_H);g.globalCompositeOperation='source-over';FEA=f;FEA_ISL=true;return;}
 ramp(false,74,74);ramp(true,96,150);FEA=f;}
function drawSky(c){c.setTransform(dpr,0,0,dpr,0,0);const y0=(G.bob-cam.y)*cam.z+H/2,y1=(MAP_H+G.bob-cam.y)*cam.z+H/2;
 if(SKYP&&Math.abs(y1-y0)>1){const g=c.createLinearGradient(0,y0,0,y1);SKYP.forEach((col,i)=>g.addColorStop(i/(SKYP.length-1),col));c.fillStyle=g;}else c.fillStyle='#74b6ee';c.fillRect(0,0,W,H);}
// Environment plate lives in WORLD space (fixed relative to the map): pans/zooms together with it. Mirrored tiling = never any gap.
const PLATE_K=2.3,PLATE_HX=520,PLATE_HY=860;
function drawPlate(c){if(!(PLATE.complete&&PLATE.naturalWidth))return;const iw=PLATE.naturalWidth,ih=PLATE.naturalHeight,k=PLATE_K,pw=iw*k,ph=ih*k,x0=MAP_W/2-PLATE_HX*k,y0=MAP_H/2-PLATE_HY*k,hw=W/2/cam.z,hh=H/2/cam.z;
 const i0=Math.floor((cam.x-hw-x0)/pw),i1=Math.floor((cam.x+hw-x0)/pw),j0=Math.floor((cam.y-hh-y0)/ph),j1=Math.floor((cam.y+hh-y0)/ph);
 for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const fx=(i%2+2)%2===1,fy=(j%2+2)%2===1;c.save();c.translate(x0+(fx?i+1:i)*pw,y0+(fy?j+1:j)*ph);c.scale(fx?-k:k,fy?-k:k);c.drawImage(PLATE,0,0);c.restore();}}

function cloth(c,x,y,w,h,col){const sw=Math.sin(clock*3.2+x*.05)*h*.2;c.fillStyle=col;c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=Math.max(1,h*.07);c.lineJoin='round';c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+w*.5,y+sw*.6,x+w+sw*.4,y+sw);c.lineTo(x+w*.82+sw*.4,y+h*.5+sw);c.quadraticCurveTo(x+w*.45,y+h*.5+sw*.6,x,y+h*.58);c.closePath();c.fill();c.stroke();}
const FARS=[{x:-330,y:260,w:95},{x:-130,y:-120,w:60},{x:MAP_W+300,y:190,w:90},{x:MAP_W+130,y:MAP_H+90,w:70},{x:240,y:MAP_H+170,w:80},{x:1060,y:-190,w:75},{x:-440,y:650,w:70},{x:MAP_W+430,y:640,w:65},{x:520,y:-230,w:55},{x:1450,y:MAP_H+200,w:60}];
function farIsland(c,f,i){const x=f.x,y=f.y+Math.sin(clock*.55+i*1.7)*7,w=f.w;c.save();c.globalAlpha=.78;const g=c.createLinearGradient(0,y,0,y+w*1.1);g.addColorStop(0,'#a39580');g.addColorStop(1,'#7d93ad');c.fillStyle=g;c.beginPath();c.moveTo(x-w,y);c.lineTo(x+w,y);c.lineTo(x+w*.55,y+w*.55);c.lineTo(x+w*.15,y+w*1.05);c.lineTo(x-w*.2,y+w*.7);c.lineTo(x-w*.6,y+w*.45);c.closePath();c.fill();
 c.fillStyle='#8acb5e';c.beginPath();c.ellipse(x,y,w,w*.28,0,0,7);c.fill();c.fillStyle='#4d9a42';for(let k=0;k<5;k++){c.beginPath();c.arc(x+(k-2)*w*.3,y-w*.08,w*.1,0,7);c.fill();}
 c.fillStyle='#e0d4b6';c.fillRect(x-w*.09,y-w*.4,w*.18,w*.32);c.fillStyle='#b8442f';c.beginPath();c.moveTo(x-w*.14,y-w*.4);c.lineTo(x,y-w*.64);c.lineTo(x+w*.14,y-w*.4);c.closePath();c.fill();
 if(i%3===0){c.fillStyle='rgba(230,246,255,.8)';c.fillRect(x+w*.42,y+w*.1,w*.07,w*.38);}c.restore();}
const WF=FALLS.map(f=>({x:f[0],y0:f[1],y1:f[2],w:f[3]}));
const TW=[];
const BIRDS=Array.from({length:6},(_,i)=>({x:rnd(-200,MAP_W+200),y:rnd(-100,260)+(i%2)*330,v:rnd(26,55),ph:rnd(0,6),sz:rnd(9,15)}));
// one pre-rendered soft blob, stamped with drawImage: same look as a per-blob radial gradient but ~20x cheaper to paint
let CLOUD_BLOB=null;function cloudBlob(){if(CLOUD_BLOB)return CLOUD_BLOB;const o=document.createElement('canvas');o.width=o.height=128;const g=o.getContext('2d'),r=g.createRadialGradient(64,64,1,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);return CLOUD_BLOB=o;}
let VIEW=null;function skyCloud(c,cl,a){if(VIEW&&(cl.x+300*cl.s<VIEW[0]||cl.x-300*cl.s>VIEW[2]||cl.y+120*cl.s<VIEW[1]||cl.y-120*cl.s>VIEW[3]))return;const B=cloudBlob(),ga=c.globalAlpha;c.globalAlpha=ga*a;cl.b.forEach(([bx,by,r])=>{const x=cl.x+bx*cl.s,y=cl.y+by*cl.s,rr=r*cl.s;c.drawImage(B,x-rr,y-rr,rr*2,rr*2);});c.globalAlpha=ga;}
function makeSky(){return Array.from({length:24},(_,i)=>({x:rnd(-520,MAP_W+520),y:rnd(-300,MAP_H+360),v:rnd(7,20),s:rnd(1.8,3.2),front:i%4===0,b:Array.from({length:6},()=>[rnd(-70,70),rnd(-18,18),rnd(40,78)])}));}
function drawWorldBack(c,gx,dt,s){ // drifting clouds behind the island + soft shadow
 if(!G.sky)G.sky=makeSky();const n=gx.cloudN?Math.min(G.sky.length,gx.cloudN*3):0;if(gx.bg>=1&&!(PLATE.complete&&PLATE.naturalWidth))FARS.forEach((f,i)=>farIsland(c,f,i));
 for(let i=0;i<n;i++){const cl=G.sky[i];if(cl.front)continue;if(!reduced()&&!G.paused){cl.x+=cl.v*dt;if(cl.x>MAP_W+460)cl.x=-460;}skyCloud(c,cl,.55);}
 if(gx.shadows){const g=c.createRadialGradient(MAP_W/2,MAP_H+70,20,MAP_W/2,MAP_H+70,620);g.addColorStop(0,'rgba(15,45,95,.22)');g.addColorStop(1,'rgba(15,45,95,0)');c.save();c.translate(MAP_W/2,MAP_H+70);c.scale(1,.16);c.translate(-MAP_W/2,-MAP_H-70);c.fillStyle=g;c.fillRect(-300,MAP_H-600,MAP_W+600,1300);c.restore();}}
function drawWater(c,gx,s){ // animated waterfalls + lake glints, laid on top of the unmodified picture
 if(gx.bg<1||reduced())return;c.save();
 WF.forEach((w,i)=>{c.save();c.beginPath();c.rect(w.x-w.w/2,w.y0,w.w,w.y1-w.y0);c.clip();c.lineCap='round';
  for(let j=0;j<7;j++){const x=w.x-w.w*.4+j*w.w*.8/6,off=(clock*(130+j*14)+j*37+i*61)%90;c.strokeStyle='rgba(255,255,255,'+(.22+.12*Math.sin(j+clock)).toFixed(2)+')';c.lineWidth=2.2;c.setLineDash([16,34]);c.lineDashOffset=-off;c.beginPath();c.moveTo(x+Math.sin(clock*2+j)*1.5,w.y0);c.lineTo(x,w.y1);c.stroke();}c.restore();
  for(let k=0;k<3;k++){const px=w.x+Math.sin(clock*1.2+k*2+i)*w.w*.45,py=w.y1-4+Math.sin(clock*1.6+k)*6,pr=18+8*Math.sin(clock*2+k+i),g=c.createRadialGradient(px,py,1,px,py,pr);g.addColorStop(0,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.beginPath();c.arc(px,py,pr,0,7);c.fill();}});
 if(gx.bg>1)TW.forEach(p=>{const a=Math.max(0,Math.sin(clock*p.sp+p.ph));if(a<.5)return;const r=(3+4*a)*Math.max(1,s*.6);c.fillStyle='rgba(255,255,255,'+(a*.85).toFixed(2)+')';c.beginPath();c.moveTo(p.x,p.y-r);c.lineTo(p.x+r*.35,p.y);c.lineTo(p.x,p.y+r);c.lineTo(p.x-r*.35,p.y);c.closePath();c.fill();});
 c.restore();}
function drawWorldFront(c,gx,dt,s){
 if(gx.bg<1)return;
 if(gx.cloudN&&G.sky){G.sky.forEach(cl=>{if(!cl.front)return;if(!reduced()&&!G.paused){cl.x+=cl.v*1.5*dt;if(cl.x>MAP_W+460)cl.x=-460;}if(cl.x+300*cl.s>-20&&cl.x-300*cl.s<MAP_W+20&&cl.y+120*cl.s>-20&&cl.y-120*cl.s<MAP_H+20)return;skyCloud(c,cl,.45);});}   // front clouds never pass over the island
 if(gx.shadows&&!reduced()){c.save();for(let i=0;i<3;i++){const x=((clock*22+i*620)%(MAP_W+900))-450;const g=c.createLinearGradient(x-90,0,x+90,MAP_H);g.addColorStop(0,'rgba(255,244,200,0)');g.addColorStop(.5,'rgba(255,244,200,.07)');g.addColorStop(1,'rgba(255,244,200,0)');c.fillStyle=g;c.beginPath();c.moveTo(x-40,0);c.lineTo(x+40,0);c.lineTo(x-230,MAP_H);c.lineTo(x-330,MAP_H);c.closePath();c.fill();}c.restore();}
 if(!reduced()){c.save();c.lineCap='round';c.lineJoin='round';BIRDS.forEach(b=>{if(!G.paused){b.x+=b.v*dt;if(b.x>MAP_W+260)b.x=-260;}const f=Math.sin(clock*7+b.ph)*.55,sz=b.sz*Math.max(1,s*.7);c.strokeStyle='rgba(20,40,80,.55)';c.lineWidth=2*Math.max(1,s*.6);c.beginPath();c.moveTo(b.x-sz,b.y-sz*f);c.quadraticCurveTo(b.x-sz*.4,b.y-sz*.1,b.x,b.y);c.quadraticCurveTo(b.x+sz*.4,b.y-sz*.1,b.x+sz,b.y-sz*f);c.stroke();});c.restore();}}
const PERF=window.__perf={draws:0,skipped:0};let lastDraw=0,lastIn=0;
// frames that arrive much later than planned mean the device is overloaded -> step quality down (never back up within a session)
const GOV={n:0,slow:0,cool:0};
function gfxSample(dt,gap){if(dt>400||AUTO_GFX>=3||ST.perf)return;if(GOV.cool>0){GOV.cool--;return;}GOV.n++;if(dt>gap*1.35+4)GOV.slow++;
 if(GOV.n>=50){if(GOV.slow>=30){AUTO_GFX++;try{localStorage.setItem('kc-autogfx',AUTO_GFX);}catch(e){}PERF.auto=AUTO_GFX;GOV.cool=40;if(G)G.motes=null;}GOV.n=GOV.slow=0;}}
['pointerdown','pointermove','wheel','keydown','touchstart'].forEach(e=>addEventListener(e,()=>{lastIn=performance.now();},{passive:true}));
function modalOpen(){return['qmodal','setModal','helpModal','statsModal','endModal','tribeModal','roomModal','lbModal','akModal','acModal'].some(i=>{const e=document.getElementById(i);return e&&!e.hidden;})||!!document.getElementById('layEd');}
setInterval(()=>{const h=document.documentElement,mo=modalOpen();h.classList.toggle('lite',psOn()||mo);h.classList.toggle('kcov',mo);},400);
// the map's frame loop runs only during a match: on the menus (G is the demo) or with the app in the background it stops
// asking for frames, so the phone does no drawing work at all there; frameKick() (and a light check 6 times a second) restarts it
let FRAME_ON=true;function frameKick(){if(!FRAME_ON){FRAME_ON=true;requestAnimationFrame(frame);}}
setInterval(()=>{if(!FRAME_ON&&G&&!G.demo&&!document.hidden)frameKick();},150);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)frameKick();});
function frame(t){if(!G||G.demo||document.hidden){FRAME_ON=false;return;}requestAnimationFrame(frame);
 if(modalOpen()){PERF.skipped++;return;}
 const busy=t-lastIn<900||Math.abs(cam.tx-cam.x)>.4||Math.abs(cam.ty-cam.y)>.4||Math.abs(cam.tz-cam.z)>.002||(G.effects&&G.effects.length)||(G.parts&&G.parts.length)||G.crown;
 const gap=1000/(busy?(psOn()?45:60):(psOn()?24:30));if(t-lastDraw<gap-2)return;
 gfxSample(t-lastDraw,gap);lastDraw=t;PERF.draws++;
 const dt=Math.min(.05,(t-lastT)/1000||0);lastT=t;if(!G.paused&&!reduced())clock+=dt;resize();const gx=GX(),B=G.map.bounds,now=performance.now();
 cam.tx=clamp(cam.tx,B.minX,B.maxX);cam.ty=clamp(cam.ty,B.minY,B.maxY);
 const k=Math.min(1,dt*10);cam.x+=(cam.tx-cam.x)*k;cam.y+=(cam.ty-cam.y)*k;cam.z+=(cam.tz-cam.z)*k;
 const c=cx,u=1/cam.z,s=clamp(u*.85,.9,5);VIEW=[cam.x-W/2/cam.z,cam.y-H/2/cam.z,cam.x+W/2/cam.z,cam.y+H/2/cam.z];c.setTransform(dpr,0,0,dpr,0,0);
 prepFeather();G.bob=0;drawSky(c);
 c.setTransform(dpr*cam.z,0,0,dpr*cam.z,dpr*(W/2-cam.x*cam.z),dpr*(H/2-cam.y*cam.z));
 c.imageSmoothingQuality='high';drawPlate(c);drawWorldBack(c,gx,dt,s);c.translate(0,G.bob);if(FEA)c.drawImage(FEA,0,0,MAP_W,MAP_H);drawWater(c,gx,s);
 const tl=G.map.tiles,pulse=.5+.5*Math.sin(clock*5);
 G.map.order.forEach(i=>{const tt=tl[i],own=tt.owner>=0?G.players[tt.owner].color:null,x=tt.x,cy=tt.y,a=tt.chg?Math.min(1,(now-tt.chg)/700):1;
  if(own||(a<1&&tt.prev>=0)){
   if(a<1&&tt.prev>=0){polyPath(c,tt.poly,x,cy,.96);c.strokeStyle=hexA(G.players[tt.prev].color,1-a);c.lineWidth=7*s;c.stroke();}
   if(own){polyPath(c,tt.poly,x,cy,.97);c.fillStyle=hexA(own,.1*a);c.fill();polyPath(c,tt.poly,x,cy,.95);c.strokeStyle=hexA(own,a*(G.turn===tt.owner?.72+.28*pulse:1));c.lineWidth=5*s;c.lineJoin='round';c.stroke();polyPath(c,tt.poly,x,cy,.9);c.strokeStyle='rgba(255,255,255,'+(.4*a).toFixed(2)+')';c.lineWidth=1.5*s;c.stroke();}}
  if(own&&tt.kind==='land'){const cz=G.cos&&G.cos[tt.owner];landFlag(c,x,cy,own,!!(cz&&cz.flag));}
  if(own&&tt.kind!=='land'&&gx.fx>.5&&!reduced()){for(let k=0;k<3;k++){const ph=(clock*.45+k/3)%1,px=x+Math.sin(clock*1.4+k*2.1)*22,py=cy-10-ph*95;c.fillStyle='rgba(255,236,150,'+(.9*(1-ph)).toFixed(2)+')';const q=(2.6+2.4*(1-ph))*Math.max(1,s*.8);c.beginPath();c.moveTo(px,py-q);c.lineTo(px+q*.4,py);c.lineTo(px,py+q);c.lineTo(px-q*.4,py);c.closePath();c.fill();}}
  if(G.selectable.has(i)){polyPath(c,tt.poly,x,cy,.92);c.setLineDash([12*s,8*s]);c.lineDashOffset=-clock*20*s;c.strokeStyle='rgba(150,225,255,'+(.65+.35*pulse).toFixed(2)+')';c.lineWidth=4*s;c.stroke();c.setLineDash([]);c.fillStyle='rgba(95,208,255,'+(.07+.09*pulse).toFixed(2)+')';c.fill();}
  if(i===G.selected||i===G.focus){polyPath(c,tt.poly,x,cy,.98);c.strokeStyle='#5fd0ff';c.lineWidth=7*s;c.stroke();c.fillStyle='rgba(95,208,255,.14)';c.fill();const my=cy-(tt.tall?120:50)-(reduced()?0:Math.abs(Math.sin(clock*4))*8*s);c.fillStyle='#5fd0ff';c.strokeStyle='#0d2a6b';c.lineWidth=2*s;c.beginPath();c.moveTo(x-10*s,my-14*s);c.lineTo(x+10*s,my-14*s);c.lineTo(x,my);c.closePath();c.fill();c.stroke();}});

 // castle flags: the painted flags (lifted out of the picture) fly here as real waving flags, in the castle's or owner's colour
 for(const id in CASTLE_FLAGS){const ti=tl.findIndex(q=>q.id===id);if(ti<0)continue;const tt=tl[ti],f=CASTLE_FLAGS[id],col=tt.owner>=0?G.players[tt.owner].color:tt.kind==='center'?NEUT_GREEN:PCOL[tt.seat];
  waveFlag(c,f[0],f[1],f[2],f[3],col,false,ti*1.3);}
 if(typeof rwMapOverlay==='function')rwMapOverlay(c);
 if(G.crown){const cr=G.crown,p=(now-cr.t0)/2600;if(p>=1)G.crown=null;else{const tt=tl[cr.i],x=tt.x,y=tt.y;c.save();c.globalCompositeOperation='lighter';
  for(let k=0;k<14;k++){const an=k/14*6.283+p*2.2,L=(260+120*Math.sin(p*9+k))*(.4+p),g=c.createLinearGradient(x,y,x+Math.cos(an)*L,y+Math.sin(an)*L*.6);g.addColorStop(0,'rgba(255,230,120,'+(.55*(1-p)).toFixed(2)+')');g.addColorStop(1,'rgba(255,230,120,0)');c.strokeStyle=g;c.lineWidth=14*s;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(an)*L,y+Math.sin(an)*L*.6);c.stroke();}
  for(let r=0;r<3;r++){const q=Math.max(0,p*1.3-r*.18);if(q<=0||q>1)continue;c.strokeStyle=hexA(cr.col,(1-q)*.9);c.lineWidth=12*s*(1-q);c.beginPath();c.ellipse(x,y,90+q*420,(90+q*420)*.6,0,0,7);c.stroke();}
  c.restore();if(KC_CROWN_IMG.complete&&KC_CROWN_IMG.naturalWidth){const k=1+.3*Math.sin(Math.min(1,p*3)*3.14),cw=118*k,ch=cw*KC_CROWN_IMG.naturalHeight/KC_CROWN_IMG.naturalWidth;c.save();c.globalAlpha=Math.min(1,(1-p)*2.2);c.drawImage(KC_CROWN_IMG,x-cw/2,y-70-p*40-ch/2,cw,ch);c.restore();}}}
 G.effects=G.effects.filter(e=>{e.t+=dt;if(e.t>e.d)return false;const p=e.t/e.d;c.save();c.translate(e.x,e.y);c.scale(1,.55);c.strokeStyle=hexA(e.col,1-p);c.lineWidth=10*s*(1-p);c.beginPath();c.arc(0,0,70*(.4+p*1.4),0,7);c.stroke();c.restore();return true;});
 G.parts=G.parts.filter(p=>{p.t+=dt;if(p.t>p.d)return false;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=240*dt;c.fillStyle=hexA(p.col,1-p.t/p.d);c.beginPath();c.arc(p.x,p.y,p.r*Math.max(1,s*.8),0,7);c.fill();return true;});
 if(gx.motes&&!reduced()){if(!G.motes)G.motes=Array.from({length:gx.motes},()=>({x:rnd(B.minX,B.maxX),y:rnd(B.minY,B.maxY),ph:rnd(0,6)}));G.motes.forEach(m=>{if(!G.paused){m.y-=10*dt;m.x+=Math.sin(clock+m.ph)*8*dt;if(m.y<B.minY){m.y=B.maxY;m.x=rnd(B.minX,B.maxX);}}c.fillStyle='rgba(255,248,200,'+(.3+.25*Math.sin(clock*2+m.ph)).toFixed(2)+')';c.beginPath();c.arc(m.x,m.y,2*s*.7,0,7);c.fill();});}
 c.font='900 '+Math.round(28*Math.max(1,s*.9))+'px Cairo,sans-serif';c.textAlign='center';c.lineJoin='round';
 G.texts=G.texts.filter(x=>{x.t+=dt;if(x.t>1.3)return false;const al=1-x.t/1.3;c.globalAlpha=al;c.lineWidth=6*s;c.strokeStyle='#0d1b2a';c.strokeText(x.s,x.x,x.y-x.t*44);c.fillStyle=x.col;c.fillText(x.s,x.x,x.y-x.t*44);c.globalAlpha=1;return true;});
 drawWorldFront(c,gx,dt,s);
 if(G.calib){c.font='700 '+Math.round(20*s)+'px sans-serif';tl.forEach((tt,i)=>{polyPath(c,tt.poly,tt.x,tt.y,1);c.strokeStyle=tt.kind!=='land'?'#ff3b3b':'#2bd4ff';c.lineWidth=3*s;c.stroke();c.fillStyle='#fff';c.beginPath();c.arc(tt.x,tt.y,6*s,0,7);c.fill();c.lineWidth=4*s;c.strokeStyle='#000';c.strokeText(tt.id,tt.x,tt.y-10*s);c.fillText(tt.id,tt.x,tt.y-10*s);});}
 c.setTransform(dpr,0,0,dpr,0,0);if(gx.shadows){const vg=c.createRadialGradient(W/2,H/2,Math.min(W,H)*.55,W/2,H/2,Math.max(W,H)*.8);vg.addColorStop(0,'rgba(10,30,60,0)');vg.addColorStop(1,'rgba(10,30,60,.16)');c.fillStyle=vg;c.fillRect(0,0,W,H);}}
function burst(tt,col,n){if(reduced())return;n=Math.round(n*GX().fx);for(let i=0;i<n;i++){const a=rnd(0,6.28),v=rnd(60,240);G.parts.push({x:tt.x,y:tt.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,r:rnd(3,6),t:0,d:rnd(.6,1.2),col:i%3?col:'#ffd24a'});}G.effects.push({x:tt.x,y:tt.y,t:0,d:.8,col});}
function floatText(tt,s,col){G.texts.push({x:tt.x,y:tt.y-60,s,col:col||'#fff',t:0});}
function saveTerr(){const o={};G.map.tiles.forEach(t=>{o[t.id]={x:Math.round(t.x),y:Math.round(t.y)};});try{localStorage.setItem('qk-terr2',JSON.stringify(o));}catch(e){}return o;}
// ---------- pointer input ----------
const ptrs=new Map();let tapStart=null,pinch0=0;
cv.addEventListener('pointerdown',e=>{SND.init();SND.resume();cv.setPointerCapture(e.pointerId);ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});tapStart={x:e.clientX,y:e.clientY,moved:false};
 if(G&&G.calib&&ptrs.size===1){const r=cv.getBoundingClientRect(),i=tileAt(e.clientX-r.left,e.clientY-r.top);G.drag=i>=0?i:null;}
 if(ptrs.size===2){const p=[...ptrs.values()];pinch0=Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y);tapStart.moved=true;}});
cv.addEventListener('pointermove',e=>{const p=ptrs.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
 if(ptrs.size===2){const q=[...ptrs.values()],d=Math.hypot(q[0].x-q[1].x,q[0].y-q[1].y);if(pinch0>0){const r=cv.getBoundingClientRect();zoomAt(d/pinch0,(q[0].x+q[1].x)/2-r.left,(q[0].y+q[1].y)/2-r.top);}pinch0=d;return;}
 if(tapStart&&!tapStart.moved&&Math.hypot(e.clientX-tapStart.x,e.clientY-tapStart.y)>6){tapStart.moved=true;cv.classList.add('drag');}
 if(tapStart&&tapStart.moved&&ptrs.size===1){if(G&&G.calib&&G.drag!=null){const t=G.map.tiles[G.drag];t.x+=dx/cam.z;t.y+=dy/cam.z;t.cy=t.y;buildPolys(G.map.tiles);}else{panBy(dx,dy);cam.x=cam.tx;cam.y=cam.ty;}}});
function endPtr(e){const had=ptrs.has(e.pointerId);ptrs.delete(e.pointerId);if(!had)return;cv.classList.remove('drag');if(G&&G.calib&&G.drag!=null){G.drag=null;saveTerr();}
 else if(ptrs.size===0&&tapStart&&!tapStart.moved&&e.type==='pointerup'&&G&&!G.demo&&!G.calib){const r=cv.getBoundingClientRect(),i=tileAt(e.clientX-r.left,e.clientY-r.top);if(i>=0&&window.onTileTap)window.onTileTap(i);}if(ptrs.size<2)pinch0=0;if(ptrs.size===0)tapStart=null;}
cv.addEventListener('pointerup',endPtr);cv.addEventListener('pointercancel',endPtr);
cv.addEventListener('wheel',e=>{e.preventDefault();const r=cv.getBoundingClientRect();zoomAt(e.deltaY<0?1.15:1/1.15,e.clientX-r.left,e.clientY-r.top);},{passive:false});
// calibration mode (developer): Shift+C toggle, Shift+E export JSON, Shift+R reset saved positions
addEventListener('keydown',e=>{if(!e.shiftKey||!G||G.demo)return;if(e.code==='KeyC'){G.calib=!G.calib;}else if(e.code==='KeyE'){const j=JSON.stringify(saveTerr());console.log(j);try{navigator.clipboard.writeText(j);}catch(_){}}else if(e.code==='KeyR'){try{localStorage.removeItem('qk-terr2');}catch(_){}}});
requestAnimationFrame(frame);
