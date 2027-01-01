// The village and its yards, by the one hand of atelier.ts. Every thing stands with its front towards +z and is drawn in metres;
// where no size is given it is fitted to the box of the model it replaces.
import {band,beam,board,box,C,drum,E,fine,type G,lathe,loft,M,made,mix,N,near,own,type Paint,plain,plank,pod,rnd,rock,rod,S,sheet,skin,stone,tone,torus,tube,turn,type V,W} from './atelier.ts'
import {log,rope} from './parts.ts'
const PI=Math.PI,TAU=PI*2
const HIVE=[E.teal,E.blue,E.red,E.green,E.mustard,E.cream],apple=plain(0xb8402e),pear=plain(0xa8b04a),varn=mix(W.warm,E.orange,.22)
/** A milk churn standing on `y`: a belly, a drawn neck, a lid with its knob, two grips. */
export function churn(x:number,z:number,h=.62,y=0,n=12):G[]{
 const r=h*.27,tin=mix(M.tin,M.steel,.45),g=[lathe([[0,0],[r*.9,0],[r,h*.03],[r,h*.62],[r*.6,h*.8],[r*.55,h*.9],[r*.68,h*.93],[r*.68,h*.97],[r*.3,h],[0,h]],n,k=>k>5?M.steel:tin,{crease:40}),
  ...fine(()=>[-1,1].map(s=>tube([[s*r*.98,h*.5,0],[s*r*1.3,h*.53,0],[s*r*1.3,h*.66,0],[s*r*.86,h*.69,0]],h*.016,M.steel,{n:5})))]
 return g.map(q=>q.translate(x,y,z))
}
/** An open crate of slats on four corner posts. */
export function crate(c:V,s:V,p:Paint=W.fresh,rows_=3):G[]{
 const [x,y,z]=c,[w,h,d]=s,g:G[]=[],t=.012
 for(const a of [-1,1])for(const b of [-1,1])g.push(plank([x+a*(w/2-.02),y+h/2,z+b*(d/2-.02)],[.03,h,.03],W.tan,{r:.005,grain:1}))
 const rows=near()?rows_:1;for(let i=0;i<rows;i++){const yy=y+(i+.5)*h/rows,hh=near()?h/rows-.02:h
  for(const b of [-1,1])g.push(plank([x,yy,z+b*(d/2-t/2)],[w,hh,t],tone(p,.07),{r:.004,grain:0}))
  for(const a of [-1,1])g.push(plank([x+a*(w/2-t/2),yy,z],[t,hh,d-.01],tone(p,.07),{r:.004,grain:2}))}
 g.push(box([x,y+.012,z],[w-.02,.02,d-.02],mix(p,W.tan,.4)))
 return g
}
/** Fruit heaped in a crate: a mound and the round ones that lie on top of it. */
const heap=(c:V,s:V,p:Paint,nx=5,nz=3):G[]=>near()?Array.from({length:nx*nz},(_,i)=>{const a=i%nx,b=Math.floor(i/nx),d=s[0]/nx;return pod([c[0]-s[0]/2+(a+.5)*d+rnd(-.01,.01),c[1]+s[1]*.25+rnd(.035)-Math.abs(a-(nx-1)/2)*.006,c[2]-s[2]/2+(b+.5)*s[2]/nz+rnd(-.01,.01)],[d*1.02,d*.95,d*1.02],tone(p,.12),{round:.9,nu:5,nv:3})}):[pod(c,[s[0],s[1]*1.2,s[2]],p,{round:.4,nu:5,nv:3})]
const ROOF=[W.larch,mix(W.larch,W.beam,.45),mix(W.larch,W.grey,.3)]
/** Rows of shingles on a slope `w` wide, from [y,z] at the eaves up to [y,z] at the top; the upper rows lie over the lower. */
export function shingles(w:number,low:[number,number],top:[number,number],rows:number,across:number,p:Paint[]=ROOF,x=0):G[]{
 const g:G[]=[],dy=top[0]-low[0],dz=top[1]-low[1],L=Math.hypot(dy,dz),a=Math.atan2(-dy,dz)
 for(let i=0;i<rows;i++){const f=(i+.5)/rows,n=near()?across:1,off=near()&&i%2?.5:0
  for(let k=0;k<n+(off?1:0);k++){const wd=w/n,x0=Math.max(-w/2,-w/2+(k-off)*wd),x1=Math.min(w/2,-w/2+(k+1-off)*wd);if(x1-x0<.02)continue
   g.push(turn(plank([0,0,0],[x1-x0-.006,.024,L/rows*1.22],tone(p[(i*2+k)%p.length],.06),{r:.005,grain:2}),a+.04).translate(x+(x0+x1)/2,low[0]+dy*f+.014,low[1]+dz*f))}}
 return g
}
/** 3.6 x 1.65 x 1.0: the bee house: two shelves of painted hives under a shingle roof. */
export const bee_house=made(500,()=>{
 const g:G[]=[]
 for(const x of [-1.72,0,1.72]){g.push(plank([x,.66,.4],[.09,1.32,.09],W.larch,{r:.014,grain:1}),plank([x,.78,-.42],[.09,1.56,.09],W.larch,{r:.014,grain:1}),board([x,1.3,.6],[x,1.6,-.56],.07,.08,W.larch,{r:.01}))}
 for(const y of [.42,.9])g.push(plank([0,y,0],[3.5,.045,.8],tone(W.fresh,.05),{r:.01,grain:0,end:W.end}))
 for(let j=0;j<2;j++)for(let i=0;i<6;i++){const x=-1.42+i*.57+(j?.02:-.02),y=.445+j*.48,p=HIVE[(i*5+j*3)%6]
  g.push(box([x,y+.15,-.02],[.44,.3,.5],p,{r:.014}),box([x,y+.32,-.02],[.48,.04,.54],mix(p,W.dark,.35),{r:.01}),fine(()=>[box([x,y+.045,.235],[.16,.022,.012],E.black),plank([x,y+.02,.29],[.3,.016,.1],W.pale,{r:.004})]))}
 g.push(...shingles(3.72,[1.34,.64],[1.64,-.58],3,7))
 return g
})
/** 1.57 x .96 x .76: the bench of every green: slats on two cast ends whose arms curl. */
export const bench=made(502,()=>{
 const g:G[]=[]
 for(const s of [-1,1]){const x=s*.68
  g.push(tube([[x,0,.31],[x,.4,.27],[x,.6,.31],[x,.66,.2],[x,.63,-.1]],(i)=>[.02,.018,.016,.015,.014][i],M.black,{n:6}),tube([[x,0,-.33],[x,.42,-.24],[x,.7,-.3],[x,.93,-.37]],.017,M.black,{n:6}),rod([x,.42,.27],[x,.42,-.24],.016,M.black,{n:6}),
   fine(()=>[torus(.045,.012,0,M.black,8,4).rotateZ(PI/2).translate(x,.61,.345),rod([x,.18,.29],[x,.2,-.29],.011,M.black,{n:5})]))}
 for(let i=0;i<4;i++)g.push(plank([0,.445,.23-i*.135],[1.42,.03,.105],tone(varn,.06),{r:.01,grain:0,end:W.end}))
 for(let i=0;i<3;i++)g.push(turn(plank([0,0,0],[1.42,.1,.028],tone(varn,.06),{r:.01,grain:0,end:W.end}),.2).translate(0,.6+i*.125,-.275-i*.026))
 return g
})
/** 1.15 x .66 x .8: milk churns, one lying to dry. */
export const churns=made(504,()=>[churn(-.32,-.16),churn(-.28,.2,.58),churn(.05,-.12,.6),...churn(0,0,.6).map(q=>turn(q,0,0,-PI/2).translate(.14,.17,.18))])
/** 1.8 x 1.2 x 1.12: two lidded bins in a larch housing. */
export const dumpster=made(506,()=>{
 const g:G[]=[]
 for(const s of [-1,1])for(const e of [-1,1])g.push(plank([s*.84,.56,e*.48],[.08,1.12,.08],W.larch,{r:.012,grain:1}))
 g.push(plank([0,.55,.48],[.07,1.1,.07],W.larch,{r:.012,grain:1}))
 for(const s of [-1,1])for(let i=0;i<5;i++)g.push(plank([s*.85,.16+i*.2,0],[.03,.17,.9],tone(W.warm,.06),{r:.006,grain:2}))
 for(let i=0;i<5;i++)g.push(plank([0,.16+i*.2,-.49],[1.64,.17,.03],tone(W.warm,.06),{r:.006,grain:0}))
 for(const s of [-1,1]){g.push(box([s*.42,.52,.45],[.76,.96,.05],E.green,{r:.012}),fine(()=>[[-.19,.19].map(d=>box([s*.42+d,.52,.48],[.32,.84,.014],mix(E.green,E.sage,.18),{r:.006})),box([s*.42-s*.3,.6,.495],[.03,.12,.03],M.black,{r:.008})]))
  g.push(turn(plank([0,0,0],[.82,.035,1.1],tone(W.tan,.05),{r:.01,grain:2}),.09).translate(s*.43,1.13,0))}
 return g
})
/** 1.3 x .68 x .6: apples and pears of the orchard in open crates. */
export const fruit_crates=made(508,()=>[crate([-.3,0,0],[.6,.3,.42]),crate([.34,0,-.02],[.58,.32,.44]),heap([.34,.22,-.02],[.52,.2,.38],pear),crate([-.22,.33,-.04],[.58,.3,.4],W.pale),heap([-.22,.53,-.04],[.52,.18,.34],apple)])
/** Hay hung over a rail from `a` to `b`: armfuls that fall on both sides, wide in the middle, ragged below. */
export function hung(a:V,b:V,drop:number,out=.16,p:Paint=C.hay):G[]{
 const L=Math.hypot(b[0]-a[0],b[2]-a[2]),n=Math.max(2,Math.round(L/(near()?.5:1.3))),g:G[]=[],m=near()?6:5,dx=(b[0]-a[0])/L,dz=(b[2]-a[2])/L
 for(let i=0;i<n;i++){const u=(i+.5)/n,d=drop*rnd(.82,1.15),w=L/n*.58,c:V=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,a[2]+(b[2]-a[2])*u],col=tone(i%3?p:mix(p,C.straw,.55),.06)
  const ring=(y:number,rw:number,ro:number,jag:number):V[]=>Array.from({length:m},(_,k)=>{const t=k/m*TAU,e=Math.cos(t)*rw,f=Math.sin(t)*ro;return [c[0]+dx*e-dz*f,c[1]+y-(k%2?jag:0),c[2]+dz*e+dx*f] as V})
  g.push(...loft([ring(.07,w*.75,out*.4,0),ring(-d*.3,w,out,0),ring(-d*.75,w*.92,out*.8,0),ring(-d,w*.55,out*.4,d*.16)],(k)=>k===2?mix(col,C.straw,.35):col,{caps:[true,false],cap:col,crease:75}))}
 return g
}
/** 5.2 x 2.1 x 1.1: hay hung over rails to dry, as on every steep meadow. */
export const hay_rack=made(510,()=>{
 const g:G[]=[]
 for(const x of [-2.45,-.82,.82,2.45])for(const s of [-1,1])g.push(near()?log([x,0,s*.5],[x,2.04,s*.04],.04,{peel:true,n:6,bark:W.tan}):rod([x,0,s*.5],[x,2.04,s*.04],.04,W.tan,{n:3}))
 for(const y of [.62,1.24,1.86]){const z=.5-.46*y/2.04;g.push(near()?log([-2.58,y,z*.0],[2.58,y,0],.03,{peel:true,n:5,bark:W.tan}):rod([-2.58,y,0],[2.58,y,0],.03,W.tan,{n:3}),hung([-2.5,y,0],[2.5,y,0],.44,.16+(2-y)*.07))}
 return g
})
/** .26 x 1.37 x .46: a letter box with a roof of its own on a larch post. */
export const mailbox=made(512,()=>[rock([0,.05,0],[.2,.12,.22],{detail:0,moss:0,seed:5}),plank([0,.56,0],[.085,1.02,.085],W.larch,{r:.012,grain:1}),box([0,1.13,.02],[.22,.24,.36],E.green,{r:.014}),
 skin([[-.125,1.24,-.19],[.125,1.24,-.19],[.125,1.24,.23],[-.125,1.24,.23],[0,1.36,-.19],[0,1.36,.23]],[[3,2,5],[1,0,4],[0,3,5,4],[2,1,4,5]],(f)=>f<2?E.green:W.beam,{crease:20}),
 fine(()=>[box([0,1.15,.205],[.14,.022,.012],E.black),box([0,1.08,.206],[.12,.06,.01],E.cream,{r:.003}),box([.118,1.16,-.02],[.012,.1,.06],E.red,{r:.004})])])
/** 2.2 x 1.55 x 1.2: the milk bench at the road: the churns wait for the lorry. */
export const milk_stand=made(514,()=>{
 const g:G[]=[]
 for(const s of [-1,1])for(const e of [-1,1])g.push(plank([s*.96,.2,-.1+e*.34],[.09,1.0,.09],W.larch,{r:.014,grain:1}))
 for(let i=0;i<4;i++)g.push(plank([0,.73,-.4+i*.2],[2.14,.05,.19],tone(W.fresh,.06),{r:.01,grain:0,end:W.end}))
 g.push(plank([0,.6,-.1],[1.9,.09,.05],W.larch,{r:.01,grain:0}))
 for(const s of [-1,1])g.push(plank([s*.42,-.02,.66],[.07,.56,.3],W.larch,{r:.012,grain:1}));g.push(plank([0,.28,.66],[1.06,.05,.36],W.fresh,{r:.01,grain:0,end:W.end}))
 for(const s of [-1,1])g.push(plank([s*.7,1.12,-.48],[.06,.76,.06],W.larch,{r:.01,grain:1}));g.push(box([0,1.36,-.48],[1.1,.26,.04],E.green,{r:.012}),fine(()=>box([0,1.36,-.455],[.8,.14,.012],E.cream,{r:.006})))
 g.push(churn(-.72,-.12,.6,.755),churn(-.3,-.06,.56,.755),churn(.18,-.14,.6,.755),churn(.62,-.04,.58,.755))
 return g
})
/** 1.3 x 1.0 x .8: worn millstones, one flat on a sleeper and one leaning on it. */
export const millstone=made(516,()=>{
 const st=(r:number,h:number)=>[lathe([[.07,0],[r-.03,0],[r,.03],[r,h-.03],[r-.03,h],[.07,h],[.07,0]],16,k=>k===4?S.light:S.mid,{crease:35}),...fine(()=>Array.from({length:8},(_,i)=>turn(box([r*.55,h+.002,0],[r*.62,.008,.022],S.deep),0,i/8*TAU+.2)))]
 return [plank([-.18,.04,0],[.95,.08,.16],W.beam,{r:.012,grain:0}),st(.45,.2).map(q=>q.translate(-.17,.08,0)),st(.42,.16).map(q=>turn(q,0,0,-1.0).translate(.27,.353,.02))]
})
/** 1.5 x 1.5 x .6: a net hung up to dry with its floats, and a basket. */
export const net_rack=made(518,()=>{
 const g:G[]=[],net=plain(0x557470)
 for(const s of [-1,1])g.push(log([s*.68,0,0],[s*.66,1.46,0],.032,{peel:true,n:6,bark:W.tan}),log([s*.68,.02,.28],[s*.67,.9,0],.024,{peel:true,n:5,bark:W.tan}))
 g.push(log([-.75,1.4,0],[.75,1.42,0],.028,{peel:true,n:6,bark:W.tan}))
 const P=(u:number,v:number):V=>[-.6+u*1.2,1.38-v*(.95+.1*Math.sin(u*7)),.03*Math.sin(u*9)+v*.1]
 const n=near()?9:4,th=near()?.011:.02;for(let i=0;i<=n;i++){g.push(tube([0,.33,.66,1].map(v=>P(Math.min(1,i/n+v*.28),v)),th,net,{n:3}),tube([0,.33,.66,1].map(v=>P(Math.max(0,i/n-v*.28),v)),th,net,{n:3}))} // strands thick enough to read as a net from the road
 g.push(tube([0,.25,.5,.75,1].map(u=>P(u,0)),.007,C.rope,{n:4}),tube([0,.25,.5,.75,1].map(u=>P(u,1)),.007,C.rope,{n:4}))
 for(let i=0;i<6;i++){const p=P((i+.5)/6,1);g.push(pod([p[0],p[1]-.03,p[2]],[.07,.055,.07],i%2?E.red:E.cream,{round:.9,nu:5,nv:3}))}
 g.push(lathe([[0,0],[.13,0],[.15,.02],[.19,.24],[.2,.26],[.18,.26],[.14,.03],[0,.03]],10,(k)=>k%2?C.straw:mix(C.straw,C.leather,.4),{crease:40}).translate(.2,0,.18))
 return g
})
/** .62 x .88 x .62: the drum the farmer keeps his oil in. */
export const oil_drum=made(520,()=>[lathe([[0,0],[.28,0],[.3,.02],[.3,.27],[.31,.285],[.31,.3],[.3,.315],[.3,.565],[.31,.58],[.31,.595],[.3,.61],[.3,.86],[.29,.885],[.275,.885],[.27,.865],[0,.865]],16,k=>k===6?E.cream:k>11?mix(E.teal,M.iron,.35):E.teal,{crease:38}),
 fine(()=>[drum(.03,.865,.02,M.steel,7,.004).translate(.16,0,.06),drum(.018,.865,.016,M.steel,6,.003).translate(-.17,0,-.05)])])
/** 1.8 x .78 x 1.6: six boards and two seats on crossed legs, bolted through. */
export const picnic_table=made(522,()=>{
 const g:G[]=[]
 for(let i=0;i<6;i++)g.push(plank([0,.755,-.345+i*.138],[1.8,.045,.128],tone(W.fresh,.06),{r:.01,grain:0,end:W.end}))
 for(const e of [-1,1])for(let i=0;i<2;i++)g.push(plank([0,.44,e*(.6+i*.138)],[1.8,.045,.128],tone(W.fresh,.06),{r:.01,grain:0,end:W.end}))
 for(const s of [-1,1]){const x=s*.62;g.push(board([x,0,.78],[x,.73,.18],.05,.1,W.warm,{r:.01}),board([x,0,-.78],[x,.73,-.18],.05,.1,W.warm,{r:.01}),plank([x,.4,0],[.05,.09,1.5],W.warm,{r:.01,grain:2}),plank([x,.7,0],[.05,.08,.78],W.warm,{r:.01,grain:2}),
  board([s*.6,.42,0],[s*.16,.72,0],.045,.08,W.warm,{r:.01}),fine(()=>[-.3,.3].map(z=>drum(.014,0,.012,M.iron,6,.002).rotateZ(-s*PI/2).translate(x+s*.03,.4,z*2)))) }
 return g
},[1.8,.78,1.6])
/** 1.5 x .75 x .85: sawn boards, stacked with laths between so that the wind dries them. */
export const planks=made(524,()=>{
 const g:G[]=[];for(const x of [-.5,.5])g.push(plank([x,.04,0],[.1,.08,.8],W.beam,{r:.01,grain:2}))
 for(let j=0;j<5;j++){const y=.08+j*.12;for(let i=0;i<(near()?4:1);i++){const n=near()?4:1,d=.76/n;g.push(plank([rnd(-.02,.02),y+.045,-.38+(i+.5)*d],[1.46,.05,d-.012],tone(j%2?W.pale:W.fresh,.06),{r:.006,grain:0,end:W.end}))}
  if(j<4)for(const x of [-.55,0,.55])g.push(plank([x,y+.095,0],[.04,.03,.8],W.tan,{r:.004,grain:2}))}
 return g
})
/** A tied sack of meal. */
function sack(x:number,z:number,h:number,lean=0,p:Paint=C.canvas):G[]{
 return [pod([0,h*.4,0],[h*.86,h*.8,h*.64],p,{round:.5,nu:8,nv:6}),lathe([[h*.1,h*.74],[h*.055,h*.82],[h*.12,h*.95],[h*.09,h]],7,mix(p,C.sand,.4),{crease:60}),...fine(()=>[torus(h*.075,h*.014,h*.86,C.rope,7,4)])].map(q=>turn(q,lean,rnd(TAU)).translate(x,0,z))
}
/** 1.2 x .8 x .85: sacks of meal on two boards. */
export const sacks=made(526,()=>[plank([0,.025,-.2],[1.2,.05,.16],W.fresh,{r:.008,grain:0,end:W.end}),plank([0,.025,.22],[1.2,.05,.16],W.fresh,{r:.008,grain:0,end:W.end}),sack(-.32,-.12,.62,.08,mix(C.canvas,C.sand,.5)),sack(.14,-.16,.66,-.05,mix(C.canvas,C.leather,.2)),sack(.38,.18,.56,.12,C.sand),sack(-.1,.22,.52,-.1,mix(C.canvas,C.sand,.25))])
/** 1.3 x .95 x .62: straw skeps on a plank bench. */
export const skeps=made(528,()=>{
 const g:G[]=[plank([0,.43,0],[1.28,.05,.5],W.fresh,{r:.01,grain:0,end:W.end})]
 for(const s of [-1,1])for(const e of [-1,1])g.push(plank([s*.54,.2,e*.18],[.07,.41,.07],W.warm,{r:.01,grain:1}))
 for(const x of [-.32,.32]){const line:[number,number][]=[[0,.455]];for(let i=0;i<=8;i++){const t=i/8,r=.215*Math.cos(t*PI/2*.96)**.55;line.push([r+.012,.455+t*.44+.012],[r,.455+t*.44+.04])}line.push([0,.455+.47])
  g.push(lathe(line,12,k=>k%2?C.straw:mix(C.straw,C.hay,.7),{crease:60}).translate(x,0,0),fine(()=>box([x,.475,.215],[.08,.03,.02],E.black,{r:.004})))}
 return g
})
/** 1.5 x .75 x .85: the horn sledge that brings the hay down in winter. */
export const sledge=made(530,()=>{
 const g:G[]=[]
 for(const e of [-1,1]){g.push(tube([[.62,.03,e*.34],[-.3,.03,e*.34],[-.6,.1,e*.34],[-.74,.36,e*.34],[-.7,.72,e*.34]],(i)=>[.03,.03,.03,.028,.024][i],W.beam,{n:6,flat:.8}))
  for(const x of [-.25,.15,.5])g.push(plank([x,.18,e*.34],[.05,.28,.05],W.warm,{r:.008,grain:1}))}
 for(const x of [-.25,.15,.5])g.push(plank([x,.31,0],[.06,.05,.74],W.warm,{r:.008,grain:2}))
 for(let i=0;i<5;i++)g.push(plank([.12,.35,-.3+i*.15],[1.0,.03,.13],tone(W.fresh,.06),{r:.006,grain:0,end:W.end}))
 g.push(rod([-.72,.6,-.34],[-.72,.6,.34],.018,W.beam,{n:6}),pod([-.08,.46,.02],[.56,.3,.62],C.hay,{round:.8,nu:6,nv:4}),pod([.3,.45,-.03],[.56,.26,.58],mix(C.hay,C.straw,.5),{round:.8,nu:6,nv:4}),pod([.1,.55,.05],[.5,.22,.44],mix(C.hay,C.straw,.25),{round:.85,nu:6,nv:4}))
 return g
})
/** 3.2 x 1.3 x 2.0: squared blocks waiting to be carted, wedges still in the last one. */
export const stone_blocks=made(532,()=>{
 const B=(c:V,s:V,ry:number,p:Paint)=>turn(box(c,s,tone(p,.04),{r:.03,wear:.5}),0,ry,0,c)
 return [B([-.9,.28,-.3],[1.1,.56,.75],.06,S.chalk),B([.35,.26,-.38],[1.15,.52,.7],-.05,S.sand),B([-.55,.25,.5],[1.3,.5,.62],-.04,S.chalk),B([.95,.24,.42],[.9,.48,.7],.1,S.chalk),B([-.25,.8,-.28],[1.2,.52,.7],.12,S.sand),B([1.38,.2,-.42],[.42,.4,.5],.3,S.chalk),
  fine(()=>[-.5,-.25,0].map(x=>box([x-.25+.25,1.075,-.28+x*.12],[.03,.07,.05],M.iron,{taper:.4})))]
})
/** 5 x .95 x 5: a bench round the old oak of the village: ten sides, a rail to lean on. */
export const tree_bench=made(534,()=>{
 const g:G[]=[],n=10,P=(r:number,i:number,y:number):V=>[Math.cos(i/n*TAU)*r,y,Math.sin(i/n*TAU)*r]
 for(let i=0;i<n;i++){
  for(const [r,w] of [[2.32,.17],[2.13,.17],[1.94,.17]] as [number,number][])g.push(board(P(r,i,.44),P(r,i+1,.44),.04,w,tone(varn,.06),{r:.008,up:[0,1,0]}))
  g.push(board(P(1.8,i,.82),P(1.8,i+1,.82),.1,.035,tone(varn,.06),{r:.008,up:[0,1,0]}))
  const a=P(2.26,i,0),b=P(1.8,i,0);g.push(rod([a[0],0,a[2]],[a[0],.42,a[2]],.024,M.black,{n:5}),rod([b[0],0,b[2]],[b[0],.86,b[2]],.024,M.black,{n:5}),rod([a[0],.41,a[2]],[b[0],.41,b[2]],.02,M.black,{n:5}))}
 return g
})
/** 2.6 x 1.5 x 1.3: the fountain of the village: a hollowed trunk, a carved post, water that never stops. */
export const trough=made(536,()=>{
 const g:G[]=[],L=1.2,arc=(x:number,s:number,ry=.36,rz=.38):V[]=>Array.from({length:9},(_,i)=>{const a=PI+i/8*PI;return [x,.62+Math.sin(a)*ry*s,Math.cos(a)*rz*s] as V})
 const U=(x:number):V[]=>[...arc(x,1),...arc(x,1,.27,.3).reverse()]
 g.push(...loft([U(-L+.1),U(L-.1)],(k,i)=>i<8?tone(W.bark,.03):i===8||i===17?W.fresh:W.warm,{crease:40}))
 for(const s of [-1,1])g.push(...loft(s<0?[arc(-L,.86),arc(-L+.1,1)]:[arc(L-.1,1),arc(L,.86)],(k,i)=>i<8?W.bark:W.fresh,{caps:true,cap:W.end,crease:40}))
 g.push(box([0,.575,0],[L*2-.2,.012,.58],own(N.water)))
 for(const x of [-.8,.8])g.push(rock([x,.1,0],[.5,.34,.8],{detail:1,moss:.15,seed:x>0?3:9,flat:.5}))
 g.push(plank([0,.75,-.55],[.2,1.5,.2],W.larch,{r:.02,grain:1}),box([0,1.5,-.55],[.27,.06,.27],W.beam,{r:.012,taper:.6}),tube([[0,1.1,-.46],[0,1.12,-.28],[0,1.08,-.2]],.022,M.iron,{n:6}),tube([[0,1.08,-.2],[0,.95,-.15],[0,.6,-.12]],(i)=>[.014,.016,.02][i],own(N.water),{n:5}))
 for(const s of [-1,1])g.push(box([s*.7,.74,-.55],[.8,.14,.18],W.larch,{r:.012}),fine(()=>Array.from({length:5},(_,i)=>pod([s*.7-.3+i*.15,.86+rnd(.03),-.55+rnd(-.03,.03)],[.13,.11,.13],i%2?E.red:mix(E.red,E.orange,.5),{round:.8,nu:5,nv:3}))),pod([s*.7,.82,-.55],[.78,.08,.16],N.leaf,{round:.4,nu:6,nv:3}))
 return g
})
/** 1.05 x 1.25 x 1.1: the rain butt of the farms on a footing of stones, coopered, with a lid and a tap. */
export const water_tank=made(538,()=>{
 const y=.2,n=16,g:G[]=[lathe([[0,y],[.38,y],[.42,y+.03],[.485,y+.34],[.5,y+.5],[.485,y+.66],[.42,y+.96],[.41,y+.99],[.39,y+.97],[0,y+.97]],n,(k,i)=>k===0||k>=7?W.larch:tone(i%2?W.warm:W.tan,.03),{grain:'up',crease:50} as never)]
 for(const [h,r] of [[.13,.44],[.33,.486],[.67,.486],[.86,.442]])g.push(lathe([[r-.004,y+h-.03],[r+.007,y+h-.026],[r+.007,y+h+.026],[r-.004,y+h+.03]],n,M.iron,{crease:30}))
 g.push(drum(.43,y+1.0,.035,W.larch,n,.01),plank([0,y+1.05,0],[.24,.035,.07],W.beam,{r:.008}),fine(()=>[turn(drum(.02,0,.09,M.brass,7,.004),PI/2).translate(0,y+.16,.44),box([0,y+.2,.54],[.07,.014,.018],M.brass,{r:.004})]))
 for(let i=0;i<6;i++){const a=i/6*TAU+.3;g.push(rock([Math.cos(a)*.36,.1,Math.sin(a)*.36],[.36,.24,.3],{detail:1,moss:.1,seed:i+2,flat:.4}))}
 return g
})
