// ---------- fixed 25-territory kingdom map (supplied artwork) ----------
// The artwork (assets/kingdom-map.jpg, 1672x941) is NOT generated or modified here.
// Each territory is an explicit entry: id, kind, name and the pixel position (x,y) of its hex centre in the image.
// Hit areas / borders are computed from these centres (see buildPolys). Positions can be tuned in-game:
// press Shift+C during a game (calibration mode), drag a territory centre, Shift+E copies the JSON.
const MAP_W=1672,MAP_H=941,SYK=1.7,HEXR=138;
const PLATE=new Image(),PLATE_SRC='__PLATE_DATA_URI__';
// big images used from CSS go through short blob: URLs — a multi-MB data: string inside an inherited CSS
// custom property made every style recalculation (each screen change / tap) re-process it on phones.
function kcBlobUrl(d){if(typeof d!=='string'||!d.startsWith('data:'))return d;try{const i=d.indexOf(','),m=/^data:([^;,]+)/.exec(d),b=atob(d.slice(i+1)),u=new Uint8Array(b.length);for(let k=0;k<b.length;k++)u[k]=b.charCodeAt(k);return URL.createObjectURL(new Blob([u],{type:m?m[1]:'image/png'}));}catch(e){return d;}}
const MAP_IMG=new Image(),MAP_SRC='__MAP_DATA_URI__';const MAP_URL=kcBlobUrl(MAP_SRC);
// the map and the tile texture are not needed for the title screen or the menu: on the web site they start loading once the page has
// finished loading (or at once when a match starts), so they never compete with the first screens; inlined builds load them straight away
function kcLoadDeferred(){if(kcLoadDeferred.done)return;kcLoadDeferred.done=1;MAP_IMG.decoding='async';MAP_IMG.src=MAP_SRC;PLATE.src=PLATE_SRC;}
if(!window.__kcSite)kcLoadDeferred();
const TERR=[
{id:'T01',kind:'home',seat:0,name:'blue',x:400,y:150},{id:'T02',kind:'land',x:610,y:160},{id:'T03',kind:'land',x:840,y:165},{id:'T04',kind:'land',x:1065,y:160},{id:'T05',kind:'home',seat:1,name:'red',x:1270,y:150},
{id:'T06',kind:'land',x:285,y:260},{id:'T07',kind:'land',x:500,y:255},{id:'T08',kind:'land',x:730,y:255},{id:'T09',kind:'land',x:955,y:260},{id:'T10',kind:'land',x:1180,y:260},{id:'T11',kind:'land',x:1400,y:255},
{id:'T12',kind:'land',x:390,y:360},{id:'T13',kind:'land',x:615,y:365},{id:'T14',kind:'center',name:'green',x:845,y:370},{id:'T15',kind:'land',x:1075,y:360},{id:'T16',kind:'land',x:1300,y:365},
{id:'T17',kind:'land',x:285,y:460},{id:'T18',kind:'land',x:500,y:460},{id:'T19',kind:'land',x:730,y:470},{id:'T20',kind:'land',x:955,y:470},{id:'T21',kind:'land',x:1195,y:460},{id:'T22',kind:'land',x:1410,y:470},
{id:'T23',kind:'home',seat:2,name:'purple',x:320,y:600},{id:'T24',kind:'land',x:610,y:570},{id:'T25',kind:'land',x:845,y:580},{id:'T26',kind:'land',x:1080,y:590},{id:'T27',kind:'home',seat:3,name:'gold',x:1340,y:600},
{id:'T28',kind:'land',x:720,y:690},{id:'T29',kind:'land',x:960,y:700}];
// 4 faction castles (home bases: Blue, Red, Purple, Gold - never attackable) + 25 contested hexes (24 lands + the central Green Castle)
const CENTER_ID='T14',NEED_TERR=4,WIN_TERR=6,CHAL_DIFF=[1,1,2,2,3];
const FLAGS={T01:[398,14,56,34],T05:[1262,12,60,34],T14:[840,258,50,32],T23:[308,458,62,36],T27:[1326,456,64,36]};
const FALLS=[[195,740,885,34],[448,805,905,28],[965,820,900,22],[1252,810,905,28],[1490,760,865,24]];
function terrOverrides(){try{return JSON.parse(localStorage.getItem('qk-terr2')||'{}');}catch(e){return{};}}
function clipHalf(P,nx,ny,c){const o=[];for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length],da=nx*a[0]+ny*a[1]-c,db=nx*b[0]+ny*b[1]-c;if(da<=0)o.push(a);if((da<0&&db>0)||(da>0&&db<0)){const f=da/(da-db);o.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]);}}return o;}
// polygon of every territory = pointy-top hexagon limited by the bisectors with its neighbours (no overlaps by construction)
function buildPolys(T){T.forEach(t=>{t.nb=[];});
 T.forEach((t,i)=>{const cx=t.x,cy=t.y*SYK;let P=[];for(let k=0;k<6;k++){const an=Math.PI/180*(60*k-30);P.push([cx+(t.kind==='home'?172:HEXR)*Math.cos(an),cy+(t.kind==='home'?172:HEXR)*Math.sin(an)]);}
  T.forEach((o,j)=>{if(j===i)return;const dx=o.x-t.x,dy=(o.y-t.y)*SYK,d=Math.hypot(dx,dy);if(d>HEXR*3.2)return;const nx=dx/d,ny=dy/d;P=clipHalf(P,nx,ny,nx*cx+ny*cy+d/2);});
  t.poly=P.map(p=>[p[0],p[1]/SYK]);
  T.forEach((o,j)=>{if(j!==i&&Math.hypot(o.x-t.x,(o.y-t.y)*SYK)<300)t.nb.push(j);});});
 T.forEach((t,i)=>t.nb.forEach(j=>{if(!T[j].nb.includes(i))T[j].nb.push(i);}));}
function pointInPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const a=P[i],b=P[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
function buildMap(np){
 const ov=terrOverrides(),tiles=TERR.map(d=>{const o=ov[d.id]||{};return{id:d.id,name:d.name||'',kind:d.kind,seat:d.seat,x:o.x!=null?o.x:d.x,y:o.y!=null?o.y:d.y,cy:o.y!=null?o.y:d.y,owner:-1,hp:1,type:'normal',vis:'',value:100,terrain:'plains',tall:d.kind!=='land',prev:-1,chg:0};});
 buildPolys(tiles);
 const caps=[0,1,2,3].slice(0,np).map(sd=>tiles.findIndex(t=>t.seat===sd));
 const order=tiles.map((_,i)=>i).sort((a,b)=>tiles[a].y-tiles[b].y);
 return{tiles,caps,order,falls:FALLS,bounds:{minX:-220,minY:-160,maxX:MAP_W+220,maxY:MAP_H+220},core:{minX:50,minY:10,maxX:1630,maxY:935},base:MAP_IMG};}
function renderBase(map){}
