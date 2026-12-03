const fs=require('fs'),vm=require('vm');const ctx={};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(__dirname+'/../src/js/078-progress.js','utf8')+';this.PRG=PRG;this.XPL=XPL;this.ARKP=ARKP;',ctx);const P=ctx.PRG;
let f=[];const ok=(c,m)=>{if(!c)f.push(m);};
// level table
for(let l=2;l<=100;l++)ok(P.CUM[l]>P.CUM[l-1],'cum monotonic '+l);
ok(P.level(0).level===1,'L1');ok(P.level(P.CUM[100]).level===100&&P.level(P.CUM[100]).max,'L100 max');ok(P.level(P.CUM[100]*5).level===100,'cap 100');ok(P.level(P.CUM[100]-1).level===99,'L99');
ok(P.level(P.CUM[10]).level===10&&P.level(P.CUM[10]-1).level===9,'boundary');
// calibration: ~800 xp/day
const d=l=>P.CUM[l]/800;console.log('level 10 in',d(10).toFixed(1),'days; level 50 in',(d(50)/30).toFixed(1),'months; level 100 in',(d(100)/365).toFixed(2),'years; XP to 100:',P.CUM[100]);
ok(d(10)>5&&d(10)<10,'L10 week');ok(d(50)/30>3.5&&d(50)/30<5.5,'L50 months');ok(d(100)/365>1.2&&d(100)/365<1.9,'L100 years');
// titles / rewards
ok(P.titleOf(1).ar==='مبتدئ'&&P.titleOf(9).ar==='مبتدئ'&&P.titleOf(10).ar==='فارس'&&P.titleOf(24).ar==='فارس'&&P.titleOf(25).ar==='قائد'&&P.titleOf(45).ar==='أمير'&&P.titleOf(65).ar==='سلطان'&&P.titleOf(85).ar==='أسطورة'&&P.titleOf(100).ar==='أسطورة','titles');
ok(P.REWARDS.length===20&&P.REWARDS[0].lv===5&&P.REWARDS[19].lv===100,'rewards');ok(P.rewardsBetween(4,10).length===2,'rewardsBetween');
// xp
let x=P.matchXp({mode:'friends',correct:5,tiles:6,place:1,players:4,won:true,first:true,firstWin:true,streak:3});ok(x.base===30+15+24+40+50+15&&x.total===x.base,'xp base '+x.base);
x=P.matchXp({mode:'ranked',correct:5,tiles:6,place:2,players:4,won:false,first:false,streak:3});ok(x.base===30+15+24+20&&x.total===Math.round(x.base*1.25),'ranked mult');
x=P.matchXp({mode:'ai',correct:0,tiles:0,place:4,players:4,won:false});ok(x.total===Math.round(30*.6),'ai mult');
x=P.matchXp({mode:'ai',correct:999,tiles:999,place:1,players:2,won:true,first:true,firstWin:true,streak:99});ok(x.parts.find(p=>p[0]==='correct')[1]===240&&x.parts.find(p=>p[0]==='streak')[1]===35,'clamps');
ok(P.capDaily(1400,300)===100&&P.capDaily(1500,50)===0&&P.capDaily(0,200)===200,'daily cap');
// elo
ok(P.kFor(0,1000)===40&&P.kFor(9,2000)===40&&P.kFor(10,1799)===24&&P.kFor(10,1800)===16,'K');
let e=P.eloDeltas([{r:1000,place:1,matches:20},{r:1000,place:2,matches:20}]);ok(e[0]===12&&e[1]===-12,'2p equal '+e);
e=P.eloDeltas([{r:1000,place:1},{r:1000,place:1}]);ok(e[0]===0&&e[1]===0,'draw '+e);
e=P.eloDeltas([{r:1200,place:2,matches:20},{r:1000,place:1,matches:20}]);ok(e[1]>12&&e[0]<-12,'upset '+e);
e=P.eloDeltas([{r:1000,place:1,matches:20},{r:1000,place:2,matches:20},{r:1000,place:3,matches:20}]);ok(e[0]>0&&e[2]<0&&e[1]===0,'3p '+e);
e=P.eloDeltas([{r:1000,place:1,matches:20},{r:1000,place:2,matches:20},{r:1000,place:3,matches:20},{r:1000,place:4,matches:20}]);ok(e[0]>e[1]&&e[1]>e[2]&&e[2]>e[3]&&e[0]===-e[3],'4p '+e);
ok(P.applyElo(5,-30)===0,'floor 0');
// tiers
const T=r=>P.tierOf(r);ok(T(0).tier===0&&T(0).div===3&&T(400).div===2&&T(999).div===1,'bronze divs');ok(T(1000).tier===1&&T(1000).div===3&&T(1299).div===1,'silver');ok(T(1300).tier===2&&T(1600).tier===3&&T(1900).tier===4&&T(2199).tier===4&&T(2200).tier===5&&T(2200).div===0&&T(3000).tier===5,'tiers');
ok(P.rankName(T(1650),'en')==='Platinum III'&&P.rankName(T(2500),'ar')==='أسطوري','names');
// seasons
const s1=P.seasonOf(Date.UTC(2026,0,5)),s2=P.seasonOf(Date.UTC(2026,0,5)+P.SLEN);ok(s1===1&&s2===2,'season');ok(P.softReset(1600)===1300&&P.softReset(800)===900,'soft reset');
ok(new Date(P.weekStart(Date.UTC(2026,11,2))).getUTCDay()===1,'week starts monday');
// matchmaking
const E=(uid,r,j)=>({uid,r,joined:j});let g=P.matchmake([E('a',1000,0),E('b',1050,0),E('c',1090,0),E('d',1100,0)],1000);ok(g.length===1&&g[0].length===4,'mm 4 close');
g=P.matchmake([E('a',1000,0),E('b',1500,0)],1000);ok(g.length===0,'mm far apart waits');
g=P.matchmake([E('a',1000,0),E('b',1250,0)],20000);ok(g.length===0,'window 100+100=200 <250');g=P.matchmake([E('a',1000,0),E('b',1250,0)],30000);ok(g.length===0,'window 250 not yet at 45s');g=P.matchmake([E('a',1000,0),E('b',1250,0)],45000);ok(g.length===1&&g[0].length===2,'force start after 45s');
g=P.matchmake([E('a',1000,0),E('b',1002,0)],5000);ok(g.length===0,'two players wait <45s');g=P.matchmake([E('a',1000,0),E('b',1002,0)],46000);ok(g.length===1,'two players start >=45s');
ok(P.mmWindow(0,0)===100&&P.mmWindow(0,10000)===150&&P.mmWindow(0,100000)===400,'window growth');
g=P.matchmake([E('a',1000,0),E('b',1000,0),E('c',1000,0),E('d',1000,0),E('e',1000,0),E('f',1000,0)],1000);ok(g.length===1&&g[0].length===4,'mm only full groups early');
// ranked agreement
const pl=[{uid:'a',rating:1000,matches:20},{uid:'b',rating:1000,matches:20},{uid:'c',rating:1000,matches:20}];
let rr=P.resolveRanked({players:pl,reports:{a:['a','b','c']},forfeits:[],timedOut:false});ok(rr.status==='pending','pending until all report');
rr=P.resolveRanked({players:pl,reports:{a:['a','b','c'],b:['a','b','c'],c:['a','c','b']},forfeits:[],timedOut:false});ok(rr.status==='done'&&rr.order.join()==='a,b,c'&&rr.results.a.delta>0&&rr.results.c.delta<0,'majority 2 of 3');
rr=P.resolveRanked({players:pl,reports:{a:['a','b','c'],b:['b','a','c'],c:['c','a','b']},forfeits:[],timedOut:false});ok(rr.status==='void','all disagree void');
rr=P.resolveRanked({players:pl,reports:{a:['a','b','c'],b:['a','b','c']},forfeits:[],timedOut:true});ok(rr.status==='done'&&rr.order.join()==='a,b,c','timeout treats missing as forfeit: '+JSON.stringify(rr));
rr=P.resolveRanked({players:pl,reports:{a:['a','c','b'],b:['b','a','c']},forfeits:['c'],timedOut:false});ok(rr.status==='void','2 voters disagree');
rr=P.resolveRanked({players:pl,reports:{a:['c','a','b'],b:['c','a','b']},forfeits:['c'],timedOut:false});ok(rr.status==='done'&&rr.order.join()==='a,b,c','forfeiter placed last regardless of report: '+JSON.stringify(rr));
rr=P.resolveRanked({players:pl,reports:{},forfeits:['a','b','c'],timedOut:true});ok(rr.status==='void','all forfeited void');
rr=P.resolveRanked({players:pl,reports:{a:['a','b','c']},forfeits:['b','c'],timedOut:false});ok(rr.status==='done'&&rr.order.join()==='a,c,b','first forfeiter worst: '+JSON.stringify(rr));
// ARKAN pricing + daily rewards
{const A=ctx.ARKP;ok([0,1,2,3,4].map(A.price).join()==='1,2,4,8,16','paid use price per match 1,2,4,8,16');
 ok(A.price(40)===Math.pow(2,30),'price exponent capped');let w=0;for(let d=1;d<=7;d++)w+=A.daily(d);ok(w===9,'weekly total 9');ok(A.daily(7)===3&&A.daily(1)===1,'day7=3');}
// level reward track
{ok(P.REWARDS.every(r=>r.items.every(i=>P.ITEMS[i])),'every track item has a catalog entry');
 ok(!P.REWARDS.some(r=>r.items.some(i=>/arkan/i.test(i))),'no ARKAN in level track');
 ok(P.REWARDS.filter(r=>r.title).map(r=>r.lv).join()==='10,25,45,65,85','titles at existing levels');
 ok(P.rewardState(P.REWARDS[0],4,[])==='locked'&&P.rewardState(P.REWARDS[0],5,[])==='available'&&P.rewardState(P.REWARDS[0],9,[5])==='claimed','reward states');
 ok(P.ownedOf([5,50,80]).join()==='av_tiger,av_phoenix,av_chest,badge_50','owned items');
 ok(Object.values(P.AV_ITEM).every(i=>P.ITEMS[i]&&P.REWARDS.some(r=>r.items.includes(i))),'avatar lock map');}
console.log(f.length?'FAILS '+JSON.stringify(f):'progress tests OK');process.exit(f.length?1:0);
