// Knowledge Castles service worker.
// - The page (index.html) always comes from the server first, checked fresh on every open, so a new release reaches players
//   on their very first open after it. Only when the server cannot be reached is the last saved copy used (offline play).
// - Pictures and voices in a/ have a content hash in their names, so a saved copy never goes stale: they come from the cache.
// - The admin page (admin/) is left alone: always from the network, never stored.
// - The page tells this worker which a/ files it uses; files of older releases are then removed from the cache.
const PAGES='kc-pages-v1',ASSETS='kc-assets-v1';
const SCOPE=new URL(self.registration.scope).pathname;          // e.g. /-_-/
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{
  for(const k of await caches.keys())if(k!==PAGES&&k!==ASSETS)await caches.delete(k);
  await self.clients.claim();})()));
function isPage(req,u){return req.mode==='navigate'||u.pathname===SCOPE||u.pathname===SCOPE+'index.html';}
self.addEventListener('fetch',e=>{const req=e.request;if(req.method!=='GET')return;const u=new URL(req.url);
  if(u.origin!==location.origin||!u.pathname.startsWith(SCOPE)||u.pathname.startsWith(SCOPE+'admin/'))return;   // the admin page is never cached or served as the game
  if(isPage(req,u)){e.respondWith((async()=>{
    try{const r=await fetch(req,{cache:'no-cache'});
      if(r.ok&&r.type==='basic'){const c=await caches.open(PAGES);await c.put(SCOPE,r.clone());}
      return r;}
    catch(err){const hit=await caches.match(SCOPE,{cacheName:PAGES});if(hit)return hit;throw err;}})());return;}
  if(u.pathname.startsWith(SCOPE+'a/')){e.respondWith((async()=>{
    const c=await caches.open(ASSETS),hit=await c.match(req,{ignoreSearch:true});if(hit)return hit;
    const r=await fetch(req);if(r.ok&&r.status===200)c.put(req,r.clone()).catch(()=>{});return r;})());}});
self.addEventListener('message',e=>{const d=e.data||{};if(d.type!=='keep'||!Array.isArray(d.files))return;
  e.waitUntil((async()=>{const keep=new Set(d.files),c=await caches.open(ASSETS);
    for(const r of await c.keys()){const name=new URL(r.url).pathname.split('/').pop();if(!keep.has(name))await c.delete(r);}})());});
