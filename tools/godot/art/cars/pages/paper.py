# Four sheets of old paper: mottle, fibres, foxing, darker edges.
import os,cv2,numpy as np
O=os.environ['PAGES']+'/';W,H=1638,2048
def n(r,s,W=W,H=H):
    a=r.standard_normal((max(2,int(H/s)+3),max(2,int(W/s)+3))).astype(np.float32);return cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC)
for k in range(4):
    r=np.random.default_rng(40+k);yy,xx=np.mgrid[0:H,0:W].astype(np.float32)
    d=np.minimum(np.minimum(xx+90,W-xx),np.minimum(yy,H-yy)) # x=0 is the spine
    c=np.array([246,237,216],np.float32)[None,None]*np.ones((H,W,1),np.float32)
    mott=n(r,420)*.5+n(r,150)*.3+n(r,46)*.16;edge=np.exp(-(d+9*n(r,160)+3*n(r,40))/62).clip(0,1.1)
    tan=(edge*.36+np.clip(mott-.25,0,1)*.13)[...,None];c=c*(1-tan)+c*np.array([.90,.80,.60],np.float32)*tan
    fib=np.zeros((H,W),np.float32)
    for i in range(900):
        x,y=r.uniform(0,W),r.uniform(0,H);a=r.uniform(0,6.28);L=r.uniform(8,26);b=a+r.uniform(-.6,.6);pts=np.array([[x,y],[x+L*np.cos(a),y+L*np.sin(a)],[x+L*np.cos(a)+L*np.cos(b),y+L*np.sin(a)+L*np.sin(b)]],np.int32);cv2.polylines(fib,[pts],False,float(r.choice([-1,1])*r.uniform(.4,1)),1,cv2.LINE_AA)
    g=1+.010*n(r,1.6)+.007*n(r,4)+.012*fib+.010*n(r,60);c*=g[...,None]
    for i in range(16): # foxing
        x,y=r.uniform(0,W),r.uniform(0,H);R=r.uniform(3,13);s=np.exp(-((xx-x)**2+(yy-y)**2)/(R*R))*r.uniform(.05,.18);c*=1-s[...,None]*np.array([.25,.5,.9],np.float32)
    cv2.imwrite(O+f'paper{k}.png',cv2.cvtColor(c.clip(0,255).astype(np.uint8),cv2.COLOR_RGB2BGR))
