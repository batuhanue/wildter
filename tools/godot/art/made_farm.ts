// The fields, the square and the market, by the hand of atelier.ts. Front towards +z; metres; the size a thing is drawn in
// stands behind it where the game stretches its box to just that.
import {band,beam,board,box,C,drum,E,fine,type G,lathe,loft,M,made,mix,N,near,own,type Paint,plain,plank,pod,rnd,rock,rod,S,sheet,skin,tone,torus,tube,turn,type V,W} from './atelier.ts'
import {log,rope} from './parts.ts'
import {churn,crate,shingles} from './made_village.ts'
const PI=Math.PI,TAU=PI*2
const cab=plain(0x6f9a4a),cab2=plain(0x88ad5c),flower=[E.red,E.cream,E.mustard,plain(0xc9789a)],leafy=N.leaf,tyre=N.rubber
/** Washing on a line from `x0` to `x1` at height `y`: it hangs `h` deep and moves with the wind, most at its hem. */
const wash=(x0:number,x1:number,y:number,z:number,h:number,p:Paint,nu=3)=>sheet(nu,3,(u,v)=>[x0+(x1-x0)*u,y-v*h-.02*Math.sin(u*PI),z+.03*Math.sin(u*7+v*3)*v],p,{two:true,keep:true,sway:(u,v)=>v*.9,crease:70})
/** 4.7 x 1.95 x .95: two posts with cross arms, two lines, the wash of a household. */
export const clothesline=made(560,()=>{
 const g:G[]=[]
 for(const s of [-1,1])g.push(log([s*2.28,0,0],[s*2.26,1.9,0],.05,{peel:true,n:7,bark:W.tan}),plank([s*2.27,1.78,0],[.07,.07,.9],W.larch,{r:.012,grain:2}),fine(()=>board([s*2.27,1.45,0],[s*2.27,1.76,.3],.04,.05,W.larch,{r:.008})))
 for(const z of [-.36,.36])g.push(rope([-2.27,1.8,z],[2.27,1.8,z],.09,.006,C.rope,8))
 const Y=(x:number)=>1.8-Math.sin((x+2.27)/4.54*PI)*.09
 g.push(wash(-1.9,-.75,Y(-1.3),-.36,1.05,C.cream,4),wash(-.55,-.1,Y(-.3),-.36,.62,E.blue,2),wash(.1,.75,Y(.4),-.36,.7,mix(C.madder,C.cream,.25),2),wash(.95,1.85,Y(1.4),-.36,.95,mix(C.cream,E.sky,.3),3))
 g.push(wash(-1.7,-1.25,Y(-1.5),.36,.5,E.mustard,2),wash(-1.05,-.45,Y(-.75),.36,.72,C.cream,2),wash(-.2,.3,Y(0),.36,.85,C.indigo,2),wash(.5,1.0,Y(.75),.36,.6,E.cream,2),wash(1.2,1.9,Y(1.5),.36,.78,mix(E.sage,C.cream,.3),2))
 return g
},[4.7,1.95,.95])
/** 1.84 x 7.5 x .6: the flagpole of the square: a white mast on a stone foot, a plain madder flag (no country's colours; the valley has its own).
 *  The mast stands .615 to the left of the middle and the flag fills the rest, as in the model it replaces: the game's wall is round that foot. */
export const flagpole=made(562,()=>([box([0,.09,0],[.62,.18,.6],S.chalk,{r:.03}),box([0,.24,0],[.44,.14,.44],S.sand,{r:.03}),tube([[0,.3,0],[0,3.8,0],[0,7.36,0]],(i)=>[.06,.05,.035][i],E.white,{n:8}),pod([0,7.42,0],[.13,.13,.13],M.brass,{round:.95,nu:8,nv:5}),
 sheet(5,3,(u,v)=>[.04+u*1.5,7.225-v*.95-u*u*.1,.06*Math.sin(u*6+v*1.2)*u],C.madder,{two:true,keep:true,sway:(u)=>u*1.3}),
 fine(()=>[rope([.05,7.2,0],[.05,1.2,.02],0,.004,C.rope,2),box([.05,1.2,.02],[.04,.08,.03],M.iron,{r:.006})])] as any[]).flat(9).filter(Boolean).map((g:G)=>g.translate(-.615,0,0)),[1.84,7.5,.6])
/** 3.1 x 2.55 x 3.1: the fountain of the square: an eight-sided basin, a pillar with four spouts, flowers on top. */
export const fountain=made(564,()=>{
 const g:G[]=[lathe([[0,0],[1.55,0],[1.57,.04],[1.57,.14],[1.5,.18],[1.32,.18]],8,S.mid,{crease:30,turn:PI/8}),lathe([[1.32,.18],[1.34,.2],[1.36,.72],[1.42,.78],[1.42,.88],[1.12,.88],[1.1,.84],[1.1,.3],[0,.3]],8,k=>k===3||k===4?S.chalk:k>5?S.deep:S.sand,{crease:30,turn:PI/8})]
 g.push(lathe([[0,.7],[1.1,.7]],8,own(N.water),{turn:PI/8,crease:80}),lathe([[.3,.3],[.28,.9],[.24,.96],[.22,1.7],[.27,1.76],[.3,1.86],[.3,1.98],[.2,2.02],[0,2.02]],8,k=>k===1||k===5?S.chalk:S.sand,{crease:30,turn:PI/8}))
 for(let i=0;i<4;i++){const a=i/4*TAU+PI/4,c=Math.cos(a),s=Math.sin(a);g.push(tube([[c*.2,1.5,s*.2],[c*.42,1.52,s*.42],[c*.5,1.46,s*.5]],.03,M.iron,{n:6}),tube([[c*.5,1.46,s*.5],[c*.62,1.2,s*.62],[c*.68,.71,s*.68]],(k)=>[.016,.02,.026][k],own(N.water),{n:5}))}
 g.push(lathe([[0,2.02],[.2,2.02],[.27,2.2],[.25,2.22],[0,2.22]],8,plain(0x9a5a3c),{crease:40}),pod([0,2.3,0],[.5,.22,.5],leafy,{round:.7,nu:7,nv:4}),fine(()=>Array.from({length:7},(_,i)=>pod([Math.cos(i*.9)*.16*(i?1:0),2.42-(i?.04:0),Math.sin(i*.9)*.16*(i?1:0)],[.13,.1,.13],flower[i%2?0:3],{round:.8,nu:5,nv:3}))))
 return g
})
/** 3.0 x .45 x 1.15: a raised bed: boards, black soil, cabbages in rows, onion tops, a tag. */
export const garden_bed=made(566,()=>{
 const g:G[]=[]
 for(const e of [-1,1])g.push(plank([0,.12,e*.55],[3.0,.24,.045],tone(W.larch,.05),{r:.01,grain:0}))
 for(const s of [-1,1])g.push(plank([s*1.48,.12,0],[.045,.24,1.06],tone(W.larch,.05),{r:.01,grain:2}))
 for(const s of [-1,1])for(const e of [-1,1])g.push(plank([s*1.44,.14,e*.51],[.06,.28,.06],W.beam,{r:.01,grain:1}))
 g.push(pod([0,.1,0],[2.92,.26,1.04],N.soil,{round:.25,nu:6,nv:3}))
 for(let i=0;i<6;i++){const x=-1.2+i*.48;g.push(pod([x,.27,-.24],[.3,.2,.3],i%2?cab:cab2,{round:.85,nu:6,nv:4}),fine(()=>[0,1,2].map(k=>{const a=k*2.1+i;return skin([[x,.2,-.24],[x+Math.cos(a)*.24,.25,-.24+Math.sin(a)*.24],[x+Math.cos(a+.8)*.2,.3,-.24+Math.sin(a+.8)*.2]],[[0,1,2]],mix(cab,N.moss2,.4),{two:true})})))}
 for(let i=0;i<9;i++){const x=-1.3+i*.32;g.push(skin([[x-.05,.2,.26],[x+.05,.2,.26],[x+.02,.42,.24+rnd(-.04,.04)],[x,.2,.21],[x,.2,.31],[x-.03,.4,.27]],[[0,1,2],[3,4,5]],tone(N.leaf,.1),{two:true}))}
 g.push(fine(()=>[plank([1.3,.3,.42],[.02,.2,.02],W.pale,{grain:1}),box([1.3,.4,.42],[.12,.07,.012],E.cream,{r:.004})]))
 return g
},[3.0,.45,1.15])
/** 1.25 x 1.85 x 3.7: the gas tank behind the workshop: white, on two saddles, a red cap. */
export const gas_tank=made(568,()=>{
 const line:[number,number][]=[[0,-1.82],[.25,-1.78],[.48,-1.64],[.58,-1.42],[.6,-1.2],[.6,1.2],[.58,1.42],[.48,1.64],[.25,1.78],[0,1.82]]
 const g:G[]=[turn(lathe(line,16,E.white,{crease:40}),PI/2).translate(0,1.06,0)]
 for(const z of [-1.05,1.05])g.push(box([0,.2,z],[1.0,.4,.32],S.mid,{r:.03}),box([0,.44,z],[.8,.12,.26],S.deep,{r:.02}),turn(torus(.605,.014,0,M.steel,16,4),PI/2).translate(0,1.06,z*.6))
 g.push(drum(.11,1.64,.16,E.red,10,.02),drum(.16,1.62,.05,M.steel,10,.012),fine(()=>[box([.6,1.1,.5],[.02,.2,.26],E.mustard,{r:.006}),tube([[0,1.7,-.5],[0,1.78,-.5],[.2,1.78,-.5],[.2,1.5,-.5]],.018,M.steel,{n:5})]))
 return g
},[1.25,1.85,3.7])
/** A round bale lying along z: straw wound in a spiral, the net that holds it. */
function bale(r:number,L:number,n=16):G[]{
 const end=(k:number)=>k%2?C.straw:mix(C.hay,C.leather,.18),line:[number,number][]=[[0,-L/2+.02],[r*.25,-L/2],[r*.5,-L/2+.015],[r*.75,-L/2],[r*.95,-L/2+.02],[r,-L/2+.07],[r,L/2-.07],[r*.95,L/2-.02],[r*.75,L/2],[r*.5,L/2-.015],[r*.25,L/2],[0,L/2-.02]]
 return [turn(lathe(line,n,(k,i)=>k===5?tone(i%2?C.hay:mix(C.hay,C.straw,.4),.04):end(k),{crease:50}),PI/2),...fine(()=>[-.3,0,.3].map(f=>turn(torus(r+.004,.006,0,mix(C.straw,E.white,.4),n,3),PI/2).translate(0,0,f*L)))]
}
/** 1.35 x 1.35 x 1.21: a round bale on the mown field. */
export const hay_bale=made(570,()=>bale(.675,1.21).map(q=>q.translate(0,.675,0)),[1.35,1.35,1.21])
/** 3.95 x 2.45 x 1.22: five round bales, three and two on them. */
export const hay_rows=made(572,()=>[-1.3,0,1.3].flatMap(x=>bale(.66,1.2,near()?14:10).map(q=>q.translate(x,.66,0))).concat([-.65,.65].flatMap(x=>bale(.66,1.2,near()?14:10).map(q=>q.rotateZ(.5).translate(x,1.79,0)))),[3.95,2.45,1.22])
/** A square bale, bound twice. */
const square=(c:V,s:V,ry=0):G[]=>[turn(box(c,s,tone(C.hay,.06),{r:.035,wear:.5}),0,ry,0,c),...fine(()=>[-.25,.25].map(f=>turn(box([c[0],c[1],c[2]+f*s[2]],[s[0]+.012,s[1]+.012,.014],mix(C.straw,E.white,.3)),0,ry,0,c)))]
/** 2.5 x 1.75 x 1.25: square bales stacked in three courses. */
export const hay_stack=made(574,()=>{
 const g:G[]=[];for(let i=0;i<3;i++)g.push(square([-.83+i*.83,.29,0],[.8,.56,1.2],rnd(-.03,.03)))
 for(let i=0;i<2;i++)g.push(square([-.42+i*.84,.87,.02],[.8,.56,1.16],rnd(-.04,.04)));g.push(square([.05,1.45,0],[.82,.56,1.1],.08))
 g.push(fine(()=>Array.from({length:7},(_,i)=>skin([[-1.2+i*.4,0,.62],[-1.14+i*.4,0,.66],[-1.18+i*.4+rnd(-.05,.05),.16,.7]],[[0,1,2]],C.straw,{two:true}))))
 return g
},[2.5,1.75,1.25])
/** A cart wheel on an axle along x: felloes, an iron tyre, a turned hub, spokes. */
export function wheel(r:number,w=.07,spokes=10):G[]{
 const g:G[]=[lathe([[r-.09,-w/2],[r-.006,-w/2],[r,-w/2+.008],[r,w/2-.008],[r-.006,w/2],[r-.09,w/2],[r-.09,-w/2]],near()?16:10,k=>k===2?M.iron:W.larch,{crease:40}),lathe([[0,-w*1.1],[.05,-w*1.1],[.085,-w*.5],[.085,w*.5],[.05,w*1.3],[.03,w*1.5],[0,w*1.5]],8,k=>k>3?M.iron:W.beam,{crease:40})]
 for(let i=0;i<(near()?spokes:spokes/2);i++){const a=i/(near()?spokes:spokes/2)*TAU;g.push(rod([Math.cos(a)*.07,0,Math.sin(a)*.07],[Math.cos(a)*(r-.08),0,Math.sin(a)*(r-.08)],.018,W.warm,{n:4}))}
 return g.map(q=>q.rotateZ(PI/2))
}
/** 2.0 x 1.85 x 4.85: the hay cart: four spoked wheels, ladder sides, a drawbar, a load. */
export const hay_cart=made(576,()=>{
 const g:G[]=[]
 for(const z of [-1.0,1.2])for(const s of [-1,1])g.push(...wheel(z<0?.5:.56,.07,z<0?10:12).map(q=>q.translate(s*.86,z<0?.5:.56,z)))
 for(const z of [-1.0,1.2])g.push(rod([-.86,z<0?.5:.56,z],[.86,z<0?.5:.56,z],.035,M.iron,{n:6}),plank([0,(z<0?.5:.56)+.1,z],[1.3,.12,.14],W.beam,{r:.014,grain:0}))
 g.push(plank([0,.78,.15],[.12,.1,3.0],W.beam,{r:.014,grain:2}))
 for(let i=0;i<5;i++)g.push(plank([-.48+i*.24,.86,.15],[.225,.04,3.1],tone(W.larch,.06),{r:.008,grain:2,end:W.tan}))
 for(const s of [-1,1]){g.push(board([s*.6,.9,-1.38],[s*.86,1.42,-1.38],.05,.06,W.larch,{r:.01}),board([s*.6,.9,1.68],[s*.86,1.42,1.68],.05,.06,W.larch,{r:.01}),plank([s*.86,1.42,.15],[.055,.055,3.2],W.larch,{r:.01,grain:2}),plank([s*.72,1.15,.15],[.045,.045,3.2],W.larch,{r:.01,grain:2}))
  for(let i=0;i<(near()?9:4);i++){const n=near()?9:4,z=-1.3+i*2.9/(n-1);g.push(rod([s*.6,.88,z],[s*.87,1.44,z],.016,W.warm,{n:4}))}}
 g.push(board([0,.74,-1.3],[0,.42,-3.3],.07,.07,W.beam,{r:.012}),fine(()=>[plank([0,.42,-3.26],[.7,.05,.05],W.beam,{r:.01,grain:0}),torus(.05,.01,0,M.iron,8,4).rotateX(PI/2).translate(0,.42,-3.32)]))
 for(const [x,y,z,sx,sy,sz] of [[0,1.2,.15,1.4,.7,3.0],[-.1,1.5,-.4,1.1,.5,1.6],[.12,1.52,.8,1.15,.55,1.5]] as number[][])g.push(pod([x,y,z],[sx,sy,sz],tone(C.hay,.05),{round:.8,nu:8,nv:5}))
 return g
})
/** 5.2 x 2.65 x 2.6: kayaks on a roofed rack at the shore. */
export const kayak_rack=made(578,()=>{
 const g:G[]=[],col=[E.teal,E.mustard,E.red,E.cream,E.sky,E.orange]
 for(const x of [-2.1,0,2.1]){g.push(plank([x,1.2,-.9],[.1,2.4,.1],W.larch,{r:.016,grain:1}),plank([x,1.05,.9],[.1,2.1,.1],W.larch,{r:.016,grain:1}),board([x,2.5,-1.2],[x,2.08,1.22],.09,.08,W.larch,{r:.012}))
  for(const y of [.55,1.1,1.65])g.push(plank([x,y,0],[.07,.07,1.9],W.warm,{r:.012,grain:2}))}
 g.push(...shingles(5.2,[2.12,1.3],[2.62,-1.3],4,8,[W.grey,W.larch,W.beam]))
 let k=0;for(const y of [.55,1.1,1.65])for(const z of [-.42,.42]){const c=col[k++%6],hull=(t:number):V[]=>{const w=Math.sin(t*PI)**.6,x=-2.45+t*4.9;return Array.from({length:8},(_,i)=>{const a=i/8*TAU;return [x,y+.2+Math.sin(a)*.14*w+(1-w)*.05,z+Math.cos(a)*.3*w] as V})}
  g.push(...loft([0.001,.08,.3,.5,.7,.92,.999].map(hull),(q,i)=>i===1||i===2?mix(c,E.white,.5):c,{caps:true,cap:c,crease:50}),fine(()=>pod([.1,y+.335,z],[.7,.03,.3],E.black,{round:.7,nu:6,nv:3})))}
 return g
},[5.2,2.65,2.6])
/** 2.1 x 2.2 x .5: the notice board of the village under its own little roof. */
export const notice_board=made(580,()=>{
 const g:G[]=[]
 for(const s of [-1,1])g.push(plank([s*.86,.98,0],[.1,1.96,.1],W.larch,{r:.016,grain:1}))
 g.push(box([0,1.25,0],[1.66,1.0,.06],W.beam,{r:.012}),box([0,1.25,.035],[1.5,.86,.02],plain(0xb08a5c),{r:.006}),plank([0,.72,0],[1.7,.07,.09],W.larch,{r:.012,grain:0}),plank([0,1.79,0],[1.7,.07,.09],W.larch,{r:.012,grain:0}))
 for(const e of [-1,1])g.push(...shingles(2.1,[1.9,e*.25],[2.18,0],2,5).map(q=>q))
 g.push(plank([0,2.19,0],[2.1,.04,.06],W.beam,{r:.01,grain:0}))
 const paper=[[-.5,1.45,.3,.38,E.cream],[-.12,1.5,.26,.3,E.white],[.28,1.42,.34,.44,mix(E.cream,E.mustard,.25)],[-.48,1.02,.3,.26,E.white],[-.08,1.06,.3,.36,mix(E.cream,E.sky,.3)],[.36,1.0,.28,.22,E.cream],[.62,1.5,.2,.26,E.white]] as [number,number,number,number,Paint][]
 for(const [x,y,w,h,p] of paper)g.push(turn(box([x,y,.05],[w,h,.006],p),0,0,rnd(-.06,.06),[x,y,.05]),fine(()=>[pod([x,y+h/2-.03,.058],[.022,.022,.012],E.red,{round:.9,nu:5,nv:3}),...[.1,.02,-.06].filter(d=>Math.abs(d)<h/2-.05).map(d=>box([x-.02,y+d,.0545],[w*.62,.012,.002],E.grey))]))
 return g
},[2.1,2.2,.5])
/** 1.25 x .16 x 1.05: a pallet. */
const pal=()=>{
 const g:G[]=[];for(let i=0;i<5;i++)g.push(plank([0,.143,-.465+i*.2325],[1.25,.034,.12],tone(W.tan,.08),{r:.006,grain:0,end:W.end}))
 for(const x of [-.565,0,.565])g.push(plank([x,.076,0],[.1,.1,1.05],tone(W.larch,.06),{r:.008,grain:2}))
 for(const z of [-.465,0,.465])g.push(plank([0,.013,z],[1.25,.026,.12],tone(W.tan,.08),{r:.005,grain:0}))
 return g
}
export const pallet=made(582,pal,[1.25,.16,1.05]),pickup_pallet=made(583,pal)
/** 2.6 x 2.5 x 2.6: a parasol over a round table and three stools. */
export const parasol=made(584,()=>{
 const g:G[]=[rod([0,0,0],[0,2.46,0],.025,W.fresh,{n:7}),drum(.2,0,.06,S.mid,10,.015),pod([0,2.47,0],[.08,.08,.08],W.fresh,{round:.9,nu:6,nv:4})],n=8,R=1.29
 for(let i=0;i<n;i++){const a0=i/n*TAU,a1=(i+1)/n*TAU,p=i%2?C.cream:C.madder,P=(a:number,t:number):V=>[Math.cos(a)*R*t,2.42-t*t*.42-.03*Math.sin(t*PI),Math.sin(a)*R*t]
  g.push(sheet(1,3,(u,v)=>P(a0+(a1-a0)*u,v),p,{two:mix(p,W.dark,.2),keep:true,crease:50,sway:(u,v)=>v>.9?.5:0} as never))
  g.push(sheet(1,1,(u,v)=>{const q=P(a0+(a1-a0)*u,1);return [q[0],q[1]-v*.13,q[2]]},p,{two:true,keep:true,sway:(u,v)=>.5+v*.5}))
  g.push(fine(()=>rod([0,2.12,0],P(a0,.96),.008,W.tan,{n:3})))}
 g.push(drum(.5,.7,.04,W.fresh,12,.01),rod([0,.3,0],[0,.7,0],.05,W.larch,{n:6}))
 for(let i=0;i<3;i++){const a=i/3*TAU+.5,x=Math.cos(a)*.85,z=Math.sin(a)*.85;g.push(drum(.17,.42,.035,W.fresh,10,.01).translate(x,0,z));for(let k=0;k<3;k++){const b=k/3*TAU;g.push(rod([x+Math.cos(b)*.09,.42,z+Math.sin(b)*.09],[x+Math.cos(b)*.15,0,z+Math.sin(b)*.15],.016,W.larch,{n:4}))}}
 return g
},[2.6,2.5,2.6])
/** 1.5 x .7 x .55: a planter of boards, in flower. */
export const planter=made(586,()=>{
 const g:G[]=[]
 for(let i=0;i<3;i++){for(const e of [-1,1])g.push(plank([0,.1+i*.13,e*.25],[1.46,.12,.035],tone(W.larch,.06),{r:.008,grain:0}));for(const s of [-1,1])g.push(plank([s*.72,.1+i*.13,0],[.035,.12,.48],tone(W.larch,.06),{r:.008,grain:2}))}
 for(const s of [-1,1])for(const e of [-1,1])g.push(plank([s*.71,.22,e*.24],[.07,.44,.07],W.beam,{r:.01,grain:1}))
 g.push(pod([0,.38,0],[1.4,.12,.46],N.soil,{round:.3,nu:5,nv:3}))
 for(let i=0;i<5;i++)g.push(pod([-.54+i*.27,.5+rnd(.03),rnd(-.03,.03)],[.4,.26,.44],tone(leafy,.08),{round:.8,nu:6,nv:4}))
 for(let i=0;i<(near()?13:5);i++){const n=near()?13:5,x=-.6+i*1.2/(n-1);g.push(pod([x,.61+rnd(.04),(i%3-1)*.12+rnd(-.03,.03)],[.12,.09,.12],flower[i%4],{round:.9,nu:6,nv:4}))}
 return g
},[1.5,.7,.55])
/** A market stall: a counter of boards, four posts, a striped awning whose valance moves, the day's goods in crates. */
const stall_=(p:Paint)=>()=>{
 const g:G[]=[]
 for(const s of [-1,1]){g.push(plank([s*1.36,1.2,.95],[.08,2.4,.08],W.larch,{r:.012,grain:1}),plank([s*1.36,1.32,-.95],[.08,2.64,.08],W.larch,{r:.012,grain:1}))}
 for(let i=0;i<4;i++)g.push(plank([0,.14+i*.19,.78],[2.8,.17,.035],tone(W.fresh,.06),{r:.008,grain:0}))
 for(let i=0;i<4;i++)g.push(plank([0,.93,.1+i*.21],[2.86,.045,.2],tone(W.fresh,.06),{r:.008,grain:0,end:W.end}))
 for(const s of [-1,1])g.push(plank([s*1.36,.86,.42],[.06,.09,1.0],W.larch,{r:.01,grain:2}))
 const nb=6;for(let i=0;i<nb;i++){const x0=-1.5+i*3/nb,x1=x0+3/nb,c=i%2?C.cream:p
  g.push(sheet(1,2,(u,v)=>[x0+(x1-x0)*u,2.72-v*.42-.03*Math.sin(v*PI),-1.1+v*2.25],c,{two:mix(c,W.dark,.25),keep:true,crease:60} as never),sheet(1,1,(u,v)=>[x0+(x1-x0)*u,2.3-v*.22*(1-.25*Math.abs(u-.5)),1.15],c,{two:true,keep:true,sway:(u,v)=>.3+v*.6}))}
 g.push(plank([0,2.66,-.95],[2.9,.06,.06],W.larch,{r:.01,grain:0}),plank([0,2.36,.95],[2.9,.06,.06],W.larch,{r:.01,grain:0}))
 const goods:[Paint,number][]=[[plain(0xb8402e),-1.02],[plain(0xd08a2e),-.34],[plain(0x7d9a3a),.34],[plain(0x6e3a5c),1.02]]
 for(const [c,x] of goods){g.push(...crate([x,.955,.42],[.6,.16,.5],W.fresh,1).map(q=>turn(q,-.12,0,0,[x,.955,.42])));const nx=4,nz=2;g.push(...(near()?Array.from({length:nx*nz},(_,i)=>pod([x-.21+(i%nx)*.14+rnd(-.01,.01),1.1+rnd(.03)+(Math.floor(i/nx)-1)*-.045,.32+Math.floor(i/nx)*.2],[.15,.14,.19],tone(c,.12),{round:.9,nu:5,nv:3})):[pod([x,1.08,.42],[.54,.16,.44],c,{round:.5,nu:4,nv:3})]))}
 return g
}
export const stall=made(588,stall_(C.madder),[3.0,2.75,2.3]),stall_green=made(588,stall_(E.green),[3.0,2.75,2.3]),stall_yellow=made(588,stall_(E.mustard),[3.0,2.75,2.3])
/** .82 x .92 x .8: four worn tyres, stacked as they came off. */
export const tyre_stack=made(590,()=>{
 const g:G[]=[],one=()=>lathe([[.2,.03],[.27,.0],[.36,.01],[.395,.06],[.4,.115],[.395,.17],[.36,.22],[.27,.23],[.2,.2],[.2,.03]],near()?14:9,k=>k===3||k===4?mix(tyre,E.grey,.12):tyre,{crease:44})
 for(let i=0;i<4;i++)g.push(one().translate(rnd(-.012,.012),i*.23,rnd(-.012,.012)).rotateY(rnd(TAU)))
 return g
},[.82,.92,.8])
/** 2.1 x 2.75 x 1.6: the draw well: a ring of stones, a windlass with its crank, a bucket, a shingle roof. */
export const well=made(592,()=>{
 const g:G[]=[lathe([[.5,0],[.78,0],[.8,.05],[.78,.78],[.74,.84],[.52,.84],[.5,.8],[.5,0]],12,(k,i)=>k===4?S.light:tone((i+k)%2?S.mid:S.dark,.04),{crease:30})]
 for(let j=0;j<3;j++)for(let i=0;i<(near()?9:0);i++){const a=(i+j*.5)/9*TAU;g.push(rock([Math.cos(a)*.77,.14+j*.26,Math.sin(a)*.77],[.44,.22,.18],{detail:0,rough:.1,moss:j?0:.25,seed:i*7+j,flat:.2}).rotateY(0))}
 g.push(lathe([[0,.3],[.5,.3]],12,own(plain(0x2c4a52)),{crease:80}))
 for(const s of [-1,1])g.push(plank([s*.95,1.1,0],[.11,2.2,.11],W.larch,{r:.016,grain:1}),board([s*.95,2.1,-.7],[s*.95,2.62,0],.08,.07,W.larch,{r:.01}),board([s*.95,2.1,.7],[s*.95,2.62,0],.08,.07,W.larch,{r:.01}))
 g.push(turn(drum(.09,-.8,1.6,W.warm,8,.02),0,0,PI/2).translate(0,1.42,0),tube([[.9,1.42,0],[1.0,1.42,0],[1.0,1.22,0],[1.05,1.22,0]],.014,M.iron,{n:5}),...[0,1,2,3].map(i=>torus(.094,.008,0,C.rope,8,3).rotateZ(PI/2).translate(-.08+i*.04,1.42,0)),rod([0,1.33,0],[0,1.02,0],.008,C.rope,{n:4}))
 g.push(lathe([[0,.82],[.1,.82],[.13,1.02],[.12,1.03],[.09,.85],[0,.85]],8,(k)=>k<3?W.tan:W.dark,{crease:40}),tube([[-.125,1.0,0],[-.09,1.1,0],[.09,1.1,0],[.125,1.0,0]],.006,M.iron,{n:4}))
 for(const e of [-1,1])g.push(...shingles(2.1,[2.08,e*.8],[2.72,0],3,5).map(q=>q))
 g.push(plank([0,2.74,0],[2.14,.05,.08],W.beam,{r:.01,grain:0}))
 return g
},[2.1,2.75,1.6])
/** 1.26 x .84 x .72: bales of wool, strapped, on two boards. */
export const wool=made(594,()=>{
 const b=(c:V,s:V,ry:number)=>[turn(pod(c,s,tone(mix(C.wool,C.canvas,.3),.03),{round:.42,nu:8,nv:5}),0,ry,0,c),...fine(()=>[-.22,.22].map(f=>turn(box([c[0]+f*s[0],c[1],c[2]],[.03,s[1]*.97,s[2]*.97],C.leather,{r:.01}),0,ry,0,c)))]
 return [plank([0,.025,-.2],[1.2,.05,.14],W.fresh,{r:.008,grain:0}),plank([0,.025,.2],[1.2,.05,.14],W.fresh,{r:.008,grain:0}),b([-.3,.26,0],[.6,.42,.66],.05),b([.32,.26,.02],[.6,.42,.64],-.06),b([.02,.64,0],[.62,.38,.62],.12)]
})
/** .4 x .7 x .4: a road cone. */
export const cone=made(596,()=>[box([0,.02,0],[.4,.04,.4],E.black,{r:.012}),lathe([[.15,.04],[.118,.22],[.113,.22],[.09,.38],[.085,.38],[.06,.52],[.035,.68],[0,.7]],12,k=>k===2?E.white:k===4?E.white:E.orange,{crease:60})],[.4,.7,.4])
