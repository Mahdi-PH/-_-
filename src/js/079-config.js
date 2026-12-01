// ---- online backend configuration ----
// Leave both empty to run in local demo mode (works between tabs on the same device).
// To go truly online: create a free Supabase project, run supabase/schema.sql, then paste the project URL and the PUBLIC anon key here.
const KC_SUPA_URL='https://ersrlbvtlwnhluquxxzr.supabase.co';
const KC_SUPA_KEY='sb_publishable_M4X8TtZ_q7mBYIq5d9m1Hg_FFWAp_O0';

// supabase-js is loaded in the background (never blocks the page): first a copy served next to the game, then two public
// CDNs. A blocked or slow CDN used to freeze the game on the intro screen because the page waited for it before running.
const KC_SUPA_SRC=['vendor/supabase.min.js','https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js','https://unpkg.com/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'];
function kcLoadScript(src,ms){return new Promise((ok,no)=>{const s=document.createElement('script');let done=false;const fin=f=>{if(done)return;done=true;clearTimeout(tm);f();};
 const tm=setTimeout(()=>fin(()=>no(new Error('timeout '+src))),ms);s.async=true;s.src=src;s.onload=()=>fin(()=>window.supabase?ok():no(new Error('empty '+src)));s.onerror=()=>fin(()=>no(new Error('failed '+src)));document.head.appendChild(s);});}
let _kcLib=null;
function kcSupaLib(){if(window.supabase)return Promise.resolve(window.supabase);if(_kcLib)return _kcLib;
 const local=/^https?:$/.test(location.protocol)&&!/claudeusercontent|claude\.ai/.test(location.host),list=KC_SUPA_SRC.filter((u,i)=>i||local),errs=[];
 _kcLib=(async()=>{for(const u of list){try{await kcLoadScript(u,u.startsWith('http')?9000:6000);return window.supabase;}catch(e){errs.push(e.message);if(window.supabase)return window.supabase;}}
  _kcLib=null;const e=new Error('lib');e.code='lib';e.detail='supabase-js could not be loaded: '+errs.join(' | ');throw e;})();return _kcLib;}
if(KC_SUPA_URL&&KC_SUPA_KEY&&!window.__kcLocal)kcSupaLib().catch(()=>{});
