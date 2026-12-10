// ---- Tribes backend: same API for the local demo store and Supabase ----
const rcode=n=>{const a='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let s='';for(let i=0;i<n;i++)s+=a[Math.floor(Math.random()*a.length)];return s;};
const BErr=c=>{const e=new Error(c);e.code=c;return e;};
const EMBLEMS=[['🛡️','#2a74e8','#0d3f9e'],['🦁','#c9302c','#7a1410'],['🐉','#2e9e5b','#115a2f'],['🦅','#c58a2a','#6b4208'],['👑','#8e44ad','#4a1d63'],['⚔️','#5b6b86','#2a3447']];
// ===== local demo backend (localStorage + BroadcastChannel) =====
// login id for Supabase Auth: <username>@players.invalid (reserved TLD, never used for mail)
const kcLoginEmail=u=>String(u||'').trim().toLowerCase()+'@players.invalid';
// typed recovery code → its 12 code letters (case, spaces, dashes and the KC prefix do not matter) — same rule as kc_recovery_norm
const kcRecNorm=c=>{const x=String(c||'').replace(/[^A-Za-z0-9]/g,'').toUpperCase();return x.length===14&&x.startsWith('KC')?x.slice(2):x;};
async function kcPwHash(salt,pw){const txt='kc|'+salt+'|'+pw;try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(txt));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');}catch(e){let h=5381;for(let i=0;i<txt.length;i++)h=(h*33^txt.charCodeAt(i))>>>0;return'h'+h;}}
const LocalBackend=(()=>{const K='kc-db',bc=typeof BroadcastChannel!=='undefined'?new BroadcastChannel('kc-bus'):null,subs={};let uid=null,myProfile=null;
 const db=()=>{try{return Object.assign({users:{},tribes:{},msgs:{},rooms:{}},JSON.parse(localStorage.getItem(K)||'{}'));}catch(e){return{users:{},tribes:{},msgs:{},rooms:{}};}};
 const put=d=>localStorage.setItem(K,JSON.stringify(d));
 const emit=(topic,payload)=>{(subs[topic]||[]).slice().forEach(f=>{try{f(payload);}catch(e){}});if(bc)try{bc.postMessage({topic,payload});}catch(e){}};
 if(bc)bc.onmessage=e=>{const{topic,payload}=e.data||{};(subs[topic]||[]).slice().forEach(f=>{try{f(payload);}catch(x){}});};
 const sub=(topic,f)=>{(subs[topic]=subs[topic]||[]).push(f);return()=>{subs[topic]=(subs[topic]||[]).filter(x=>x!==f);};};
 const tview=(d,t)=>{const m=Object.values(d.users).filter(u=>u.tribeId===t.id);return Object.assign({},t,{members:m.length,xp:m.reduce((a,u)=>a+(u.xp||0),0)});};
 const need=d=>{const u=d.users[uid];if(!u)throw BErr('noprofile');return u;};
 return{kind:'local',
  async usernameFree(u){u=String(u||'').toLowerCase();return /^[a-z][a-z0-9_]{2,15}$/.test(u)&&!Object.values(db().users).some(x=>(x.username||'').toLowerCase()===u&&x.uid!==uid);},
  async accountState(){const u=db().users[uid];return{secured:!!(u&&u.pw),login:u?u.username:null};},
  async secure(pw){if(!pw||pw.length<6||pw.length>72)return{ok:false,error:'weak'};const d=db(),u=d.users[uid];if(!u)return{ok:false,error:'noprofile'};if(u.pw)return{ok:false,error:'already',login:u.username};u.pw=await kcPwHash(u.uid,pw);put(d);return{ok:true,login:u.username};},
  // password recovery code (mirror of kc_recovery_new / kc_recovery_state / kc_recover on the server)
  async recoveryNew(){const d=db(),u=d.users[uid];if(!u||!u.pw)return{ok:false,error:'notsecured'};const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789',r=new Uint8Array(12);crypto.getRandomValues(r);
   const c=[...r].map(x=>a[x%31]).join('');d.recovery=d.recovery||{};d.recovery[uid]=await kcPwHash('rc|'+uid,c);put(d);return{ok:true,code:'KC-'+c.slice(0,4)+'-'+c.slice(4,8)+'-'+c.slice(8)};},
  async recoveryState(){const d=db();return{has:!!(d.recovery&&d.recovery[uid])};},
  // question reports (mirror of kc_report_question / kc_hidden_questions; on one device there is one reporter, so nothing gets hidden here)
  // missions, achievements, stats: local mirror of the stage-6 server functions (logic in M6L, 0903-missions.js)
  async matchBegin(mode,room){const d=db();need(d);return M6L.begin(d,uid,mode,room,put);},
  async missions(){const d=db(),u=need(d);const r=M6L.list(d,u);put(d);return r;},
  async missionClaim(p,slot){const d=db(),u=need(d);const r=M6L.claim(d,u,p,slot);put(d);return r;},
  async missionBonus(){const d=db(),u=need(d);const r=M6L.bonus(u);put(d);return r;},
  async achievements(){const d=db(),u=need(d);return M6L.ach(u);},
  async achievementClaim(code,tier){const d=db(),u=need(d);const r=M6L.achClaim(u,code,tier);put(d);return r;},
  async setBadges(codes){const d=db(),u=need(d);const r=M6L.badges(u,codes);put(d);return r;},
  async stats(){const d=db(),u=need(d);const s=u.st6||{};return{cats:s.cats||{},modes:s.modes||{}};},
  // admin penalties (the local store only holds what a test puts in d.pen): same answers as kc_my_penalties
  async myPenalties(){const d=db();need(d);const now=Date.now(),L=(d.pen||[]).filter(x=>x.uid===uid&&!x.lifted),act=x=>x.until==null||Date.parse(x.until)>now;
   const ban=L.filter(x=>x.kind==='ban'&&act(x)).sort((a,b)=>(b.until?Date.parse(b.until):Infinity)-(a.until?Date.parse(a.until):Infinity))[0],mute=L.filter(x=>x.kind==='mute'&&x.until&&act(x))[0];
   return{ban:ban?{id:ban.id,until:ban.until,reason:ban.reason}:null,mute:mute?{id:mute.id,until:mute.until,reason:mute.reason}:null,
    notices:L.filter(x=>!x.seen&&['warn','rename','mute'].includes(x.kind)&&(x.kind!=='mute'||act(x))).map(x=>({id:x.id,kind:x.kind,until:x.until,reason:x.reason,at:x.at}))};},
  async penaltySeen(id){const d=db();const x=(d.pen||[]).find(y=>y.id===id&&y.uid===uid);if(x)x.seen=true;put(d);return{ok:true};},
  // friends, direct room invites and rematch (server: kc_friends, kc_friend_*, kc_room_invite(s), kc_room_rematch)
  _bl(d,a,b){const x=d.users[a]||{},y=d.users[b]||{};return(x.blocks||[]).includes(b)||(y.blocks||[]).includes(a);},
  _soc(...u){u.forEach(x=>emit('social:'+x,1));},
  async friends(){const d=db(),u=need(d),now=Date.now(),F=d.friends||{},on=x=>now-(x.seen||0)<40000,row=(x,k,at)=>({uid:x.uid,name:x.name,username:x.username,av:x.av,kind:k,online:k==='friend'&&on(x),at});
   return[...(F[uid]||[]).map(f=>row(d.users[f]||{uid:f},'friend')),...(d.freq||[]).filter(q=>q.to===uid&&!(u.blocks||[]).includes(q.from)).map(q=>row(d.users[q.from]||{uid:q.from},'in',q.at)),...(d.freq||[]).filter(q=>q.from===uid).map(q=>row(d.users[q.to]||{uid:q.to},'out',q.at))];},
  async friendRequest(name){const d=db();need(d);const n=String(name||'').trim().toLowerCase(),tg=Object.values(d.users).find(x=>(x.username||'').toLowerCase()===n);if(!tg)throw BErr('notfound');if(tg.uid===uid)throw BErr('self');
   const F=d.friends=d.friends||{},Q=d.freq=d.freq||[];if((F[uid]||[]).includes(tg.uid))throw BErr('already');if(this._bl(d,uid,tg.uid))throw BErr('unavailable');
   if(Q.some(q=>q.from===tg.uid&&q.to===uid)){d.freq=Q.filter(q=>!((q.from===tg.uid&&q.to===uid)||(q.from===uid&&q.to===tg.uid)));F[uid]=[...new Set([...(F[uid]||[]),tg.uid])];F[tg.uid]=[...new Set([...(F[tg.uid]||[]),uid])];put(d);this._soc(uid,tg.uid);return{ok:true,status:'friends'};}
   if(Q.some(q=>q.from===uid&&q.to===tg.uid))throw BErr('pending');Q.push({from:uid,to:tg.uid,at:Date.now()});put(d);this._soc(uid,tg.uid);return{ok:true,status:'sent'};},
  async friendRespond(from,ok){const d=db();need(d);const Q=d.freq||[];if(!Q.some(q=>q.from===from&&q.to===uid))throw BErr('notfound');d.freq=Q.filter(q=>!(q.from===from&&q.to===uid));
   if(ok){const F=d.friends=d.friends||{};F[uid]=[...new Set([...(F[uid]||[]),from])];F[from]=[...new Set([...(F[from]||[]),uid])];}put(d);this._soc(uid,from);return{ok:true};},
  async friendRemove(o){const d=db();need(d);const F=d.friends=d.friends||{};F[uid]=(F[uid]||[]).filter(x=>x!==o);F[o]=(F[o]||[]).filter(x=>x!==uid);d.freq=(d.freq||[]).filter(q=>!((q.from===uid&&q.to===o)||(q.from===o&&q.to===uid)));put(d);this._soc(uid,o);return{ok:true};},
  async roomInvite(code,uids){const d=db();need(d);const r=d.rooms[code];if(!r||r.state!=='lobby'||(r.settings&&r.settings.ranked))throw BErr('notfound');if(!r.players.some(p=>p.uid===uid))throw BErr('forbidden');
   const F=(d.friends||{})[uid]||[];let n=0;d.rinv=d.rinv||[];(uids||[]).forEach(u=>{if(!F.includes(u)||this._bl(d,uid,u)||r.players.some(p=>p.uid===u))return;d.rinv=d.rinv.filter(i=>!(i.code===code&&i.uid===u));d.rinv.push({code,uid:u,inviter:uid,at:Date.now()});n++;this._soc(u);});put(d);return{ok:true,sent:n};},
  async roomInvites(){const d=db(),u=need(d),now=Date.now();return(d.rinv||[]).filter(i=>i.uid===uid&&now-i.at<3600e3&&d.rooms[i.code]&&d.rooms[i.code].state==='lobby'&&!(u.blocks||[]).includes(i.inviter)).sort((a,b)=>b.at-a.at)
   .map(i=>{const r=d.rooms[i.code],x=d.users[i.inviter]||{};return{code:i.code,inviter:i.inviter,name:x.name||'',av:x.av||0,at:i.at,settings:r.settings,players:r.players.length,rematch:!!(r.settings&&r.settings.rematchOf)};});},
  async roomDecline(code){const d=db();d.rinv=(d.rinv||[]).filter(i=>!(i.code===code&&i.uid===uid));put(d);},
  async roomRematch(old){const d=db(),u=need(d),o=d.rooms[old];if(!o||(o.settings&&o.settings.ranked))throw BErr('notfound');if(!o.players.some(p=>p.uid===uid))throw BErr('forbidden');
   if(o.rematch&&d.rooms[o.rematch]&&d.rooms[o.rematch].state==='lobby')return this.roomJoin(o.rematch);
   let code;do code=rcode(5);while(d.rooms[code]);const st=Object.assign({},o.settings,{rematchOf:o.code,invited:o.players.length});
   const r={code,tribeId:o.tribeId||null,host:uid,settings:st,state:'lobby',players:[{uid,name:u.name,av:u.av,ready:true}],created:Date.now()};d.rooms[code]=r;o.rematch=code;d.rinv=d.rinv||[];
   o.players.forEach(p=>{if(p.uid!==uid&&!this._bl(d,uid,p.uid)){d.rinv.push({code,uid:p.uid,inviter:uid,at:Date.now()});}});put(d);o.players.forEach(p=>{if(p.uid!==uid)this._soc(p.uid);});emit('room:'+old,o);return r;},
  socialSub(f){return sub('social:'+uid,f);},
  // blocking and reporting players (server: player_blocks, kc_report_player)
  async blocks(){const d=db(),u=need(d);return(u.blocks||[]).map(b=>{const x=d.users[b]||{};return{uid:b,name:x.name||'',username:x.username||''};});},
  async block(target){const d=db(),u=need(d);if(target===uid)throw BErr('invalid');u.blocks=[...new Set([...(u.blocks||[]),target])];put(d);},
  async unblock(target){const d=db(),u=need(d);u.blocks=(u.blocks||[]).filter(x=>x!==target);put(d);},
  async reportPlayer(r){const d=db(),u=need(d);if(!r.target||r.target===uid||!d.users[r.target])return{ok:false,error:'invalid'};d.preports=d.preports||[];const day=Date.now()-864e5;
   if(d.preports.some(x=>x.reporter===uid&&x.target===r.target&&x.at>day))return{ok:false,error:'already'};if(d.preports.filter(x=>x.reporter===uid&&x.at>day).length>=20)return{ok:false,error:'limit'};
   const ev=Object.values(d.msgs).flat().filter(x=>x.uid===r.target).slice(-20);d.preports.push({reporter:uid,target:r.target,reason:r.reason,note:r.note||'',context:r.context||'',evidence:ev,at:Date.now()});put(d);return{ok:true};},
  // tutorial: +50 XP once per account (not a match: matches, wins, daily and weekly XP stay as they are)
  async tutorialReward(){const d=db(),u=d.users[uid];if(!u)return{ok:false,error:'noprofile'};const before=u.xp||0;if(u.tutXp)return{ok:false,error:'already',xp:before};
   u.tutXp=1;u.xp=before+50;put(d);return{ok:true,gain:50,xp:u.xp,before};},
  async reportQuestion(r){if(!uid)throw BErr('noprofile');if(!['wrong','unclear','typo','other'].includes(r.reason)||!r.q)return{ok:false,error:'invalid'};const d=db();d.reports=d.reports||[];const day=Date.now()-864e5;
   if(d.reports.filter(x=>x.uid===uid&&x.at>day).length>=20)return{ok:false,error:'limit'};if(d.reports.some(x=>x.uid===uid&&x.q===r.q))return{ok:false,error:'already'};
   d.reports.push({q:r.q,cat:r.cat,diff:r.diff,answer:r.answer,reason:r.reason,note:r.note||'',uid,at:Date.now()});put(d);return{ok:true};},
  async questionFixes(){return (db().qfix||[]).slice();},
  async hiddenQuestions(){const d=db(),n={};(d.reports||[]).forEach(x=>{(n[x.q]=n[x.q]||new Set()).add(x.uid);});return Object.keys(n).filter(q=>n[q].size>=3);},
  async recover(un,code,pw){if(!pw||pw.length<6||pw.length>72)return{ok:false,error:'weak'};un=String(un||'').trim().toLowerCase();const c=kcRecNorm(code);
   if(!/^[a-z][a-z0-9_]{2,15}$/.test(un)||c.length!==12)return{ok:false,error:'invalid'};const d=db();d.recFails=d.recFails||{};const f=d.recFails[un],now=Date.now();
   if(f&&f.n>=5&&f.since>now-3600e3)return{ok:false,error:'rate'};const x=Object.values(d.users).find(y=>(y.username||'').toLowerCase()===un&&y.pw);
   const h=x&&d.recovery&&d.recovery[x.uid];if(!h||h!==await kcPwHash('rc|'+x.uid,c)){d.recFails[un]=f&&f.since>now-3600e3?{n:f.n+1,since:f.since}:{n:1,since:now};put(d);return{ok:false,error:'invalid'};}
   delete d.recFails[un];delete d.recovery[x.uid];x.pw=await kcPwHash(x.uid,pw);put(d);return{ok:true,login:un};},
  async changePassword(o,n){if(!n||n.length<6||n.length>72)return{ok:false,error:'weak'};const d=db(),u=d.users[uid];if(!u||!u.pw)return{ok:false,error:'notsecured'};if(u.pw!==await kcPwHash(u.uid,o||''))return{ok:false,error:'wrong'};u.pw=await kcPwHash(u.uid,n);put(d);return{ok:true};},
  async register(p,pw){const cur=db().users[uid||(()=>{try{return localStorage.getItem('kc-uid');}catch(e){return null;}})()];if(cur&&cur.pw){try{localStorage.removeItem('kc-uid');}catch(e){}uid=null;window.__kcUid=null;}
   if(!(await this.usernameFree(p.user)))throw BErr('exists');const me=await this.init(p);const r=await this.secure(pw);if(!r.ok&&r.error!=='already')throw BErr(r.error);return me;},
  async login(u,pw){u=String(u||'').toLowerCase();const x=Object.values(db().users).find(y=>(y.username||'').toLowerCase()===u);if(!x||!x.pw||x.pw!==await kcPwHash(x.uid,pw||''))throw BErr('badlogin');
   uid=x.uid;window.__kcUid=null;try{localStorage.setItem('kc-uid',uid);}catch(e){}return Object.assign({},x,{pw:undefined});},
  async logout(){uid=null;window.__kcUid=null;try{localStorage.removeItem('kc-uid');}catch(e){}},
  async init(p){uid=window.__kcUid||null;if(!uid)try{uid=localStorage.getItem('kc-uid');}catch(e){}if(!uid){uid='u'+rcode(10);try{localStorage.setItem('kc-uid',uid);}catch(e){}}return this.saveProfile(p);},
  async saveProfile(p){const d=db(),u=d.users[uid]||{uid,xp:0,tribeId:null};{const it=PRG.AV_ITEM[p.av];if(PRG.AV_HIDDEN.includes(p.av)||(it&&!PRG.ownedOf(Object.keys(u.claims||{}).map(Number)).includes(it)))p=Object.assign({},p,{av:0});}Object.assign(u,{name:p.name,username:p.user,av:p.av==null?0:p.av,seen:Date.now()});d.users[uid]=u;put(d);myProfile=u;return Object.assign({},u);},
  async me(){const d=db(),u=d.users[uid];if(u){u.seen=Date.now();put(d);}return u?Object.assign({},u):null;},
  async beat(){const d=db();if(d.users[uid]){d.users[uid].seen=Date.now();put(d);}},
  uid:()=>uid,
  async tribeCreate({name,desc,emblem,privacy}){const d=db(),u=need(d);name=(name||'').trim();if(name.length<3||name.length>20)throw BErr('invalid');if(u.tribeId)throw BErr('member');
   if(Object.values(d.tribes).some(t=>t.name.toLowerCase()===name.toLowerCase()))throw BErr('exists');
   let code;do code=rcode(6);while(Object.values(d.tribes).some(t=>t.code===code));
   const t={id:'t'+rcode(8),code,name,desc:(desc||'').slice(0,80),emblem:emblem|0,privacy:privacy==='code'?'code':'open',leader:uid,matches:0,wins:0,created:Date.now()};d.tribes[t.id]=t;u.tribeId=t.id;u.role='leader';put(d);emit('tribe:'+t.id,0);return tview(d,t);},
  async tribeGet(id){const d=db(),t=d.tribes[id];return t?tview(d,t):null;},
  async tribeByCode(c){const d=db(),t=Object.values(d.tribes).find(x=>x.code===(c||'').trim().toUpperCase());return t?tview(d,t):null;},
  async tribeSearch(q){const d=db();q=(q||'').trim().toLowerCase();return Object.values(d.tribes).filter(t=>!q||t.name.toLowerCase().includes(q)||t.code.toLowerCase()===q).slice(0,30).map(t=>tview(d,t));},
  async tribeJoin({id,code}){const d=db(),u=need(d);if(u.tribeId)throw BErr('member');const t=code?Object.values(d.tribes).find(x=>x.code===code.trim().toUpperCase()):d.tribes[id];if(!t)throw BErr('notfound');
   if(!code&&t.privacy==='code')throw BErr('forbidden');if(Object.values(d.users).filter(x=>x.tribeId===t.id).length>=50)throw BErr('full');
   u.tribeId=t.id;u.role='member';put(d);emit('tribe:'+t.id,0);this.msgSend(t.id,{type:'sys',text:'join',data:{name:u.name}});return tview(d,t);},
  async tribeLeave(){const d=db(),u=need(d),tid=u.tribeId;if(!tid)return;const t=d.tribes[tid];u.tribeId=null;u.role=null;
   const rest=Object.values(d.users).filter(x=>x.tribeId===tid);
   if(!rest.length){delete d.tribes[tid];}else if(t.leader===uid){t.leader=rest.sort((a,b)=>(b.xp||0)-(a.xp||0))[0].uid;rest.forEach(x=>x.role=x.uid===t.leader?'leader':'member');}
   put(d);emit('tribe:'+tid,0);},
  async tribeMembers(id){const d=db(),t=d.tribes[id];if(!t)return[];const now=Date.now();return Object.values(d.users).filter(u=>u.tribeId===id).map(u=>({uid:u.uid,name:u.name,username:u.username,av:u.av,xp:u.xp||0,role:u.uid===t.leader?'leader':'member',online:now-(u.seen||0)<20000})).sort((a,b)=>(a.role==='leader'?-1:b.role==='leader'?1:b.xp-a.xp));},
  async tribeKick(target){const d=db(),u=need(d),t=d.tribes[u.tribeId];if(!t||t.leader!==uid)throw BErr('forbidden');const x=d.users[target];if(x&&x.tribeId===t.id&&target!==uid){x.tribeId=null;x.role=null;put(d);emit('tribe:'+t.id,0);}},
  async tribeTransfer(target){const d=db(),u=need(d),t=d.tribes[u.tribeId];if(!t||t.leader!==uid)throw BErr('forbidden');if(d.users[target]&&d.users[target].tribeId===t.id){t.leader=target;put(d);emit('tribe:'+t.id,0);}},
  async tribeUpdate({name,privacy,desc,emblem}){const d=db(),u=need(d),t=d.tribes[u.tribeId];if(!t||t.leader!==uid)throw BErr('forbidden');if(desc!=null)t.desc=String(desc).trim().slice(0,80);if(emblem!=null)t.emblem=Math.max(0,Math.min(EMBLEMS.length-1,emblem|0));if(name!=null){name=name.trim();if(name.length<3||name.length>20)throw BErr('invalid');if(Object.values(d.tribes).some(x=>x.id!==t.id&&x.name.toLowerCase()===name.toLowerCase()))throw BErr('exists');t.name=name;}if(privacy)t.privacy=privacy==='code'?'code':'open';put(d);emit('tribe:'+t.id,0);return tview(d,t);},
  async msgList(tid){const d=db();return(d.msgs[tid]||[]).slice(-60);},
  async msgSend(tid,m){const d=db(),u=d.users[uid];if(!u||u.tribeId!==tid)throw BErr('forbidden');const now=Date.now();const pn=k=>(d.pen||[]).some(x=>x.uid===uid&&!x.lifted&&x.kind===k&&(x.until==null?k==='ban':Date.parse(x.until)>now));if(pn('ban'))throw BErr('banned');if(pn('mute'))throw BErr('muted');u.msgT=(u.msgT||[]).filter(x=>now-x<10000);if(u.msgT.length>=5)throw BErr('rate');u.msgT.push(now);
   if((m.type||'text')==='text'&&typeof kcClean==='function')m=Object.assign({},m,{text:kcClean(String(m.text||'').slice(0,300))});const list=d.msgs[tid]=d.msgs[tid]||[];const msg={id:Date.now()+'-'+rcode(4),uid,name:u.name,av:u.av,type:m.type||'text',text:String(m.text||'').slice(0,300),data:m.data||null,t:Date.now()};list.push(msg);if(list.length>200)list.splice(0,list.length-200);put(d);emit('msg:'+tid,msg);return msg;},
  msgSub:(tid,f)=>sub('msg:'+tid,f),tribeSub:(tid,f)=>sub('tribe:'+tid,f),
  async roomCreate(tid,settings){const d=db(),u=need(d);tid=tid||null;if(tid&&u.tribeId!==tid)throw BErr('forbidden');let code;do code=rcode(5);while(d.rooms[code]);const r={code,tribeId:tid,host:uid,settings,state:'lobby',players:[{uid,name:u.name,av:u.av,ready:true}],created:Date.now()};d.rooms[code]=r;put(d);emit('rooms:'+tid,0);return r;},
  async roomGet(code){return db().rooms[(code||'').trim().toUpperCase()]||null;},
  async roomList(tid){const d=db();return Object.values(d.rooms).filter(r=>r.tribeId===tid&&r.state==='lobby'&&Date.now()-r.created<3600e3);},
  async roomJoin(code){const d=db(),u=need(d),r=d.rooms[(code||'').trim().toUpperCase()];if(!r)throw BErr('notfound');if(r.players.some(p=>p.uid===uid))return r;
   const inv=(d.rinv||[]).some(i=>i.code===r.code&&i.uid===uid);if(!(r.tribeId&&r.tribeId===u.tribeId)&&!inv&&!(!r.tribeId&&!(r.settings&&r.settings.ranked)))throw BErr('forbidden');
   if(r.state!=='lobby')throw BErr('started');if(r.players.length>=r.settings.players)throw BErr('full');r.players.push({uid,name:u.name,av:u.av,ready:!!(r.settings&&r.settings.rematchOf)});d.rinv=(d.rinv||[]).filter(i=>!(i.code===r.code&&i.uid===uid));put(d);emit('room:'+r.code,r);return r;},
  async roomLeave(code){const d=db(),r=d.rooms[code];if(!r)return;r.players=r.players.filter(p=>p.uid!==uid);if(!r.players.length)delete d.rooms[code];else if(r.host===uid)r.host=r.players[0].uid;put(d);emit('room:'+code,d.rooms[code]||null);emit('rooms:'+r.tribeId,0);},
  async roomReady(code,v){const d=db(),r=d.rooms[code];if(!r)return;const p=r.players.find(x=>x.uid===uid);if(p)p.ready=!!v;put(d);emit('room:'+code,r);},
  async roomKick(code,target){const d=db(),r=d.rooms[code];if(!r||r.host!==uid||target===uid)return;r.players=r.players.filter(p=>p.uid!==target);put(d);emit('room:'+code,r);},
  async roomStart(code){const d=db(),r=d.rooms[code];if(!r||r.host!==uid)throw BErr('forbidden');if(r.players.length<2)throw BErr('few');if(r.players.some(p=>!p.ready))throw BErr('notready');r.state='playing';r.startedAt=Date.now();put(d);emit('room:'+code,r);emit('rooms:'+r.tribeId,0);return r;},
  async roomEnd(code){const d=db(),r=d.rooms[code];if(!r)return;r.state='done';put(d);emit('room:'+code,r);},
  roomSub:(code,f)=>sub('room:'+code,f),roomsSub:(tid,f)=>sub('rooms:'+tid,f),
  gameSend(code,m){emit('game:'+code,m);},gameSub:(code,f)=>sub('game:'+code,f),
  async awardMatch(a){const d=db(),u=need(d),today=PRG.dayKey(),yest=PRG.dayKey(Date.now()-864e5),before=u.xp||0;
   if(a.abandoned)return{gain:0,total:0,capped:false,xp:before,before,streak:u.streak||0,first:false,fw:false,abandoned:true};
   if(u.dailyDate!==today){u.dailyDate=today;u.dailyXp=0;}
   const first=u.lastPlay!==today,st=first?(u.lastPlay===yest?(u.streak||0)+1:1):(u.streak||1),fw=!!a.won&&u.winDay!==today;
   const x=PRG.matchXp(Object.assign({},a,{first,firstWin:fw,streak:st}));let total=x.total;
   const hr=Date.now()-3600e3;u.fLog=(u.fLog||[]).filter(t=>t>hr);if(a.mode==='friends'&&u.fLog.length>=PRG.XPC.friendsPerHour)total=0;
   const gain=PRG.capDaily(u.dailyXp,total);if(a.mode==='friends'&&gain>0)u.fLog.push(Date.now());
   u.xp=before+gain;u.dailyXp=(u.dailyXp||0)+gain;u.streak=st;u.lastPlay=today;if(fw)u.winDay=today;u.matches=(u.matches||0)+1;if(a.won)u.wins=(u.wins||0)+1;
   const wk=PRG.dayKey(PRG.weekStart());if(u.weekStart!==wk){u.weekStart=wk;u.weekXp=0;}u.weekXp=(u.weekXp||0)+gain;
   if(typeof M6L!=='undefined')M6L.report(d,u,a,st);
   put(d);if(u.tribeId)emit('tribe:'+u.tribeId,0);return{gain,total,capped:gain<total,xp:u.xp,before,streak:st,first,fw};},
  // ---- ranked (local demo: same rules as the server functions, shared PRG logic) ----
  _sync(u){const cur=PRG.seasonOf();if(u.season==null)u.season=cur;if(u.season<cur){(u.seasons=u.seasons||[]).push({season:u.season,final:u.rating==null?1000:u.rating,tier:PRG.tierOf(u.rating==null?1000:u.rating).tier,matches:u.rankedMatches||0});u.rating=Math.round(1000+((u.rating==null?1000:u.rating)-1000)*Math.pow(.5,cur-u.season));u.season=cur;}},
  async rankedJoin(){const d=db(),u=need(d);this._sync(u);d.rq=(d.rq||[]).filter(e=>e.uid!==uid);d.rq.push({uid,r:u.rating==null?1000:u.rating,joined:Date.now(),seen:Date.now(),room:null});put(d);return{status:'waiting'};},
  async rankedLeave(){const d=db();d.rq=(d.rq||[]).filter(e=>e.uid!==uid||e.room);put(d);},
  async rankedPoll(){const d=db(),now=Date.now();let q=d.rq||[];const m0=q.find(e=>e.uid===uid);if(m0&&!m0.room)m0.seen=now;q=q.filter(e=>e.room?now-e.seen<3e5:now-e.seen<2e4);d.rq=q;let me=q.find(e=>e.uid===uid);if(!me){put(d);return{status:'idle'};}
   if(!me.room){PRG.matchmake(q,now).forEach(g=>{let code;do code='R'+rcode(5);while(d.rooms[code]);d.rooms[code]={code,tribeId:null,host:g[0].uid,settings:{ranked:true,players:g.length,rounds:PRG.RK.rounds,qdiff:PRG.RK.qdiff,timer:PRG.RK.timer,turnTime:PRG.RK.turnTime},state:'playing',players:g.map(e=>{const x=d.users[e.uid];return{uid:e.uid,name:x.name,av:x.av,ready:true};}),created:now};g.forEach(e=>{q.find(z=>z.uid===e.uid).room=code;});});me=q.find(e=>e.uid===uid);}
   if(me.room){d.rq=d.rq.filter(e=>e.uid!==uid);put(d);return{status:'matched',room:d.rooms[me.room]};}
   put(d);return{status:'waiting',elapsed:(now-me.joined)/1e3,window:PRG.mmWindow(me.joined,now),waiting:q.filter(e=>!e.room).length};},
  _rres(d,code){d.rres=d.rres||{};return d.rres[code]=d.rres[code]||{reports:{},forfeits:[],first:null,done:null};},
  _resolve(d,code){const r=d.rooms[code],x=this._rres(d,code);if(!r||!r.settings.ranked||x.done)return;
   const players=r.players.map(p=>{const u=d.users[p.uid];this._sync(u);return{uid:p.uid,rating:u.rating==null?1000:u.rating,matches:u.rankedMatches||0};});
   const res=PRG.resolveRanked({players,reports:x.reports,forfeits:x.forfeits,timedOut:x.first!=null&&Date.now()-x.first>PRG.RK.reportGraceMs});if(res.status==='pending')return;
   x.done=res;r.state='done';if(res.status==='done')Object.keys(res.results).forEach(id=>{const u=d.users[id],v=res.results[id];u.rating=v.rating;u.rankedMatches=(u.rankedMatches||0)+1;if(v.place===1)u.rankedWins=(u.rankedWins||0)+1;u.season=PRG.seasonOf();(u.hist=u.hist||[]).push({code,old:v.old,rating:v.rating,delta:v.delta,place:v.place,t:Date.now()});});},
  _rstat(d,code){const x=this._rres(d,code),u=d.users[uid];if(x.done&&x.done.status==='done'&&x.done.results[uid])return Object.assign({status:'done',matches:u.rankedMatches||0,season:u.season},x.done.results[uid]);if(x.done)return{status:'void'};return{status:'pending'};},
  async rankedSubmit(code,order){const d=db(),r=d.rooms[code];if(!r||!r.players.some(p=>p.uid===uid))return{status:'void'};const x=this._rres(d,code);if(!x.forfeits.includes(uid)&&!x.reports[uid]){x.reports[uid]=order;x.first=x.first||Date.now();}this._resolve(d,code);put(d);return this._rstat(d,code);},
  async rankedResult(code){const d=db();this._resolve(d,code);put(d);return this._rstat(d,code);},
  async rankedForfeit(code){const d=db(),r=d.rooms[code];if(!r||!r.players.some(p=>p.uid===uid))return{status:'void'};const x=this._rres(d,code);if(!x.forfeits.includes(uid)&&!x.reports[uid])x.forfeits.push(uid);this._resolve(d,code);put(d);return this._rstat(d,code);},
  // ---- leaderboards (local demo: real local users + clearly-marked demo players so the UI can be tested) ----
  // ---- level reward track (local mirror of kc_rewards_state / kc_claim_level_reward / kc_equip / kc_cosmetics) ----
  _rw(u){u.claims=u.claims||{};u.equipped=u.equipped||{};return u;},
  _owned(u){return PRG.ownedAll(Object.keys(u.claims).map(Number));},
  async rewardsState(){const d=db(),u=this._rw(need(d));put(d);return{level:PRG.level(u.xp||0).level,xp:u.xp||0,claimed:Object.keys(u.claims).map(Number).sort((a,b)=>a-b),owned:this._owned(u),equipped:u.equipped};},
  async claimLevelReward(lv,ref){const d=db(),u=this._rw(need(d)),r=PRG.REWARDS.find(x=>x.lv===lv);if(!r||!ref)return{error:'invalid'};
   const c=u.claims[lv];if(c)return c.ref===ref?{ok:true,replay:true,lv,items:r.items}:{error:'claimed',lv};
   const L=PRG.level(u.xp||0).level;if(L<lv)return{error:'locked',lv,level:L};u.claims[lv]={ref,t:Date.now()};put(d);return{ok:true,lv,items:r.items,owned:this._owned(u)};},
  async equip(slot,item){const d=db(),u=this._rw(need(d));if(!['frame','bg','flag','castle','win','cap','entry','badge'].includes(slot))return{error:'invalid'};
   if(item&&(item.split('_')[0]!==slot||!this._owned(u).includes(item)))return{error:'not_owned'};if(item)u.equipped[slot]=item;else delete u.equipped[slot];put(d);return{ok:true,equipped:u.equipped};},
  async cosmetics(uids){const d=db(),o={};(uids||[]).forEach(x=>{const u=d.users[x];if(u)o[x]=u.equipped||{};});return o;},
  // ---- ARKAN (local demo mirror of kc_wallet / kc_use_tool / kc_claim_daily; UTC calendar day like the server) ----
  _ak(u){u.arkan=u.arkan|0;u.tools=u.tools||{};u.daily=u.daily||{day:0,last:null};u.atx=u.atx||{};return u;},
  // daily streak, same rule as kc_streak_broken: a missed game day (after the rule went live) starts again from day 1
  _akBrk(dl){const y=PRG.dayKey(Date.now()-864e5);return!!dl.last&&dl.last<y&&y>=ARKP.STREAK_SINCE;},
  _akW(u){const today=PRG.dayKey(),dl=u.daily,brk=this._akBrk(dl),br=brk&&dl.day>=1&&dl.day<=6,eff=brk?0:dl.day,nd=(eff%7)+1,tools={};['fifty','time','skip'].forEach(k=>{const n=u.tools[k]|0;tools[k]={uses:n,price:ARKP.price(n)};});
   return{balance:u.arkan,tools,daily:{day:eff,last:dl.last,today,can:!dl.last||dl.last<today,next:nd,reward:ARKP.daily(nd),broken:br,lost:br?dl.day:0,reset_at:new Date(Date.parse(today+'T00:00:00+03:00')+864e5).toISOString()},now:new Date().toISOString()};},
  async wallet(){const d=db(),u=this._ak(need(d));put(d);return this._akW(u);},
  async useTool(tool,ref,match,expect){const d=db(),u=this._ak(need(d));if(!['fifty','time','skip'].includes(tool)||!ref||!match)return{error:'invalid'};u.tm=u.tm||{};const mk=match+':'+tool;
   const x=u.atx[ref];if(x){const n=u.tm[x.mk]|0;return{ok:true,replay:true,tool:x.tool,cost:-x.delta,balance:u.arkan,uses:n,next:ARKP.price(n)};}
   const n=u.tm[mk]|0,price=ARKP.price(n);if(expect!=null&&expect!==price)return{error:'price',price,uses:n,balance:u.arkan};if(u.arkan<price)return{error:'insufficient',price,uses:n,balance:u.arkan};
   u.arkan-=price;u.tm[mk]=n+1;u.tools[tool]=(u.tools[tool]|0)+1;u.atx[ref]={delta:-price,tool,mk,t:Date.now()};put(d);return{ok:true,tool,cost:price,balance:u.arkan,uses:n+1,next:ARKP.price(n+1)};},
  async claimDaily(ref){const d=db(),u=this._ak(need(d));if(!ref)return{error:'invalid'};const x=u.atx[ref];if(x)return{ok:true,replay:true,reward:x.delta,balance:u.arkan,day:u.daily.day};
   const today=PRG.dayKey();if(u.daily.last&&u.daily.last>=today)return{error:'claimed',day:u.daily.day};
   const brk=this._akBrk(u.daily),nd=brk?1:(u.daily.day%7)+1,rw=ARKP.daily(nd),reset=brk&&u.daily.day>=1&&u.daily.day<=6;u.arkan+=rw;u.daily={day:nd,last:today};u.atx[ref]={delta:rw,t:Date.now()};put(d);return{ok:true,day:nd,reward:rw,balance:u.arkan,next:(nd%7)+1,reset};},
  async seasons(){const d=db(),u=need(d);this._sync(u);put(d);return(u.seasons||[]).slice().reverse();},
  async setCountry(code){const d=db(),u=need(d);code=String(code||'').toUpperCase();if(!/^[A-Z]{2}$/.test(code))throw BErr('invalid');if(u.country===code)return{ok:true,country:code};if(u.country&&u.countryChanged&&Date.now()-u.countryChanged<30*864e5)throw Object.assign(BErr('locked'),{until:u.countryChanged+30*864e5});const had=!!u.country;u.country=code;u.countryChanged=had?Date.now():null;put(d);return{ok:true,country:code};},
  async leaderboard(kind,country){const d=db(),me=d.users[uid]||{},wk=PRG.dayKey(PRG.weekStart());let mc=(country||me.country||'').toUpperCase();
   const DEMO=[['فارس',3,'IQ',2310,41,900],['ليلى',5,'SA',2050,60,1500],['حسن',1,'IQ',1880,33,400],['نور',7,'EG',1760,27,2100],['مريم',2,'IQ',1640,18,150],['يوسف',0,'AE',1520,22,700],['زينب',4,'IQ',1330,15,60],['عمر',6,'JO',1210,12,300],['سارة',8,'KW',1090,11,50],['كريم',9,'IQ',980,10,20]].map((x,i)=>({uid:'demo'+i,name:x[0],av:x[1],country:x[2],rating:x[3],ranked_matches:x[4],xp:x[5]*40,weekXp:x[5],demo:true}));
   const real=Object.values(d.users).map(u=>({uid:u.uid,name:u.name,av:u.av,country:u.country||null,rating:u.rating==null?1000:u.rating,ranked_matches:u.rankedMatches||0,xp:u.xp||0,weekXp:u.weekStart===wk?(u.weekXp||0):0,tribeId:u.tribeId}));
   const all=real.concat(DEMO),row=(u,i,extra)=>Object.assign({rank:i+1,uid:u.uid,name:u.name,av:u.av,rating:u.rating,level:PRG.level(u.xp).level,matches:u.ranked_matches,country:u.country,xp:u.xp,demo:!!u.demo},extra);
   let list,rows,myIdx;
   if(kind==='global'||kind==='country'){list=all.filter(u=>u.ranked_matches>=PRG.CAL&&(kind==='global'||u.country===mc)).sort((a,b)=>b.rating-a.rating||b.xp-a.xp);rows=list.map((u,i)=>row(u,i));}
   else if(kind==='weekly'){list=all.filter(u=>u.weekXp>0).sort((a,b)=>b.weekXp-a.weekXp||b.xp-a.xp);rows=list.map((u,i)=>row(u,i,{wxp:u.weekXp}));}
   else if(kind==='friends'){list=real.filter(u=>me.tribeId&&u.tribeId===me.tribeId).sort((a,b)=>b.xp-a.xp);rows=list.map((u,i)=>row(u,i));}
   else if(kind==='tribes'){const g={};real.forEach(u=>{if(u.tribeId&&d.tribes[u.tribeId]){const t=g[u.tribeId]=g[u.tribeId]||{id:u.tribeId,name:d.tribes[u.tribeId].name,emblem:d.tribes[u.tribeId].emblem,members:0,xp:0,mine:u.tribeId===me.tribeId};t.members++;t.xp+=u.xp;}});
    const demo=[['النسور',0,24,98000],['الصقور',3,17,61000],['الأسود',5,9,22000]].map((x,i)=>({id:'dt'+i,name:x[0],emblem:x[1],members:x[2],xp:x[3],demo:true}));
    rows=Object.values(g).concat(demo).sort((a,b)=>b.xp-a.xp).map((t,i)=>Object.assign({rank:i+1},t));myIdx=rows.findIndex(r=>r.mine);return{rows:rows.slice(0,100),me:myIdx<0?null:{rank:myIdx+1},country:mc};}
   else return{rows:[],me:null};
   myIdx=list.findIndex(u=>u.uid===uid);return{rows:rows.slice(0,100),me:myIdx<0?null:{rank:myIdx+1},country:mc};},
  async addXp(n){const d=db(),u=need(d);u.xp=(u.xp||0)+n;put(d);if(u.tribeId)emit('tribe:'+u.tribeId,0);return u.xp;},
  async matchReport(tid,{win}){const d=db(),t=d.tribes[tid];if(!t)return;t.matches=(t.matches||0)+1;if(win)t.wins=(t.wins||0)+1;put(d);emit('tribe:'+tid,0);}
 };})();
// ===== Supabase backend (needs supabase/schema.sql applied; enabled by KC_SUPA_URL / KC_SUPA_KEY) =====
const SupaBackend=(()=>{let sb=null,uid=null;const subs=[];
 const Q=async p=>{const r=await p;if(r.error){const m=r.error.message||'';const e=BErr(/duplicate|unique/i.test(m)?'exists':/policy|permission/i.test(m)?'forbidden':m==='rate'?'rate':m==='badname'?'badname':m==='invalid'?'invalid':m==='banned'?'banned':m==='muted'?'muted':'error');e.detail=[r.error.code,m,r.error.hint].filter(Boolean).join(' | ');
   if(e.code==='banned')try{dispatchEvent(new Event('kc-banned'));}catch(_){}throw e;}return r.data;};
 const chan=(name,cfg)=>{const c=sb.channel(name,cfg);subs.push(c);return c;};
 const un=c=>()=>{try{sb.removeChannel(c);}catch(e){}};
 const tv=async t=>{if(!t)return null;const m=await Q(sb.from('profiles').select('uid,xp').eq('tribe_id',t.id));return Object.assign({},t,{members:m.length,xp:m.reduce((a,u)=>a+(u.xp||0),0),emblem:t.emblem,privacy:t.privacy});};
 const rr=r=>r&&{code:r.code,tribeId:r.tribe_id,host:r.host,settings:r.settings,state:r.state,players:r.players||[],rematch:r.rematch||null,created:Date.parse(r.created_at||0)||Date.now()};
 return{kind:'supabase',
  async client(){if(!sb){const lib=await kcSupaLib();sb=lib.createClient(KC_SUPA_URL,KC_SUPA_KEY,{auth:{persistSession:true}});}return sb;},
  async anon(){const r=await sb.auth.signInAnonymously();if(r.error){const e=BErr('auth');e.detail='auth: '+(r.error.message||r.error.status||'');throw e;}return r.data.session;},
  async init(p){await this.client();let s=(await sb.auth.getSession()).data.session;if(!s)s=await this.anon();uid=s.user.id;return this.saveProfile(p);},
  // ---- accounts: username + password (the password lives on the Supabase auth user, bcrypt, set by kc_account_secure) ----
  async usernameFree(u){await this.client();return !!(await Q(sb.rpc('kc_username_free',{p_username:u})));},
  async accountState(){return Q(sb.rpc('kc_account_state'));},
  async secure(pw){return Q(sb.rpc('kc_account_secure',{p_password:pw}));},
  async changePassword(o,n){return Q(sb.rpc('kc_account_password',{p_old:o,p_new:n}));},
  async recoveryNew(){return Q(sb.rpc('kc_recovery_new'));},
  async recoveryState(){return Q(sb.rpc('kc_recovery_state'));},
  async tutorialReward(){return Q(sb.rpc('kc_tutorial_reward'));},
  async blocks(){const l=await Q(sb.from('player_blocks').select('blocked').eq('uid',uid));const ids=l.map(x=>x.blocked);if(!ids.length)return[];
   const p=await Q(sb.from('profiles').select('uid,name,username').in('uid',ids));return ids.map(b=>{const x=p.find(y=>y.uid===b)||{};return{uid:b,name:x.name||'',username:x.username||''};});},
  async block(target){const r=await sb.from('player_blocks').insert({uid,blocked:target});if(r.error&&!/duplicate|unique/i.test(r.error.message||''))throw BErr('error');},
  async unblock(target){await Q(sb.from('player_blocks').delete().eq('uid',uid).eq('blocked',target));},
  // missions, achievements, stats (stage 6)
  async matchBegin(mode,room){return Q(sb.rpc('kc_match_begin',{p_mode:mode,p_room:room||null}));},
  async missions(){const r=await Q(sb.rpc('kc_missions'));if(r&&r.error)throw BErr(r.error);return r;},
  async missionClaim(p,slot){return Q(sb.rpc('kc_mission_claim',{p_period:p,p_slot:slot}));},
  async missionBonus(){return Q(sb.rpc('kc_mission_bonus'));},
  async achievements(){const r=await Q(sb.rpc('kc_achievements'));if(r&&r.error)throw BErr(r.error);return r;},
  async achievementClaim(code,tier){return Q(sb.rpc('kc_achievement_claim',{p_code:code,p_tier:tier}));},
  async setBadges(codes){return Q(sb.rpc('kc_set_badges',{p_codes:codes}));},
  async stats(){return Q(sb.rpc('kc_stats'));},
  // admin penalties: the player's own active ban / mute and notices not seen yet
  async myPenalties(){return Q(sb.rpc('kc_my_penalties'));},
  async penaltySeen(id){return Q(sb.rpc('kc_penalty_seen',{p_id:id}));},
  async friends(){const l=await Q(sb.rpc('kc_friends'));return(l||[]).map(x=>Object.assign({},x,{at:x.at?Date.parse(x.at):0}));},
  async friendRequest(name){const r=await Q(sb.rpc('kc_friend_request',{p_username:String(name||'').trim()}));if(!r||r.error)throw BErr((r&&r.error)||'error');return r;},
  async friendRespond(from,ok){const r=await Q(sb.rpc('kc_friend_respond',{p_from:from,p_accept:!!ok}));if(!r||r.error)throw BErr((r&&r.error)||'error');return r;},
  async friendRemove(o){return Q(sb.rpc('kc_friend_remove',{p_uid:o}));},
  async roomInvite(code,uids){const r=await Q(sb.rpc('kc_room_invite',{p_code:code,p_uids:uids}));if(!r||r.error)throw BErr((r&&r.error)||'error');return r;},
  async roomInvites(){const l=await Q(sb.rpc('kc_room_invites'));return(l||[]).map(x=>Object.assign({},x,{at:Date.parse(x.at)}));},
  async roomDecline(code){await Q(sb.rpc('kc_room_decline',{p_code:code}));},
  async roomRematch(old){const r=await Q(sb.rpc('kc_room_rematch',{p_old:old}));if(!r||r.error)throw BErr((r&&r.error)||'error');return rr(r.room);},
  socialSub(f){const c=chan('soc'+uid+rcode(3)).on('postgres_changes',{event:'*',schema:'public',table:'friend_requests',filter:'to_uid=eq.'+uid},()=>f())
   .on('postgres_changes',{event:'*',schema:'public',table:'friends',filter:'uid=eq.'+uid},()=>f()).on('postgres_changes',{event:'*',schema:'public',table:'room_invites',filter:'uid=eq.'+uid},()=>f()).subscribe();return un(c);},
  async reportPlayer(r){return Q(sb.rpc('kc_report_player',{p_target:r.target,p_reason:r.reason,p_note:r.note||null,p_context:r.context||null}));},
  async reportQuestion(r){return Q(sb.rpc('kc_report_question',{p_q:r.q,p_cat:r.cat,p_diff:r.diff,p_answer:r.answer,p_reason:r.reason,p_note:r.note||null,p_opts:Array.isArray(r.opts)?r.opts.slice(0,4):null}));},
  async questionFixes(){await this.client();return (await Q(sb.rpc('kc_question_fixes')))||[];},
  async hiddenQuestions(){await this.client();return (await Q(sb.rpc('kc_hidden_questions')))||[];},
  // works signed out (role anon): the client is created on demand
  async recover(u,code,pw){await this.client();return Q(sb.rpc('kc_recover',{p_username:u,p_code:code,p_new:pw}));},
  async register(p,pw){await this.client();let s=(await sb.auth.getSession()).data.session;
   // never write a new profile over a different, password-protected account that is still signed in on this device
   if(s){uid=s.user.id;let st=null;try{st=await this.accountState();}catch(e){}if(st&&st.secured){try{await sb.auth.signOut({scope:'local'});}catch(e){}s=null;}}
   if(!s)s=await this.anon();uid=s.user.id;const me=await this.saveProfile(p);const r=await this.secure(pw);
   if(!r||(!r.ok&&r.error!=='already')){const e=BErr((r&&r.error)||'error');throw e;}return me;},
  async login(u,pw){await this.client();try{await sb.auth.signOut({scope:'local'});}catch(e){}uid=null;
   const r=await sb.auth.signInWithPassword({email:kcLoginEmail(u),password:pw});
   if(r.error){const st=r.error.status,m=r.error.message||'',e=BErr(st===429||/rate/i.test(m)?'rate':(st===400||/invalid/i.test(m))?'badlogin':'error');e.detail=[st,m].filter(Boolean).join(' | ');throw e;}
   uid=r.data.user.id;return this.me();},
  async logout(){if(sb)try{await sb.auth.signOut({scope:'local'});}catch(e){}uid=null;},
  async saveProfile(p){const r=await Q(sb.rpc('kc_save_profile',{p_name:p.name,p_username:p.user,p_av:p.av==null?0:p.av}));return{uid,name:r.name,username:r.username,av:r.av,xp:r.xp||0,tribeId:r.tribe_id};},
  async me(){const r=await Q(sb.from('profiles').select('*').eq('uid',uid).maybeSingle());return r&&{uid,name:r.name,username:r.username,av:r.av,xp:r.xp||0,tribeId:r.tribe_id,role:r.role,streak:r.streak||0,matches:r.matches||0,wins:r.wins||0,country:r.country||null,rating:r.rating==null?1000:r.rating,rankedMatches:r.ranked_matches||0,rankedWins:r.ranked_wins||0,season:r.season_id};},
  async beat(){await sb.from('profiles').update({seen:new Date().toISOString()}).eq('uid',uid);},uid:()=>uid,
  async tribeCreate({name,desc,emblem,privacy}){name=(name||'').trim();if(name.length<3||name.length>20)throw BErr('invalid');
   const r=await Q(sb.rpc('kc_tribe_create',{p_name:name,p_descr:(desc||'').slice(0,80),p_emblem:emblem|0,p_privacy:privacy==='code'?'code':'open'}));if(!r||r.error)throw BErr((r&&r.error)||'error');return tv(Object.assign(r.tribe,{desc:r.tribe.descr}));},
  async tribeGet(id){const t=await Q(sb.from('tribes').select('*').eq('id',id).maybeSingle());return t&&tv(Object.assign(t,{desc:t.descr}));},
  async tribeByCode(c){const t=await Q(sb.from('tribes').select('*').eq('code',(c||'').trim().toUpperCase()).maybeSingle());return t&&tv(Object.assign(t,{desc:t.descr}));},
  async tribeSearch(q){q=(q||'').trim();let r=sb.from('tribes').select('*').limit(30);if(q)r=r.or('name.ilike.%'+q.replace(/[%,()]/g,'')+'%,code.eq.'+q.toUpperCase().replace(/[^A-Z0-9]/g,''));const l=await Q(r);return Promise.all(l.map(t=>tv(Object.assign(t,{desc:t.descr}))));},
  async tribeJoin({id,code}){const r=await Q(sb.rpc('kc_tribe_join',{p_id:code?null:id,p_code:code||null}));if(!r||r.error)throw BErr((r&&r.error)||'error');return this.tribeGet(r.tribe.id);},
  async tribeLeave(){await Q(sb.rpc('kc_tribe_leave'));},
  async tribeMembers(id){const t=await this.tribeGet(id);const l=await Q(sb.from('profiles').select('uid,name,username,av,xp,seen').eq('tribe_id',id));const now=Date.now();return l.map(u=>({uid:u.uid,name:u.name,username:u.username,av:u.av,xp:u.xp||0,role:t&&u.uid===t.leader?'leader':'member',online:now-Date.parse(u.seen||0)<20000})).sort((a,b)=>(a.role==='leader'?-1:b.role==='leader'?1:b.xp-a.xp));},
  async tribeKick(target){const m=await this.me();await Q(sb.rpc('kc_kick',{target}));},
  async tribeTransfer(target){await Q(sb.rpc('kc_transfer',{target}));},
  async tribeUpdate({name,privacy,desc,emblem}){const m=await this.me(),u={};if(desc!=null)u.descr=String(desc).trim().slice(0,80);if(emblem!=null)u.emblem=Math.max(0,Math.min(EMBLEMS.length-1,emblem|0));if(name!=null){name=name.trim();if(name.length<3||name.length>20)throw BErr('invalid');u.name=name;}if(privacy)u.privacy=privacy==='code'?'code':'open';const t=await Q(sb.from('tribes').update(u).eq('id',m.tribeId).select().single());return tv(Object.assign(t,{desc:t.descr}));},
  async msgList(tid){const l=await Q(sb.from('messages').select('*').eq('tribe_id',tid).order('created_at',{ascending:false}).limit(60));return l.reverse().map(x=>({id:x.id,uid:x.uid,name:x.name,av:x.av,type:x.type,text:x.text,data:x.data,t:Date.parse(x.created_at)}));},
  async msgSend(tid,m){const p=await this.me();return Q(sb.from('messages').insert({tribe_id:tid,uid,name:p.name,av:p.av,type:m.type||'text',text:String(m.text||'').slice(0,300),data:m.data||null}));},
  msgSub(tid,f){const c=chan('msg'+tid+rcode(3)).on('postgres_changes',{event:'INSERT',schema:'public',table:'messages',filter:'tribe_id=eq.'+tid},e=>{const x=e.new;f({id:x.id,uid:x.uid,name:x.name,av:x.av,type:x.type,text:x.text,data:x.data,t:Date.parse(x.created_at)});}).subscribe();return un(c);},
  tribeSub(tid,f){const c=chan('tr'+tid+rcode(3)).on('postgres_changes',{event:'*',schema:'public',table:'profiles',filter:'tribe_id=eq.'+tid},()=>f()).on('postgres_changes',{event:'*',schema:'public',table:'tribes',filter:'id=eq.'+tid},()=>f()).subscribe();return un(c);},
  async roomCreate(tid,settings){const p=await this.me();let r=null;for(let i=0;i<5&&!r;i++){const x=await sb.from('rooms').insert({code:rcode(5),tribe_id:tid,host:uid,settings,state:'lobby',players:[{uid,name:p.name,av:p.av,ready:true}]}).select().single();if(!x.error)r=x.data;}if(!r)throw BErr('error');return rr(r);},
  async roomGet(code){return rr(await Q(sb.from('rooms').select('*').eq('code',(code||'').trim().toUpperCase()).maybeSingle()));},
  async roomList(tid){const l=await Q(sb.from('rooms').select('*').eq('tribe_id',tid).eq('state','lobby').gt('created_at',new Date(Date.now()-3600e3).toISOString()));return l.map(rr);},
  async roomJoin(code){const r=await Q(sb.rpc('kc_room_join',{p_code:(code||'').trim().toUpperCase()}));if(!r)throw BErr('notfound');if(r.error)throw BErr(r.error);return rr(r.room);},
  async roomLeave(code){await Q(sb.rpc('kc_room_leave',{p_code:code}));},
  async roomReady(code,v){await Q(sb.rpc('kc_room_ready',{p_code:code,p_ready:!!v}));},
  async roomKick(code,target){await Q(sb.rpc('kc_room_kick',{p_code:code,target}));},
  async roomStart(code){const r=await Q(sb.rpc('kc_room_start',{p_code:code}));if(r&&r.error)throw BErr(r.error);return rr(r.room);},
  async roomEnd(code){await sb.from('rooms').update({state:'done'}).eq('code',code).eq('host',uid);},
  roomSub(code,f){const c=chan('rm'+code+rcode(3)).on('postgres_changes',{event:'*',schema:'public',table:'rooms',filter:'code=eq.'+code},e=>f(e.eventType==='DELETE'?null:rr(e.new))).subscribe();return un(c);},
  roomsSub(tid,f){const c=chan('rms'+tid+rcode(3)).on('postgres_changes',{event:'*',schema:'public',table:'rooms',filter:'tribe_id=eq.'+tid},()=>f()).subscribe();return un(c);},
  _g:{},gameSend(code,m){let c=this._g[code];if(!c){c=this._g[code]=chan('game'+code,{config:{broadcast:{self:false}}});c.subscribe();}c.send({type:'broadcast',event:'g',payload:m});},
  gameSub(code,f){let c=this._g[code];if(!c){c=this._g[code]=chan('game'+code,{config:{broadcast:{self:false}}});}c.on('broadcast',{event:'g'},e=>f(e.payload));if(c.state!=='joined'&&c.state!=='joining')c.subscribe();return()=>{try{sb.removeChannel(c);}catch(e){}delete this._g[code];};},
  async awardMatch(a){const x={p_mode:a.mode,p_correct:a.correct|0,p_tiles:a.tiles|0,p_place:a.place|0,p_players:a.players|0,p_won:!!a.won,p_abandoned:!!a.abandoned};
   if(a.ticket)Object.assign(x,{p_ticket:a.ticket,p_caps:a.caps|0,p_duels:a.duels|0,p_castle:!!a.castle,p_cats:a.cats||{}},Array.isArray(a.qs)&&a.qs.length?{p_qs:a.qs.slice(0,60)}:{});const r=await Q(sb.rpc('kc_award_match',x));if(r&&r.error)throw BErr(r.error);return r;},
  async rankedJoin(){const r=await Q(sb.rpc('kc_ranked_join'));if(r&&r.error){const e=BErr(r.error);e.detail='ranked: '+r.error;throw e;}return r;},
  async rankedLeave(){await sb.rpc('kc_ranked_leave');},
  async rankedPoll(){const r=await Q(sb.rpc('kc_ranked_poll'));if(r&&r.room)r.room=rr(r.room);return r;},
  async rankedSubmit(code,order){return Q(sb.rpc('kc_ranked_submit_result',{p_code:code,p_order:order}));},
  async rankedResult(code){return Q(sb.rpc('kc_ranked_result',{p_code:code}));},
  async rankedForfeit(code){return Q(sb.rpc('kc_ranked_forfeit',{p_code:code}));},
  async rewardsState(){const r=await Q(sb.rpc('kc_rewards_state'));if(r&&r.error)throw BErr(r.error);return r;},
  async claimLevelReward(lv,ref){return Q(sb.rpc('kc_claim_level_reward',{p_lv:lv,p_ref:ref}));},
  async equip(slot,item){return Q(sb.rpc('kc_equip',{p_slot:slot,p_item:item||null}));},
  async cosmetics(uids){return Q(sb.rpc('kc_cosmetics',{p_uids:uids}));},
  async wallet(){const r=await Q(sb.rpc('kc_wallet'));if(r&&r.error)throw BErr(r.error);return r;},
  async useTool(tool,ref,match,expect){return Q(sb.rpc('kc_use_tool',{p_tool:tool,p_ref:ref,p_match:match,p_expect:expect==null?null:expect}));},
  async claimDaily(ref){return Q(sb.rpc('kc_claim_daily',{p_ref:ref}));},
  async seasons(){const r=await Q(sb.from('season_history').select('season,final_rating,tier,matches').eq('uid',uid).order('season',{ascending:false}));return(r||[]).map(x=>({season:x.season,final:x.final_rating,tier:x.tier,matches:x.matches}));},
  async setCountry(code){const r=await Q(sb.rpc('kc_set_country',{p_code:code}));if(r&&r.error)throw Object.assign(BErr(r.error),{until:r.until&&Date.parse(r.until)});return r;},
  async leaderboard(kind,country){return Q(sb.rpc('kc_leaderboard',{p_kind:kind,p_country:country||null,p_limit:100}));},
  async addXp(n){const r=await Q(sb.rpc('kc_add_xp',{n}));return r;},
  async matchReport(tid,{win}){await sb.rpc('kc_match_report',{p_win:!!win});}
 };})();
const KC_ONLINE=!!(KC_SUPA_URL&&KC_SUPA_KEY)&&!window.__kcLocal;
const NB=KC_ONLINE?SupaBackend:LocalBackend;
