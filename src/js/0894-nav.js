// ---- Back navigation for tribes / friends rooms / tribe chat ----
// Each of these remembers the screen it was opened from and returns there when closed; nothing ever leaves an empty screen.
// origins: 'setup' (Start playing → With friends), 'tribe' (tribe window, over whatever was under it), 'menu'
function navWhere(){const tm=$('#tribeModal');if(tm&&!tm.hidden)return'tribe';if(!$('#setup').hidden)return'setup';return'menu';}
function navBusy(){return!!ONLINE||inGame();}
function navEnsure(){if(navBusy())return;const vis=s=>{const e=$(s);return!!e&&!e.hidden;};
 if(vis('#menu')||vis('#setup')||vis('#roomModal'))return;show('#menu',1);}
function navTo(o){if(navBusy())return;
 if(o==='setup'){show('#menu',0);show('#setup',1);try{setMode('fr');}catch(e){}return;}
 if(o==='tribe'){if(TR.trUnder==='setup'){show('#menu',0);show('#setup',1);}else{show('#setup',0);show('#menu',1);}trOpen('tribe');return;}
 show('#setup',0);show('#menu',1);}
(function(){
 // tribe window: remember what it was opened over
 const _tro=trOpen;trOpen=function(){const tm=$('#tribeModal');if(!tm||tm.hidden)TR.trUnder=!$('#setup').hidden?'setup':'menu';return _tro.apply(this,arguments);};
 const _trc=trClose;trClose=function(){const r=_trc.apply(this,arguments);navEnsure();return r;};
 // room settings and room lobby: return to where they were opened from
 const _rcf=roomCfg;roomCfg=function(){if(TR.tribe)TR.navRoom=navWhere();return _rcf.apply(this,arguments);};
 const _rop=roomOpen;roomOpen=function(){if(TR.rview!=='cfg')TR.navRoom=navWhere();return _rop.apply(this,arguments);};
 const _rcl=roomClose;roomClose=function(){const r=_rcl.apply(this,arguments);if(!navBusy())navTo(TR.navRoom||'menu');return r;};
 const _ract=roomAct;roomAct=function(k){if(k==='cancel'){roomClose();return Promise.resolve();}const p=_ract.apply(this,arguments);
  if(k==='leave')Promise.resolve(p).then(()=>{if(!$('#setup').hidden&&$('#setup').classList.contains('fr'))frPaint();});return p;};
 // chat opened from the tribe window goes back to the tribe window
 const _tco=tcOpen;tcOpen=function(){if(!TR.chatOpen)TR.tcFrom=TR.tcFromNext||null;TR.tcFromNext=null;return _tco.apply(this,arguments);};
 const _tcc=tcClose;tcClose=function(){const from=TR.tcFrom;TR.tcFrom=null;const r=_tcc.apply(this,arguments);if(from==='tribe'&&!navBusy())navTo('tribe');else navEnsure();return r;};
 // the tribe window's Chat button closes the window first; mark where the chat came from
 document.addEventListener('click',e=>{const b=e.target.closest('#tribeModal [data-a="chat"]');if(b)TR.tcFromNext='tribe';},true);
})();
