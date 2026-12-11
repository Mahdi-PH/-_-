"""Cut the three game-mode cards out of the designer's artwork (assets/modes/modes-source.png, never changed) into
assets/rw_md_{rk,fr,ai}.webp (Dec 2026): the Arabic words on each name plate are taken off so the game writes the mode name
and its line in the player's language, and the black ground around each card becomes transparent.

Text: the plate inside its gold frame is found by flood fill, the letters (and their dark shadow) are whatever stands out
from the plate's own smooth colour, and they are filled from the plate around them (two passes, edges blended).
Cut-out: the black ground is flood filled from the picture edge; glow over it keeps its light as soft alpha; the thin pale
halo the source has round its outline is peeled off a pixel layer at a time, ragged specks go, the edge is softened by under
one pixel.
The ranked card's scroll-and-quill emblem is taken out too (the game shows the player's own rank badge there): the emblem is
what is not purple in the art area; it is filled from the purple round it, turning into a soft glow with rays at the centre.
Run:  python3 tools/cut_modes.py   (needs opencv-python and numpy)
"""
import cv2, numpy as np, os
R = lambda *p: os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', *p)
im=cv2.imread(R('assets','modes','modes-source.png')).astype(np.float32);H,W=im.shape[:2]
b,g,r=[im[...,i] for i in range(3)]
gold=((r>150)&(g>95)&(r-b>45))
C={'rk':dict(seed=(290,631),boxes=[(185,565,392,623),(150,636,420,690)]),
   'fr':dict(seed=(880,631),boxes=[(700,560,1055,625),(740,636,1010,690)]),
   'ai':dict(seed=(1480,633),boxes=[(1270,572,1700,630),(1355,636,1600,690)])}
def nconv(img,w,s):
    w3=w[...,None].astype(np.float32)
    num=cv2.GaussianBlur(img*w3,(0,0),s);den=cv2.GaussianBlur(w3[...,0],(0,0),s)[...,None]
    return num/np.maximum(den,1e-4),den[...,0]
res=im.copy()
for k,c in C.items():
    sx,sy=c['seed']
    lim=np.zeros((H,W),bool);lim[520:760,max(0,sx-300):sx+300]=True
    ff=((~gold)&lim).astype(np.uint8)
    m=np.zeros((H+2,W+2),np.uint8);cv2.floodFill(ff,m,(sx,sy),2)
    reg=(ff==2)
    # fill holes (the gold letters)
    inv=(~reg).astype(np.uint8);m2=np.zeros((H+2,W+2),np.uint8);cv2.floodFill(inv,m2,(0,0),2);P=reg|(inv==1)
    Pe=cv2.erode(P.astype(np.uint8),np.ones((13,13),np.uint8)).astype(bool)
    bg,_=nconv(im,Pe,20);dev=np.abs(im-bg).max(2);m0=(dev>45)&Pe
    w=Pe&~cv2.dilate(m0.astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)
    bg,_=nconv(im,w,14);dev=np.abs(im-bg).max(2);mk=((dev>28)&P).astype(np.uint8)
    n,lab,st,_=cv2.connectedComponentsWithStats(mk,8)
    box=np.zeros((H,W),bool)
    for (x0,y0,x1,y1) in c['boxes']:box[y0:y1,x0:x1]=True
    keep=np.zeros(n,bool)
    for i in range(1,n):
        comp=lab==i
        if (comp&box).any() and not (comp&~cv2.erode(P.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)).any():keep[i]=True
    M=keep[lab]
    near=cv2.dilate(M.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(31,31))).astype(bool)
    dark=(bg-im).mean(2)>3.5
    M=M|(near&dark&P&box_d) if False else M|(near&dark&Pe)
    M=cv2.dilate(M.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))).astype(bool)&P
    wf=Pe&~cv2.dilate(M.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)
    f1,d1=nconv(im,wf,8);f2,_=nconv(im,wf,22)
    a=np.clip(d1/0.25,0,1)[...,None];fill=f1*a+f2*(1-a)
    al=cv2.GaussianBlur(M.astype(np.float32),(0,0),1.5)[...,None]
    res=res*(1-al)+fill*al
    # second pass on the result: any leftover speck inside the text area that stands out from its surroundings
    bx=cv2.dilate(box.astype(np.uint8),np.ones((17,17),np.uint8)).astype(bool)&Pe
    for _ in range(2):
        bg2,_=nconv(res,Pe,10);M2=(np.abs(res-bg2).max(2)>10)&bx
        M2=cv2.dilate(M2.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))).astype(bool)&Pe
        w2=Pe&~M2;g1,dd=nconv(res,w2,6);g2,_=nconv(res,w2,18);aa=np.clip(dd/0.25,0,1)[...,None];f=g1*aa+g2*(1-aa)
        al2=cv2.GaussianBlur(M2.astype(np.float32),(0,0),1.5)[...,None];res=res*(1-al2)+f*al2;M=M|M2

# ---- cut each card out of the black ground ----
im=np.clip(res,0,255).astype(np.uint8);H,W=im.shape[:2]
segs={'rk':(2,563),'fr':(590,1165),'ai':(1192,1766)}
y0,y1=20,848

for k,(a,b) in segs.items():
    c=im[y0:y1,max(0,a-6):min(W,b+6)].astype(np.float32)
    mx=c.max(2)
    low=(mx<22).astype(np.uint8)
    ff=low.copy();h,w=ff.shape;m=np.zeros((h+2,w+2),np.uint8)
    for (sx,sy) in [(0,0),(w-1,0),(0,h-1),(w-1,h-1)]+[(x,0) for x in range(0,w,7)]+[(x,h-1) for x in range(0,w,7)]+[(0,y) for y in range(0,h,7)]+[(w-1,y) for y in range(0,h,7)]:
        if ff[sy,sx]==1:cv2.floodFill(ff,m,(sx,sy),2)
    bg=ff==2
    # soft edge: in the background region (and a 2px band next to it) alpha follows brightness over the black ground
    band=cv2.dilate(bg.astype(np.uint8),np.ones((5,5),np.uint8)).astype(bool)
    a=np.ones((h,w),np.float32)
    ab=np.clip((mx-6)/50,0,1)
    a[band]=np.maximum(ab[band],0)
    a[bg]=ab[bg]
    a=np.where(band&~bg,np.maximum(a,np.clip((mx-6)/36,0,1)),a)
    rgb=np.where(a[...,None]>0.02,np.clip(c/np.maximum(a[...,None],1e-3),0,255),0)
    rgb=np.where(band[...,None],rgb,c)
    # the source has a thin pale halo round the outline (left from an earlier cut-out): peel off pale, unsaturated pixels on the
    # outer edge, a pixel layer at a time, so the outline ends on the card's own colours
    hsv=cv2.cvtColor(np.clip(c,0,255).astype(np.uint8),cv2.COLOR_BGR2HSV).astype(np.float32)
    pale=(hsv[...,1]<95)&(hsv[...,2]>70)
    for _ in range(5):
        solid=(a>0.5).astype(np.uint8)
        edge=(solid==1)&(cv2.erode(solid,np.ones((3,3),np.uint8))==0)
        kill=edge&pale
        if not kill.any():break
        a[kill]=0
    a[cv2.dilate((a<=0.5).astype(np.uint8),np.ones((3,3),np.uint8)).astype(bool)&pale]=0
    # the grey halo strip can sit a dark pixel off the edge: grey pixels (hardly any colour) within 4 px of the outside go too
    for _ in range(2):
        out=cv2.dilate((a<=0.5).astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))).astype(bool)
        a[out&(hsv[...,1]<48)&(hsv[...,2]>85)]=0
    # ragged specks on the outline: edge pixels with few solid neighbours go
    for _ in range(3):
        solid=(a>0.5).astype(np.float32);dens=cv2.blur(solid,(7,7))
        a=np.where((solid>0)&(dens<0.42),0,a)
    # slivers of that halo lying just off the outline, and thin hairs: keep only what lies within a pixel of the card's solid
    # body (the shape opened by 5 px), then give the outline a soft 1px edge
    solid=(a>0.5).astype(np.uint8);core=cv2.morphologyEx(solid,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
    n,lab,st,_=cv2.connectedComponentsWithStats(core,8);core=(lab==1+np.argmax(st[1:,cv2.CC_STAT_AREA])).astype(np.uint8)
    keep=cv2.dilate(core,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(3,3))).astype(bool)
    a=np.where(keep,a,np.where(cv2.dilate(core,np.ones((9,9),np.uint8)).astype(bool)&~cv2.dilate(solid,np.ones((3,3),np.uint8)).astype(bool),a,0))
    soft=cv2.GaussianBlur((a>0.5).astype(np.float32),(0,0),0.6)
    a=np.where(a>0.5,np.minimum(1,soft*1.6),np.minimum(a,soft))
    # tiny loose specks in the black ground go
    n,lab,st,_=cv2.connectedComponentsWithStats((a>0.05).astype(np.uint8),8)
    big=np.argmax(st[1:,cv2.CC_STAT_AREA])+1
    for i in range(1,n):
        if i!=big and st[i,cv2.CC_STAT_AREA]<40:a[lab==i]=0
    ys,xs=np.where(a>0.03);bb=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    out=np.dstack([rgb,a*255]).astype(np.uint8)[bb[1]:bb[3],bb[0]:bb[2]]
    cv2.imwrite(R('assets','rw_md_%s.webp'%k),out,[cv2.IMWRITE_WEBP_QUALITY,90]);print(k,out.shape)

# ---- the ranked card: take the scroll-and-quill emblem out of the art (the player's rank badge goes there) ----
a=cv2.imread(R('assets','rw_md_rk.webp'),cv2.IMREAD_UNCHANGED);H,W=a.shape[:2]
c=a[...,:3].copy();hsv=cv2.cvtColor(c,cv2.COLOR_BGR2HSV).astype(int);h,s,v=hsv[...,0],hsv[...,1],hsv[...,2]
box=np.zeros((H,W),bool);box[112:462,100:462]=True
purple=(h>=128)&(h<=165)&(s>60)
em=box&~purple
em=em.astype(np.uint8)
em=cv2.morphologyEx(em,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
n,lab,st,_=cv2.connectedComponentsWithStats(em,8);big=1+np.argmax(st[1:,cv2.CC_STAT_AREA]);em=(lab==big).astype(np.uint8)
inv=1-em;m=np.zeros((H+2,W+2),np.uint8);cv2.floodFill(inv,m,(0,0),2);em=(em|(inv==1)).astype(np.uint8)
em=cv2.dilate(em,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(13,13)))
# keep the plate-top diamond and the frame: limit to the box
em=em.astype(bool)&box
f=c.astype(np.float32)
ring=cv2.dilate(em.astype(np.uint8),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(41,41))).astype(bool)&~em&(a[...,3]>250)&box
def nconv(w,s):
    num=cv2.GaussianBlur(f*w[...,None],(0,0),s);den=cv2.GaussianBlur(w.astype(np.float32),(0,0),s)[...,None];return num/np.maximum(den,1e-4)
base=nconv(ring,70)
# a soft light behind the badge: a glow at the emblem's centre and rays round it (the badge will stand in front)
cx,cy=281,290;yy,xx=np.mgrid[0:H,0:W].astype(np.float32);dx,dy=xx-cx,yy-cy;r=np.sqrt(dx*dx+dy*dy);ang=np.arctan2(dy,dx)
rays=np.clip(np.cos(ang*9)*1.0,0,1)**6*np.exp(-r/210)
glow=np.exp(-(r/120)**2)
light=np.array([255,190,250],np.float32)   # BGR: pink-white
base=base*(1-0.42*glow[...,None])+light*(0.42*glow[...,None])
base=base+ (light-base)*(0.30*rays[...,None])
rng=np.random.default_rng(7);base=base+rng.normal(0,2.2,base.shape).astype(np.float32)
# near the edge of the removed area the fill takes the colours right next to it, deeper in it becomes the glow
outside=(~em)&(a[...,3]>250)
loc=nconv(outside,9);loc2=nconv(outside,22);d9=cv2.GaussianBlur(outside.astype(np.float32),(0,0),9)[...,None];loc=loc*np.clip(d9/0.3,0,1)+loc2*(1-np.clip(d9/0.3,0,1))
dist=cv2.distanceTransform(em.astype(np.uint8),cv2.DIST_L2,5);tt=np.clip(dist/55,0,1)[...,None];tt=tt*tt*(3-2*tt)
fillc=loc*(1-tt)+base*tt
blend=cv2.GaussianBlur(em.astype(np.float32),(0,0),2.5)[...,None]
out=f*(1-blend)+fillc*blend
o=a.copy();o[...,:3]=np.clip(out,0,255).astype(np.uint8)
cv2.imwrite(R('assets','rw_md_rk.webp'),o,[cv2.IMWRITE_WEBP_QUALITY,90])
