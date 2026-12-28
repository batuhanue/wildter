# an alpine vignette painted by numbers: ridges, pines, ground; watercolour and pencil on white (multiplied onto the paper)
import numpy as np,cv2
INK=np.array([.20,.16,.13],np.float32)
def noise(r,h,w,cell,oct=4,ax=1.0):
    o=np.zeros((h,w),np.float32);a=1;t=0
    for _ in range(oct):
        g=r.random((max(2,int(h/cell)+3),max(2,int(w/(cell*ax))+3))).astype(np.float32);o+=a*cv2.resize(g,(w,h),interpolation=cv2.INTER_CUBIC);t+=a;a*=.5;cell=max(2,cell/2)
    return o/t
def line1(r,w,cell,oct,sharp=0):
    o=np.zeros(w,np.float32);a=1;t=0
    for _ in range(oct):
        n=int(w/cell)+3;g=r.random(n);x=np.linspace(0,n-1.01,w);i=x.astype(int);f=x-i
        if sharp<1:f=f*(1-0)*sharp+(f*f*(3-2*f))*(1-sharp)
        o+=a*(g[i]*(1-f)+g[i+1]*f).astype(np.float32);t+=a;a*=.48;cell/=2.1
    return o/t
def over(img,col,a): a=np.clip(a,0,1)[...,None];img*=1-a+a*np.asarray(col,np.float32)
def ink(img,a,k=1.0): a=np.clip(a*k,0,1)[...,None];img[:]=img*(1-a)+INK*a
def pine(img,r,x,y,H,dark=1.0,edge=1.0):
    h,w=img.shape[:2];m=np.zeros((h,w),np.uint8);l=np.zeros((h,w),np.uint8);tiers=int(9+H/40);W=H*r.uniform(.17,.22)
    sh=np.zeros((h,w),np.uint8)
    for i in range(tiers):
        t=i/(tiers-1);cy=y-H*(1-t)*.97-H*.03;ww=W*(.10+.90*t**.85)*r.uniform(.85,1.12);d=H/tiers*1.75
        L=[(x,cy-d*.35)]
        for sgn in (1,-1):
            pts=[];n=4
            for j in range(n+1):
                q=(j/n) if sgn==1 else 1-j/n;px=x+sgn*ww*q;py=cy+d*(.35+.5*q)+r.uniform(-.12,.12)*d+(d*.16 if j%2 else 0);pts.append((px,py))
            L+=pts if sgn==-1 else pts[::-1]
        P=np.array(L[:1]+L[1:6][::1]+L[6:],np.float32);P=np.array([L[0]]+sorted(L[1:],key=lambda p:-p[0]),np.float32)
        cv2.fillPoly(m,[np.int32(P*16)],255,cv2.LINE_AA,4)
        cv2.fillPoly(sh,[np.int32(np.array([[x,cy-d*.3],[x+ww,cy+d*.85],[x+ww*.1,cy+d*.6]])*16)],255,cv2.LINE_AA,4)
        cv2.polylines(l,[np.int32(P[1:]*16)],False,255,1 if H<150 else 2,cv2.LINE_AA,4)
    m=m.astype(np.float32)/255;sh=sh.astype(np.float32)/255*m;x0=0
    img[:]=img*(1-m[...,None]*.86)+m[...,None]*.86 # the tree stands in front
    v=noise(r,h,w,26,3);g=np.array([.60,.68,.57]);g=1-(1-g)*dark
    over(img,g,m*(.72+.5*v));over(img,[.70,.78,.74],sh*.9*dark)
    l=cv2.GaussianBlur(l,(0,0),.7).astype(np.float32)/255;ink(img,l*(.35+.7*noise(r,h,w,18,2)),.72*edge*dark)
    cv2_t=np.zeros((h,w),np.uint8);cv2.line(cv2_t,(int(x),int(y-H*.04)),(int(x),int(y+H*.03)),255,max(1,int(H/60)),cv2.LINE_AA);ink(img,cv2_t.astype(np.float32)/255,.6*dark)
def scene(seed,w,h,hz,kind=0,feet=None,tyres=()):
    """w,h size; hz row where the ground begins; feet: the car's footprint as four points"""
    r=np.random.default_rng(seed);img=np.ones((h,w,3),np.float32);X=np.arange(w);Y=np.arange(h)[:,None].astype(np.float32)
    # sky: a wash that thins out downwards, clouds left white
    c=noise(r,h,w,w/4,4,1.6);over(img,[.80,.87,.90],np.clip((c-.44)*3.2,0,.8)*np.clip(1-Y/hz,0,1)**.5)
    tall=[.62,.50,.70,.56][kind%4]
    layers=[(tall,.95,w/3.2,[.70,.77,.80],1),(tall*.60,.8,w/4.5,[.66,.74,.72],.75),(tall*.34,.25,w/3.4,[.72,.80,.70],.4)]
    for i,(H,sharp,cell,col,snow) in enumerate(layers):
        n=line1(r,w,cell,6 if i<2 else 4,sharp);n=(n-n.min())/(n.max()-n.min());env=.62+.38*np.abs(X/w-.5)*2*(.4+.6*r.random()) if i else .75+.25*np.sin(X/w*np.pi*r.uniform(1,2)+r.uniform(0,3))
        top=hz-(hz*H*(.22+.78*n)*env);under=(Y>=top[None])&(Y<hz+6);d=np.clip((Y-top[None])/(hz-top[None]+1),0,1);m=under.astype(np.float32);m=cv2.GaussianBlur(m,(0,0),.8)
        img[:]=img*(1-m[...,None]*.92)+m[...,None]*.92
        # slopes: light from the left, shade on the right of each spur
        rid=noise(r,h,w,cell*.33,5,.55);sx=cv2.Sobel(cv2.GaussianBlur(rid,(0,0),3),cv2.CV_32F,1,0,ksize=5);sx=sx/(np.abs(sx).std()*3+1e-6);sl=np.gradient(top)[None]*.35
        shade=np.clip(.5+sx*.9+sl,0,1);a=m*(1-d*.62)
        over(img,col,a*(.55+.5*noise(r,h,w,60,3)));over(img,np.array(col)*.92,a*np.clip(shade-.45,0,1)*1.5*(1 if i<2 else .5))
        if i<2:
            s=np.clip((.42-d-(.25*noise(r,h,w,40,3)))*6,0,1)*np.clip(1.1-shade,0,1)*snow;img[:]=img+(1-img)*(s*m*.85)[...,None]
        lay=np.zeros((h,w),np.uint8);cv2.polylines(lay,[np.int32(np.stack([X,top],1)*16)],False,255,1,cv2.LINE_AA,4);lay=cv2.GaussianBlur(lay,(0,0),.6).astype(np.float32)/255;ink(img,lay*np.clip(noise(r,h,w,50,3)*2.2-.45,0,1),.55+.12*i)
        if i<2:
            e=np.clip(np.abs(sx)-.62,0,1)*2.2*m*(1-d);ink(img,cv2.GaussianBlur(e,(0,0),.7)*np.clip(noise(r,h,w,30,2)*2-.7,0,1),.30)
        if i==2: # a dark belt of far wood on the last hill
            for _ in range(int(w/11)):
                x=r.uniform(0,w);k=int(np.clip(x,0,w-1));b=noise_at=r.random();y=top[k]+(hz-top[k])*r.uniform(.12,.95)
                if np.sin(x/w*9+seed)+r.uniform(-.5,.9)>.1:pine_small(img,r,x,y,r.uniform(.035,.06)*h)
    if kind%4==1: # a lake at the foot of the hills
        m=((Y>hz-h*.055)&(Y<hz+3)).astype(np.float32)*np.ones((1,w),np.float32);m=cv2.GaussianBlur(m,(0,0),1.2);img[:]=img*(1-m[...,None])+m[...,None];over(img,[.72,.84,.86],m*(.6+.5*noise(r,h,w,20,3,8)));ink(img,((noise(r,h,w,7,2,14)>.66)*m).astype(np.float32),.16)
    # the ground
    edge=hz+(line1(r,w,w/7,4)-.5)*h*.035;g=np.clip((Y-edge[None])/5,0,1).astype(np.float32);d=np.clip((Y-hz)/(h-hz),0,1);n=noise(r,h,w,60,5,5);img[:]=img*(1-g[...,None])+g[...,None]
    track=np.clip(1-np.abs(X[None]/w-.5)/(.20+.55*d),0,1)**.7*np.ones((h,1),np.float32);soil=np.clip(track*1.9+(n-.5)*2.6-.35,0,1)
    grass=np.array([.78,.81,.66]);earth=np.array([.89,.83,.74]);over(img,grass,g*(1-soil)*(.62+.6*n));over(img,earth,g*soil*(.62+.7*n));over(img,[.85,.80,.73],g*np.clip((noise(r,h,w,26,4,6)-.56)*5,0,1)*.55)
    ink(img,np.clip((noise(r,h,w,9,2,16)-.70)*6,0,1)*g*(.2+.8*d),.18)
    # stones and tufts, larger towards the reader
    L=np.zeros((h,w),np.uint8);bw=max(1,int(w/900))
    for _ in range(70):
        t=r.random()**.7;y=hz+8+(h-hz-20)*t;x=r.uniform(0,w);s=(4+30*t)*r.uniform(.35,1)*w/1400*(1 if abs(x/w-.5)>.3 else .55);k=7;an=np.sort(r.uniform(0,6.283,k));P=np.stack([x+np.cos(an)*s*r.uniform(.8,1.2,k),y+np.sin(an)*s*.52*r.uniform(.8,1.15,k)],1);H_=cv2.convexHull(np.float32(P))
        m=np.zeros((h,w),np.uint8);cv2.fillPoly(m,[np.int32(H_*16)],255,cv2.LINE_AA,4);m=m.astype(np.float32)/255;img[:]=img*(1-m[...,None]*.9)+m[...,None]*.9;over(img,[.80,.78,.73],m*.9);low=m*np.clip((Y-(y-s*.05))/(s*.35+1),0,1);over(img,[.72,.70,.68],low);cv2.polylines(L,[np.int32(H_*16)],True,200,bw,cv2.LINE_AA,4)
        sh=np.zeros((h,w),np.uint8);cv2.ellipse(sh,(int(x+s*.35),int(y+s*.42)),(int(s*1.1)+1,int(s*.2)+1),0,0,360,255,-1);over(img,[.70,.66,.60],cv2.GaussianBlur(sh,(0,0),2).astype(np.float32)/255*(1-m)*.6)
    for _ in range(150):
        t=r.random()**.6;y=hz+6+(h-hz-12)*t;x=r.uniform(0,w)
        if abs(x/w-.5)<.18+.2*t and r.random()<.8:continue
        s=(6+26*t)*w/1400
        for _ in range(int(4+4*t)):
            b=r.uniform(-.5,.5);p=np.array([[x+b*s*.4,y],[x+b*s*.8,y-s*.6],[x+b*s*1.5,y-s*r.uniform(.8,1.2)]]);cv2.polylines(L,[np.int32(p*16)],False,150,bw,cv2.LINE_AA,4)
    ink(img,cv2.GaussianBlur(L,(0,0),.7).astype(np.float32)/255,.75)
    # near trees frame the picture on both sides, never behind the middle
    N=[7,5,4,9][kind%4]
    T=[]
    for i in range(N):
        side=i%2;x=(r.uniform(.02,.20) if side else r.uniform(.80,.98))*w;t=r.random();T.append((hz+4+t*h*.05,x,h*(.20+.16*t+.10*r.random())))
    for y,x,H in sorted(T):pine(img,r,x,y,H,.80+.2*(y-hz)/(h*.05))
    # the shadow the car stands on
    if feet is not None:
        m=np.zeros((h,w),np.uint8);F=np.float32(feet);cv2.fillPoly(m,[np.int32(F)],255);k=np.linalg.norm(F[0]-F[2]);a=cv2.GaussianBlur(m,(0,0),k*.022).astype(np.float32)/255;q=cv2.GaussianBlur(np.roll(m,int(k*.02),1),(0,0),k*.045).astype(np.float32)/255;over(img,[.46,.42,.40],np.clip(a*1.15,0,1)*.9);over(img,[.74,.70,.67],q*.8)
        m[:]=0
        for t in tyres:cv2.fillPoly(m,[np.int32(np.float32(t))],255)
        over(img,[.30,.27,.26],cv2.GaussianBlur(m,(0,0),k*.006).astype(np.float32)/255)
    # the brush does not reach the edge: a torn, wet border
    ex=np.minimum(X[None]/w,1-X[None]/w)*w;ey=np.minimum(Y,h-1-Y);b=np.minimum(ex*np.ones((h,1)),ey*1.0)/(w*.05);wob=noise(r,h,w,w/9,4,2.2)*1.3+noise(r,h,w,w/40,3,3)*.5;a=np.clip((b-np.maximum(wob,.62)+.55)*7,0,1).astype(np.float32)
    rim=np.clip(a*(1-a)*4,0,1)[...,None]*.05;top=np.clip(Y/(h*.16),0,1);a=a*top;img=1-(1-img)*a[...,None]-rim*(Y[...,None]>hz)
    return np.clip(img,0,1)
def pine_small(img,r,x,y,H):
    h,w=img.shape[:2];x0=max(0,int(x-H*.3));x1=min(w,int(x+H*.3)+1);y0=max(0,int(y-H*1.05));y1=min(h,int(y+3))
    if x1-x0<3 or y1-y0<3:return
    m=np.zeros((y1-y0,x1-x0),np.uint8);W=H*r.uniform(.14,.2);P=[(x,y-H),(x+W*.5,y-H*.5),(x+W*.3,y-H*.5),(x+W,y),(x-W,y),(x-W*.3,y-H*.5),(x-W*.5,y-H*.5)];cv2.fillPoly(m,[np.int32((np.array(P)-[x0,y0])*16)],255,cv2.LINE_AA,4)
    a=(m.astype(np.float32)/255)[...,None];s=img[y0:y1,x0:x1];s*=1-a+a*np.array([.66,.74,.66],np.float32)*r.uniform(.95,1.12)
if __name__=='__main__':
    import sys
    P=np.array([249,241,224],np.float32)/255;o=[]
    for k in range(4):
        i=scene(11+k,1400,960,470,k);o.append(i*P)
    g=np.vstack([np.hstack(o[:2]),np.hstack(o[2:])]);cv2.imwrite(sys.argv[1],(cv2.resize(g,None,fx=.7,fy=.7,interpolation=cv2.INTER_AREA)[...,::-1]*255).astype(np.uint8))
