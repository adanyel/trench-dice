# Renders the faces of one kind of dice, side by side: 1 to 6 with dots, then the pictures for the six.
#   python faces.py OUT/f-SKIN.png ... : see make.sh. Needs skull.npz and goat.npz in OUT.
import sys, math, types
from pathlib import Path
import bpy, numpy as np
a=sys.argv[sys.argv.index('--')+1:]; OUT,SKIN=a[0],a[1]; PX=int(a[2]) if len(a)>2 else 300; SAMP=int(a[3]) if len(a)>3 else 28
only=a[4].split(',') if len(a)>4 else None; FULL=len(a)>5; CUBE=FULL and a[5]=='cube'
HERE=Path(__file__).parent; WORK=Path(OUT).parent
bpy.ops.wm.read_factory_settings(use_empty=True); scene=bpy.context.scene
sys.path.insert(0,str(HERE)); import nodes; from nodes import *
def cracks(self,scale,width,w=.25):
    wob=self.new('ShaderNodeMixRGB',blend_type='ADD'); wob.inputs[0].default_value=w
    self.put(wob.inputs[1],self.place); self.put(wob.inputs[2],self.noise(3))
    v=self.new('ShaderNodeTexVoronoi',feature='DISTANCE_TO_EDGE'); self.put(v.inputs['Vector'],wob.outputs[0]); v.inputs['Scale'].default_value=scale
    return self.ramp(v.outputs[0],(0,1.0),(width,0.0))
Nodes.cracks=cracks
def times(self,x,y):
    n=self.new('ShaderNodeMath',operation='MULTIPLY'); self.put(n.inputs[0],x); self.put(n.inputs[1],y); return n.outputs[0]
Nodes.times=times

def picture(name):
    im=bpy.data.images.load(str(HERE/(name.replace('pale-','')+'.webp'))); n=im.size[0]; return np.array(im.pixels[:]).reshape(n,n,4)
def sample(m,u,v,size):
    n=m.shape[0]; x,y=(u/size+1)/2*(n-1),(v/size+1)/2*(n-1)
    ok=(x>=0)&(x<=n-1)&(y>=0)&(y<=n-1)
    i,j=np.clip(y,0,n-2).astype(int),np.clip(x,0,n-2).astype(int); p,q=np.clip(y-i,0,1),np.clip(x-j,0,1)
    return ((m[i,j]*(1-p)+m[i+1,j]*p)*(1-q)+(m[i,j+1]*(1-p)+m[i+1,j+1]*p)*q)*ok
SPIKY=SKIN in('spikes','thorns','fangs'); E=1.12 if SPIKY else 1.05  # half of what a tile shows; the spikes stick out of the face
MORE=SKIN in('serpent','relic','trench','sultan')
FACTIONS=('antioch','pilgrims','sultan','legion','fly','serpent')
METAL=SKIN in('iron','lapis','blood','spikes','fangs') or MORE
SIZE=.7 if SPIKY else .74 if SKIN in('iron','brass','lapis') else .8 if SKIN=='flesh' else .86
if FULL: SIZE=.95 if CUBE else .84
SIDES=[((1,0,0),(0,1,0),(0,0,1)),((1,0,0),(0,0,-1),(0,1,0)),((0,0,-1),(0,1,0),(1,0,0))]  # front, top, right: across, up, out
def blur(m,n):
    for ax in(0,1):
        for _ in range(3):
            c=np.cumsum(np.pad(m,[(n+1,n) if k==ax else (0,0) for k in(0,1)],mode='edge'),ax); m=(np.take(c,np.arange(2*n+1,c.shape[ax]),ax)-np.take(c,np.arange(0,c.shape[ax]-2*n-1),ax))/(2*n+1)
    return m
def solid(name,x,y):
    """relief 0..1, hollows and the moat around it, for a sculpted head"""
    d=np.load(WORK/(name+'.npz')); hit,near=d['hit'],d['near']; sh=0.*near; z=d['z'] if 'z' in d else None; x0,x1,y0,y1=(-.54,.54,-.04,1.04) if name=='skull' else (-1.08,1.08,-1.,1.16)
    k=1 if name=='skull' else 2; n=near.shape[0]
    if z is None:
        H,hol,sh=d['H'],d['hol'],d['sh']; moat=np.where(hit,0,(.4 if SKIN in('obsidian','ember') else .75)*soft(.03,.003,near))
    else:
      top=z[hit].max(); low=top-(.5 if name=='skull' else .85)
      h=np.where(hit,np.clip((z-low)/(top-low),0,1),0.)
      env=np.where(hit,np.maximum(z,low),0); wt=blur(hit*1.,16); mean=blur(env,16)/np.maximum(wt,1e-3)
      hol=np.where(hit,soft(.012*k,.055*k,mean-z),0.); moat=np.where(hit,0,(.4 if SKIN in('obsidian','ember') else .75)*soft(.036*k,.004*k,near))
      H=np.where(hit,h,0.)
    X,Y=(x-x0)/(x1-x0)*(n-1),(y-y0)/(y1-y0)*(n-1); ok=(X>=0)&(X<=n-1)&(Y>=0)&(Y<=n-1); i,j=np.clip(Y,0,n-2).astype(int),np.clip(X,0,n-2).astype(int); p,q=np.clip(Y-i,0,1),np.clip(X-j,0,1)
    g=lambda m:((m[i,j]*(1-p)+m[i+1,j]*p)*(1-q)+(m[i,j+1]*(1-p)+m[i+1,j+1]*p)*q)*ok
    global SHADE; SHADE=g(sh)
    return g(H),g(hol),g(moat),g(hit*1.),np.where(ok,near[np.clip(np.rint(Y),0,n-1).astype(int),np.clip(np.rint(X),0,n-1).astype(int)],9.)/k
def shape(name,u,v):
    box=lambda x,y,w,h:np.maximum(np.abs(u-x)-w,np.abs(v-y)-h)
    disc=lambda x,y,r:np.hypot(u-x,v-y)-r
    r_=lambda x,y,r,w:np.abs(np.hypot(u-x,v-y)-r)-w
    def bar(ax,ay,bx,by,w):
        dx,dy=bx-ax,by-ay; t=np.clip(((u-ax)*dx+(v-ay)*dy)/(dx*dx+dy*dy),0,1); return np.hypot(u-ax-t*dx,v-ay-t*dy)-w
    if name in('cross','invert'):
        if name=='invert': v=-v
        r=np.hypot(u,v-.12); th=np.arctan2(v-.12,u)
        c=np.minimum(np.maximum(np.abs(u)-(.085+.07*np.abs(v-.12)),np.abs(v+.02)-.86),np.maximum(np.abs(v-.22)-(.085+.07*np.abs(u)),np.abs(u)-.55))
        if name=='cross':
            k=np.mod(th/(2*math.pi)*16+.5,1)-.5; ray=np.maximum(np.abs(k)*(2*math.pi/16)*r-.04*(1-soft(.66,.92,r)),np.maximum(.66-r,r-.9)); return np.minimum(c,np.where(c<.07,9,np.minimum(np.abs(r-.62)-.03,ray)))
        # upside down, run through with thorns
        for y in(-.62,-.38,.58): 
            for sgn in(-1,1): c=np.minimum(c,np.maximum(bar(0,y,sgn*.3,y+.13,.0)-.035*(1-soft(.05,.32,np.abs(u))),np.abs(u)-.32))
        return c
    def path(pts,w0,w1):
        d=9.
        for k in range(len(pts)-1): d=np.minimum(d,bar(*pts[k],*pts[k+1],w0+(w1-w0)*(k+.5)/(len(pts)-1)))
        return d
    if name=='antioch': # a shield with the cross, over two bayonets
        y=v+.02; top=.62; half=np.where(y>.05,.5,.5*np.sqrt(np.clip(1-((.05-y)/.92)**2,0,1))); sh=np.maximum(np.abs(u)-half,np.maximum(y-top,-.87-y))*.9
        arm=lambda a,b,l:np.maximum(np.abs(a)-(.055+.13*np.abs(b)**1.2),np.abs(b)-l); cr=np.minimum(np.maximum(arm(u,y-.0,.72),np.maximum(y-.49,-.66-y)),np.maximum(arm(y-.08,u,.36),np.abs(u)-.36)); d=np.minimum(np.abs(sh)-.045,np.maximum(cr,sh+.1))
        for s_ in(-1,1):
            b=np.minimum(path([(-s_*.62,-.78),(s_*.62,.62)],.045,.045),bar(s_*.44,.62,s_*.68,.42,.035)); t=((u*s_-.62)*.66+(v-.62)*.75); b=np.minimum(b,np.maximum(np.abs((u*s_-.62)*.75-(v-.62)*.66)-.075*(1-np.clip(t/.4,0,1)),np.maximum(-t,t-.4))); d=np.minimum(d,np.where(sh<.09,9,b))
        return d
    if name=='pilgrims': # a burning heart, bound in thorns, under the cross
        x,y=u/.6,(v+.3)/.56; f=(x*x+y*y-1)**3-x*x*y**3; ht=np.sign(f)*np.abs(f)**(1/3)*.3; ht=np.where(v<-.99,9,ht); band=v+.24-.1*np.cos(u*3)+.02*np.sin(u*22); ht=np.maximum(ht,-(np.abs(band)-.045)); d=np.minimum(ht,np.maximum(np.abs(band+.0)-.018,np.abs(u)-.7))
        for x0 in(-.42,-.2,.04,.26,.46): d=np.minimum(d,np.maximum(bar(x0,-.24+.1*math.cos(x0*3)-.02,x0+.07,-.24+.1*math.cos(x0*3)+.15,.016),-9))
        for x0,h,l in((-.27,.62,-.1),(0,.6,.0),(.27,.62,.1),(-.12,.5,-.05),(.13,.5,.05)):
            t=np.clip((v-.22)/(h-.12),0,1); d=np.minimum(d,np.maximum(np.abs(u-x0-l*t+.045*np.sin(t*5+x0*9))-.085*(1-t)**.8,np.maximum(.2-v,v-.1-h)))
        return np.minimum(d,np.minimum(box(0,.79,.035,.19),box(0,.83,.13,.035)))
    if name=='sultan': # a crescent that holds a star of eight points
        cres=np.maximum(np.hypot(u,v+.08)-.86,-(np.hypot(u,v-.2)-.7)); x,y=np.abs(u),np.abs(v-.24); st=np.minimum(np.maximum(x,y),(x+y)/math.sqrt(2)); star=st-.34; hole=np.abs(st-.235)-.028; d=np.minimum(cres,np.maximum(star,-hole)); d=np.maximum(d,-(np.hypot(u,v-.24)-.07))
        for a_ in range(-3,4): t=-math.pi/2+a_*.33; d=np.maximum(d,-disc(.735*math.cos(t),-.08+.735*math.sin(t)+.03,.035))
        return d
    if name=='legion': # a sword point down, its guard a pair of horns
        bl_=np.maximum(np.abs(u)-.115*np.clip((v+.97)/.25,0,1),np.maximum(v-.18,-.97-v)); bl_=np.maximum(bl_,-np.maximum(np.abs(u)-.022,np.maximum(v-.1,-.6-v))); d=np.minimum(bl_,np.minimum(box(0,.42,.05,.24),disc(0,.74,.12)))
        th=np.linspace(-math.pi/2,.62,14)
        for s_ in(-1,1):
            pts=[(s_*(.62*math.cos(t)),.62+.5*math.sin(t)*(1+.12*(t>0))) for t in th]; d=np.minimum(d,path(pts,.115,.015))
            d=np.minimum(d,bar(s_*.2,.12,s_*.42,-.1,.03)); d=np.minimum(d,np.maximum(path([(s_*.16,-.18),(s_*.36,-.34)],.022,.012),-9))
        return np.maximum(d,-disc(0,.74,.045))
    if name=='fly': # what the Grail breeds, seen from above
        el=lambda x,y,a_,b_,t:(np.hypot(((u-x)*math.cos(t)+(v-y)*math.sin(t))/a_,(-(u-x)*math.sin(t)+(v-y)*math.cos(t))/b_)-1)*min(a_,b_)
        ab=el(0,-.42,.24,.4,0); ab=np.maximum(ab,-(np.abs(np.mod(v*6.2+.35*np.cos(u*5),1)-.5)*.16-.018)*np.where(v>-.16,-9,1)); d=np.minimum(np.minimum(ab,el(0,.12,.22,.22,0)),el(0,.52,.2,.13,0))
        for s_ in(-1,1):
            d=np.minimum(d,el(s_*.17,.56,.125,.14,0)); wing=el(s_*.47,-.28,.19,.56,s_*.5); vein=np.minimum(bar(s_*.17,.16,s_*.62,-.62,.014),bar(s_*.3,-.05,s_*.42,-.66,.012)); w_=np.maximum(wing,-np.maximum(wing+.05,-vein)); d=np.minimum(d,np.where(np.minimum(ab,9)<.05,np.minimum(d,9),w_))
            for a0,b0,c0 in(((.18,.2),(.52,.42),(.56,.8)),((.2,.1),(.68,.16),(.93,.42)),((.16,-.0),(.78,-.12),(.96,-.5))): d=np.minimum(d,path([(s_*a0[0],a0[1]),(s_*b0[0],b0[1]),(s_*c0[0],c0[1])],.034,.018))
            d=np.minimum(d,bar(s_*.05,.64,s_*.12,.84,.018))
        return d
    if name=='serpent': # seven heads on one body
        d=np.minimum(np.abs(np.hypot(u/1.35,(v+.68)*1.5)-.3)-.075,np.maximum(np.hypot(u/1.2,(v+.62)*1.6)-.2,-(np.hypot(u,v+.68)-.0))); 
        for k in range(-3,4):
            a_=k*.43; L_=.98-.03*abs(k); tip_=(math.sin(a_)*L_*.93,-.42+math.cos(a_)*L_*1.18); n_=(math.cos(a_),-math.sin(a_)); pts=[]
            for t in np.linspace(0,1,11): w_=.085*math.sin(t*2*math.pi)*(1 if k>0 else -1 if k<0 else .7); pts.append((tip_[0]*t+n_[0]*w_,-.55+(tip_[1]+.55)*t+n_[1]*w_))
            d=np.minimum(d,path(pts,.07,.034)); hx,hy=pts[-1]; gx,gy=math.sin(a_),math.cos(a_); p_=(u-hx)*gx+(v-hy)*gy; q_=(u-hx)*gy-(v-hy)*gx; hd=(np.hypot((p_-.03)/.15,q_/.092)-1)*.09; hd=np.maximum(hd,-np.maximum(np.abs(q_)-.42*np.clip(p_-.045,0,1),.045-p_)); hd=np.maximum(hd,-(np.hypot(p_+.02,q_-.03*(1 if k>=0 else -1))-.02)); d=np.minimum(np.maximum(d,-(np.hypot((p_-.03)/.15,q_/.092)-1)*.09),hd)
        return d
    if name=='keys': # the crossed keys under the cross with three bars
        d=np.maximum(np.abs(u)-.045,np.abs(v-.02)-.9)
        for y,w in((.72,.17),(.5,.27),(.26,.37)): d=np.minimum(d,np.maximum(np.abs(v-y)-(.04+.05*np.abs(u)),np.abs(u)-w))
        for s_ in(-1,1):
            q=bar(-s_*.5,-.72,s_*.56,.08,.04); q=np.minimum(q,r_(-s_*.58,-.78,.14,.04))
            for t in(.86,1.0):
                x,y=s_*(-.5+1.06*t),-.72+.8*t; q=np.minimum(q,bar(x,y,x+s_*.12,y-.16,.04))
            d=np.minimum(d,np.where(d<.045,9,q)) if s_>0 else np.minimum(d,np.where(d<.045,9,q))
        return d
    if name=='grail':
        y=v; w=.4*np.sqrt(np.clip(1-((.3-y)/.42)**2,0,1))
        cup=np.maximum(np.maximum(np.abs(u)-w,y-.3),-.12-y); d=np.minimum(cup,box(0,.31,.45,.035))
        d=np.where(np.abs(y-.17)<.018,np.maximum(d,.02),d)
        stem=np.maximum(np.abs(u)-(.055+.06*np.exp(-((y+.36)/.05)**2)+.32*soft(-.5,-.78,y)),np.maximum(y+.08,-.82-y)); d=np.minimum(d,stem); d=np.where(np.abs(y+.72)<.014,np.maximum(d,.02),d)
        host=disc(0,.66,.17); crs=np.minimum(box(0,.66,.022,.11),box(0,.69,.075,.022)); d=np.minimum(d,np.maximum(host,-crs+.0))
        r=np.hypot(u,v-.66); th=np.arctan2(v-.66,u); k=np.mod(th/(2*math.pi)*14+.5,1)-.5; ray=np.maximum(np.abs(k)*(2*math.pi/14)*r-.024*(1-soft(.24,.42,r)),np.maximum(.23-r,r-.4)); return np.minimum(d,np.where(v>.4,ray,9))
def symbol(name,u,v):
    """what is cut in, relief, what shines, what stays dark"""
    zero=0*u; U,W=u/SIZE,v/SIZE; P=np.stack([U,W,zero],-1); rough=.009*hills(P,12,3,2)
    lines=lambda n,s=.98:np.clip(sample(picture('pale-'+n)[...,3],U,W,s),0,1)
    if name in('cross','invert','keys','grail',*FACTIONS):
        k=soft(.012,-.012,shape(name,U,W)+rough); return k,zero,k,zero
    if name=='pentagram': k=lines(name); return k,zero,k,zero
    if name=='skull': H,hol,moat,hit,_=solid('skull',U/1.9,W/1.9+.5); out=zero
    if name=='goat': H,hol,moat,hit,_=solid('goat',U/.93,W/.93+.08); out=zero
    if name=='nails': H,hol,moat,hit,near=solid('skull',U/1.2,(W+.09)/1.2+.5); out=lines('nails')*(np.hypot(U,W+.0)>.52)*(near>.05)
    if name=='sigil': H,hol,moat,hit,near=solid('goat',U/.62,W/.62+.08); out=lines('pentagram')*(near>.05)
    dark=np.maximum(hol,moat); cut=np.maximum(dark,out); dark=np.maximum(dark,.88*SHADE*(1-hol)) if name in('skull','nails') else dark
    return (np.maximum(hit*(1-hol),out) if METAL else cut),H,cut,dark

PL={1:[(50,50)],2:[(28,28),(72,72)],3:[(26,26),(50,50),(74,74)],4:[(28,28),(72,28),(28,72),(72,72)],5:[(27,27),(73,27),(50,50),(27,73),(73,73)],6:[(28,25),(72,25),(28,50),(72,50),(28,75),(72,75)]}
COAT=OUT.endswith('coat.png') # only what runs down, for any other dice
TILES=only or ['1','2','3','4','5','6','skull','goat','nails','pentagram','sigil','cross','invert','keys','grail',*FACTIONS]
CFG=dict( # dents, chips, cracks, frame, studs, pit depth
 bone=dict(d=.035,c=.16,k=.035,f=0,pit=.15), iron=dict(d=.022,c=.05,k=0,f=1,pit=-.09,rivet=1), brass=dict(d=.028,c=.05,k=0,f=1,pit=.13),
 obsidian=dict(d=.012,c=.2,k=0,f=0,pit=.13), marble=dict(d=.012,c=.13,k=.02,f=0,pit=.14), plague=dict(d=.05,c=.05,k=0,f=0,pit=.15,boil=1),
 lapis=dict(d=.014,c=.03,k=0,f=1,pit=-.05), flesh=dict(d=.085,c=0,k=0,f=0,pit=.17),
 blood=dict(d=.05,c=.1,k=.03,f=0,pit=-.06),
 gore=dict(d=.05,c=.12,k=.03,f=0,pit=.13), hide=dict(d=.06,c=.1,k=0,f=0,pit=.15), brimstone=dict(d=.06,c=.12,k=0,f=0,pit=.15), altar=dict(d=.03,c=.2,k=.05,f=0,pit=.14), fire=dict(d=.05,c=.16,k=.05,f=0,pit=.14), poison=dict(d=.05,c=.14,k=.04,f=0,pit=.14),
 ember=dict(d=.05,c=.16,k=.06,f=0,pit=.13),
 spikes=dict(d=.03,c=.06,k=0,f=1,pit=-.08), thorns=dict(d=.04,c=.1,k=.03,f=0,pit=.14), fangs=dict(d=.05,c=.03,k=0,f=1,pit=-.09),
 serpent=dict(d=.03,c=.03,k=0,f=0,pit=-.07), relic=dict(d=.045,c=.13,k=0,f=0,pit=-.06), trench=dict(d=.02,c=.1,k=0,f=0,pit=-.045), sultan=dict(d=.014,c=.07,k=0,f=0,pit=-.06))[SKIN]
seed=sum(map(ord,SKIN))
def spine(u,v,x,y,way,L,w,h,low=.1,bend=0.,sharp=True):
    """height of one spike from x, y towards `way`, and how near its tip"""
    s=(u-x)*math.cos(way)+(v-y)*math.sin(way); p=-(u-x)*math.sin(way)+(v-y)*math.cos(way)-bend*s*s; f=np.clip(1-s/L,0,1); hw=w*f**.8+1e-4
    k=np.abs(p)/hw; top=(1-k) if sharp else np.sqrt(np.clip(1-k*k,0,1)); on=(s>0)&(s<L)&(k<1)
    return np.where(on,low+(h-low*.4)*f**.6*top,-9.),np.where(on,1-f,0.)
def border(i,u,v,P):
    """what grows on the edge: height, tips, and vines"""
    rng=np.random.default_rng(seed*11+i); Z=-9.+0*u; tip=0*u; vine=0*u; a=.86
    def add(q):
        nonlocal Z,tip; tip=np.where(q[0]>Z,q[1],tip); Z=np.maximum(Z,q[0])
    if SKIN=='thorns': # two stems that twist round the edge
        for turn in range(2):
            th=np.arctan2(v,u); m=np.maximum(np.abs(u),np.abs(v)); rr=.16; q=np.hypot(np.maximum(np.abs(u)-(a-.07-rr),0),np.maximum(np.abs(v)-(a-.07-rr),0))+np.minimum(np.maximum(np.abs(u)-(a-.07-rr),np.abs(v)-(a-.07-rr)),0)-rr
            along=np.where(np.abs(u)>np.abs(v),v*np.sign(u),-u*np.sign(v)+2)+np.where(np.where(np.abs(u)>np.abs(v),u,v)<0,4,0)
            ph=along*math.pi*2.25+turn*math.pi+.5*hills(P,2,seed+80+turn,2); off=.048*np.sin(ph); t=(.047+.01*hills(P,5,seed+82,2)); d=np.abs(q-off)/t
            h=.17+.035*np.cos(ph)+.075*np.sqrt(np.clip(1-d*d,0,1)); on=d<1; vine=np.where(on&(h>Z),1.,vine); Z=np.maximum(Z,np.where(on,h,-9))
    n={'spikes':4,'thorns':6,'fangs':7}[SKIN]
    for side in range(4):
        way=side*math.pi/2; c,s=math.cos(way),math.sin(way)
        for k in range(n):
            t=((k+.5)/n*2-1)*.74+rng.uniform(-.03,.03); j=rng.uniform
            if SKIN=='spikes': b,L,w,h,lean,bend=a-.1,.33+j(-.03,.02),.105,.27,j(-.06,.06),0
            elif SKIN=='thorns': b,L,w,h,lean,bend=a-.06,.24+j(-.07,.05),.04,.2,j(-.75,.75),j(-1.5,1.5)
            else: b,L,w,h,lean,bend=a-.08,.29+j(-.13,.02),.075+j(-.015,.015),.24,j(-.22,.22),j(-.7,.7)
            add(spine(u,v,c*b-s*t,s*b+c*t,way+lean,L,w,h,.1,bend,SKIN!='fangs'))
            if SKIN=='thorns' and k%2==0: add(spine(u,v,c*(b-.03)-s*(t+.1),s*(b-.03)+c*(t+.1),way+math.pi+lean,.13,.034,.24,.17,bend))
        d=way+math.pi/4
        if SKIN!='thorns': add(spine(u,v,.71*math.copysign(1,math.cos(d)),.71*math.copysign(1,math.sin(d)),d,.46 if SKIN=='spikes' else .4,.115 if SKIN=='spikes' else .09,.3,.1,0,SKIN!='fangs'))
    return Z,tip,vine
def face(i,tile,mat,n=300):
    v,u=np.meshgrid(np.linspace(-1,1,n)*(E if SPIKY else 1),np.linspace(-1,1,n)*(E if SPIKY else 1),indexing='ij')
    if CUBE: # a whole die: noise follows the solid, so that the faces meet
        ax,up,out=np.array(SIDES[i],float); flat=u[...,None]*ax+v[...,None]*up+out; core=np.clip(flat,-.8,.8); way=flat-core; way/=np.linalg.norm(way,axis=-1,keepdims=True); base=core+.2*way
    P=base+seed*.37 if CUBE else np.stack([u+i*3.7,v,0*u+seed*.37],-1); r=.34 if SKIN=='flesh' else .3
    edge=.88 if SPIKY else 1; r=.2 if SPIKY else r
    qx,qy=np.abs(u)-(edge-r),np.abs(v)-(edge-r)
    ins=r-np.hypot(np.maximum(qx,0),np.maximum(qy,0))-np.minimum(np.maximum(qx,qy),0)
    big,fine=hills(P,1.7,seed,4),hills(P,8,seed+1,3)
    ins=ins-CFG['c']*.35*soft(.1,.6,hills(P,3.2,seed+2,3))  # bitten outline
    soft_=SKIN=='flesh'; ins=ins+(.075*hills(P,1.7,seed+31,3)-.045 if soft_ else 0); e=np.clip(ins/(.26 if soft_ else .17),0,1); z=(.25 if soft_ else .2)*np.sqrt(np.clip(1-(1-e)**2,0,1))
    if FULL: ins=0*u+1; z=0*u+.2
    if CUBE: ins=1-np.maximum(np.abs(u),np.abs(v))+.02; z=0*u
    rim=soft(.32,.02,ins)
    chip=soft(.12,.4,hills(P,3.6,seed+3,4))*rim
    z=z+CFG['d']*big+.008*fine-CFG['c']*.7*chip
    fr=0*u
    if CFG['f']:
        w=.012*hills(P,2.5,seed+9,2); g=ins+w
        at=.17 if SPIKY else .27; groove=np.exp(-((g-at)/.018)**2); fr=soft(at-.005,at-.02,g); z=z-.05*groove-.035*soft(at,at+.03,g)
    stud=0*u; pat=0*u; det=0*u
    z0=z; FL=0*u
    if SKIN=='serpent': # scales laid like tiles, larger down the middle
        w,h=.25,.13; wu,wv=u+.035*hills(P,1.5,seed+70,2),v+.035*hills(P,1.5,seed+71,2); top=0*u; line=1+0*u; reach=1.45*h
        for k in range(-2,3): # each row lies over the one below it
            row=np.floor(wv/h)+k; cx=np.where(row%2==0,0,.5); x=wu/w-np.round(wu/w-cx)-cx; y=row*h-wv; q=np.hypot(x/.56,np.maximum(y,0)/reach); on=(y>-.75*h)&(y<reach)&(q<1)
            t=np.clip(y/reach+.35,0,1); top=np.where(on,.25+.75*t+.25*soft(.16,0,np.abs(x)),top); line=np.where(on,soft(.8,1.,q),line)
        pat=line; det=np.clip(top-.75,0,1)*2*(1-line); z=z+.05*top*(1-line)-.02*line
    if SKIN=='sultan': # tiles of eight-pointed stars, joined in brass
        cell=.5; x,y=np.mod(u/cell+.5,1)-.5,np.mod(v/cell+.5,1)-.5; ds=np.minimum(np.maximum(np.abs(x),np.abs(y)),(np.abs(x)+np.abs(y))/math.sqrt(2))-.33
        x2,y2=np.mod(u/cell,1)-.5,np.mod(v/cell,1)-.5; dq=np.maximum(np.abs(x2),np.abs(y2))-.13; dl=np.abs(ds)
        dl=np.minimum(dl,np.abs(1-.075-np.maximum(np.abs(u),np.abs(v)))/cell); rd=np.hypot(u,v); plain=not tile.isdigit() and tile!='blank'; dl=np.where(rd<.9,np.abs(rd-.885)/cell,dl) if plain else dl; ds=np.where(rd<.885,1.,ds) if plain else ds; pat=soft(.045,.028,dl); det=soft(.01,-.01,ds)*(1-pat); crk=soft(.025,0,np.abs(hills(P,2.4,seed+74,3)))*(1-pat); z=z+.03*pat-.015*crk; pat,det=pat*(1-fr),det*(1-fr)
    if SKIN=='trench': # planks, an iron strap at both ends, mud
        hh=.5; wv=v+.012*hills(P,1.5,seed+70,2); g=np.abs(np.mod(wv/hh+.5,1)-.5)*hh; pat=soft(.028,.006,g); no=np.floor(wv/hh+.5)
        grain=hills(np.stack([u*.7+no*3.1,v*9,0*u+seed],-1),1.3,seed+72,4); z=z-.085*pat+.028*grain+.02*np.sin(no*2.7+i); crk=soft(.07,.0,np.abs(hills(np.stack([u*.5+no*5.3,v*5,0*u],-1),1.5,seed+73,2)))*.8; z=z-.03*crk
        band=soft(.8,.785,1-np.abs(u)+.6); fr=np.where(np.abs(u)>.79,1.,0.); z=z+.035*fr*soft(.79,.81,np.abs(u))+fr*(.085*pat-.02*grain)
        for x in(-.89,.89):
            for y in(-.75,-.25,.25,.75): q=np.hypot(u-x,v-y); z+=.045*np.sqrt(np.clip(1-(q/.05)**2,0,1)); stud=np.maximum(stud,soft(.055,.045,q))
        det=soft(-.35,-.8,v+.35*hills(P,2.2,seed+75,3))*(1-0*fr); z=z+.03*det*(1+hills(P,6,seed+76,2))*.6
    if SKIN=='relic': # vellum with a prayer in a hurried hand, under candle wax
        ln=.155; wv=v+.012*np.sin(u*3+i); g=np.mod(wv/ln,1)-.5; no=np.floor(wv/ln); hand=hills(np.stack([u*9+no*7.7,g*2.2,0*u+i],-1),1.5,seed+72,2); word=hills(np.stack([u*2.6+no*11.3,0*u,0*u+i],-1),1.5,seed+73,1)
        pat=soft(.13,.03,np.abs(hand))*soft(.36,.24,np.abs(g))*soft(-.28,-.16,word)*soft(.86,.8,np.abs(u))*soft(.86,.8,np.abs(v)); crk=soft(.03,0,np.abs(hills(P,1.0,seed+74,3)))*.5; z=z-.02*crk+.03*hills(P,2.6,seed+77,2)
        d2=(1-v)-.12-.05*hills(P,2.2,seed+78,2); rg=np.random.default_rng(seed*5+i)
        for _ in range(8):
            x0,L,w=rg.uniform(-.92,.92),rg.uniform(.2,1.)**1.8*.95+.1,rg.uniform(.035,.07); top=1-v; wide=w*(1+.35*np.exp(-((top-L)/.09)**2)+1.2*np.exp(-top/.1)); q=np.where(top>L,np.hypot(u-x0,top-L),np.abs(u-x0+.01*np.sin(v*9)))-wide; k=.07; hq=np.maximum(k-np.abs(d2-q),0)/k; d2=np.minimum(d2,q)-hq*hq*k*.25
        det=soft(.008,-.012,d2); z=z+.085*np.sqrt(np.clip(-d2/.07,0,1))
    dz=z-z0; z=z0
    if CFG.get('rivet'):
        for x in(-.8,.8):
            for y in(-.8,.8):
                q=np.hypot(u-x,v-y); z+=.05*np.sqrt(np.clip(1-(q/.075)**2,0,1)); stud=np.maximum(stud,soft(.08,.07,q))
    crk=0*u
    if CFG['k']:
        for s,t in((1.1,40),(2.0,47)):
            c=np.abs(hills(P,s,seed+t,4)); crk=np.maximum(crk,soft(.035 if s<2 else .03,.0,c)*soft(-.15,.25,hills(P,.9,seed+t+1,2)))
        z=z-CFG['k']*crk
    if CFG.get('boil'):
        rng=np.random.default_rng(seed+i)
        for _ in range(16):
            x,y,s=rng.uniform(-.85,.85),rng.uniform(-.85,.85),rng.uniform(.04,.11); q=np.hypot(u-x,v-y); b=np.sqrt(np.clip(1-(q/s)**2,0,1)); z+=.045*b; stud=np.maximum(stud,b)
    if SKIN=='flesh': # bundles of muscle, the sinew and fat between them, the grain along them
        a=.45+.5*math.sin(i*2.3+1); wx,wy=u+.16*hills(P,.9,seed+50,2),v+.16*hills(P,.9,seed+51,2); al,ac=math.cos(a)*wx+math.sin(a)*wy,-math.sin(a)*wx+math.cos(a)*wy
        q=np.stack([al*.55,ac*1.9,P[...,2]],-1); b1=np.abs(hills(q,1.25,seed+52,2)); b2=np.abs(hills(q,2.6,seed+53,2)); thick=soft(-.2,.5,hills(P,.8,seed+54,2))
        seam=soft(.035+.13*thick,.0,b1); thin=soft(.11,0,b2)*.55*soft(-.3,.5,hills(P,1.6,seed+59,2)); fat=np.maximum(seam*(.25+.75*thick),0)
        g=np.stack([al*1.1,ac*13,P[...,2]],-1); grain=.62*hills(g,1.,seed+55,3)+.55*hills(g*np.array([1.6,2.6,1]),1.,seed+60,2)
        z=z+.075*np.minimum(b1,.6)+.03*np.minimum(b2,.5)+.024*grain*(1-.75*fat)+.02*fat-.028*thin*(1-fat)
        rot=soft(.12,.5,hills(P,.95,seed+56,4)); z=z-.05*rot*soft(0,.4,hills(P,5,seed+57,3))
        stud=fat; crk=thin; chip=rot; fr=soft(-.6,.6,grain)
    if SKIN in('hide','brimstone'): # creased skin of something that should not be alive
        wx,wy=u+.1*hills(P,1.6,seed+50,2),v+.1*hills(P,1.6,seed+51,2); q=np.stack([wx,wy,P[...,2]],-1)
        rg=np.random.default_rng(seed*3+i); pts=np.stack(np.meshgrid(np.arange(-5,6),np.arange(-5,6)),-1).reshape(-1,2)*.24+rg.uniform(-.1,.1,(121,2)); f1=f2=9+0*u
        for a_,b_ in pts: dd=np.hypot(wx-a_,wy-b_); f2=np.where(dd<f1,f1,np.minimum(f2,dd)); f1=np.minimum(f1,dd)
        gap=f2-f1; fold=soft(.05,.0,gap); z=z+.06*np.sqrt(np.clip(gap/.2,0,1))+.02*hills(P,7,seed+53,3)-.03*soft(.07,0,np.abs(hills(q,3.4,seed+54,2))); crk=fold; fr=soft(0,.16,gap)
    if SKIN=='poison': z=z+.03*hills(P,5,seed+50,4)-.11*soft(.12,.6,hills(P,3.4,seed+51,3)) # eaten by acid
    if SKIN=='altar': z=z+.03*hills(P,5,seed+50,4)-.05*soft(.1,.5,hills(P,2.4,seed+51,3))
    ink=0*u; lip=0*u; dark=0*u; calm=0*u
    if tile.isdigit():
        core=0*u
        for x,y in PL[int(tile)]:
            q0=np.hypot(u-(x/50-1),v+(y/50-1)); core=np.maximum(core,soft(.205,.03,q0+.03*hills(P,7,seed+61,3)))
            q=np.hypot(u-(x/50-1),v+(y/50-1))+(.05*hills(P,4,seed+5,3) if SKIN=='flesh' else .014*hills(P,6,seed+5,2))
            k=soft(.215,.165,q); ink=np.maximum(ink,k); lip=np.maximum(lip,np.exp(-((q-.232)/.022)**2))
            z=z-CFG['pit']*(soft(.21,.07,q) if CFG['pit']>0 else np.sqrt(np.clip(1-(q/.2)**2,0,1)))
            stud=stud*(1-soft(.3,.2,q)*(SKIN!='flesh'))
            if MORE: flat=soft(.27,.2,q); FL=np.maximum(FL,flat); pat=pat*(1-flat); det=det*(1-flat); crk=crk*(1-flat)
            if SKIN=='trench': rg_=np.exp(-((q-.15)/.012)**2)+np.exp(-((q-.066)/.01)**2); z=z-.035*rg_-.012*soft(.06,.03,q); lip=np.maximum(lip,rg_*.0); crk=np.maximum(crk,rg_)
            if SKIN=='relic': uu,vv=u-(x/50-1),v+(y/50-1); cr=np.maximum(soft(.026,.014,np.abs(uu))*soft(.12,.105,np.abs(vv)),soft(.026,.014,np.abs(vv-.03))*soft(.085,.07,np.abs(uu))); z=z-.05*cr+.045*np.exp(-((q-.17)/.022)**2); crk=np.maximum(crk,cr)
        z=z+(.022*hills(P,7,seed+58,2) if SKIN=='flesh' else .018)*lip
    elif tile!='blank':
        ink,rel,_,dark=symbol(tile,u,v); cut=abs(CFG['pit'])*.62
        z=z*(1-.0)+(.2 if CUBE else .27)*rel*(1 if rel.max()>0 else 0)-(cut*.8)*dark if rel.max()>0 else z
        z=z-cut*ink*(1-dark)*(rel<=0); calm=soft(.98,.72,np.hypot(u,v))
        stud=stud*(1-(.55 if SKIN=='flesh' else 1)*soft(.95,.75,np.maximum(np.abs(u),np.abs(v))))
        crk=crk*.35
        if MORE: flat=np.maximum(soft(0,.5,ink),dark); FL=flat; pat=pat*(1-flat); det=det*(1-np.maximum(flat,soft(.8,.6,np.hypot(u,v)))); crk=crk*(1-flat)
    z=z+dz*(1-FL)
    if CUBE: calm=np.maximum(calm,.93)
    rng=np.random.default_rng(seed*7+i); d=(1-v)-.07-.07*hills(P,2.2,seed+22,2); wav=u+.022*hills(P,2.6,seed+23,2)
    DEMON=SKIN in('gore','hide','altar','brimstone','poison','fire')
    if DEMON: d=(1-v)-(.12 if COAT else .3 if SKIN=='gore' else .26 if SKIN=='poison' else .16)-.16*hills(P,1.7,seed+22,2)
    for n_ in range(9 if DEMON else 6):
        x0,L,w=rng.uniform(-.88,.88),rng.uniform(.25,1.)**1.6*1.25,rng.uniform(.018,.04); top=1-v
        if DEMON and n_==0: wav=u+.06*hills(P,1.4,seed+23,2)+.02*hills(P,4,seed+24,2)
        if DEMON: x0=(n_+.5)/9*1.9-.95+rng.uniform(-.09,.09); L=rng.uniform(.3,1.)**1.5*(1.05 if COAT else 1.75); w=rng.uniform(.022,.055)
        wide=w*(1+.55*np.exp(-((top-L)/.08)**2)+1.6*np.exp(-top/.09))
        q=np.where(top>L,np.hypot(wav-x0,top-L),np.abs(wav-x0))-wide
        k=.05; h=np.maximum(k-np.abs(d-q),0)/k; d=np.minimum(d,q)-h*h*k*.25
    if SKIN=='fire': # tongues that rise from the lower edge
        up_=1+v; d=9+0*u
        for n_ in range(13):
            x0=(n_+.5)/13*2-1+rng.uniform(-.07,.07); L=rng.uniform(.45,1.)**1.2*1.2*(1-.25*abs(x0)); w=rng.uniform(.09,.17); ph=rng.uniform(0,6.3)
            t_=np.clip(up_/L,0,1); mid=x0+(.05+.05*t_)*np.sin(up_*5.2+ph)*t_+.05*(hills(P,2.4,seed+n_,2)-.5)
            d=np.minimum(d,np.abs(u-mid)-w*(1-t_)**.75*(1+.25*np.sin(up_*7+ph*2))+np.where(up_>L,1,0))
    drip=soft(.012,-.014,d) if SKIN!='fire' else soft(.03,-.05,d)
    if DEMON: crk=crk*(1-drip); stud=np.clip(-d/.06,0,1); chip=chip*(1-drip)
    if not tile.isdigit() and tile!='blank': away=1-.95*soft(SIZE+.06,SIZE-.1,np.hypot(u,v)); drip=drip*away; stud=stud*away if DEMON else stud
    if FULL: drip=drip if SKIN=='blood' else drip*0
    if SKIN=='relic': drip=drip*0
    z=z+(.085*np.sqrt(np.clip(-d/.075,0,1))*(1-ink)*drip if DEMON else .02*drip*(1-ink))
    if SKIN=='fire': vee=np.clip((1+v)/1.5,0,1)
    if SKIN=='poison': # it boils
        for n_ in range(26):
            bx,by,br=rng.uniform(-.9,.9),1-rng.uniform(.02,1.)**1.7*1.1,rng.uniform(.018,.06); q=np.hypot(u-bx,v-by)/br; z=z+br*.95*np.sqrt(np.clip(1-q*q,0,1))*drip*(1-ink)
    tip=vine=0*u
    if MORE: tip,vine=det,pat
    if SKIN=='fire': vine=np.clip((1-vee)**1.1*(.55+.6*np.clip(-d/.11,0,1)),0,1)
    if DEMON and tile!='blank': tip=core if tile.isdigit() else ink*(.34+.34*hills(P,4.5,seed+62,4))
    if SPIKY:
        Z,tip,vine=border(i,u,v,P); Z=Z+.012*hills(P,9,seed+90,3); z=np.where(ins>0,z,-9); up=Z>z; tip,vine=tip*up,vine*up; grown=up&(Z>-1); z=np.maximum(z,Z)
        ins=np.where(z>-1,1.,-1.); z=np.maximum(z,-.02); keep=1-grown*1.; ink,dark,chip,crk,drip,lip,fr,rim=(q*keep for q in(ink,dark,chip,crk,drip,lip,fr,rim)); stud=np.where(grown,1.,stud*0)
    X=base+way*z[...,None] if CUBE else np.stack([u+i*2*E,v,z],-1); idx=np.arange(n*n).reshape(n,n)
    qd=np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1).reshape(-1,4); qd=qd[(ins.ravel()[qd]>0).all(1)]
    me=bpy.data.meshes.new('f'); me.vertices.add(n*n); me.vertices.foreach_set('co',X.reshape(-1).astype(np.float32))
    me.loops.add(qd.size); me.loops.foreach_set('vertex_index',qd.reshape(-1).astype(np.int32)); me.polygons.add(len(qd)); me.polygons.foreach_set('loop_start',np.arange(0,qd.size,4,dtype=np.int32))
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',[True]*len(qd))
    for k,x in dict(calm=calm,dark=dark*(1-ink),drip=drip,ink=ink,chip=chip,rim=rim,frame=fr,stud=stud,crack=crk,lip=lip,tip=tip,vine=vine).items():
        me.attributes.new(k,'FLOAT','POINT').data.foreach_set('value',np.clip(x,0,1).ravel().astype(np.float32))
    me.materials.append(mat); o=bpy.data.objects.new('f',me); scene.collection.objects.link(o)

m=Nodes(SKIN); A={k:m.painted(k) for k in('calm','dark','drip','ink','chip','rim','frame','stud','crack','lip','tip','vine')}
bl,fi=m.noise(1.6,9,.66,.7),m.noise(9,10,.72)
BLACK=(.004,.003,.003)
glow=None
if SKIN=='bone':
    c=m.ramp(bl,(.32,(.17,.095,.04)),(.5,(.4,.29,.165)),(.7,(.66,.54,.36))); c=m.mix(.5,c,m.ramp(fi,(.3,.4),(.65,1.)),'MULTIPLY')
    c=m.mix(m.times(A['rim'],.75),c,(.1,.045,.02)); c=m.mix(A['chip'],c,(.16,.09,.045)); c=m.mix(A['crack'],c,(.02,.008,.005))
    c=m.mix(m.times(A['drip'],.88),c,(.05,.006,.004)); c=m.mix(m.times(A['lip'],.8),c,(.13,.02,.01)); c=m.mix(A['ink'],c,(.012,.002,.001)); c=m.mix(A['dark'],c,BLACK); m.set(Base_Color=c,Roughness=.5); m.bump(fi,.45,.04)
elif SKIN in('iron','brass'):
    sc=m.noise(5,10,.78,.4)
    if SKIN=='iron':
        c=m.ramp(sc,(.3,(.025,.027,.03)),(.7,(.2,.205,.21))); rust=m.ramp(bl,(.55,0.),(.7,1.)); c=m.mix(rust,c,(.2,.055,.015)); worn=(.34,.335,.32); inkc=(.8,.77,.68)
    else:
        c=m.ramp(sc,(.3,(.16,.075,.015)),(.7,(.42,.22,.045))); rust=m.ramp(bl,(.52,0.),(.66,.95)); c=m.mix(rust,c,(.03,.017,.01)); worn=(.78,.5,.17); inkc=BLACK
    c=m.mix(m.times(A['drip'],.85),c,(.008,.006,.005)); 
    c=m.mix(m.times(A['frame'],m.ramp(fi,(.4,.0),(.62,.8))),c,worn); c=m.mix(m.times(A['stud'],.8),c,worn); c=m.mix(m.times(A['lip'],.8),c,worn if SKIN=='brass' else (.01,.01,.01)); c=m.mix(A['ink'],c,inkc)
    c=m.mix(A['dark'],c,BLACK); m.set(Base_Color=c,Metallic=m.mix(rust,(.95,)*3,(.25,)*3),Roughness=m.ramp(sc,(.3,.3),(.7,.58))); m.bump(sc,.4,.05)
elif SKIN=='serpent':
    # (scales)
    # wet black-green scales, sick yellow at their edges, gold hammered in
    sh=m.ramp(m.noise(1.4,6,.6,1.2),(.35,(.008,.026,.018)),(.52,(.022,.07,.035)),(.7,(.06,.035,.06))); c=m.mix(m.times(A['tip'],.6),sh,(.17,.2,.07)); c=m.mix(A['vine'],c,(.002,.003,.002)); c=m.mix(m.times(A['rim'],.6),c,(.02,.02,.008))
    gold=m.ramp(fi,(.32,(.12,.05,.012)),(.64,(.72,.42,.11))); c=m.mix(m.times(A['drip'],.85),c,(.05,.003,.003)); c=m.mix(m.times(A['lip'],.8),c,(.004,.004,.004)); c=m.mix(A['ink'],c,gold); c=m.mix(A['dark'],c,BLACK)
    m.set(Base_Color=c,Metallic=m.times(A['ink'],.9),Roughness=m.ramp(fi,(.3,.2),(.7,.42))); m.bump(fi,.2,.04)
elif SKIN=='sultan':
    # glazed tiles, crazed and sooty, in brass
    gl=m.mix(m.ramp(bl,(.42,.0),(.62,.75)),m.ramp(fi,(.3,(.008,.035,.05)),(.7,(.02,.15,.165))),(.012,.02,.028)); st=m.ramp(fi,(.3,(.012,.014,.03)),(.7,(.03,.04,.1))); c=m.mix(A['tip'],st,gl); c=m.mix(m.times(A['crack'],.8),c,(.004,.005,.006))
    brass=m.mix(m.ramp(bl,(.45,0.),(.66,.8)),m.ramp(fi,(.32,(.14,.075,.02)),(.66,(.6,.38,.12))),(.03,.03,.02)); goldy=m.mix(1.,m.mix(1.,A['vine'],A['frame'],'LIGHTEN'),A['ink'],'LIGHTEN'); c=m.mix(goldy,c,brass); c=m.mix(m.times(A['drip'],.9),c,(.05,.004,.003)); c=m.mix(m.times(A['lip'],.8),c,(.004,.006,.008)); c=m.mix(A['ink'],c,m.ramp(fi,(.32,(.2,.11,.03)),(.62,(.78,.52,.18)))); c=m.mix(A['chip'],c,(.03,.025,.02)); c=m.mix(A['dark'],c,BLACK)
    m.set(Base_Color=c,Metallic=m.times(goldy,.92),Roughness=m.mix(goldy,(.22,)*3,(.38,)*3)); m.bump(fi,.2,.04)
elif SKIN=='relic':
    # vellum from a pilgrim's coat, sealed in red, under tallow
    c=m.ramp(bl,(.32,(.13,.075,.035)),(.5,(.36,.25,.13)),(.7,(.56,.43,.25))); c=m.mix(.4,c,m.ramp(fi,(.3,.4),(.65,1.)),'MULTIPLY'); c=m.mix(m.times(A['rim'],.9),c,(.035,.014,.007)); c=m.mix(A['chip'],c,(.02,.01,.006)); c=m.mix(m.times(A['vine'],.88),c,(.03,.012,.008))
    c=m.mix(A['crack'],c,(.05,.02,.01)); c=m.mix(A['tip'],c,m.ramp(fi,(.3,(.5,.4,.24)),(.7,(.78,.7,.5)))); c=m.mix(m.times(A['lip'],.6),c,(.07,.012,.008)); wax=m.mix(A['crack'],m.ramp(fi,(.3,(.13,.004,.004)),(.7,(.34,.014,.011))),(.05,.002,.002)); c=m.mix(A['ink'],c,wax); c=m.mix(A['dark'],c,(.02,.001,.001))
    m.set(Base_Color=c,Roughness=m.mix(m.mix(1.,A['tip'],A['ink'],'LIGHTEN'),(.75,)*3,(.33,)*3)); m.bump(fi,.25,.04)
elif SKIN=='trench':
    # duckboards out of the mud, with the ends of spent cartridges driven in
    wood=m.ramp(fi,(.3,(.022,.015,.01)),(.68,(.15,.105,.07))); c=m.mix(m.ramp(bl,(.45,0.),(.65,.7)),wood,(.06,.06,.048)); c=m.mix(A['crack'],c,(.006,.004,.003)); c=m.mix(A['vine'],c,BLACK); steel=m.mix(m.ramp(bl,(.42,0.),(.6,1.)),m.ramp(fi,(.3,(.03,.03,.032)),(.7,(.17,.165,.16))),(.17,.05,.016)); c=m.mix(A['frame'],c,steel); c=m.mix(m.times(A['stud'],.8),c,(.26,.24,.21))
    c=m.mix(m.times(A['tip'],m.ramp(fi,(.36,.35),(.55,.95))),c,(.062,.04,.024)); c=m.mix(m.times(A['drip'],.85),c,(.055,.004,.003)); c=m.mix(m.times(A['lip'],.8),c,(.01,.007,.005)); brass=m.ramp(m.noise(5,10,.78,.4),(.32,(.2,.1,.025)),(.66,(.68,.42,.13))); c=m.mix(A['ink'],c,m.mix(A['crack'],brass,(.02,.01,.004))); c=m.mix(A['dark'],c,BLACK)
    m.set(Base_Color=c,Metallic=m.mix(1.,m.times(A['ink'],.92),m.times(A['frame'],.5),'LIGHTEN'),Roughness=m.mix(A['ink'],(.72,)*3,(.36,)*3)); m.bump(fi,.6,.05)
elif SKIN=='spikes':
    # black iron of a trench club: the spikes worn bright, with old blood on the points
    sc=m.noise(5,10,.78,.4); c=m.ramp(sc,(.3,(.012,.012,.014)),(.7,(.1,.1,.105))); rust=m.ramp(bl,(.5,0.),(.68,1.)); c=m.mix(m.times(rust,.85),c,(.12,.028,.01))
    c=m.mix(m.times(A['frame'],m.ramp(fi,(.42,.0),(.64,.7))),c,(.3,.28,.25)); c=m.mix(m.times(A['stud'],m.ramp(fi,(.3,.35),(.6,1.))),c,(.36,.34,.32)); gore=m.times(m.ramp(A['tip'],(.3,0.),(.62,1.)),m.ramp(bl,(.38,.35),(.52,1.))); c=m.mix(gore,c,(.2,.006,.005))
    c=m.mix(m.times(A['drip'],.9),c,(.05,.004,.003)); c=m.mix(m.times(A['lip'],.8),c,(.01,.01,.01)); c=m.mix(A['ink'],c,m.ramp(fi,(.3,(.3,.285,.25)),(.62,(.66,.63,.55)))); c=m.mix(A['dark'],c,BLACK)
    m.set(Base_Color=c,Metallic=m.mix(m.mix(1.,rust,gore,'LIGHTEN'),(.95,)*3,(.2,)*3),Roughness=m.ramp(sc,(.3,.36),(.7,.6))); m.bump(sc,.4,.05)
elif SKIN=='thorns':
    # an old bone relic in a crown of thorns
    c=m.ramp(bl,(.32,(.12,.07,.035)),(.5,(.33,.24,.14)),(.7,(.56,.45,.3))); c=m.mix(.5,c,m.ramp(fi,(.3,.4),(.65,1.)),'MULTIPLY'); c=m.mix(m.times(A['rim'],.85),c,(.06,.008,.005)); c=m.mix(A['chip'],c,(.13,.07,.035)); c=m.mix(A['crack'],c,(.02,.008,.005))
    c=m.mix(m.times(A['drip'],.92),c,(.085,.004,.003)); c=m.mix(m.times(A['lip'],.8),c,(.13,.02,.01)); c=m.mix(A['ink'],c,(.012,.002,.001)); c=m.mix(A['dark'],c,BLACK)
    wood=m.ramp(fi,(.3,(.014,.008,.005)),(.7,(.115,.062,.032))); c=m.mix(A['stud'],c,wood); c=m.mix(m.ramp(A['tip'],(.12,0.),(.6,.9)),c,(.42,.27,.13)); c=m.mix(m.ramp(A['tip'],(.62,0.),(.85,.95)),c,(.22,.007,.005))
    m.set(Base_Color=c,Roughness=.55); m.bump(fi,.6,.05)
elif SKIN=='fangs':
    # black hide with teeth growing out of raw gums
    c=m.ramp(fi,(.3,(.012,.007,.007)),(.7,(.085,.04,.034))); c=m.mix(m.ramp(bl,(.5,0.),(.7,.7)),c,(.05,.012,.014)); gum=m.mix(m.ramp(bl,(.42,.75),(.6,0.)),m.ramp(fi,(.3,(.05,.005,.006)),(.7,(.2,.028,.025))),(.025,.004,.006)); c=m.mix(m.times(A['frame'],.95),c,gum); c=m.mix(m.times(A['drip'],.8),c,(.07,.003,.003))
    c=m.mix(m.times(A['lip'],.9),c,gum); tooth=m.ramp(fi,(.3,(.27,.17,.08)),(.65,(.62,.52,.36))); c=m.mix(A['ink'],c,tooth); c=m.mix(A['dark'],c,BLACK); c=m.mix(A['stud'],c,m.mix(m.ramp(A['tip'],(.12,1.),(.42,0.)),tooth,(.12,.02,.012)))
    m.set(Base_Color=c,Roughness=m.ramp(bl,(.4,.2),(.6,.45))); m.bump(fi,.4,.05)
elif SKIN=='blood':
    c=m.ramp(bl,(.3,(.05,.002,.002)),(.52,(.22,.008,.006)),(.72,(.42,.018,.01))); c=m.mix(m.times(A['drip'],.95),c,(.012,.0008,.0008)); c=m.mix(A['crack'],c,(.01,.001,.001)); c=m.mix(A['ink'],c,m.ramp(fi,(.34,(.12,.05,.015)),(.62,(.86,.55,.24))))
    c=m.mix(A['dark'],c,BLACK); m.set(Base_Color=c,Metallic=m.times(A['ink'],.75),Roughness=m.ramp(fi,(.3,.2),(.7,.42))); m.bump(fi,.3,.05)
elif SKIN=='obsidian':
    v=m.ramp(m.noise(1.3,9,.62,2.2),(.47,0.),(.5,1.),(.53,0.)); c=m.mix(m.times(v,.5),(.007,.006,.009),(.1,.03,.035)); c=m.mix(m.times(A['chip'],.5),c,(.05,.045,.055))
    c=m.mix(A['ink'],c,(.1,.0,.0)); c=m.mix(A['dark'],c,BLACK); m.set(Base_Color=c,Roughness=m.ramp(fi,(.3,.08),(.7,.24))); glow=(m.times(A['ink'],m.ramp(m.noise(3.1,8,.7,.8),(.34,.12),(.66,1.))),None,1.25); m.bump(bl,.15,.05)
elif SKIN=='marble':
    v=m.ramp(m.noise(1.1,12,.6,1.7),(.43,0.),(.5,1.),(.56,0.)); c=m.ramp(bl,(.3,(.36,.33,.3)),(.65,(.7,.66,.59))); c=m.mix(m.times(v,.65),c,(.11,.09,.085))
    c=m.mix(m.times(A['rim'],.45),c,(.13,.09,.06)); c=m.mix(A['chip'],c,(.4,.35,.29)); gold=m.ramp(A['crack'],(.12,0.),(.35,1.)); c=m.mix(m.times(A['drip'],.9),c,(.07,.005,.004)); c=m.mix(gold,c,(.9,.5,.12)); c=m.mix(A['lip'],c,(.9,.5,.12)); c=m.mix(A['ink'],c,(.014,.006,.004))
    c=m.mix(A['dark'],c,BLACK); m.set(Base_Color=c,Metallic=m.mix(A['ink'],m.mix(A['lip'],gold,(1.,)*3),(0.,)*3),Roughness=.3); m.bump(fi,.12,.03)
elif SKIN=='flesh':
    # dark muscle going brown where air got to it, ivory sinew, grey-green rot with black in it
    c=m.ramp(A['frame'],(.12,(.04,.003,.004)),(.5,(.17,.012,.011)),(.88,(.36,.05,.036))); ox=m.ramp(m.noise(1.0,6,.6,.8),(.42,0.),(.62,.8)); c=m.mix(ox,c,m.ramp(A['frame'],(.2,(.03,.008,.005)),(.8,(.13,.04,.022))))
    c=m.mix(m.times(A['crack'],.8),c,(.035,.003,.004)); ft=m.ramp(fi,(.3,(.3,.17,.085)),(.7,(.56,.42,.25))); c=m.mix(m.ramp(A['stud'],(.12,0.),(.6,.88)),c,ft)
    c=m.mix(m.times(A['chip'],.85),c,m.ramp(bl,(.35,(.012,.013,.008)),(.55,(.075,.07,.03)),(.75,(.13,.12,.06)))); c=m.mix(m.times(A['rim'],.4),c,(.03,.004,.004))
    c=m.mix(m.times(A['drip'],.9),c,(.035,.001,.002)); c=m.mix(m.times(A['lip'],.75),c,(.05,.003,.005)); c=m.mix(A['ink'],c,(.01,.0008,.001)); c=m.mix(A['dark'],c,BLACK)
    m.set(Base_Color=c,Roughness=m.ramp(bl,(.4,.36),(.55,.78)),Subsurface_Weight=.05,Subsurface_Scale=.04); m.bump(fi,.35,.04)
elif SKIN=='plague':
    c=m.ramp(fi,(.3,(.1,.12,.03)),(.7,(.33,.33,.12))); sp=m.ramp(m.noise(2.3,8,.62,1.4),(.5,0.),(.64,1.)); c=m.mix(sp,c,(.13,.035,.06)); vein=m.ramp(m.noise(2.1,6,.55,2.5),(.47,0.),(.5,1.),(.53,0.)); c=m.mix(m.times(vein,.7),c,(.07,.02,.07))
    c=m.mix(m.times(A['stud'],.85),c,(.62,.5,.12)); c=m.mix(m.times(A['drip'],.8),c,(.03,.012,.008)); c=m.mix(m.times(A['rim'],.6),c,(.03,.025,.012)); c=m.mix(A['lip'],c,(.4,.03,.025)); c=m.mix(A['ink'],c,(.018,.002,.003)); c=m.mix(A['dark'],c,BLACK); m.set(Base_Color=c,Roughness=m.ramp(bl,(.4,.18),(.65,.5)),Subsurface_Weight=.0); m.bump(fi,.6,.06)
elif SKIN=='lapis':
    c=m.ramp(m.noise(1.9,10,.68,1.2),(.3,(.003,.008,.06)),(.56,(.007,.026,.17)),(.8,(.05,.1,.27))); fl=m.ramp(m.noise(6.5,9,.75,1),(.62,0.),(.66,1.))
    g=m.ramp(fi,(.34,(.06,.03,.01)),(.68,(.8,.47,.12))); goldy=m.mix(1.,m.mix(1.,A['frame'],A['ink'],'LIGHTEN'),fl,'LIGHTEN'); c=m.mix(goldy,c,g); c=m.mix(m.times(A['drip'],.85),c,(.006,.005,.006)); c=m.mix(A['ink'],c,(.86,.55,.17)); c=m.mix(m.times(A['lip'],.8),c,(.005,.005,.012)); c=m.mix(m.times(A['chip'],.6),c,(.05,.035,.03))
    c=m.mix(A['dark'],c,BLACK); m.set(Base_Color=c,Metallic=m.times(goldy,.95),Roughness=.27); m.bump(fi,.15,.04)
elif SKIN in('gore','hide','altar','brimstone','poison','fire'):
    wet=m.mix(.55,m.ramp(A['stud'],(.0,(.018,.0005,.0005)),(.35,(.085,.0015,.001)),(1.,(.17,.003,.002))),m.ramp(bl,(.38,.25),(.62,1.)),'MULTIPLY')
    if SKIN=='gore': c=m.ramp(bl,(.3,(.012,.002,.002)),(.5,(.1,.004,.003)),(.7,(.3,.011,.006))); c=m.mix(.5,c,m.ramp(fi,(.3,.35),(.65,1.)),'MULTIPLY')
    if SKIN=='hide': c=m.mix(A['frame'],(.02,.002,.002),m.ramp(bl,(.3,(.09,.006,.006)),(.52,(.27,.014,.009)),(.72,(.42,.035,.02)))); c=m.mix(.6,c,m.ramp(fi,(.3,.35),(.65,1.)),'MULTIPLY')
    if SKIN=='brimstone': c=m.mix(A['frame'],(.01,.002,.002),m.ramp(bl,(.35,(.02,.008,.007)),(.62,(.1,.012,.008)),(.8,(.2,.014,.008)))); c=m.mix(.6,c,m.ramp(fi,(.3,.35),(.65,1.)),'MULTIPLY')
    if SKIN=='altar': c=m.ramp(fi,(.3,(.012,.01,.01)),(.7,(.05,.042,.04))); c=m.mix(m.ramp(bl,(.45,0.),(.62,.85)),c,(.075,.004,.003))
    if SKIN=='poison':
        wet=m.mix(.5,m.ramp(A['stud'],(.0,(.006,.022,.001)),(.35,(.034,.085,.003)),(1.,(.105,.205,.008))),m.ramp(bl,(.38,.35),(.62,1.)),'MULTIPLY')
        c=m.ramp(fi,(.3,(.007,.009,.006)),(.7,(.045,.05,.034))); c=m.mix(m.ramp(bl,(.45,0.),(.64,.8)),c,(.02,.055,.006))
    if SKIN=='fire': c=m.ramp(fi,(.3,(.006,.004,.003)),(.7,(.05,.036,.03))); wet=(.05,.012,.004)
    c=m.mix(m.times(A['rim'],.6),c,(.012,.002,.002) if SKIN!='poison' else (.004,.008,.002)); c=m.mix(A['chip'],c,(.02,.004,.004) if SKIN!='poison' else (.006,.012,.003)); c=m.mix(A['drip'],c,wet); c=m.mix(A['crack'],c,(.006,.0,.0)); c=m.mix(m.times(A['lip'],.8),c,(.03,.004,.002) if SKIN!='poison' else (.006,.03,.002)); c=m.mix(A['ink'],c,BLACK); c=m.mix(A['dark'],c,BLACK)
    m.set(Base_Color=c,Roughness=m.mix(A['drip'],(.55,)*3 if SKIN!='gore' else (.34,)*3,(.1,)*3)); m.bump(m.mix(A['drip'],fi,(.5,)*3),.5,.05)
    m.put(m.shader.inputs['Specular IOR Level'],m.mix(A['drip'],(.12,)*3,(.6,)*3))
    if COAT: m.put(m.shader.inputs['Alpha'],A['drip'])
    hot=m.times(A['ink'],m.times(m.ramp(A['tip'],(.0,.12),(.45,.6),(1.,1.)),m.ramp(m.noise(5,8,.75,.8),(.36,.45),(.56,1.))))
    if SKIN!='gore': hot=m.mix(1.,hot,m.times(m.times(A['crack'],m.mix(A['drip'],(1.,)*3,(0.,)*3)),m.ramp(bl,(.4,.3),(.58,.85)) if SKIN=='brimstone' else m.ramp(bl,(.5,.0),(.64,.42 if SKIN=='hide' else .75))),'LIGHTEN')
    if SKIN=='fire':
        fl=m.times(A['drip'],m.times(m.mix(A['ink'],m.ramp(A['vine'],(.0,.1),(.35,.27),(1.,.66)),(0.,)*3),m.ramp(fi,(.3,.62),(.62,1.)))); hot=m.mix(1.,hot,fl,'LIGHTEN')
        glow=(hot,m.ramp(hot,(.08,(.35,.008,.001)),(.3,(1,.09,.006)),(.6,(1,.33,.03)),(1.,(1,.78,.3))),1.5)
    else: glow=(hot,m.ramp(hot,(.1,(.6,.01,.002)),(.55,(1,.11,.012)),(1.,(1,.42,.1))),1.45) if SKIN!='poison' else (hot,m.ramp(hot,(.1,(.02,.16,.002)),(.55,(.13,.62,.01)),(1.,(.5,1,.13))),1.35)
elif SKIN=='ember':
    c=m.ramp(fi,(.3,(.006,.005,.005)),(.7,(.06,.05,.045))); hot=m.times(m.times(m.cracks(1.5,.05),m.ramp(A['calm'],(.0,1.),(1.,.0))),m.ramp(bl,(.4,.0),(.55,1.))); hot=m.mix(1.,hot,m.times(A['ink'],m.ramp(m.noise(4,8,.7,.6),(.32,.3),(.64,1.))),'LIGHTEN'); hot=m.mix(1.,hot,A['crack'],'LIGHTEN')
    c=m.mix(A['dark'],c,BLACK); m.set(Base_Color=c,Roughness=.8); glow=(hot,None,1.7); m.bump(m.mix(.4,fi,bl),.9,.08)
if METAL: # hollows stay black under the metal
    pass
if glow:
    h,col,st=glow
    m.set(Emission_Color=col or m.ramp(h,(.1,(.6,.01,.002)),(.95,(1,.05,.018) if SKIN=='obsidian' else (1,.27,.035))),Emission_Strength=m.times(h,st))
for i,t in enumerate(TILES): face(i,t,m.material,640 if CUBE else 440 if SPIKY else 400 if MORE else 300 if PX<350 else 420)
N=len(TILES); cx=(N-1)*E
def lamp(en,col,off,size):
    # parallel light, the same on every tile
    d=bpy.data.lights.new('l','SUN'); d.energy=en; d.color=col; d.angle=size; o=bpy.data.objects.new('l',d)
    from mathutils import Vector
    o.rotation_euler=Vector(off).to_track_quat('Z','Y').to_euler(); scene.collection.objects.link(o)
lamp(3.4,(1,.86,.68),(-1.1,1.5,1.5),.25); lamp(.7,(1,.95,.9),(.5,.7,2),.9); lamp(1.0,(1,.2,.05) if SKIN!='poison' else (.35,1,.08),(1.3,-1.7,.7),.3)
w=bpy.data.worlds.new('w'); w.use_nodes=True; t=w.node_tree; bg=next(n for n in t.nodes if n.type=='BACKGROUND')
co=t.nodes.new('ShaderNodeTexCoord'); no=t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.2; ra=t.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position=.42; ra.color_ramp.elements[0].color=(.015,.01,.01,1); ra.color_ramp.elements[1].position=.66; ra.color_ramp.elements[1].color=(.75,.6,.48,1)
t.links.new(co.outputs['Generated'],no.inputs['Vector']); t.links.new(no.outputs[0],ra.inputs[0]); t.links.new(ra.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.55; scene.world=w
ca=bpy.data.cameras.new('c'); ca.type='ORTHO'; ca.ortho_scale=(1.84 if FULL else 2*E)*N; o=bpy.data.objects.new('c',ca); o.location=(cx,0,6); scene.collection.objects.link(o); scene.camera=o
if CUBE:
    from mathutils import Vector, Matrix
    ca.type='PERSP'; ca.lens=70; o.location=Vector((.36,.36,1)).normalized()*6.35; f=o.location.normalized(); x=Vector((0,1,0)).cross(f).normalized(); o.rotation_euler=Matrix((x,f.cross(x),f)).transposed().to_euler(); N=1
R=scene.render; R.engine='CYCLES'; scene.cycles.samples=SAMP; scene.cycles.use_denoising=True; scene.cycles.max_bounces=3; R.film_transparent=True; scene.view_settings.view_transform='Standard'
R.resolution_x=PX*N; R.resolution_y=PX; R.image_settings.file_format='PNG'; R.image_settings.color_mode='RGBA'; R.filepath=OUT; R.threads_mode='FIXED'; R.threads=2
bpy.ops.render.render(write_still=True)

if CUBE: # where each pixel is on the die, to part the two halves along the solid
    e=bpy.data.materials.new('e'); e.use_nodes=True; t=e.node_tree; t.nodes.clear(); g=t.nodes.new('ShaderNodeNewGeometry'); q=t.nodes.new('ShaderNodeVectorMath'); q.operation='MULTIPLY_ADD'; q.inputs[1].default_value=(.4,)*3; q.inputs[2].default_value=(.5,)*3
    em=t.nodes.new('ShaderNodeEmission'); ou=t.nodes.new('ShaderNodeOutputMaterial'); t.links.new(g.outputs['Position'],q.inputs[0]); t.links.new(q.outputs[0],em.inputs[0]); t.links.new(em.outputs[0],ou.inputs[0])
    for ob in scene.objects:
        if ob.type=='MESH': ob.data.materials[0]=e
    scene.view_settings.view_transform='Raw'; scene.cycles.samples=16; scene.cycles.use_denoising=False; R.image_settings.color_depth='16'; R.filepath=OUT.replace('.png','-where.png'); bpy.ops.render.render(write_still=True)
if not FULL and len(TILES)>6:
    from PIL import Image
    big=np.linspace(-E,E,PX); vv,uu=np.meshgrid(-big,big,indexing='ij'); syms=TILES[6:]
    M=np.concatenate([symbol(t,uu,vv)[2] for t in syms],1); al=np.clip(M*255,0,255).astype(np.uint8); Image.merge('RGBA',[Image.new('L',(PX*len(syms),PX),255)]*3+[Image.fromarray(al)]).save(OUT.replace('.png','-mask.webp'),quality=80)
