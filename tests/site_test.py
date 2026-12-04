# Web site build (dist/site): pictures/voices as separate files, service worker, fresh updates on the first open, offline, repeat-open speed
import asyncio,os,shutil,tempfile,threading,http.server,gzip,functools,re
from playwright.async_api import async_playwright
SRC=os.path.abspath('dist/site');W=tempfile.mkdtemp(prefix='kcsite');ROOT=os.path.join(W,'-_-');shutil.copytree(SRC,ROOT)
FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
class H(http.server.SimpleHTTPRequestHandler):   # like GitHub Pages: gzip text, max-age=600, ETag/Last-Modified revalidation
    def log_message(s,*a):pass
    def end_headers(s):s.send_header('Cache-Control','max-age=600');super().end_headers()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=W));PORT=srv.server_address[1]
threading.Thread(target=srv.serve_forever,daemon=True).start()
URL=f'http://127.0.0.1:{PORT}/-_-/'
SLOW={'offline':False,'downloadThroughput':1.6e6/8,'uploadThroughput':750e3/8,'latency':150}
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':851,'height':393})
    await ctx.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1;if(!localStorage.getItem('qk-profile')){localStorage.setItem('qk-profile',JSON.stringify({name:'مهدي',user:'site_u',av:0}));localStorage.setItem('kc-acct','1');}")
    pg=await ctx.new_page();errs=[];bad=[]
    pg.on('pageerror',lambda e:errs.append(str(e)))
    pg.on('console',lambda m:m.type=='error' and not re.search(r'fonts\.g|ERR_TUNNEL|net::ERR',m.text) and errs.append(m.text))
    pg.on('response',lambda r:'/-_-/' in r.url and r.status>=400 and bad.append((r.status,r.url)))
    await pg.goto(URL);await pg.wait_for_function("document.getElementById('ktbg')&&ktbg.complete&&ktbg.naturalWidth>0",timeout=30000)
    ck('Arabic text shows correctly (page declares UTF-8)',(await pg.evaluate("document.characterSet"))=='UTF-8' and 'ابدأ' in await pg.evaluate("t('play')||''"))
    ck('title picture loads from its own file',(await pg.evaluate("ktbg.getAttribute('src')")).startswith('a/title.'))
    await pg.mouse.click(425,200);await pg.wait_for_function("!document.getElementById('menu').hidden",timeout=30000)
    await pg.wait_for_function("MAP_IMG.complete&&MAP_IMG.naturalWidth>0&&PLATE.complete&&PLATE.naturalWidth>0",timeout=30000)
    ck('map and tile texture load after the menu',True)
    dur=await pg.evaluate("(async()=>{SND.init();const v=VL.items[0];const b=await VL.dec(v.id);return b.duration})()")
    ck('a voice loads from its file and decodes',dur>0.2)
    await pg.evaluate("openProfile('menu')");await pg.wait_for_timeout(300);await pg.evaluate("RW.tab='rw';rwTabs&&rwTabs()");await pg.wait_for_timeout(1500)
    n=await pg.evaluate("[...document.querySelectorAll('#profile img')].filter(i=>/(^|\\/)a\\//.test(i.getAttribute('src')||'')).map(i=>i.complete&&i.naturalWidth>0)")
    ck(f'reward pictures load on opening the window ({len(n)} pictures)',len(n)>3 and all(n))
    ck('no placeholder left after loading',await pg.evaluate("document.querySelectorAll('img.kcld').length")==0)
    await pg.evaluate("startGame()");await pg.wait_for_timeout(1500)
    ck('a match starts with the map drawn',await pg.evaluate("G&&G.map&&MAP_IMG.naturalWidth>0"))
    await pg.wait_for_function("navigator.serviceWorker&&navigator.serviceWorker.controller!==undefined",timeout=10000)
    await pg.wait_for_timeout(2500);await pg.reload();await pg.wait_for_timeout(1500)
    ck('service worker controls the page',await pg.evaluate("!!navigator.serviceWorker.controller"))
    cached=await pg.evaluate("caches.open('kc-assets-v1').then(c=>c.keys()).then(k=>k.map(r=>r.url.split('/').pop()))")
    ck(f'pictures saved for later ({len(cached)} files)',any(x.startswith('title.') for x in cached) and any(x.startswith('kingdom-map.') for x in cached))
    # a new release: the very next open shows it (no waiting for the 10-minute browser cache)
    ip=os.path.join(ROOT,'index.html');s=open(ip,encoding='utf-8').read();open(ip,'w',encoding='utf-8').write(s.replace('<title>','<script>window.__kcRelease="NEW"</script><title>',1))
    await pg.reload();await pg.wait_for_timeout(800)
    ck('new release shows on the first open after it',await pg.evaluate("window.__kcRelease")=='NEW')
    # offline: the game still opens from the saved copy
    await ctx.set_offline(True);await pg.reload();await pg.wait_for_timeout(1500)
    ok=await pg.evaluate("!!document.getElementById('ktw')||!document.getElementById('menu').hidden")
    ck('opens offline from the saved copy',ok and await pg.evaluate("window.__kcRelease")=='NEW')
    await ctx.set_offline(False)
    # repeat open on a slow 4G network (pictures from the saved copy)
    cdp=await ctx.new_cdp_session(pg);await cdp.send('Network.enable');await cdp.send('Network.emulateNetworkConditions',SLOW)
    t=await pg.evaluate("performance.now()");await pg.goto(URL,wait_until='commit')
    await pg.wait_for_function("document.getElementById('ktbg')&&ktbg.complete&&ktbg.naturalWidth>0",timeout=60000)
    await pg.mouse.click(425,200);await pg.wait_for_function("!document.getElementById('menu').hidden",timeout=60000)
    rep=round(await pg.evaluate("performance.now()")/1000,1);print('  repeat open, slow 4G, menu at',rep,'s')
    ck('repeat open is faster than 2.5 s on slow 4G',rep<2.5)
    print('  bad responses',bad[:5]);ck('no missing files',not bad)
    print('  errors',errs[:5]);ck('no page errors',not errs)
    print('FAILS',FAIL);await b.close()
asyncio.run(main());srv.shutdown()
