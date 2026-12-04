# Password recovery code: shown once after sign-up, forgot-password flow, wrong code / throttle, profile row + new code, one-time offer for old accounts
import asyncio,os,re
from playwright.async_api import async_playwright
URL='file://'+os.path.abspath('dist/index.html');O=os.environ.get('O','/tmp/');FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
CODE=re.compile(r'^KC-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$')
vis=lambda pg,s:pg.evaluate("(s=>{const e=document.querySelector(s);return!!e&&!e.hidden&&!!e.offsetParent})(%r)"%s)
async def main():
  async with async_playwright() as p:
    b=await p.chromium.launch();ctx=await b.new_context(viewport={'width':851,'height':393},permissions=['clipboard-read','clipboard-write'])
    await ctx.add_init_script("window.__kcLocal=1;window.__kcNoAuto=1")
    pg=await ctx.new_page();errs=[];pg.on('pageerror',lambda e:errs.append(str(e)))
    await pg.goto(URL);await pg.wait_for_timeout(900);await pg.mouse.click(400,200);await pg.wait_for_timeout(1300)
    # 1) sign-up shows the code once, must be acknowledged
    await pg.fill('#auName','مهدي');await pg.fill('#auUser','rec_user');await pg.fill('#auPass','first-pass');await pg.click('#auGo');await pg.wait_for_timeout(1800)
    ck('code window after sign-up',await vis(pg,'#rcModal'))
    code=(await pg.inner_text('#rcCode')).strip();print('  code',code)
    ck('code format KC-XXXX-XXXX-XXXX',bool(CODE.match(code)))
    ck('no close button while the code is shown',not await vis(pg,'#rcX'))
    await pg.screenshot(path=O+'rc_code.png')
    await pg.click('#rcCopy');await pg.wait_for_timeout(300)
    ck('copy button copies the code',(await pg.evaluate("navigator.clipboard.readText()")).strip()==code)
    await pg.click('#rcOk');await pg.wait_for_timeout(300);ck('acknowledged → menu',await vis(pg,'#menu') and not await vis(pg,'#rcModal'))
    # 2) profile shows the code exists
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);openProfile('menu')");await pg.wait_for_timeout(500)
    await pg.evaluate("RW.tab='ed';rwTabs()");await pg.wait_for_timeout(700)
    ck('profile row: code saved',(await pg.inner_text('#rcState')).strip()=='موجود ✓')
    await pg.screenshot(path=O+'rc_profile.png')
    # 3) forgot password: wrong code, then the right one
    await pg.evaluate("auB().logout().then(()=>{auClearAccountData(true);location.reload()})");await pg.wait_for_timeout(2500)
    try: await pg.mouse.click(400,200);await pg.wait_for_timeout(1200)
    except Exception: pass
    await pg.click('#auTLogin');await pg.fill('#auLU','rec_user');await pg.click('#auForgot');await pg.wait_for_timeout(300)
    ck('forgot pane opens with the username filled',await vis(pg,'#auRec') and await pg.input_value('#auRU')=='rec_user')
    ck('button says «استرجاع الحساب»',(await pg.inner_text('#auGoT')).strip()=='استرجاع الحساب')
    await pg.fill('#auRC','KC-AAAA-BBBB-CCCC');await pg.fill('#auRP','second-pass');await pg.click('#auGo');await pg.wait_for_timeout(900)
    ck('wrong code → clear message',(await pg.inner_text('#auMsg')).strip()=='اسم المستخدم أو رمز الاسترجاع غير صحيح')
    await pg.screenshot(path=O+'rc_forgot.png')
    await pg.fill('#auRC',code.lower().replace('-',' '));await pg.click('#auGo');await pg.wait_for_timeout(1500)
    ck('right code (lower case, spaces) → new code shown',await vis(pg,'#rcModal'))
    code2=(await pg.inner_text('#rcCode')).strip();ck('a fresh code replaces the spent one',bool(CODE.match(code2)) and code2!=code)
    await pg.click('#rcOk');await pg.wait_for_timeout(2500)
    ck('signed in after recovery',await pg.evaluate("Profile.exists()&&Profile.data.user==='rec_user'"))
    ck('new password works, old one does not',await pg.evaluate("(async()=>{const B=LocalBackend;let a=false,b=false;try{await B.login('rec_user','second-pass');a=true}catch(e){}try{await B.login('rec_user','first-pass');b=true}catch(e){}return a&&!b})()"))
    ck('spent code no longer works',(await pg.evaluate("LocalBackend.recover('rec_user','%s','third-pass')"%code))['error']=='invalid')
    # 4) throttle: 5 wrong tries, then even the right code waits
    r=await pg.evaluate("(async()=>{const o=[];for(let i=0;i<5;i++)o.push((await LocalBackend.recover('rec_user','KC-AAAA-AAAA-AAA'+(i+2),'xxxxxx1')).error);o.push((await LocalBackend.recover('rec_user','%s','xxxxxx1')).error);return o})()"%code2)
    # the spent-code try above was wrong try no. 1, so tries 2-5 say «invalid» and from then on even the right code gets «rate»
    print('  throttle',r);ck('5 wrong tries then «rate» even with the right code',r[:4]==['invalid']*4 and r[4:]==['rate','rate'])
    # 5) a new code from the profile (two taps)
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);openProfile('menu')");await pg.wait_for_timeout(500)
    await pg.evaluate("RW.tab='ed';rwTabs()");await pg.wait_for_timeout(700)
    await pg.click('#pfAcc [data-ac=rc]');await pg.wait_for_timeout(200)
    ck('first tap asks to confirm',(await pg.inner_text('#pfAcc [data-ac=rc]')).strip()=='اضغط مجددًا: سيتوقف الرمز القديم' and not await vis(pg,'#rcModal'))
    await pg.click('#pfAcc [data-ac=rc]');await pg.wait_for_timeout(700)
    code3=(await pg.inner_text('#rcCode')).strip();ck('second tap shows a new code',bool(CODE.match(code3)) and code3!=code2)
    await pg.click('#rcOk');await pg.wait_for_timeout(300)
    # 6) older account without a code: offered once
    await pg.evaluate("(async()=>{const d=JSON.parse(localStorage.getItem('kc-db'));delete d.recovery[LocalBackend.uid?LocalBackend.uid():Object.keys(d.recovery)[0]];d.recovery={};localStorage.setItem('kc-db',JSON.stringify(d));localStorage.removeItem('kc-rc-ask-rec_user');})()")
    await pg.evaluate("document.querySelectorAll('.modal:not([hidden])').forEach(m=>m.hidden=true);show('#profile',0);show('#menu',1)");await pg.wait_for_timeout(300)
    ck('offer shown for an account without a code',await pg.evaluate("rcOffer(true)"))
    await pg.screenshot(path=O+'rc_offer.png')
    ck('offer has «لاحقًا» and «أنشئ الرمز»',await vis(pg,'#rcLater') and await vis(pg,'#rcMake'))
    await pg.click('#rcMake');await pg.wait_for_timeout(800);ck('«أنشئ الرمز» shows a code',bool(CODE.match((await pg.inner_text('#rcCode')).strip())))
    await pg.click('#rcOk');await pg.wait_for_timeout(300)
    ck('offer not repeated on this device',not await pg.evaluate("rcOffer(false)"))
    # English
    await pg.evaluate("LANG='en';applyLang();rcShow('ask')");await pg.wait_for_timeout(200)
    ck('English text',(await pg.inner_text('#rcBody')).find('Create a code')>=0)
    print('errs',errs);ck('no page errors',not errs);print('FAILS',FAIL)
    await b.close()
asyncio.run(main())
