# Signing: no key file or key password in the repository; the APK build takes both from the repository's secrets and stops clearly without them.
import os,glob,subprocess,yaml,sys
FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
R=lambda *p:os.path.join(os.path.dirname(os.path.abspath(__file__)),'..',*p)
tracked=subprocess.run(['git','ls-files'],cwd=R(),capture_output=True,text=True).stdout.split()
ck('no key file is tracked',not [f for f in tracked if f.endswith(('.jks','.keystore','.p12'))])
ck('the old key password is gone',subprocess.run(['git','grep','-q','kcastles2026','--','.github','android-app','src','tools','build.py'],cwd=R()).returncode!=0)
wf=yaml.safe_load(open(R('.github/workflows/build-apk.yml')))
st=[x for x in wf['jobs']['apk']['steps'] if x.get('name','').startswith('Build release APK')][0]
ck('keystore and password come from secrets',st.get('env',{}).get('KC_KEYSTORE_B64')=='${{ secrets.KC_KEYSTORE_B64 }}' and st['env'].get('KC_KS_PASS')=='${{ secrets.KC_KS_PASS }}')
ck('the password never appears on the command line','--ks-pass env:KC_KS_PASS' in st['run'] and '--key-pass env:KC_KS_PASS' in st['run'])
ck('the build stops with a clear message without the secrets','exit 1' in st['run'] and 'missing' in st['run'])
ck('the decoded key is removed after signing','rm -f "$RUNNER_TEMP/kc.jks"' in st['run'])
ck('key files are ignored by git','*.jks' in open(R('.gitignore')).read())
print('FAILS',FAIL);sys.exit(1 if FAIL else 0)
