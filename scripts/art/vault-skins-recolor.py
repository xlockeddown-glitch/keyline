# 0.1.221 vault skins: bakes one trim-recoloured painted vault per (skin, tier) from the stock brass-and-enamel
# sprites (0.1.211). Pixels only: the brass trim (shared chest layout + brass hue) is remapped through the skin's own
# wardrobe.css cap ramp; enamel, silhouette and alpha are untouched. Needs numpy, pillow, scipy.
#   python3 scripts/art/vault-skins-recolor.py [OUT_PNG_DIR]   -> OUT/<skin>/<tier>.png (+ mask-<tier>.png)
# Shipped metals are then encoded WebP q85 method 6 alpha_quality 90 to public/sprites/vaults/<skin>/<tier>.webp.
# Paints (paint-*) are baked too, for 0.1.222.
import numpy as np, os, sys, colorsys
from PIL import Image
from scipy import ndimage as ndi
SRC=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../public/sprites/vaults")
OUT=sys.argv[1] if len(sys.argv)>1 else "/tmp/vault-skins"
T=["white","blue","green","amber","red","violet"]
def hexrgb(h): h=h.lstrip("#"); return np.array([int(h[i:i+2],16) for i in (0,2,4)],float)/255
# (shadow, lo, mid, hi) from public/wardrobe.css --skin-cap-shadow/lo/mid/hi
SK={
 "copper":("#4a2616","#7a3f26","#c8754e","#f2b898"),
 "iron":("#141517","#2a2c30","#55585e","#8e9196"),
 "verdigris":("#1f3a31","#2f5e4f","#5f9e88","#b0d8c6"),
 "nickel":("#4a4f55","#7d848c","#c4c9cf","#f4f6f8"),
 "paint-white":("#7a7160","#b7ad96","#e4dcc8","#f4efe4"),
 "paint-blue":("#122c42","#1e4464","#3a6d98","#d5e8f6"),
 "paint-green":("#0e2616","#173c28","#2a6842","#d7efc8"),
 "paint-amber":("#4a2808","#8a4e10","#f0b429","#fff6d4"),
 "paint-red":("#200808","#3c0e0c","#a82824","#ffd8cc"),
 "paint-violet":("#0e0818","#1a1028","#6a3498","#f6ecff"),
 "paint-prism":None,
}
# 0.1.222: a paint on the vault of its own tier colour lost its trim against the enamel at 4x (red on V, green on
# III). Those two pairs use a lighter lacquer ramp so the bands still read.
SAME={
 ("paint-red","red"):("#3c0e0c","#8a2a24","#d0605a","#ffd8cc"),
 ("paint-green","green"):("#0e2616","#2f6e44","#6fb07a","#e3f5d8"),
}
def load(t):
    return np.array(Image.open(f"{SRC}/{t}.webp").convert("RGBA")).astype(float)/255
def hsv(a):
    r,g,b=a[...,0],a[...,1],a[...,2]
    mx=a[...,:3].max(-1); mn=a[...,:3].min(-1); d=mx-mn
    s=np.where(mx>0,d/np.maximum(mx,1e-6),0); h=np.zeros_like(mx); m=d>1e-6
    i=(mx==r)&m; h[i]=((g-b)[i]/d[i])%6
    i=(mx==g)&m; h[i]=(b-r)[i]/d[i]+2
    i=(mx==b)&m; h[i]=(r-g)[i]/d[i]+4
    return h*60,s,mx
def brass_hue(a):
    h,s,v=hsv(a); return (a[...,3]>.5)&(h>=26)&(h<=60)&(s>.33)&(v>.30)
S={t:load(t) for t in T}
# align every sprite to blue by integer shift of the alpha silhouette
sh={}
for t in T:
    A=S[t][...,3]>.5; R=S["blue"][...,3]>.5; best=(0,0,0)
    for dy in range(-4,5):
        for dx in range(-4,5):
            s=np.roll(np.roll(A,dy,0),dx,1); iou=(s&R).sum()/(s|R).sum()
            if iou>best[0]: best=(iou,dx,dy)
    sh[t]=best[1:]
clean=["blue","green","red","violet"]
votes=sum(np.roll(np.roll(brass_hue(S[t]),sh[t][1],0),sh[t][0],1).astype(float) for t in clean)
cons=votes>=2.5                       # shared trim layout, in blue's frame
cons=ndi.binary_closing(cons,np.ones((3,3)),iterations=2)
cons=ndi.binary_opening(cons,np.ones((2,2)))
def trim_mask(t):
    own=brass_hue(S[t])
    c=np.roll(np.roll(cons,-sh[t][1],0),-sh[t][0],1)
    cd=ndi.binary_dilation(c,np.ones((3,3)),iterations=1) if t in clean else c
    if t in clean:
        m=(own&cd)|ndi.binary_erosion(c,np.ones((3,3)))
    else:   # enamel hue overlaps brass: trust the shared layout, drop pure-enamel interior by brightness vs local enamel
        m=ndi.binary_dilation(c,np.ones((3,3)),iterations=2)&(S[t][...,3]>.5)
        h,s,v=hsv(S[t])
        m&=(v>.18)
        h_,s_,v_=hsv(S[t])
        m&=~((s_<.40)&(v_>.55)) if t=='white' else ~((s_>.78)&(v_>.62))
    # leftover brass-hued rim pixels just outside the shared layout (bottom rim, shaded corners)
    wide=ndi.binary_dilation(c,np.ones((3,3)),iterations=3)
    m|=own&wide if t in clean else (own&wide&(hsv(S[t])[1]>.45)&(hsv(S[t])[2]<.62))
    m=ndi.binary_closing(m,np.ones((3,3)))
    if t in clean: m=ndi.binary_dilation(m,np.ones((3,3)))
    m&=(S[t][...,3]>.5)
    return ndi.gaussian_filter(m.astype(float),0.7)
def ramp(stops,t):
    t=np.clip(t,0,1)[...,None]; n=len(stops)-1; x=t*n; i=np.minimum(x.astype(int),n-1); f=x-i
    st=np.stack(stops); return st[i[...,0]]*(1-f)+st[i[...,0]+1]*f
os.makedirs(OUT,exist_ok=True)
for t in T:
    a=S[t]; m=trim_mask(t)
    np.save(f"{OUT}/mask-{t}.npy",m)
    Image.fromarray((m*255).astype(np.uint8)).save(f"{OUT}/mask-{t}.png")
    L=0.299*a[...,0]+0.587*a[...,1]+0.114*a[...,2]
    # brass luminance spans ~0.12..0.85; stretch it over the ramp
    tt=(L-0.12)/(0.85-0.12)
    for name,st in SK.items():
        if st is None:
            h=((np.add.outer(np.arange(a.shape[0]),np.arange(a.shape[1]))*360/260.)%360)
            rgb=np.zeros(a.shape[:2]+(3,))
            vv=np.clip(0.22+0.8*np.clip(tt,0,1),0,1); ss=np.clip(0.75-0.45*np.clip(tt-0.7,0,1)/0.3,0.25,0.8)
            for yy in range(a.shape[0]):
                for xx in range(a.shape[1]):
                    if m[yy,xx]>0.01: rgb[yy,xx]=colorsys.hsv_to_rgb(h[yy,xx]/360,ss[yy,xx],vv[yy,xx])
        else:
            rgb=ramp([hexrgb(x) for x in SAME.get((name,t),st)],tt)
        out=a.copy(); w=m[...,None]
        out[...,:3]=a[...,:3]*(1-w)+rgb*w
        out[a[...,3]<=0.01,:3]=0
        os.makedirs(f"{OUT}/{name}",exist_ok=True)
        Image.fromarray((np.clip(out,0,1)*255).astype(np.uint8),"RGBA").save(f"{OUT}/{name}/{t}.png")
print("done")
