# The skull of Gray's Anatomy, plate 190 (public domain), without its labels and tints: relief, hollows and engraved shading.
import os, sys, numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
o=sys.argv[1]; im=Image.open(os.path.dirname(os.path.abspath(__file__))+'/gray190.png').convert('RGB')
v=np.asarray(im).astype(float).max(-1)/255; H,W=v.shape; rng=np.random.default_rng(1)
# labels, in pixels x3
bad=Image.new('L',(W,H),0); d=ImageDraw.Draw(bad)
for p in([(160,300),(160,250),(305,125),(340,140),(335,180),(200,300)],[(42,510),(50,440),(95,310),(138,315),(130,380),(80,512)],[(66,850),(60,650),(112,655),(112,850)],[(108,640),(140,635),(205,745),(200,785),(165,760)],[(292,892),(292,850),(445,850),(445,892)],[(498,365),(520,365),(520,388),(498,388)],[(505,490),(505,436),(700,436),(700,490)],[(572,940),(572,872),(676,872),(676,940)],[(512,1316),(512,1266),(722,1266),(722,1316)],[(500,1684),(500,1624),(716,1624),(716,1684)]): d.polygon([(x/3,y/3) for x,y in p],fill=255)
# outside the skull, and the gaps between jaw and cheek
lb,_=nd.label(nd.gaussian_filter(v,.5)>.86); out=np.zeros_like(v,bool)
for x,y in((3,3),(W-4,3),(3,H-4),(W-4,H-4),(107,410),(303,400)):
    if lb[y,x]: out|=lb==lb[y,x]
hit=nd.binary_fill_holes(nd.binary_opening(~out,iterations=1)|(np.asarray(bad)>0)*(np.arange(W)>14)); hit&=~nd.binary_dilation((lb==lb[410,107])&(lb[410,107]>0),iterations=1)
b=np.asarray(bad)>0; ok=(~b)&nd.binary_erosion(hit,iterations=2); w=nd.gaussian_filter(ok*1.,5); fill=nd.gaussian_filter(v*ok,5)/np.maximum(w,1e-6)
grain=np.roll(v-nd.gaussian_filter(v,5),(23,0),(0,1)); v=np.where(b,np.clip(fill+.5*grain*(np.abs(grain)<.3),0,1),v)
# one side has the lead lines on it: the clean one stands for both
c=208; n=min(c+1,W-c); L=slice(c-n+1,c+1); v=np.concatenate([v[:,L],v[:,L][:,::-1][:,1:]],1); hit=np.concatenate([hit[:,L],hit[:,L][:,::-1][:,1:]],1)
lab,k=nd.label(hit); hit=lab==(np.argmax(nd.sum(hit,lab,range(1,k+1)))+1)
y=np.where(hit.any(1))[0]; h=y[-1]-y[0]; mid=v.shape[1]/2-.5; N=880
Y,X=np.mgrid[0:N,0:N]/(N-1)*1.08; sx=(X-.54)*h+mid; sy=y[-1]-(Y-.04)*h
g=lambda m,k=1:nd.map_coordinates(m,[sy,sx],order=k,mode='constant',cval=0)
hs=g(nd.gaussian_filter(hit*1.,.8))>.5; val=np.clip(g(v,3),0,1); s=1.08/N
near=nd.distance_transform_edt(~hs)*s; inn=nd.distance_transform_edt(hs)*s
big=nd.gaussian_filter(val,9); hol=np.clip((.47-nd.gaussian_filter(val,6))/.17,0,1)*np.clip((inn-.012)/.03,0,1)
face=(np.hypot((np.abs(X-.54)-.14)/.11,(Y-.555)/.1)<1)|((np.abs(X-.54)<.07)&(Y>.33)&(Y<.5))
soft_=nd.gaussian_filter(face*1.,8); hol=np.clip(hol*soft_*1.5+soft_*np.clip((.62-big)/.25,0,1)*.6,0,1)
teeth=(Y>.15+3.3*(X-.54)**2)&(Y<.27)&(np.abs(X-.54)<.155); fine=np.clip((.52-nd.gaussian_filter(val,1.2))/.3,0,1)
sh=np.clip((.74-nd.gaussian_filter(val,1.3))/.62,0,1)*hs*(1-.45*np.clip((.05-inn)/.05,0,1))
hol=np.maximum(hol,teeth*fine*.8)*hs
dome=np.sqrt(np.clip(1-(1-np.clip(inn/.2,0,1))**2,0,1)); H_=(.55*nd.gaussian_filter(dome,6)+.3*big+.15*nd.gaussian_filter(val,2.5))*hs*(1-.7*nd.gaussian_filter(hol,3))
np.savez_compressed(o+'/skull.npz',H=H_,hol=hol,sh=sh,hit=hs,near=near)
Image.fromarray((np.concatenate([val*hs,H_,hol,sh],1)[::-1]*255).astype('uint8')).save(o+'/gray.png')
