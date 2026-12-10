import re
# Real-browser test of the published game against the real Supabase project (runs on GitHub Actions).
import asyncio,json,random,os
from playwright.async_api import async_playwright
URL='https://mahdi-ph.github.io/-_-/?v=%d'%random.randint(1,10**9)
async def boot(b,name,user):
    ctx=await b.new_context(viewport={'width':844,'height':390});pg=await ctx.new_page();errs=[]
    pg.on('pageerror',lambda e:errs.append(str(e)));pg.on('console',lambda m:m.type in('error','warning') and errs.append(m.text[:200]))
    await pg.add_init_script('window.__kcNoAuto=1');await pg.goto(URL);await pg.wait_for_timeout(2500)
    try: await pg.click('#ktw',timeout=3000)
    except Exception: pass
    await pg.wait_for_timeout(1500)
    # first launch now shows the create-account / log-in screen (username + password)
    await pg.fill('#auName',name);await pg.fill('#auUser',user);await pg.fill('#auPass','Probe-pass-1');await pg.wait_for_timeout(1500)
    await pg.select_option('#auCountry','IQ');await pg.click('#auGo');await pg.wait_for_timeout(6000)
    print('create',user,'-> menu:',await pg.is_visible('#menu'),'| msg:',await pg.inner_text('#auMsg') if await pg.is_visible('#auMsg') else '')
    # a new account is shown its password-recovery code once; it must be acknowledged
    code=(await pg.inner_text('#rcCode')).strip() if await pg.is_visible('#rcCode') else ''
    print('recovery code shown:',bool(re.match(r'^KC-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$',code)),'| site build:',await pg.evaluate("!!window.__kcSite"))
    if await pg.is_visible('#rcOk'):await pg.click('#rcOk');await pg.wait_for_timeout(1500)
    if await pg.is_visible('#akX'):await pg.click('#akX');await pg.wait_for_timeout(500)
    return pg,errs
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(channel='chrome')
        n=random.randint(1000,9999)
        A,ea=await boot(b,'اختبار أ','probe_a%d'%n);B,eb=await boot(b,'اختبار ب','probe_b%d'%n)
        st=await A.evaluate("({kind:NB.kind,off:TR.off,err:TR.err,me:TR.me&&TR.me.username,country:PGS.me&&PGS.me.country})");print('A state',st)
        print('arkan pill:',await A.inner_text('#mArk'))
        await A.click('#mArk');await A.wait_for_timeout(3000);await A.screenshot(path='shots/daily.png')
        await A.click('#drClaim');await A.wait_for_timeout(3000)
        print('after claim pill:',await A.inner_text('#mArkBal'),'| claim button still there:',await A.is_visible('#drClaim'))
        await A.click('#akX');await A.wait_for_timeout(500)
        await A.click('#mLb');await A.wait_for_timeout(4000)
        print('leaderboard:',(await A.inner_text('#lbBody'))[:200].replace('\n',' | '))
        await A.screenshot(path='shots/lb.png');await A.click('#lbX')
        r=await A.evaluate("NB.tribeCreate({name:'اختبار قبيلة %d',desc:'',emblem:1,privacy:'open'}).then(t=>'tribe OK '+t.code+' members='+t.members).catch(e=>'tribe FAIL '+(e.detail||e.message))"%n);print(r)
        r=await B.evaluate("NB.tribeSearch('اختبار قبيلة %d').then(l=>l.length?NB.tribeJoin({id:l[0].id}).then(()=>'join OK'):'not found').catch(e=>'join FAIL '+(e.detail||e.message))"%n);print(r)
        # level rewards: give A level 12 on the server, claim L10 frame through the UI, equip it
        import subprocess,urllib.parse
        uidA=await A.evaluate("NB.uid()");P=urllib.parse.quote(os.environ.get('DB_PASS',''),safe='')
        subprocess.run(['psql',"postgresql://postgres.ersrlbvtlwnhluquxxzr:%s@aws-0-ap-northeast-1.pooler.supabase.com:5432/postgres?sslmode=require"%P,'-qc',"select set_config('kc.trusted','1',false); update profiles set xp=7413 where uid='%s'"%uidA],check=False)
        await A.evaluate("rwRefresh()");await A.wait_for_timeout(2000)
        await A.click('#mProfile');await A.wait_for_timeout(3000);await A.screenshot(path='shots/profile.png')
        print('profile card:',(await A.inner_text('#pfCard')).replace('\n',' | ')[:160])
        await A.click('.rwn[data-lv="10"]');await A.wait_for_timeout(300);await A.click('#rwClaim');await A.wait_for_timeout(3500)
        await A.click('[data-eq=frame_royal]');await A.wait_for_timeout(2500)
        print('A rewards state:',await A.evaluate("JSON.stringify([RW.s.level,RW.s.claimed,RW.s.equipped])"))
        await A.click('#pfBack');await A.wait_for_timeout(500)
        for nm,pg in(('A',A),('B',B)):
            await pg.reload();await pg.wait_for_timeout(5000)
            try: await pg.click('#ktw',timeout=2000)
            except Exception: pass
            await pg.wait_for_timeout(2000);await pg.screenshot(path='shots/menu_%s.png'%nm)
            print(nm,'visible modals:',await pg.evaluate("[...document.querySelectorAll('.modal:not([hidden]),[role=dialog]:not([hidden])')].map(e=>e.id).join(',')"),'country:',await pg.evaluate("PGS.me&&PGS.me.country"))
            await pg.click('#mPlay');await pg.wait_for_timeout(1500);await pg.screenshot(path='shots/modes_%s.png'%nm)
            print(nm,'modes panel visible:',await pg.is_visible('#modes'),'tiles:',await pg.evaluate("[...document.querySelectorAll('#mdGrid .mdcard')].map(b=>b.dataset.md).join('/')"))
            await pg.click('#mdGrid .md-rk');await pg.wait_for_timeout(3000);await pg.screenshot(path='shots/setup_%s.png'%nm)
        await A.screenshot(path='shots/rk_pane.png')
        for pg in(A,B):
            await pg.evaluate("window.__pl=[];const o=NB.rankedPoll.bind(NB);NB.rankedPoll=async()=>{try{const r=await o();__pl.push(JSON.stringify(r).slice(0,160));return r;}catch(e){__pl.push('ERR '+(e.detail||e.message));throw e;}};const j=NB.rankedJoin.bind(NB);NB.rankedJoin=async()=>{try{const r=await j();__pl.push('JOIN '+JSON.stringify(r));return r;}catch(e){__pl.push('JOINERR '+(e.detail||e.message));throw e;}};const so=window.startOnline;window.startOnline=function(){__pl.push('startOnline');try{return so.apply(this,arguments);}catch(e){__pl.push('SOERR '+e.message);throw e;}};window.addEventListener('error',e=>__pl.push('JSERR '+e.message));window.addEventListener('unhandledrejection',e=>__pl.push('REJ '+(e.reason&&(e.reason.detail||e.reason.message||e.reason))));")
        await A.click('#rkFind');await B.click('#rkFind')
        for i in range(40):
            await A.wait_for_timeout(2000)
            s=await A.evaluate("!!(typeof ONLINE!=='undefined'&&ONLINE&&ONLINE.ranked)")
            if s:break
        await A.screenshot(path='shots/rk_game.png')
        print('B direct kc_cosmetics:',await B.evaluate("NB.cosmetics(ONLINE.uids).then(JSON.stringify).catch(e=>'ERR '+(e.detail||e.message))"),'| uids',await B.evaluate('JSON.stringify(ONLINE.uids)'))
        print('B sees opponent cosmetics:',await B.evaluate("JSON.stringify(G&&G.cos)"),'| HUD frame on B:',await B.evaluate("!!document.querySelector('#cards .av.fr-croyal')"))
        print('ranked game started:',await A.evaluate("!!(typeof ONLINE!=='undefined'&&ONLINE&&ONLINE.ranked)&&[ONLINE.code,G.players.map(p=>p.name).join('/')].join(' ')"),'| B:',await B.evaluate("!!(typeof ONLINE!=='undefined'&&ONLINE&&ONLINE.ranked)"))
        for nm,pg in(('A',A),('B',B)):
            l=await pg.evaluate('__pl');print(nm,'poll log (%d):'%len(l));[print('   ',x) for x in (l[:3]+['...']+l[-6:] if len(l)>10 else l)]
            print(nm,'RKS',await pg.evaluate("JSON.stringify({q:RKS.q,busy:RKS.busy,setupHidden:$('#setup').hidden,rk:$('#setup').classList.contains('rk')})"))
        # paid assistance on the real server (A is in a ranked game now)
        await A.evaluate("ask(pickQ(1),{mode:'claim'}).catch(()=>{});0");await A.wait_for_timeout(800)
        st=lambda:A.evaluate("[$('#pFifty').innerText,$('#pSkip').innerText,($('#akQBal')||{}).innerText].join(' || ').replace(/\\n/g,' ')")
        print('q tools:',await st())
        await A.click('#pFifty');await A.wait_for_timeout(800);print('fifty free (match use):',await st())
        await A.evaluate("$('#qmodal').hidden=true;G.q=null;ask(pickQ(1),{mode:'claim'}).catch(()=>{});0");await A.wait_for_timeout(800)
        await A.click('#pFifty');await A.click('#pFifty');await A.wait_for_timeout(3000);print('fifty paid 1:',await st())
        await A.evaluate("$('#qmodal').hidden=true;G.q=null;ask(pickQ(1),{mode:'claim'}).catch(()=>{});0");await A.wait_for_timeout(800)
        await A.click('#pFifty');await A.click('#pFifty');await A.wait_for_timeout(3000);print('fifty needs 2 (bal 0):',await st())
        print('server wallet:',await A.evaluate("NB.wallet().then(w=>JSON.stringify([w.balance,w.tools.fifty,w.tools.skip,w.daily.day]))"))
        # ---- accounts: log in to A's account from a second "device" (fresh browser context) ----
        a_uid=await A.evaluate("NB.uid()");a_user=await A.evaluate("Profile.data.user");a_xp=await A.evaluate("NB.me().then(m=>m.xp)")
        print('A secured:',await A.evaluate("NB.accountState().then(s=>JSON.stringify(s))"),'kc-acct',await A.evaluate("localStorage.getItem('kc-acct')"))
        ctx=await b.new_context(viewport={'width':844,'height':390});C=await ctx.new_page();ec=[];C.on('pageerror',lambda e:ec.append(str(e)))
        await C.add_init_script('window.__kcNoAuto=1');await C.goto(URL);await C.wait_for_timeout(2500)
        try: await C.click('#ktw',timeout=3000)
        except Exception: pass
        await C.wait_for_timeout(1500);await C.click('#auTLogin')
        await C.fill('#auLU',a_user);await C.fill('#auLP','wrong-pass');await C.click('#auGo');await C.wait_for_timeout(3500)
        print('C wrong password ->',await C.inner_text('#auMsg'))
        await C.fill('#auLP','Probe-pass-1');await C.click('#auGo');await C.wait_for_timeout(9000)
        print('C login -> menu:',await C.is_visible('#menu'),'| same uid:',await C.evaluate("NB.uid()")==a_uid,'| name:',await C.evaluate("Profile.data.name"),'| xp same:',await C.evaluate("NB.me().then(m=>m.xp)")==a_xp)
        # change password on C, log out, log back in with the new one
        await C.click('#mProfile');await C.wait_for_timeout(1500);await C.click('#pfEdT');await C.wait_for_timeout(800)
        await C.evaluate("document.querySelector('.acdet').open=true");await C.fill('.acbox [data-ac=old]','Probe-pass-1');await C.fill('.acbox [data-ac=new]','Probe-pass-2')
        await C.click('.acbox [data-ac=chg]');await C.wait_for_timeout(2500);print('C change password ->',await C.inner_text('.acbox [data-ac=msg]'))
        await C.click('.acbox [data-ac=out]');await C.click('.acbox [data-ac=out]');await C.wait_for_timeout(5000)
        print('C logged out -> account screen:',await C.is_visible('#auth'),'| profile cleared:',await C.evaluate("!localStorage.getItem('qk-profile')"))
        await C.click('#auTLogin');await C.fill('#auLU',a_user);await C.fill('#auLP','Probe-pass-1');await C.click('#auGo');await C.wait_for_timeout(3500)
        print('C old password after change ->',await C.inner_text('#auMsg'))
        await C.fill('#auLP','Probe-pass-2');await C.click('#auGo');await C.wait_for_timeout(9000)
        print('C login new password -> menu:',await C.is_visible('#menu'),'| same uid:',await C.evaluate("NB.uid()")==a_uid)
        # username uniqueness from the server: B's name is taken for a new account
        ctx2=await b.new_context(viewport={'width':844,'height':390});D=await ctx2.new_page();await D.add_init_script('window.__kcNoAuto=1');await D.goto(URL);await D.wait_for_timeout(2500)
        try: await D.click('#ktw',timeout=3000)
        except Exception: pass
        await D.wait_for_timeout(1500);await D.fill('#auUser',await B.evaluate("Profile.data.user"));await D.wait_for_timeout(2500);print('D taken username ->',await D.inner_text('#auUserMsg'))
        print('errors A',[e for e in ea if 'favicon' not in e][:8]);print('errors B',[e for e in eb if 'favicon' not in e][:8]);print('errors C',ec[:5])
        await b.close()
asyncio.run(main())
