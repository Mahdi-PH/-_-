// ---- waving castle flags (Dec 2026) ----
// The flag painted on each castle (swallow-tail banner with a gold crown) is lifted out of the map picture
// (tools/make_island.py) and drawn here in the same place as a real waving flag: the wave starts at the pole and grows
// towards the tail, the folds catch light and shade, and the crown waves with the cloth. Conquered lands fly the same flag
// in the owner's castle colour; the «royal flag» reward gives it a gold edge and a ruby.
// Cloth colours per faction, taken from the painted flags (the UI colours in PCOL are lighter)
const FLAG_CLOTH={'#269BFF':'#1446e8','#F15B50':'#d21f1a','#b36bff':'#6a1ee0','#F5BD35':'#e9a212','#3fae4a':'#1fa64a'};
// castle flags: [pole x (right edge), top, width, height] in map pixels — the painted flags they replace
const CASTLE_FLAGS={T01:[401,17,55,29],T05:[1269,16,57,33],T14:[834,257,60,32],T23:[310,459,64,32],T27:[1331,459,67,35]};
const FLAG_TEX={},FTW=384,FTH=226;
function flagCloth(col){const k=String(col).toUpperCase(),hit=Object.keys(FLAG_CLOTH).find(x=>x.toUpperCase()===k);if(hit)return FLAG_CLOTH[hit];
 const n=parseInt(String(col).slice(1),16);if(isNaN(n))return col;const f=v=>Math.round(v*.82);return'#'+[n>>16,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,'0')).join('');}
function flagMix(h,t,a){const n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;return'rgb('+Math.round(r+(t-r)*a)+','+Math.round(g+(t-g)*a)+','+Math.round(b+(t-b)*a)+')';}
// the flat banner (before waving): swallow-tail cloth, light rim, crown in the middle of the body
function flagPath(g){const W=FTW,H=FTH,t=H*.05;g.beginPath();g.moveTo(0,t);g.lineTo(W*.985,t);g.lineTo(W*.78,H*.5);g.lineTo(W*.985,H-t);g.lineTo(0,H-t);g.closePath();}
function flagTex(col,royal){const key=col+(royal?'r':'');if(FLAG_TEX[key])return FLAG_TEX[key];const cl=flagCloth(col),mk=()=>{const o=document.createElement('canvas');o.width=FTW;o.height=FTH;return o;};
 const base=mk(),g=base.getContext('2d');g.lineJoin='round';
 flagPath(g);const gr=g.createLinearGradient(0,0,0,FTH);gr.addColorStop(0,flagMix(cl,255,.28));gr.addColorStop(.45,cl);gr.addColorStop(1,flagMix(cl,0,.32));g.fillStyle=gr;g.fill();
 g.save();flagPath(g);g.clip();g.lineWidth=FTH*.13;g.strokeStyle=flagMix(cl,0,.38);g.globalAlpha=.55;flagPath(g);g.stroke();g.restore();   // soft inner edge
 g.lineWidth=FTH*.075;g.strokeStyle=royal?'#ffd34d':'#fff6de';flagPath(g);g.stroke();                                                   // rim
 // crown (same shape as the painted one: three points with pearls on a band)
 const cx=FTW*.3,cy=FTH*.53,cw=FTW*.25,ch=FTH*.46,P=(x,y)=>[cx+x*cw,cy+y*ch];
 const crown=()=>{g.beginPath();[[-.5,.34],[-.5,-.2],[-.22,.04],[0,-.42],[.22,.04],[.5,-.2],[.5,.34]].forEach((p,i)=>{const[x,y]=P(...p);i?g.lineTo(x,y):g.moveTo(x,y);});g.closePath();};
 g.lineWidth=FTH*.06;g.strokeStyle='#fffbe8';crown();g.stroke();[[-.5,-.26],[0,-.5],[.5,-.26]].forEach(p=>{const[x,y]=P(...p);g.beginPath();g.arc(x,y,ch*.11,0,7);g.stroke();});
 const gold=cl===FLAG_CLOTH['#F5BD35'],cg=g.createLinearGradient(0,cy-ch*.5,0,cy+ch*.35);   // on the gold flag the crown is pale, as painted
 if(gold){cg.addColorStop(0,'#ffffff');cg.addColorStop(.6,'#fff3cf');cg.addColorStop(1,'#f1d38a');}else{cg.addColorStop(0,'#fff6b0');cg.addColorStop(.5,'#ffd23a');cg.addColorStop(1,'#d58a0c');}g.fillStyle=cg;crown();g.fill();
 [[-.5,-.26],[0,-.5],[.5,-.26]].forEach(p=>{const[x,y]=P(...p);g.beginPath();g.arc(x,y,ch*.11,0,7);g.fill();});
 g.fillStyle='rgba(150,80,0,.45)';const[bx,by]=P(-.5,.17);g.fillRect(bx,by,cw,ch*.05);
 if(royal){const[rx,ry]=P(0,.25);g.fillStyle='#e0182d';g.beginPath();g.arc(rx,ry,ch*.09,0,7);g.fill();g.fillStyle='rgba(255,255,255,.7)';g.beginPath();g.arc(rx-ch*.03,ry-ch*.03,ch*.03,0,7);g.fill();}
 // shade and light copies (same outline) used to paint the folds
 const tint=(c)=>{const o=mk(),q=o.getContext('2d');q.drawImage(base,0,0);q.globalCompositeOperation='source-in';q.fillStyle=c;q.fillRect(0,0,FTW,FTH);return o;};
 return FLAG_TEX[key]={base,dark:tint('#0a0f2a'),lite:tint('#ffffff')};}
// draw a waving flag whose pole edge is at (x,y)-(x,y+h): the wave runs from the pole to the tail;
// narrow strips (about 4 screen pixels) keep the edges smooth when zoomed in; flags outside the view are skipped
function waveFlag(c,x,y,w,h,col,royal,seed){if(typeof VIEW!=='undefined'&&VIEW&&(x>VIEW[2]||x+w<VIEW[0]||y>VIEW[3]||y+h*1.3<VIEW[1]))return;const T=flagTex(col,royal);
 if(typeof reduced==='function'&&reduced()){c.drawImage(T.base,x,y,w,h);return;}
 const px=w*cam.z*dpr,N=Math.max(8,Math.min(72,Math.round(px/4))),t=clock*5.4+(seed||0),sw=FTW/N,dw=w/N;
 const off=u=>h*(.085*Math.pow(u,.85)*Math.sin(u*7.6-t)+.025*u*Math.sin(u*15-t*1.7));
 for(let i=0;i<N;i++){const u=(i+.5)/N,o=off(u),sl=(off(Math.min(1,u+.04))-off(Math.max(0,u-.04)))/(.08*h),sq=1-.07*u*Math.abs(Math.cos(u*7.6-t)),hh=h*sq,yy=y+o+(h-hh)/2,xx=x+i*dw;
  c.drawImage(T.base,i*sw,0,sw,FTH,xx,yy,dw+.6/cam.z,hh);
  const d=Math.min(.42,Math.max(0,sl*.55)),l=Math.min(.3,Math.max(0,-sl*.4));
  if(d>.02){c.globalAlpha=d;c.drawImage(T.dark,i*sw,0,sw,FTH,xx,yy,dw+.6/cam.z,hh);c.globalAlpha=1;}
  if(l>.02){c.globalAlpha=l;c.drawImage(T.lite,i*sw,0,sw,FTH,xx,yy,dw+.6/cam.z,hh);c.globalAlpha=1;}}}
// the flag of a conquered land: the same banner at the same size as on the castles, on a wooden pole planted in a small
// mound of earth on the ground of the land (fixed map size: it does not grow when the camera zooms out)
const LAND_FLAG={dx:-62,dy:46,pole:64,w:56,h:31};
function landFlag(c,tx,ty,col,royal){const L=LAND_FLAG,x=tx+L.dx,by=ty+L.dy,top=by-L.pole;
 if(typeof VIEW!=='undefined'&&VIEW&&(x-12>VIEW[2]||x+L.w<VIEW[0]||top-6>VIEW[3]||by+8<VIEW[1]))return;
 c.save();
 // soft shadow of the pole and flag on the ground
 c.fillStyle='rgba(20,30,10,.28)';c.beginPath();c.ellipse(x+14,by+1.5,22,4.2,0,0,7);c.fill();
 // the pole goes into a mound of earth with a ring of stones and tufts of grass
 const mg=c.createRadialGradient(x-2,by-2,1,x,by,11);mg.addColorStop(0,'#a07a4a');mg.addColorStop(1,'#5e4123');c.fillStyle=mg;c.beginPath();c.ellipse(x,by,10.5,4.6,0,0,7);c.fill();
 [[-9,1],[-5,3.4],[0,4.2],[5,3.4],[9,1],[7,-2.6],[-7,-2.6]].forEach(([sx,sy])=>{c.fillStyle='#b9b2a4';c.strokeStyle='#6d665b';c.lineWidth=.6;c.beginPath();c.ellipse(x+sx,by+sy,2.3,1.5,0,0,7);c.fill();c.stroke();});
 c.strokeStyle='#3f7f2a';c.lineWidth=1;c.lineCap='round';[[-11,2],[-10.5,-1],[10.5,1.5],[11,-1.2]].forEach(([sx,sy])=>{c.beginPath();c.moveTo(x+sx,by+sy);c.lineTo(x+sx-1.2,by+sy-3.4);c.moveTo(x+sx,by+sy);c.lineTo(x+sx+1.3,by+sy-3);c.stroke();});
 // wooden pole with a highlight and a gold finial
 const pg=c.createLinearGradient(x-1.8,0,x+1.8,0);pg.addColorStop(0,'#4a2f12');pg.addColorStop(.45,'#c8a06a');pg.addColorStop(1,'#5a3a16');c.fillStyle=pg;c.fillRect(x-1.7,top,3.4,by-top);
 c.fillStyle='rgba(60,35,10,.55)';c.beginPath();c.ellipse(x,by,2.4,1,0,0,7);c.fill();
 const fg=c.createRadialGradient(x-1,top-3.6,.5,x,top-2.6,3.6);fg.addColorStop(0,'#fff6c0');fg.addColorStop(.5,'#ffd34d');fg.addColorStop(1,'#a8700c');c.fillStyle=fg;c.strokeStyle='#6b4506';c.lineWidth=.7;c.beginPath();c.arc(x,top-2.6,3.3,0,7);c.fill();c.stroke();
 c.restore();
 waveFlag(c,x+1.7,top+1,L.w,L.h,col,royal,tx*.05);}
