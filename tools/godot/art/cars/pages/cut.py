import os
import sys,cv2,numpy as np
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)));import wash
for id in sys.argv[1:]:
    c,a,m=wash.car(id);y,x=np.nonzero(a>.3);s=slice(y.min(),y.max()+1),slice(x.min(),x.max()+1);c,a=c[s],a[s];k=min(640/a.shape[1],420/a.shape[0]);p=cv2.resize(np.dstack([c*a[...,None],a]).astype(np.float32),None,fx=k,fy=k,interpolation=cv2.INTER_AREA)
    o=np.dstack([(p[...,:3]/np.maximum(p[...,3:],1e-3))[...,::-1],p[...,3:]]);cv2.imwrite(os.environ['PAGES']+f'/cut_{id}.png',(o*255).clip(0,255).astype(np.uint8));print(id,p.shape)
