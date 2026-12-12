# Sharing: the page carries link-preview tags with an absolute picture, the picture is built into the site, the README links work, the release notes are valid.
import os,re,yaml,sys
from PIL import Image
FAIL=[]
def ck(n,c):print(('PASS ' if c else 'FAIL ')+n);(None if c else FAIL.append(n))
R=lambda *p:os.path.join(os.path.dirname(os.path.abspath(__file__)),'..',*p)
BASE='https://mahdi-ph.github.io/-_-/'
for f in ('dist/index.html','dist/site/index.html'):
    h=open(R(f),encoding='utf-8').read()
    for k in ('og:title','og:description','og:image','og:url','twitter:card'):ck(f'{f}: {k}',bool(re.search(r'(property|name)="%s"'%k,h)))
    ck(f'{f}: og:image is an absolute address',('property="og:image" content="'+BASE+'share.jpg"') in h)
    ck(f'{f}: description in Arabic and English',bool(re.search(r'name="description" content="[^"]*[؀-ۿ][^"]*[A-Za-z]',h)))
im=Image.open(R('dist/site/share.jpg'))
ck('share picture is built into the site',im.size==(1200,630))
ck('share picture is light (under 300 KB)',os.path.getsize(R('dist/site/share.jpg'))<300_000)
ck('share picture in assets is the one in the site',open(R('assets/share.jpg'),'rb').read()==open(R('dist/site/share.jpg'),'rb').read())
rd=open(R('README.md'),encoding='utf-8').read()
ck('README: play link',BASE in rd)
ck('README: stable APK link',('releases/latest/download/knowledge-castles.apk') in rd)
ck('README: pictures exist',all(os.path.exists(R(p)) for p in re.findall(r'(?:src)="([^"h][^"]*)"',rd)))
ck('README: Arabic and English',bool(re.search(r'[؀-ۿ]',rd)) and 'Play now' in rd)
wf=yaml.safe_load(open(R('.github/workflows/build-apk.yml')))
st=[x for x in wf['jobs']['apk']['steps'] if x.get('name','').startswith('Publish')][0]['run']
ck('release has a stable tag and uses a notes file',('gh release create latest-apk' in st) and '--notes-file' in st)
ck('release notes name the play link and the latest changes',BASE in st and 'git log' in st)
ck('checkout keeps some history for the notes',wf['jobs']['apk']['steps'][0].get('with',{}).get('fetch-depth',1)>1)
print('FAILS',FAIL);sys.exit(1 if FAIL else 0)
