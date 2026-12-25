# The skull of a goat as a solid shape, looked at from the front: saves how far forward each point is.
import numpy as np, sys
V=lambda *a:np.array(a,float)
L=lambda a:np.sqrt((a*a).sum(-1))
def ell(p,c,r,t=0):
    q=p-V(*c)
    if t: co,s=np.cos(t),np.sin(t); q=np.stack([co*q[...,0]-s*q[...,1],s*q[...,0]+co*q[...,1],q[...,2]],-1)
    r=V(*r); k=L(q/r); return k*(k-1)/np.maximum(L(q/(r*r)),1e-6)
def cap(p,a,b,ra,rb=None):
    rb=ra if rb is None else rb; a,b=V(*a),V(*b); q=p-a; d=b-a; h=np.clip((q*d).sum(-1)/(d@d),0,1); return L(q-d*h[...,None])-(ra+(rb-ra)*h)
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
smax=lambda a,b,k:-smin(-a,-b,k)
def sq(p,c,r,t):  # rounded square hole
    q=p-V(*c); co,s=np.cos(t),np.sin(t); q=np.stack([co*q[...,0]-s*q[...,1],s*q[...,0]+co*q[...,1],q[...,2]],-1)/V(*r); return ((np.abs(q)**2.7).sum(-1)**(1/2.7)-1)*min(r)
def goat(p):
    q=p.copy(); q[...,0]=np.abs(q[...,0])
    d=ell(p,(0,.28,0),(.29,.27,.3)); d=smin(d,cap(p,(0,.2,.1),(0,-.7,.3),.225,.1),.12); d=smin(d,cap(q,(.19,.2,.2),(.355,.12,.06),.08,.055),.08); d=smin(d,cap(q,(.2,-.05,.15),(.1,-.5,.25),.09,.065),.08)
    d=smin(d,cap(q,(.08,.05,.36),(.06,-.35,.37),.05,.04),.06)
    d=smax(d,-ell(q,(.245,.06,.3),(.088,.105,.3),.5),.025); d=smax(d,-ell(q,(.05,-.52,.45),(.034,.2,.3),.1),.018); d=smax(d,-ell(q,(.19,-.27,.36),(.045,.17,.15)),.05)
    h=cap(q,(.13,.42,.05),(.36,.66,.12),.115,.105)
    for a,b,r1,r2 in(((.36,.66,.12),(.66,.70,.14),.105,.085),((.66,.70,.14),(.87,.55,.14),.085,.066),((.87,.55,.14),(.9,.27,.14),.066,.045),((.9,.27,.14),(.76,.07,.16),.045,.008)): h=smin(h,cap(q,a,b,r1,r2),.05)
    an=np.arctan2(q[...,1]-.36,q[...,0]-.5); h=h+.011*np.sin(an*34); return smin(d,h,.03)
N=440
def trace(f,x0,x1,y0,y1,z0,n=N):
    y,x=np.meshgrid(np.linspace(y0,y1,n),np.linspace(x0,x1,n),indexing='ij'); z=np.full(x.shape,z0); m=np.full(x.shape,9.)
    for _ in range(80):
        d=f(np.stack([x,y,z],-1)); m=np.minimum(m,d); z=np.where((d>.0008)&(z>-.6),z-np.clip(d,-.01,1)*.7,z)
    return z,m<.003,m
z,hit,near=trace(goat,-1.08,1.08,-1.,1.16,.9); np.savez_compressed(sys.argv[1]+'/goat.npz',z=z,hit=hit,near=near)
