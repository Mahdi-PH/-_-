// ---- Progression rules: XP, levels, rewards, Elo rating, rank tiers (pure functions, no DOM; unit-tested in tests/progress_test.js) ----
const PRG=(()=>{
 const LV={a:150,p:.85,max:100};                       // XP to go from level n to n+1 = round(a*n^p)
 const XPC={complete:30,correct:3,tile:4,place:[40,20,10,0],firstWin:50,streakStep:5,streakCap:35,mult:{ai:.6,friends:1,ranked:1.25},dailyCap:1500,friendsPerHour:5};
 const step=n=>Math.round(LV.a*Math.pow(n,LV.p));
 const CUM=[0,0];for(let n=1;n<LV.max;n++)CUM[n+1]=CUM[n]+step(n);   // CUM[L] = total XP needed to reach level L
 const level=xp=>{xp=Math.max(0,xp|0);let l=1;while(l<LV.max&&xp>=CUM[l+1])l++;const max=l>=LV.max,into=xp-CUM[l],need=max?0:CUM[l+1]-CUM[l];return{level:l,into,need,pct:max?100:Math.round(into/need*1000)/10,max,xp};};
 const TITLES=[[1,'مبتدئ','Rookie'],[10,'فارس','Knight'],[25,'قائد','Commander'],[45,'أمير','Prince'],[65,'سلطان','Sultan'],[85,'أسطورة','Legend']];
 const titleOf=l=>{let r=TITLES[0];TITLES.forEach(x=>{if(l>=x[0])r=x;});return{ar:r[1],en:r[2]};};
 // level reward track (data-driven; mirrors the level_rewards table on the server). Titles stay automatic (TITLES).
 const ITEMS={frame_classic:['frame','إطار «الذهب الكلاسيكي»','Classic Gold frame'],frame_moon:['frame','إطار «الفضة القمرية»','Moon Silver frame'],frame_royal:['frame','إطار «الأزرق الملكي»','Royal Blue frame'],av_tiger:['avatar','صورة «النمر»','Avatar “Tiger”'],frame_bronze:['frame','إطار برونزي','Bronze frame'],chat_pack1:['chat','عبارات دردشة جديدة','Quick-chat phrases pack'],
  flag_royal:['flag','علم ملكي على أراضيك','Royal flag on your lands'],frame_silver:['frame','إطار «الياقوت الأزرق»','Sapphire frame'],av_knight:['avatar','صورة «الفارس المدرّع»','Avatar “Armored Knight”'],
  win_fireworks:['win','ألعاب نارية ذهبية عند الفوز','Golden victory fireworks'],frame_silver_anim:['frame','إطار «الزمرّد»','Emerald frame'],bg_palace:['bg','خلفية بطاقة «القصر»','Card background “Palace”'],
  av_dragon:['avatar','صورة «التنين الذهبي»','Avatar “Golden Dragon”'],badge_50:['badge','شارة المستوى 80','Level 80 badge'],chat_stickers:['chat','ملصقات دردشة','Chat sticker pack'],
  castle_banner:['castle','مظهر القلعة «الراية الملكية»','Castle skin “Royal Banner”'],frame_gold:['frame','إطار «الجمشت الملكي»','Royal Amethyst frame'],cap_sparks:['cap','شرارات عند الاستيلاء','Capture sparks effect'],
  bg_stars:['bg','خلفية بطاقة «سماء النجوم»','Card background “Starry Sky”'],av_phoenix:['avatar','صورة «العنقاء»','Avatar “Phoenix”'],frame_gold_anim:['frame','إطار «العرش القرمزي»','Crimson Throne frame'],
  castle_throne:['castle','مظهر القلعة «العرش الذهبي»','Castle skin “Golden Throne”'],entry_royal:['entry','دخول ملكي للمباراة','Royal match entry'],frame_legend:['frame','إطار «الأسطورة المجنّح»','Winged Legend frame'],badge_100:['badge','شارة المستوى 100','Level 100 badge'],
  av_gem:['avatar','صورة «الجوهرة الملكية»','Avatar “Royal Gem”'],av_scroll:['avatar','صورة «المخطوطة الملكية»','Avatar “Royal Scroll”'],
  av_chest:['avatar','صورة «كنز الأركان»','Avatar “Arkan Treasure”'],av_crown:['avatar','صورة «تاج المعرفة»','Avatar “Crown of Knowledge”']};
 const TRACK=[[5,['av_tiger']],[10,['frame_royal']],[15,['chat_pack1']],[20,['flag_royal']],[25,['frame_silver']],[30,['av_knight']],[35,['win_fireworks']],[40,['frame_silver_anim']],[45,['bg_palace']],[50,['av_phoenix']],
  [55,['chat_stickers']],[60,['castle_banner']],[65,['frame_gold']],[70,['cap_sparks']],[75,['bg_stars']],[80,['av_chest','badge_50']],[85,['frame_gold_anim']],[90,['av_gem']],[95,['av_scroll']],[100,['frame_legend','av_crown','badge_100']]];
 const REWARDS=TRACK.map(([lv,items])=>{const ti=TITLES.find(x=>x[0]===lv);const nm=k=>items.map(i=>ITEMS[i][k]);
  return{lv,items,title:ti?{ar:ti[1],en:ti[2]}:null,milestone:lv===50||lv===100,ar:(ti?['لقب «'+ti[1]+'»']:[]).concat(nm(1)).join(' + '),en:(ti?['Title “'+ti[2]+'”']:[]).concat(nm(2)).join(' + ')};});
 const AV_HIDDEN=[14];   // retired picture (Golden Dragon): kept by index for old profiles, never offered
 const AV_ITEM={12:'av_tiger',13:'av_knight',15:'av_phoenix',16:'av_chest',17:'av_gem',18:'av_scroll',19:'av_crown'};   // 16..19: picture avatars unlocked by those level rewards
 const ownedOf=claimed=>REWARDS.filter(r=>claimed.includes(r.lv)).flatMap(r=>r.items);
 const FREE=['frame_classic','frame_moon'];   // owned by every player (mirrors kc_free_items on the server)
 const ownedAll=claimed=>FREE.concat(ownedOf(claimed));
 const rewardState=(r,level,claimed)=>claimed.includes(r.lv)?'claimed':level>=r.lv?'available':'locked';
 const rewardsBetween=(a,b)=>REWARDS.filter(r=>r.lv>a&&r.lv<=b);
 // XP for one finished match. place is 1-based; first = player's first match of the UTC day (streak bonus), firstWin = first win of the UTC day
 function matchXp({mode,correct,tiles,place,players,won,first,firstWin,streak}){mode=XPC.mult[mode]?mode:'ai';correct=Math.max(0,Math.min(80,correct|0));tiles=Math.max(0,Math.min(60,tiles|0));place=Math.max(1,Math.min(4,place|0||4));
  const parts=[['complete',XPC.complete],['correct',correct*XPC.correct],['tiles',tiles*XPC.tile],['place',(players>1?XPC.place[place-1]:0)||0]];
  if(firstWin&&won)parts.push(['firstWin',XPC.firstWin]);
  if(first&&streak>0)parts.push(['streak',Math.min(XPC.streakCap,XPC.streakStep*streak)]);
  const base=parts.reduce((a,x)=>a+x[1],0),m=XPC.mult[mode];return{parts,base,mult:m,total:Math.round(base*m)};}
 const capDaily=(dailyXp,gain)=>Math.max(0,Math.min(gain,XPC.dailyCap-(dailyXp||0)));
 // ---- Elo (multiplayer: pairwise by placement, normalised by n-1) ----
 const kFor=(matches,r)=>matches<10?40:r<1800?24:16;
 const expect=(ra,rb)=>1/(1+Math.pow(10,(rb-ra)/400));
 function eloDeltas(ps){const n=ps.length;return ps.map((a,i)=>{let s=0;ps.forEach((b,j)=>{if(i===j)return;const act=a.place<b.place?1:a.place===b.place?.5:0;s+=act-expect(a.r,b.r);});const v=kFor(a.matches||0,a.r)*s/(n-1);return Math.sign(v)*Math.round(Math.abs(v));});}
 const applyElo=(r,d)=>Math.max(0,r+d);

 // ---- ranked matchmaking: window +-100, +50 every 10 s, max +-400; start with 4, or after 45 s with >=2 ----
 const RK={rounds:14,qdiff:0,timer:30,turnTime:20,min:2,max:4,forceMs:45000,reportGraceMs:60000};
 const mmWindow=(joined,now)=>Math.min(400,100+50*Math.floor(Math.max(0,now-joined)/10000));
 function matchmake(queue,now){const used=new Set(),groups=[];const q=queue.filter(e=>!e.room).slice().sort((a,b)=>a.joined-b.joined);
  q.forEach(a=>{if(used.has(a.uid))return;const wa=mmWindow(a.joined,now);const c=q.filter(b=>b.uid!==a.uid&&!used.has(b.uid)&&Math.abs(b.r-a.r)<=Math.min(wa,mmWindow(b.joined,now))).sort((x,y)=>Math.abs(x.r-a.r)-Math.abs(y.r-a.r)).slice(0,RK.max-1);
   if(c.length===RK.max-1||(c.length>=RK.min-1&&now-a.joined>=RK.forceMs)){const g=[a].concat(c);g.forEach(e=>used.add(e.uid));groups.push(g);}});
  return groups;}
 // ---- ranked result agreement: majority of reported final orders (forfeiters are placed last); returns pending / void / done ----
 function resolveRanked({players,reports,forfeits,timedOut}){forfeits=(forfeits||[]).filter(u=>players.some(p=>p.uid===u));
  const active=players.filter(p=>!forfeits.includes(p.uid)).map(p=>p.uid),rep=active.filter(u=>reports[u]);let ff=forfeits.slice();
  if(rep.length<active.length){if(!timedOut)return{status:'pending'};active.filter(u=>!reports[u]).forEach(u=>ff.push(u));}
  if(!rep.length)return{status:'void',reason:'noreports'};
  const norm=u=>reports[u].filter(x=>!ff.includes(x)).concat(ff.slice().reverse());   // first to forfeit = worst place
  const cnt={};rep.forEach(u=>{const k=JSON.stringify(norm(u));cnt[k]=(cnt[k]||0)+1;});
  const top=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0];if(cnt[top]*2<=rep.length)return{status:'void',reason:'disagree'};
  const order=JSON.parse(top);if(order.length!==players.length||players.some(p=>!order.includes(p.uid)))return{status:'void',reason:'invalid'};
  const ps=order.map((u,i)=>{const p=players.find(x=>x.uid===u);return{uid:u,r:p.rating,matches:p.matches,place:i+1};}),d=eloDeltas(ps),res={};
  ps.forEach((p,i)=>{res[p.uid]={old:p.r,delta:d[i],rating:applyElo(p.r,d[i]),place:p.place};});return{status:'done',order,results:res};}
 // ---- six rank tiers ----
 const TIERS=[{id:'bronze',min:0,ar:'متعلّم',en:'Learner',w:333},{id:'silver',min:1000,ar:'طالب العلم',en:'Seeker of Knowledge',w:100},{id:'gold',min:1300,ar:'مثقّف',en:'Intellectual',w:100},{id:'platinum',min:1600,ar:'الباحث',en:'Researcher',w:100},{id:'diamond',min:1900,ar:'العالِم',en:'Scientist',w:100},{id:'legend',min:2200,ar:'حارس المعرفة',en:'Guardian of Knowledge',w:0}];
 function tierOf(r){r=Math.max(0,r|0);let i=0;TIERS.forEach((t,k)=>{if(r>=t.min)i=k;});const t=TIERS[i];if(!t.w)return{tier:i,div:0,id:t.id};const d=Math.min(2,Math.floor((r-t.min)/t.w));return{tier:i,div:3-d,id:t.id};}   // div 3,2,1 (III,II,I)
 const rankName=(rt,lang)=>{const t=TIERS[rt.tier];return(lang==='en'?t.en:t.ar)+(rt.div?' '+['','I','II','III'][rt.div]:'');};
 const CAL=10;
 // ---- seasons (8 weeks from a fixed epoch, UTC) ----
 const S0=Date.UTC(2026,0,5),SLEN=8*7*864e5;
 const seasonOf=(ms)=>Math.max(1,Math.floor(((ms==null?Date.now():ms)-S0)/SLEN)+1);
 const seasonEnds=id=>S0+id*SLEN;
 const softReset=r=>Math.round(1000+(r-1000)*.5);
 const weekStart=ms=>{const d=new Date(ms==null?Date.now():ms);const day=(d.getUTCDay()+6)%7;return Date.UTC(d.getUTCFullYear(),d.getUTCMonth(),d.getUTCDate()-day);};
 const dayKey=ms=>new Date((ms==null?Date.now():ms)+3*36e5).toISOString().slice(0,10);   // the game day: Baghdad (UTC+3, no daylight saving), same as kc_today()
 return{LV,XPC,step,CUM,level,TITLES,titleOf,REWARDS,ITEMS,TRACK,AV_ITEM,AV_HIDDEN,ownedOf,FREE,ownedAll,rewardState,rewardsBetween,matchXp,capDaily,kFor,expect,eloDeltas,applyElo,TIERS,tierOf,rankName,CAL,RK,mmWindow,matchmake,resolveRanked,seasonOf,seasonEnds,softReset,weekStart,dayKey,SLEN};
})();
const XPL={level:xp=>PRG.level(xp).level};

// ARKAN pricing rules (mirrors kc_tool_price / kc_claim_daily on the server): first use free, then 1,2,4,8...; days 1-6 give 1, day 7 gives 3
// v2: price of the next PAID use of a tool inside one match (the free match use is separate): 1,2,4,8...
const ARKP={price:n=>Math.pow(2,Math.min(Math.max(n|0,0),30)),daily:day=>day===7?3:1,STREAK_SINCE:'2026-12-11'};   // STREAK_SINCE = kc_streak_since() on the server

// centre a node inside its nearest horizontally scrollable parent (cheap replacement for scrollIntoView, which
// relaid out and scrolled every ancestor and cost ~200 ms per call on phones)
function kcCenterX(el){if(!el)return;requestAnimationFrame(()=>{let c=el.parentElement;while(c&&c!==document.body&&!(c.scrollWidth>c.clientWidth+1))c=c.parentElement;if(!c||c===document.body)return;
 const a=el.getBoundingClientRect(),b=c.getBoundingClientRect();c.scrollLeft+=(a.left+a.width/2)-(b.left+b.width/2);});}
