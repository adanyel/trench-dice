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
METAL=SKIN in('iron','lapis','blood')
SIZE=.74 if SKIN in('iron','brass','lapis') else .8 if SKIN=='flesh' else .86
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
    if name in('cross','invert','keys','grail'):
        k=soft(.012,-.012,shape(name,U,W)+rough); return k,zero,k,zero
    if name=='pentagram': k=lines(name); return k,zero,k,zero
    if name=='skull': H,hol,moat,hit,_=solid('skull',U/1.9,W/1.9+.5); out=zero
    if name=='goat': H,hol,moat,hit,_=solid('goat',U/.93,W/.93+.08); out=zero
    if name=='nails': H,hol,moat,hit,near=solid('skull',U/1.2,(W+.09)/1.2+.5); out=lines('nails')*(np.hypot(U,W+.0)>.52)*(near>.05)
    if name=='sigil': H,hol,moat,hit,near=solid('goat',U/.62,W/.62+.08); out=lines('pentagram')*(near>.05)
    dark=np.maximum(hol,moat); cut=np.maximum(dark,out); dark=np.maximum(dark,.88*SHADE*(1-hol)) if name in('skull','nails') else dark
    return (np.maximum(hit*(1-hol),out) if METAL else cut),H,cut,dark

PL={1:[(50,50)],2:[(28,28),(72,72)],3:[(26,26),(50,50),(74,74)],4:[(28,28),(72,28),(28,72),(72,72)],5:[(27,27),(73,27),(50,50),(27,73),(73,73)],6:[(28,25),(72,25),(28,50),(72,50),(28,75),(72,75)]}
TILES=only or ['1','2','3','4','5','6','skull','goat','nails','pentagram','sigil','cross','invert','keys','grail']
CFG=dict( # dents, chips, cracks, frame, studs, pit depth
 bone=dict(d=.035,c=.16,k=.035,f=0,pit=.15), iron=dict(d=.022,c=.05,k=0,f=1,pit=-.09,rivet=1), brass=dict(d=.028,c=.05,k=0,f=1,pit=.13),
 obsidian=dict(d=.012,c=.2,k=0,f=0,pit=.13), marble=dict(d=.012,c=.13,k=.02,f=0,pit=.14), plague=dict(d=.05,c=.05,k=0,f=0,pit=.15,boil=1),
 lapis=dict(d=.014,c=.03,k=0,f=1,pit=-.05), flesh=dict(d=.085,c=0,k=0,f=0,pit=.17),
 blood=dict(d=.05,c=.1,k=.03,f=0,pit=-.06),
 ember=dict(d=.05,c=.16,k=.06,f=0,pit=.13))[SKIN]
seed=sum(map(ord,SKIN))
def face(i,tile,mat,n=300):
    v,u=np.meshgrid(np.linspace(-1,1,n),np.linspace(-1,1,n),indexing='ij')
    if CUBE: # a whole die: noise follows the solid, so that the faces meet
        ax,up,out=np.array(SIDES[i],float); flat=u[...,None]*ax+v[...,None]*up+out; core=np.clip(flat,-.8,.8); way=flat-core; way/=np.linalg.norm(way,axis=-1,keepdims=True); base=core+.2*way
    P=base+seed*.37 if CUBE else np.stack([u+i*3.7,v,0*u+seed*.37],-1); r=.34 if SKIN=='flesh' else .3
    qx,qy=np.abs(u)-(1-r),np.abs(v)-(1-r)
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
        groove=np.exp(-((g-.27)/.018)**2); fr=soft(.265,.25,g); z=z-.05*groove-.035*soft(.27,.3,g)
    stud=0*u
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
    ink=0*u; lip=0*u; dark=0*u; calm=0*u
    if tile.isdigit():
        for x,y in PL[int(tile)]:
            q=np.hypot(u-(x/50-1),v+(y/50-1))+(.05*hills(P,4,seed+5,3) if SKIN=='flesh' else .014*hills(P,6,seed+5,2))
            k=soft(.215,.165,q); ink=np.maximum(ink,k); lip=np.maximum(lip,np.exp(-((q-.232)/.022)**2))
            z=z-CFG['pit']*(soft(.21,.07,q) if CFG['pit']>0 else np.sqrt(np.clip(1-(q/.2)**2,0,1)))
            stud=stud*(1-soft(.3,.2,q)*(SKIN!='flesh'))
        z=z+(.022*hills(P,7,seed+58,2) if SKIN=='flesh' else .018)*lip
    elif tile!='blank':
        ink,rel,_,dark=symbol(tile,u,v); cut=abs(CFG['pit'])*.62
        z=z*(1-.0)+(.2 if CUBE else .27)*rel*(1 if rel.max()>0 else 0)-(cut*.8)*dark if rel.max()>0 else z
        z=z-cut*ink*(1-dark)*(rel<=0); calm=soft(.98,.72,np.hypot(u,v))
        stud=stud*(1-(.55 if SKIN=='flesh' else 1)*soft(.95,.75,np.maximum(np.abs(u),np.abs(v))))
        crk=crk*.35
    if CUBE: calm=np.maximum(calm,.93)
    rng=np.random.default_rng(seed*7+i); d=(1-v)-.07-.07*hills(P,2.2,seed+22,2); wav=u+.022*hills(P,2.6,seed+23,2)
    for _ in range(6):
        x0,L,w=rng.uniform(-.88,.88),rng.uniform(.25,1.)**1.6*1.25,rng.uniform(.018,.04); top=1-v
        wide=w*(1+.55*np.exp(-((top-L)/.08)**2)+1.6*np.exp(-top/.09))
        q=np.where(top>L,np.hypot(wav-x0,top-L),np.abs(wav-x0))-wide
        k=.05; h=np.maximum(k-np.abs(d-q),0)/k; d=np.minimum(d,q)-h*h*k*.25
    drip=soft(.012,-.014,d)
    if not tile.isdigit() and tile!='blank': drip=drip*(1-.85*soft(SIZE+.06,SIZE-.06,np.hypot(u,v)))
    if FULL: drip=drip if SKIN=='blood' else drip*0
    z=z+.02*drip*(1-ink)
    X=base+way*z[...,None] if CUBE else np.stack([u+i*2.1,v,z],-1); idx=np.arange(n*n).reshape(n,n)
    qd=np.stack([idx[:-1,:-1],idx[:-1,1:],idx[1:,1:],idx[1:,:-1]],-1).reshape(-1,4); qd=qd[(ins.ravel()[qd]>0).all(1)]
    me=bpy.data.meshes.new('f'); me.vertices.add(n*n); me.vertices.foreach_set('co',X.reshape(-1).astype(np.float32))
    me.loops.add(qd.size); me.loops.foreach_set('vertex_index',qd.reshape(-1).astype(np.int32)); me.polygons.add(len(qd)); me.polygons.foreach_set('loop_start',np.arange(0,qd.size,4,dtype=np.int32))
    me.update(calc_edges=True); me.polygons.foreach_set('use_smooth',[True]*len(qd))
    for k,x in dict(calm=calm,dark=dark*(1-ink),drip=drip,ink=ink,chip=chip,rim=rim,frame=fr,stud=stud,crack=crk,lip=lip).items():
        me.attributes.new(k,'FLOAT','POINT').data.foreach_set('value',np.clip(x,0,1).ravel().astype(np.float32))
    me.materials.append(mat); o=bpy.data.objects.new('f',me); scene.collection.objects.link(o)

m=Nodes(SKIN); A={k:m.painted(k) for k in('calm','dark','drip','ink','chip','rim','frame','stud','crack','lip')}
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
elif SKIN=='ember':
    c=m.ramp(fi,(.3,(.006,.005,.005)),(.7,(.06,.05,.045))); hot=m.times(m.times(m.cracks(1.5,.05),m.ramp(A['calm'],(.0,1.),(1.,.0))),m.ramp(bl,(.4,.0),(.55,1.))); hot=m.mix(1.,hot,m.times(A['ink'],m.ramp(m.noise(4,8,.7,.6),(.32,.3),(.64,1.))),'LIGHTEN'); hot=m.mix(1.,hot,A['crack'],'LIGHTEN')
    c=m.mix(A['dark'],c,BLACK); m.set(Base_Color=c,Roughness=.8); glow=(hot,None,1.7); m.bump(m.mix(.4,fi,bl),.9,.08)
if METAL: # hollows stay black under the metal
    pass
if glow:
    h,col,st=glow
    m.set(Emission_Color=col or m.ramp(h,(.1,(.6,.01,.002)),(.95,(1,.05,.018) if SKIN=='obsidian' else (1,.27,.035))),Emission_Strength=m.times(h,st))
for i,t in enumerate(TILES): face(i,t,m.material,640 if CUBE else 300 if PX<350 else 420)
N=len(TILES); cx=(N-1)*1.05
def lamp(en,col,off,size):
    # parallel light, the same on every tile
    d=bpy.data.lights.new('l','SUN'); d.energy=en; d.color=col; d.angle=size; o=bpy.data.objects.new('l',d)
    from mathutils import Vector
    o.rotation_euler=Vector(off).to_track_quat('Z','Y').to_euler(); scene.collection.objects.link(o)
lamp(3.4,(1,.86,.68),(-1.1,1.5,1.5),.25); lamp(.7,(1,.95,.9),(.5,.7,2),.9); lamp(1.0,(1,.2,.05),(1.3,-1.7,.7),.3)
w=bpy.data.worlds.new('w'); w.use_nodes=True; t=w.node_tree; bg=next(n for n in t.nodes if n.type=='BACKGROUND')
co=t.nodes.new('ShaderNodeTexCoord'); no=t.nodes.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value=2.2; ra=t.nodes.new('ShaderNodeValToRGB'); ra.color_ramp.elements[0].position=.42; ra.color_ramp.elements[0].color=(.015,.01,.01,1); ra.color_ramp.elements[1].position=.66; ra.color_ramp.elements[1].color=(.75,.6,.48,1)
t.links.new(co.outputs['Generated'],no.inputs['Vector']); t.links.new(no.outputs[0],ra.inputs[0]); t.links.new(ra.outputs[0],bg.inputs[0]); bg.inputs[1].default_value=.55; scene.world=w
ca=bpy.data.cameras.new('c'); ca.type='ORTHO'; ca.ortho_scale=(1.84 if FULL else 2.1)*N; o=bpy.data.objects.new('c',ca); o.location=(cx,0,6); scene.collection.objects.link(o); scene.camera=o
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
    big=np.linspace(-1.05,1.05,PX); vv,uu=np.meshgrid(-big,big,indexing='ij'); syms=TILES[6:]
    M=np.concatenate([symbol(t,uu,vv)[2] for t in syms],1); al=np.clip(M*255,0,255).astype(np.uint8); Image.merge('RGBA',[Image.new('L',(PX*len(syms),PX),255)]*3+[Image.fromarray(al)]).save(OUT.replace('.png','-mask.webp'),quality=80)
