import os
import numpy as np,cv2,json,sys
def car(id,D=os.environ['PAGES']+'/raw/'):
    m=json.load(open(D+id+'.json'));w,h=m['w'],m['h'];f=lambda k,t,c:np.fromfile(f'{D}{id}.{k}',t).reshape(h,w,c)
    px=f('px',np.float32,3);z=f('z',np.float32,1)[...,0];n=f('nor',np.float32,3);al=f('alb',np.uint8,4).astype(np.float32)/255
    solid=z<1e8;any_=solid|(al[...,3]>.4)
    # tone: the light as a wash in few steps over the plain colour
    c=np.clip(px,0,1.6);c=c/(1+.25*c);c=np.clip(c,0,1)**(1/2.2)
    c=np.where(any_[...,None],c,1).astype(np.float32)
    for _ in range(2): c=cv2.bilateralFilter(c,9,.10,5)
    c=np.clip(c*1.06,0,1);g=c.mean(2,keepdims=True);c=g+(c-g)*.82;c=c*np.array([1.01,.985,.93],np.float32);c=.12+.95*c**.88
    # lines: where the depth, the surface or the colour breaks
    Z=np.where(solid,z,60.);q=np.log(Z)
    dx=np.abs(np.roll(q,-1,1)+np.roll(q,1,1)-2*q);dy=np.abs(np.roll(q,-1,0)+np.roll(q,1,0)-2*q);d=np.maximum(dx,dy)
    nn=lambda a,ax:1-np.clip((a*np.roll(a,-1,ax)).sum(2),-1,1);both=lambda ax:(solid&np.roll(solid,-1,ax));en=np.maximum(nn(n,0)*both(0),nn(n,1)*both(1))
    A=al[...,:3];ea=np.maximum(np.abs(A-np.roll(A,-1,0)).max(2),np.abs(A-np.roll(A,-1,1)).max(2))
    sil=(cv2.dilate(any_.astype(np.uint8),np.ones((3,3)))-cv2.erode(any_.astype(np.uint8),np.ones((3,3)))).astype(np.float32)
    ink=np.maximum.reduce([np.clip((d-.004)/.012,0,1)*.9,np.clip((en-.12)/.35,0,1)*.62,np.clip((ea-.10)/.25,0,1)*.55]).astype(np.float32)
    ink=np.maximum(cv2.GaussianBlur(ink,(0,0),.8)*1.35,cv2.GaussianBlur(cv2.dilate(sil,np.ones((3,3))),(0,0),1.0)*1.0).clip(0,1)
    # the hand presses harder here and lighter there
    r=np.random.default_rng(int(id));t=cv2.resize(r.random((h//40+2,w//40+2)).astype(np.float32),(w,h),interpolation=cv2.INTER_CUBIC);ink*=.72+.4*t
    gl=any_&~solid # open glass: the country shows through a pale wash
    c=np.where(gl[...,None],np.array([.86,.91,.93],np.float32),c);c=np.where(any_[...,None],c,np.array([.13,.10,.08],np.float32))
    a=np.maximum(np.where(gl,.55,any_.astype(np.float32)),ink);a=cv2.GaussianBlur(a.astype(np.float32),(0,0),.7)
    ic=np.array([.13,.10,.08],np.float32);out=c*(1-ink[...,None].clip(0,1))+ic*ink[...,None].clip(0,1)
    return out,a,m
if __name__=='__main__':
    o,a,m=car(sys.argv[1]);p=np.array([246,237,216],np.float32)/255;I=o*p*a[...,None]+p*(1-a[...,None]);I=cv2.resize(I,None,fx=.5,fy=.5,interpolation=cv2.INTER_AREA);cv2.imwrite(sys.argv[2],(I[...,::-1]*255).clip(0,255).astype(np.uint8))
