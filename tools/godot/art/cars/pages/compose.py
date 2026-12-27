# the drawing of one car on its alpine ground, and where its three words point
import os,numpy as np,cv2,json,sys,itertools
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import alp,wash
D=os.environ['PAGES']+'/';W,H=1410,945
SP=json.load(open(D+'book.json'));CARS=json.load(open('godot/data/cars.json'))
def make(job):
    id,i=job;out,a,m=wash.car(id);h,w=a.shape;solid=a>.5
    z=np.fromfile(f'{D}raw/{id}.z',np.float32).reshape(h,w);ys,xs=np.nonzero(solid);x0,x1,y0,y1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    k=min(W*.80/(x1-x0),H*.77/(y1-y0));tx=W/2-(x0+x1)/2*k;ty=H*.915-y1*k
    eye=np.array(m['eye']);at=np.array(m['at']);F=at-eye;F/=np.linalg.norm(F);R=np.cross(F,[0,1,0]);R/=np.linalg.norm(R);V=np.cross(R,F);f=h/2/np.tan(m['fov']*np.pi/360)
    def scr(p):
        q=np.array(p)-eye;Z=q@F;return ((w/2+q@R/Z*f)*k+tx,(h/2-q@V/Z*f)*k+ty)
    hz=h/2-f*np.tan(np.arcsin(-F[1]))/1.0;hz=hz*k+ty+H*.045
    ok=z<1e8;Yp,Xp=np.nonzero(ok);Zp=z[ok];P=eye+(F+((Xp+.5-w/2)/f)[:,None]*R-((Yp+.5-h/2)/f)[:,None]*V)*Zp[:,None]
    c=CARS[id];side=1 if eye[0]>0 else -1;zf=np.percentile(P[:,2],99.97);zr=np.percentile(P[:,2],.03);top=np.percentile(P[:,1],99.9);wx=np.percentile(P[:,0]*side,99.5);L=zf-zr
    off=(zf+zr)/2-(c['spots']['ends'][0]+c['spots']['ends'][1])/2;hub=c['half']+off
    tw=c['track'][0]+c['width']*.5;feet=[scr((s*tw,0,q)) for s,q in ((-side,hub+.16),(side,hub+.16),(side,hub-2*c['half']-.16),(-side,hub-2*c['half']-.16))];tyres=[[scr((s*c['track'][0]+u*c['width']*.62,0,hub-e*2*c['half']+v*.2)) for u,v in ((-1,-1),(1,-1),(1,1),(-1,1))] for s in (1,-1) for e in (0,1)]
    art=not os.environ.get('NOART');bg=np.ones((H,W,3),np.float32) if not art else alp.scene(700+int(id)*7,W,H,int(hz),i,feet,tyres)
    M=np.float32([[k,0,tx],[0,k,ty]]);fl=cv2.INTER_AREA
    pre=cv2.GaussianBlur(np.dstack([out*a[...,None],a]),(0,0),max(.01,.42/k)) if k<1 else np.dstack([out*a[...,None],a])
    c4=cv2.warpAffine(pre.astype(np.float32),M,(W,H),flags=cv2.INTER_LINEAR);img=bg*(1-c4[...,3:])+c4[...,:3]
    if art:cv2.imwrite(f'{D}illo/{id}.png',(img[...,::-1]*255).clip(0,255).astype(np.uint8))
    def near(p,wt=(1,1,1),keep=None):
        d=(((P-np.array(p))*wt)**2).sum(1)
        if keep is not None:d=np.where(keep,d,1e9)
        j=d.argmin();return (float(Xp[j]*k+tx),float(Yp[j]*k+ty))
    hi=P[:,1]>top-.12
    AN={'roof':lambda:near((0,top,P[hi,2].mean()),(1,2,1)),'hood':lambda:near((side*.2,1.2,zf-.17*L),(1,.4,2)),'nose':lambda:near((side*.15,.52,zf),(1,1,1)),'grille':lambda:near((side*.22,.80,zf),(1,2.5,1)),'lamp':lambda:near((side*wx*.72,.80,zf),(1,2,1)),
        'wheel':lambda:near((side*wx,c['R']*1.55,hub)),'rear':lambda:near((side*wx,.75,zr)),'tail':lambda:near((side*wx,.6,zr)),'side':lambda:near((side*wx,.72,(zf+zr)/2-.05*L)),'bed':lambda:near((side*wx*.8,1.05,zr+.16*L))}
    pts=[AN[q[0]]() if isinstance(q[0],str) else near(q[0]) for q in SP[id]['call']];S=[(.165,.055),(.835,.055),(.165,.945),(.835,.945),(.12,.40),(.88,.40)]
    box=(x0*k+tx,y0*k+ty,x1*k+tx,y1*k+ty);cover=lambda s:max(0,min(s[0]*W+190,box[2])-max(s[0]*W-190,box[0]))*max(0,min(s[1]*H+60,box[3])-max(s[1]*H-60,box[1]))
    C4=c4[...,3]
    def hit(s):
        u0,u1=int(max(0,s[0]*W-195)),int(min(W,s[0]*W+195));v0,v1=int(max(0,s[1]*H-52)),int(min(H,s[1]*H+52));return C4[v0:v1,u0:u1].mean()
    HIT=[hit(s) for s in S];cr=lambda a,b,c,d:(lambda o:o(a,b,c)*o(a,b,d)<0 and o(c,d,a)*o(c,d,b)<0)(lambda p,q,r:(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]))
    best=None
    for perm in itertools.permutations(range(len(S)),3):
        A=[(S[j][0]*W,S[j][1]*H) for j in perm];v=sum(np.hypot(A[q][0]-pts[q][0],A[q][1]-pts[q][1]) for q in range(3))+sum(4000*max(0,HIT[j]-.01) for j in perm)+sum(900 for a_,b_ in ((0,1),(0,2),(1,2)) if cr(A[a_],pts[a_],A[b_],pts[b_]))
        if max(perm)>3:v+=260*sum(j>3 for j in perm)
        if best is None or v<best[0]:best=(v,perm)
    json.dump([[*S[j],*p] for j,p in zip(best[1],pts)],open(f'{D}illo/{id}.json','w'));return id,round(k,3),[round(HIT[j],2) for j in best[1]]
if __name__=='__main__':
    from multiprocessing import Pool
    o=SP['order'];ids=[(d,o.index(d)) for d in (sys.argv[1:] or o)]
    with Pool(4) as p:
        for r in p.imap_unordered(make,ids):print(*r,flush=True)
