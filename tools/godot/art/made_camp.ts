// Camp gear, as the outfitter of the valley sells it: green and cream enamel, canvas, waxed wood, brass and leather.
import {all,band,beam,board,box,C,drum,E,fine,type G,lathe,loft,M,made,mirror,mix,N,near,own,type Paint,plank,pod,put,rnd,rock,rod,S,sheet,skin,slab,stud,tone,torus,tube,turn,type V,W} from './atelier.ts'
import {ashes,billet,lashing,lay,log,rope,stones} from './parts.ts'
const PI=Math.PI,ring=(n:number,f:(a:number,i:number)=>V)=>Array.from({length:n},(_,i)=>f(i/n*PI*2,i))

/** .46 x .28 x .32: the burner stands a little in front of the middle, the lid stands open behind it. */
export const camp_stove=made(352,()=>{
 const X=.225,Z=.14,B=.075,z=-.01
 return [box([0,B/2+.006,0],[X*2,B-.012,Z*2],E.green,{r:.016}),slab(-X+.016,X-.016,B-.008,B+.002,-Z+.016,Z-.028,M.iron,{r:.003}),
  box([0,B*.5+.006,-Z],[X*1.3,.036,.008],E.cream,{r:.003}),...[-.1,.1].map(x=>turn(drum(.017,0,.022,M.brass,8,.004),-PI/2).translate(x,B*.5+.006,-Z-.002)),
  drum(.06,B,.02,M.steel,12,.006).translate(0,0,z),lathe([[.034,B+.02],[.046,B+.03],[.022,B+.034],[0,B+.034]],10,M.brass).translate(0,0,z),
  ...[0,1,2,3].map(i=>{const a=i*PI/2+PI/4;return beam([Math.cos(a)*.036,B+.044,Math.sin(a)*.036+z],[Math.cos(a)*.128,B+.044,Math.sin(a)*.128+z],.013,.008,M.iron,{r:.002})}),torus(.084,.005,B+.044,M.iron,12,4).translate(0,0,z),
  // the lid, and the two screens that fold out of it against the wind
  turn(box([0,B+.098,Z-.008],[X*2,.196,.016],E.green,{r:.007}),.05,0,0,[0,B,Z-.008]),turn(box([0,B+.1,Z-.018],[X*2-.05,.13,.004],E.sage,{r:.001}),.05,0,0,[0,B,Z-.008]),
  ...[-1,1].map(s=>sheet(1,1,(u,v)=>[s*(X+.004+u*.012),B+v*(.19-u*.06),Z-.014-u*.15],E.green,{two:E.sage,crease:0})),
  ...[-1,1].flatMap(s=>[-1,1].map(e=>drum(.016,0,.012,N.rubber,6,.003).translate(s*(X-.045),0,e*(Z-.035)))),
  fine(()=>[tube([[-.06,B*.5+.01,-Z-.004],[-.06,B*.5-.002,-Z-.03],[.06,B*.5-.002,-Z-.03],[.06,B*.5+.01,-Z-.004]],.0045,M.steel,{n:5}),box([X-.02,B*.5+.006,-Z],[.03,.02,.01],M.brass,{r:.003})])]
},[.46,.28,.32])
/** .7 x .4 x .4: a steel box with a cream lid, a latch and two handles. */
export const cooler=made(356,()=>{
 const X=.345,Z=.19,H=.31
 return [box([0,.02+H/2,0],[X*2,H,Z*2],E.green,{r:.03}),box([0,.02+H*.62,0],[X*2+.004,.05,Z*2+.004],E.cream,{r:.012}),box([0,.02+H+.025,0],[X*2+.014,.05,Z*2+.014],E.cream,{r:.02}),box([0,.02+H+.052,0],[X*1.5,.01,Z*1.3],E.white,{r:.004}),
  ...[-1,1].flatMap(s=>[-1,1].map(e=>drum(.022,0,.022,N.rubber,7,.004).translate(s*(X-.06),0,e*(Z-.05)))),
  // the latch in front, the swing handles at the ends, the drain
  box([0,.02+H-.02,-Z-.004],[.07,.09,.012],M.steel,{r:.004}),box([0,.02+H+.012,-Z-.01],[.05,.022,.014],M.steel,{r:.004}),
  ...[-1,1].flatMap(s=>[tube([[s*(X+.002),.02+H*.7,-.09],[s*(X+.032),.02+H*.52,-.09],[s*(X+.032),.02+H*.52,.09],[s*(X+.002),.02+H*.7,.09]],.007,M.steel,{n:6}),fine(()=>tube([[s*(X+.032),.02+H*.52,-.055],[s*(X+.032),.02+H*.52,.055]],.013,W.warm,{n:7})),...[-.09,.09].map(z=>box([s*X,.02+H*.7,z],[.014,.03,.03],M.steel,{r:.004}))]),
  fine(()=>[turn(drum(.014,0,.02,E.cream,7,.003),0,0,-PI/2).translate(X,.06,Z*.55),...[-1,1].flatMap(s=>[-1,1].map(e=>box([s*(X-.012),.02+H-.004,e*(Z-.012)],[.05,.03,.05],M.steel,{r:.008})))])]
},[.7,.4,.4])
/** .36 x .46 x .32: twenty litres of water in an enamelled can, a brass tap low in front. */
export const water_keg=made(358,()=>{
 const X=.17,Z=.125,H=.39
 return [box([0,H/2,.02],[X*2,H,Z*2],E.sky,{r:.045}),...[-1,1].map(s=>box([s*X,H*.5,.02],[.008,H*.6,Z*1.25],mix(E.sky,E.white,.25),{r:.004})),box([0,H*.5,.02+Z],[X*1.3,H*.6,.008],mix(E.sky,E.white,.25),{r:.004}),
  box([0,H*.5,.02-Z],[X*1.3,.1,.006],E.cream,{r:.002}),
  // the grip on top, the cap and the tap
  tube([[-.075,H-.004,.03],[-.075,H+.045,.03],[.075,H+.045,.03],[.075,H-.004,.03]],.013,E.sky,{n:7}),drum(.045,H-.004,.04,E.red,10,.008).translate(.085,0,-.045),drum(.03,H+.03,.012,E.red,10,.004).translate(.085,0,-.045),
  turn(drum(.016,0,.06,M.brass,8,.003),-PI/2).translate(0,.07,.02-Z+.004),turn(drum(.011,0,.04,M.brass,7,.002),0,0,0).translate(0,.035,.02-Z-.045),box([0,.09,.02-Z-.04],[.045,.012,.014],M.brass,{r:.004})]
},[.36,.46,.32])
/** .9 x .44 x .46: boards, iron straps, a round lid, a leather tongue and two rope grips. */
export const camp_chest=made(354,()=>{
 const X=.435,Z=.215,B=.27,g:G[]=[],arc=(x:number,r0=0)=>ring(9,(a,i)=>{const t=-PI/2+i/8*PI;return [x,B+Math.cos(t)*(.135+r0),Math.sin(t)*(Z+r0)] as V})
 for(let i=0;i<3;i++){const y=.03+i*.082;g.push(box([0,y+.04,0],[X*2,.078,Z*2],tone(W.warm,.06),{r:.008,grain:0}))}
 g.push(slab(-X+.02,X-.02,0,.03,-Z+.02,Z-.02,W.beam,{r:.006}))
 // the lid: boards over a bow
 const n=7;for(let i=0;i<n;i++){const t0=-PI/2+i/n*PI,t1=-PI/2+(i+1)/n*PI,a:V=[0,B+Math.cos(t0)*.125,Math.sin(t0)*Z*.98],b:V=[0,B+Math.cos(t1)*.125,Math.sin(t1)*Z*.98],m:V=[0,(a[1]+b[1])/2,(a[2]+b[2])/2],l=Math.hypot(b[1]-a[1],b[2]-a[2])
  g.push(turn(plank([0,0,0],[X*2,.022,l+.004],tone(W.fresh,.06),{r:.005,grain:0}),Math.atan2(-(b[1]-a[1]),b[2]-a[2])).translate(m[0],m[1]+.008,m[2]))}
 for(const s of [-1,1])g.push(box([s*(X-.004),B+.045,0],[.016,.09,Z*1.7],W.larch,{r:.004}))
 for(const x of [-.27,.27]){g.push(band([[x,.0,-Z-.004],[x,B,-Z-.004]],.05,.006,M.iron,[1,0,0]),band([[x,.0,Z+.004],[x,B,Z+.004]],.05,.006,M.iron,[1,0,0]),band(arc(x,.012).slice(0,9),.05,.006,M.iron,[1,0,0]))
  g.push(...fine(()=>[.06,.2].flatMap(y=>[-1,1].map(e=>stud([x,y,e*(Z+.008)],[0,0,e],.008))) as G[]) as G[])}
 g.push(band([[0,B+.03,-Z-.02],[0,B-.02,-Z-.012],[0,B-.09,-Z-.012]],.05,.008,C.leather,[1,0,0]),box([0,B-.06,-Z-.018],[.04,.03,.01],M.brass,{r:.003}))
 for(const s of [-1,1])g.push(tube([[s*(X+.004),.2,-.07],[s*(X+.03),.15,-.045],[s*(X+.035),.13,0],[s*(X+.03),.15,.045],[s*(X+.004),.2,.07]],.011,C.rope,{n:6}),...fine(()=>[-.07,.07].map(z=>box([s*X,.2,z],[.012,.04,.04],M.iron,{r:.004}))) as G[])
 return g
},[.9,.44,.46])
/** 1.1 x .72 x .62: a top of slats on two crossed frames. */
export const fold_table=made(350,()=>{
 const g:G[]=[],X=.53,Z=.285,T=.7,n=9
 for(let i=0;i<n;i++){const z=-Z+(i+.5)*(Z*2/n);g.push(plank([0,T+.008,z],[X*2,.022,Z*2/n-.006],tone(W.fresh,.07),{r:.006,grain:0,end:W.end}))}
 for(const x of [-X+.05,X-.05])g.push(box([x,T-.014,0],[.05,.022,Z*2-.04],W.larch,{r:.005}))
 for(const s of [-1,1]){const x=s*(X-.09)
  g.push(beam([x-s*.012,0,-Z+.03],[x-s*.012,T-.025,Z-.06],.034,.024,W.warm,{r:.006,up:[1,0,0]}),beam([x+s*.012,0,Z-.03],[x+s*.012,T-.025,-Z+.06],.034,.024,W.warm,{r:.006,up:[1,0,0]}))
  g.push(turn(drum(.012,0,.06,M.steel,7,.002),0,0,PI/2).translate(x+.03,T*.485,0))}
 g.push(beam([-X+.09,.16,-Z+.09],[X-.09,.16,-Z+.09],.03,.02,W.larch,{r:.005}),beam([-X+.09,.16,Z-.09],[X-.09,.16,Z-.09],.03,.02,W.larch,{r:.005}))
 return g
},[1.1,.72,.62])
/** .68 x .94 x .62: a director's chair, canvas on a frame of ash. */
export const camp_chair=made(351,()=>{
 const g:G[]=[],X=.29,S=.46,w=W.fresh
 for(const s of [-1,1]){const x=s*X
  // the crossed legs of one side, the arm and the post of the back
  g.push(beam([x,0,-.26],[x,S,.19],.036,.026,w,{r:.007,up:[1,0,0]}),beam([x,0,.2],[x,S,-.25],.036,.026,w,{r:.007,up:[1,0,0]}),beam([x,S+.005,-.27],[x,S+.005,.21],.03,.04,w,{r:.008}))
  g.push(beam([x,S,.2],[x,.93,.26],.032,.03,w,{r:.008,up:[1,0,0]}),beam([x,.66,-.27],[x,.66,.22],.026,.05,w,{r:.01}),beam([x,S,-.24],[x,.66,-.24],.03,.03,w,{r:.007,up:[1,0,0]}))
  g.push(...fine(()=>[turn(drum(.009,0,.05,M.brass,6,.002),0,0,PI/2).translate(x+.025,S*.5,-.03)]) as G[])}
 g.push(beam([-X,.08,-.2],[X,.08,-.2],.024,.024,w,{r:.006}),beam([-X,.08,.15],[X,.08,.15],.024,.024,w,{r:.006}))
 // seat and back: canvas that hangs a little
 g.push(sheet(6,4,(u,v)=>[(-X+.01)+u*(2*X-.02),S+.012-.035*Math.sin(u*PI)*(.6+.4*Math.sin(v*PI)),-.25+v*.44],C.madder,{two:mix(C.madder,C.hide,.35)}))
 g.push(sheet(6,3,(u,v)=>[(-X+.01)+u*(2*X-.02),.72+v*.2,.235+v*.025+.03*Math.sin(u*PI)],C.madder,{two:mix(C.madder,C.hide,.35)}))
 return g
},[.68,.94,.62])
/** A storm lantern standing on the ground at the origin, .33 high without its bail: tank, burner, glass in its cage, a cap. */
export function lantern(red:Paint=E.red,n=14):G[]{
 const g:G[]=[lathe([[0,0],[.078,0],[.086,.01],[.086,.045],[.07,.066],[.038,.078],[.03,.09],[.03,.1],[0,.1]],n,(k)=>k===3?mix(red,E.brick,.5):red),
  lathe([[.03,.1],[.05,.104],[.05,.112],[.04,.118]],n,M.brass),
  lathe([[.04,.118],[.058,.15],[.064,.19],[.056,.235],[.04,.258]],n,own(N.glass),{crease:70}),
  lathe([[.034,.258],[.05,.262],[.056,.272],[.04,.296],[.03,.3],[.03,.318],[.018,.33],[0,.332]],n,red)]
 for(const s of [-1,1]){g.push(tube([[s*.083,.05,0],[s*.089,.12,0],[s*.089,.25,0],[s*.06,.29,0],[s*.04,.3,0]],.0055,M.steel,{n:5}))}
 if(n>10)g.push(...fine(()=>[torus(.069,.003,.16,M.steel,12,4),torus(.066,.003,.215,M.steel,12,4),turn(drum(.012,0,.03,M.brass,7,.003),0,0,PI/2).translate(.075,.1,0)]) as G[])
 return g
}
/** .2 x .38 x .18: a storm lantern with its bail up. */
export const oil_lantern=made(306,()=>[lantern(),fine(()=>tube(Array.from({length:9},(_,i)=>{const a=i/8*PI;return [-Math.cos(a)*.088,.275+Math.sin(a)*.098,0] as V}),.004,M.steel,{n:5}))],[.2,.38,.18])
/** .85 x .85 x .8: a shipping crate: posts, slats, a brace on two sides, a loose lid. */
export const wood_crate=made(301,()=>{
 const g:G[]=[],X=.4,Z=.375,T=.8
 g.push(slab(-X+.03,X-.03,.03,T-.06,-Z+.03,Z-.03,W.beam,{r:0}))
 for(let i=0;i<5;i++){const y=.045+(i+.5)*.147;for(const s of [-1,1]){g.push(plank([0,y,s*(Z-.014)],[X*2-.06,.135,.026],tone(W.fresh,.09),{r:.006,grain:0}),plank([s*(X-.014),y,0],[.026,.135,Z*2-.06],tone(W.fresh,.09),{r:.006,grain:2}))}}
 for(const s of [-1,1])for(const e of [-1,1])g.push(box([s*(X-.02),T/2,e*(Z-.02)],[.075,T,.075],W.warm,{r:.012,grain:1}))
 for(const s of [-1,1])g.push(board([-X+.09,.1,s*(Z+.004)],[X-.09,T-.13,s*(Z+.004)],.085,.022,W.tan,{r:.005}))
 for(let i=0;i<5;i++){const x=-X+(i+.5)*(X*2/5);g.push(plank([x,T+.006,0],[X*2/5-.008,.024,Z*2+.01],tone(W.pale,.08),{r:.006,grain:2,end:W.end}))}
 g.push(...fine(()=>[-1,1].flatMap(s=>[-1,1].flatMap(e=>[.12,.68].map(y=>stud([s*(X-.02),y,e*(Z+.001)],[0,0,e],.009))))) as G[])
 return g
},[.85,.85,.8])

// ------------------------------------------------------------------------------------------------ the camp itself
/** 4.1 x 2.46 x 3.8: a ridge tent of canvas on crossed poles; the door is at +z, its flaps tied back. */
export const camp_tent=made(360,()=>{
 const g:G[]=[],X=1.5,E0=.38,R=2.28,Z=1.5,can=C.canvas,inn=mix(C.canvas,C.hide,.3),trim=C.madder
 const roof=(s:number,u:number,v:number):V=>[s*v*X,R-(R-E0)*v-Math.sin(v*PI)*.05*(1-.6*Math.abs(u-.5)*2)-Math.sin(u*PI)*.03*v,-Z+u*2*Z]
 for(const s of [-1,1]){
  g.push(sheet(8,5,(u,v)=>roof(s,u,v*.91),can,{two:inn}),sheet(8,1,(u,v)=>roof(s,u,.91+v*.09),trim,{two:mix(trim,C.hide,.4)}))
  g.push(sheet(8,1,(u,v)=>[s*(X+v*.07),E0*(1-v),-Z+u*2*Z],can,{two:inn}))
  // the door: each half drawn aside and tied
  const A:V=[s*(X+.07),0,Z],B:V=[s*.74,0,Z+.03],Cc:V=[s*.5,1.12,Z+.05],D:V=[0,R,Z],Ev:V=[s*X,E0,Z]
  g.push(skin([A,B,Cc,D,Ev],[[0,1,2,4],[4,2,3]],can,{two:inn,out:[0,1,0],crease:60}),tube([B,Cc,[s*.16,1.9,Z+.03],D],.045,mix(can,C.sand,.35),{n:6}))
  g.push(...fine(()=>[pod([s*.5,1.12,Z+.07],[.1,.07,.1],C.rope),rod([s*.5,1.1,Z+.09],[s*.53,.9,Z+.1],.007,C.rope)]) as G[])
  // guy ropes and their pegs
  for(const z of [-1.3,0,1.3]){g.push(rope([s*X,E0,z],[s*2.0,.06,z],.02,.007),rod([s*1.975,.15,z],[s*2.03,-.03,z],.018,W.fresh),...fine(()=>box([s*(X-.02),E0+.012,z],[.12,.02,.12],C.leather,{r:.006})) as G[])}
 }
 g.push(skin([[-X-.07,0,-Z],[0,0,-Z],[0,R,-Z],[-X,E0,-Z],[X+.07,0,-Z],[X,E0,-Z]],[[0,1,2,3],[1,4,5,2]],can,{two:inn,out:[0,1,0],crease:60}))
 for(const e of [-1,1]){const z=e*(Z+.05)
  for(const s of [-1,1])g.push(tube([[s*1.04,0,z],[-s*.075,R+.16,z]],.03,tone(W.fresh,.06),{n:7,cap:true}),rope([0,R+.02,z],[s*.55,.05,e*1.86],.03,.007),rod([s*.53,.15,e*1.84],[s*.56,-.03,e*1.88],.018,W.fresh))
  g.push(pod([0,R+.03,z],[.13,.11,.13],C.rope))}
 g.push(tube([[0,R+.015,-Z-.14],[0,R+.015,Z+.14]],.028,W.warm,{n:7,cap:true}))
 return g
},[4.1,2.46,3.8])
/** 2.0 x 2.12 x 2.7: what lies in the tent: a groundsheet, a made bed, a box with a mug; the lamp hangs in the door (0, 1.66, 1.22). */
export const tent_gear=made(362,()=>{
 const g:G[]=[box([0,.008,0],[2.0,.016,2.7],C.olive,{r:.006}),...fine(()=>[-1,1].map(s=>tube([[s*.97,.016,-1.32],[s*.97,.016,1.32]],.016,mix(C.olive,C.hide,.3),{n:5}))) as G[]]
 // the bed: a mat, a quilted bag, a pillow
 g.push(box([.45,.04,-.2],[.78,.05,2.0],C.sand,{r:.02}),pod([.45,.11,-.06],[.7,.15,1.5],C.madder,{round:.45,nu:12,nv:6}),pod([.45,.12,-1.0],[.52,.13,.34],C.cream,{round:.5}))
 g.push(...fine(()=>[-.45,-.1,.25,.55].map(z=>box([.45,.17,z],[.66,.012,.025],mix(C.madder,C.hide,.45),{r:.004}))) as G[],sheet(3,2,(u,v)=>[.13+u*.64,.185-Math.abs(u-.5)*.09+v*.01,-.78+v*.26],C.cream,{two:true}))
 // the box: tea things on it, boots beside it
 for(let i=0;i<3;i++)g.push(box([-.56,.055+i*.1,-.75],[.46,.094,.34],tone(W.fresh,.07),{r:.008,grain:0}))
 g.push(lathe([[0,.31],[.04,.31],[.043,.32],[.043,.39],[.046,.395],[.04,.395],[.038,.33],[0,.33]],10,E.white).translate(-.62,0,-.72),...fine(()=>[torus(.022,.006,0,E.white,8,4).rotateX(PI/2).translate(-.575,.355,-.72),box([-.45,.32,-.78],[.16,.022,.12],E.teal,{r:.006})]) as G[])
 for(const s of [-1,1])g.push(pod([-.55+s*.07,.07,.1],[.11,.13,.27],C.hide,{round:.55}),lathe([[.05,.1],[.055,.24],[.05,.25],[.04,.25]],8,C.leather).translate(-.55+s*.07,0,.19))
 // the lamp on its wire
 g.push(lantern(E.red,9).map(q=>q.translate(0,1.476,1.22)),rod([0,1.8,1.22],[0,2.12,1.22],.006,M.steel),fine(()=>tube(Array.from({length:7},(_,i)=>{const a=i/6*PI;return [-Math.cos(a)*.088,1.751+Math.sin(a)*.07,1.22] as V}),.004,M.steel,{n:5})) as G[])
 return g
},[2.0,2.12,2.7])
/** 3.5 x 2.45 x 3.1: canvas over four poles, its hem cut in tongues that move in the wind. */
export const camp_awning=made(364,()=>{
 const g:G[]=[],X=1.62,Z=1.42,H=2.3,can=C.sand,inn=mix(C.sand,C.hide,.3)
 const top=(u:number,v:number):V=>[-X+u*2*X,H-.16*Math.sin(u*PI)*Math.sin(v*PI)-.1*(1-Math.sin(v*PI))*0+.1*Math.abs(u-.5)*0,-Z+v*2*Z]
 g.push(sheet(8,7,top,(u,v)=>Math.abs(u-.5)>.4?C.madder:can,{two:inn,sway:undefined}))
 // the tongues along the two long sides
 for(const e of [-1,1]){const n=9;for(let i=0;i<n;i++){const x0=-X+i*2*X/n,x1=x0+2*X/n,z=e*Z
  g.push(sheet(2,2,(u,v)=>{const w=1-v*v*.85,xm=(x0+x1)/2;return [xm+(x0+u*(x1-x0)-xm)*w,H-v*.24,z+e*v*.03]},i%2?C.madder:can,{two:inn,keep:true,sway:(u,v)=>v*.55}))}}
 for(const s of [-1,1])for(const e of [-1,1]){const x=s*X,z=e*Z
  g.push(tube([[x,0,z],[x,H+.1,z]],.022,M.iron,{n:7,cap:true}),lathe([[0,H+.1],[.03,H+.1],[.03,H+.13],[0,H+.15]],7,M.brass).translate(x,0,z),rope([x,H+.02,z],[s*1.75,.05,e*1.55],.04,.007),rod([s*1.73,.14,e*1.53],[s*1.75,-.03,e*1.55],.016,W.fresh))}
 return g
},[3.5,2.45,3.1])
/** 1.9 x .98 x 1.72: a table of planks on log legs with a bench on either side (z = ±.68, .44 high); a kettle, a mug and a plate on it. */
export const camp_table=made(366,()=>{
 const g:G[]=[],T0=.76
 for(let i=0;i<5;i++)g.push(plank([0,T0+.02,-.32+i*.16],[1.74,.04,.152],tone(W.fresh,.08),{r:.008,grain:0,end:W.end}))
 for(const s of [-1,1]){const x=s*.62
  g.push(log([x,0,-.26],[x*.97,T0,-.2],.05,{peel:true,n:8}),log([x,0,.26],[x*.97,T0,.2],.05,{peel:true,n:8}),plank([x,T0-.03,0],[.09,.06,.62],W.warm,{r:.01,grain:2}),plank([x,.24,0],[.06,.05,.5],W.larch,{r:.008,grain:2}))
  // the benches: a split log each, flat side up, on two stumps
  for(const e of [-1,1]){const z=e*.68;g.push(log([x,0,z],[x,.375,z],.075,{n:8}))}}
 g.push(plank([0,.24,0],[1.3,.05,.06],W.larch,{r:.008,grain:0}))
 for(const e of [-1,1]){const z=e*.68,n=7,ring=(x:number):V[]=>Array.from({length:n+1},(_,i)=>{const a=PI+i/n*PI;return [x,.44+Math.sin(a)*.085,z+Math.cos(a)*.15] as V})
  g.push(loft([ring(-.9),ring(0),ring(.9)],(k,i)=>i===n?tone(W.fresh,.05):W.bark,{caps:true,cap:W.end,crease:50}))}
 // on the table
 g.push(lathe([[0,T0+.04],[.075,T0+.04],[.085,T0+.06],[.08,T0+.13],[.05,T0+.16],[.03,T0+.165],[0,T0+.165]],12,E.green).translate(-.45,0,.05),lathe([[.028,T0+.165],[.034,T0+.172],[.012,T0+.185],[0,T0+.19]],8,E.green).translate(-.45,0,.05))
 g.push(tube([[-.45,T0+.12,-.02],[-.45,T0+.2,-.03],[-.45,T0+.215,.05],[-.45,T0+.2,.13],[-.45,T0+.12,.12]],.006,M.iron,{n:5}),tube([[-.38,T0+.09,.05],[-.32,T0+.12,.05],[-.3,T0+.16,.05]],.013,E.green,{n:6}))
 g.push(lathe([[0,T0+.04],[.038,T0+.04],[.041,T0+.05],[.041,T0+.12],[.044,T0+.125],[.038,T0+.125],[.036,T0+.06],[0,T0+.06]],10,E.red).translate(.2,0,-.12),fine(()=>torus(.022,.006,0,E.red,8,4).rotateX(PI/2).translate(.245,T0+.085,-.12)) as G[])
 g.push(lathe([[0,T0+.04],[.07,T0+.04],[.11,T0+.052],[.115,T0+.058],[.07,T0+.05],[0,T0+.05]],14,E.cream).translate(.5,0,.1),pod([.5,T0+.075,.1],[.13,.05,.09],mix(W.tan,C.straw,.5),{round:.7}))
 return g
},[1.9,.98,1.72])
const teepee=(r:number,h:number,n=6)=>Array.from({length:n},(_,i)=>{const a=i/n*PI*2+rnd(.3);return billet([Math.cos(a)*r,.03,Math.sin(a)*r],[Math.cos(a+2.6)*r*.12,h,Math.sin(a+2.6)*r*.12],.055,{bark:mix(W.bark2,N.coal,.45),wood:mix(W.tan,N.coal,.35)})})
/** 1.74 x 1.71 x 1.72: a fire laid in a ring of stones, a tripod over it, a cast pot on its chain. */
export const camp_fire=made(368,()=>{
 const g:G[]=[ashes(.5,.0),stones(.68,9,.36,{h:.26}),teepee(.3,.4)]
 for(let i=0;i<3;i++){const a=PI/2+i*PI*2/3;g.push(tube([[Math.cos(a)*.82,0,Math.sin(a)*.82],[-Math.cos(a)*.045,1.71,-Math.sin(a)*.045]],.022,M.iron,{n:6,cap:true}))}
 g.push(torus(.05,.012,1.6,M.iron,8,4),rod([0,1.6,0],[0,.92,0],.007,M.iron),tube([[-.16,.78,0],[-.13,.9,0],[0,.94,0],[.13,.9,0],[.16,.78,0]],.008,M.iron,{n:5}))
 g.push(lathe([[0,.52],[.1,.52],[.165,.6],[.18,.7],[.17,.78],[.18,.8],[.155,.8],[.15,.74],[0,.74]],14,M.black,{crease:50}),fine(()=>[-1,1].map(s=>pod([s*.17,.78,0],[.03,.03,.04],M.black))) as G[])
 return g
},[1.74,1.71,1.72])
/** 1.54 x .42 x 1.54: the same fire without its tripod. */
export const fire_pit=made(370,()=>[ashes(.46,0),stones(.6,8,.34,{h:.27}),teepee(.28,.4)],[1.54,.42,1.54])
/** .64 x .79 x .44: a canvas rucksack, a blanket rolled on top, straps and two side pockets. */
export const backpack=made(372,()=>{
 const g:G[]=[pod([0,.3,0],[.46,.6,.32],C.olive,{round:.42,nu:12,nv:8}),pod([0,.55,.01],[.48,.2,.34],mix(C.olive,C.hide,.2),{round:.5}),pod([0,.22,-.17],[.3,.26,.1],mix(C.olive,C.sand,.18),{round:.4})]
 for(const s of [-1,1])g.push(pod([s*.25,.2,0],[.12,.28,.2],mix(C.olive,C.sand,.12),{round:.45}),band([[s*.1,.62,-.14],[s*.1,.5,-.185],[s*.1,.36,-.175]],.035,.008,C.leather,[1,0,0]),fine(()=>box([s*.1,.4,-.182],[.045,.035,.012],M.brass,{r:.004})) as G[])
 // the blanket on top, and the shoulder straps behind
 g.push(lathe([[0,0],[.075,0],[.085,.01],[.085,.55],[.075,.56],[0,.56]],10,(k)=>k===0||k===4?mix(C.cream,C.hide,.3):C.indigo).rotateZ(PI/2).translate(.28,.7,0))
 for(const s of [-1,1])g.push(band([[s*.18,.665,-.09],[s*.18,.79,0],[s*.18,.665,.09]],.03,.008,C.leather,[1,0,0]),band([[s*.12,.56,.165],[s*.14,.35,.21],[s*.15,.12,.18]],.05,.012,mix(C.olive,C.hide,.35),[1,0,0]))
 return g
},[.64,.79,.44])
/** The axe, lying: its helve along +x from the knob at 0, the head at .6, the edge down to -.12. */
export function axe():G[]{
 const h=tube([[0,-.012,0],[.1,.004,0],[.3,.006,0],[.5,0,0],[.62,0,0]],(i)=>[.017,.014,.0145,.015,.016][i],W.fresh,{n:7,cap:true,flat:.68})
 const v:V[]=[[.565,.045,-.017],[.655,.045,-.017],[.655,.045,.017],[.565,.045,.017],[.575,-.03,-.015],[.65,-.03,-.015],[.65,-.03,.015],[.575,-.03,.015],[.55,-.12,0],[.675,-.115,0]]
 return [h,skin(v,[[0,1,2,3],[0,4,5,1],[2,6,7,3],[1,5,6,2],[3,7,4,0],[4,8,9,5],[6,9,8,7],[5,9,6],[7,8,4]],(f)=>f>=5?M.steel:M.iron,{out:[.61,0,0],crease:30})]
}
const chopBlock=(withAxe:boolean)=>()=>{
 const g:G[]=[lathe([[0,0],[.3,0],[.32,.03],[.305,.3],[.3,.53],[.285,.56],[.17,.56],[0,.56]],14,k=>k<1?W.dark:k<4?tone(W.bark,.03):k<5?W.end:mix(W.end,W.tan,.5),{grain:'up',crease:35})]
 g.push(...fine(()=>[box([.05,.562,-.02],[.16,.006,.012],W.tan,{r:.002}).rotateY(.4),box([-.08,.562,.06],[.12,.006,.012],W.tan,{r:.002}).rotateY(-.7)]) as G[])
 for(let i=0;i<5;i++){const t=i*1.7+.4;g.push(box([0,0,0],[.11,.022,.05],tone(W.pale,.08),{r:.006}).rotateY(t*2.1).translate(Math.cos(t)*.39,.012,Math.sin(t)*.31))}
 g.push(billet([-.1,.055,.3],[.26,.055,.34],.07),billet([.43,.05,-.12],[.3,.05,-.34],.06))
 if(withAxe)g.push(axe().map(q=>q.translate(-.61,.12,0).rotateZ(-.56).rotateY(-.5).translate(.02,.5,.0)))
 return g
}
/** .9 x .94 x .74: the block wood is split on, the axe in it. */
export const chop_block=made(374,chopBlock(true),[.9,.94,.74])
export const chop_block_bare=made(374,chopBlock(false),[.9,.94,.74])
/** 1.95 x .61 x .61: a trunk to sit on, its top planed flat (.55 high). */
export const log_seat=made(376,()=>{
 const n=12,ring=(x:number,r:number):V[]=>Array.from({length:n},(_,i)=>{const a=-PI/2+(i+.5)/n*PI*2,y=.3+Math.sin(a)*r;return [x,Math.min(y,.55),Math.cos(a)*r] as V})
 const g:G[]=[loft([-.975,-.5,0,.5,.975].map((x,k)=>ring(x,[.3,.305,.295,.305,.29][k])),(k,i)=>i>=4&&i<=6?W.fresh:W.bark,{caps:true,cap:W.end,crease:30})]
 g.push(lathe([[.05,0],[.04,.09],[.02,.1],[0,.1]],7,k=>k>0?W.end:W.bark).rotateX(-1.1).translate(-.45,.38,-.24),lathe([[.04,0],[.032,.07],[.015,.08],[0,.08]],7,k=>k>0?W.end:W.bark).rotateX(1.2).translate(.5,.36,.24))
 g.push(rock([-.6,0,.2],[.22,.14,.18],{detail:1}),rock([.62,0,-.2],[.2,.12,.16],{detail:1}))
 return g
},[1.95,.61,.61])
/** 1.5 x .66 x 1.06: five trunks piled. */
export const log_stack=made(378,()=>[[-.35,0,.35].map(z=>log([-.74+rnd(.03),.17,z],[.74-rnd(.03),.17,z+rnd(-.02,.02)],.17,{n:10})),[-.18,.18].map(z=>log([-.72+rnd(.04),.465,z],[.72-rnd(.04),.465,z],.165,{n:10}))],[1.5,.66,1.06])
/** 3.6 x .16 x 1.5: a floor of boards on three joists. */
export const camp_deck=made(380,()=>{
 const g:G[]=[-.6,0,.6].map(z=>plank([0,.06,z],[3.5,.12,.1],W.beam,{r:.01,grain:0})),n=12
 for(let i=0;i<n;i++)g.push(plank([-1.8+(i+.5)*3.6/n,.14,0],[3.6/n-.012,.04,1.5],tone(W.warm,.09),{r:.008,grain:2,end:W.end}))
 return g
},[3.6,.16,1.5])
/** .9 x 1.35 x .12: the camp's board on two posts: a tent cut into it, a pennant on one post. */
export const camp_sign=made(382,()=>{
 const g:G[]=[]
 for(const s of [-1,1])g.push(log([s*.36,0,0],[s*.355,1.16,0],.036,{peel:true,n:7,bark:W.larch}))
 for(let i=0;i<3;i++)g.push(plank([(i%2)*.012,.72+i*.155,.045],[.9-(i%2)*.04,.148,.034],tone([W.warm,W.fresh,W.tan][i],.04),{r:.007,grain:0,end:W.end}),...fine(()=>[-1,1].map(s=>stud([s*.355,.72+i*.155,.062],[0,0,1],.009))) as G[])
 const cut=(a:V,b:V)=>rod(a,b,.011,W.dark,{n:4})
 g.push(cut([-.2,.72,.064],[0,1.05,.064]),cut([.2,.72,.064],[0,1.05,.064]),cut([-.23,.715,.064],[.23,.715,.064]),cut([0,.72,.064],[0,.9,.064]))
 g.push(rod([.36,1.1,0],[.364,1.35,0],.009,M.iron),skin([[.37,1.34,0],[.37,1.18,0],[.45,1.26,0]],[[0,1,2]],C.madder,{two:mix(C.madder,C.hide,.3)}))
 return g
},[.9,1.35,.12])
/** .8 x 2.33 x .38: a post with an arm; the lamp hangs at (+.32, 1.8). Stones hold its foot. */
export const lantern_post=made(384,()=>{
 const x=-.3,g:G[]=[log([x,0,0],[x,2.3,0],.07,{peel:true,n:9,bark:W.warm,r2:.06}),beam([x,2.12,0],[.36,2.12,0],.06,.06,W.warm,{r:.012}),beam([x,1.72,0],[-.0,2.1,0],.045,.045,W.larch,{r:.01})]
 g.push(lashing([x,1.32,0],.066,4),rod([.32,2.09,0],[.32,1.96,0],.005,M.steel),lantern(E.red,9).map(q=>q.translate(.32,1.618,0)),fine(()=>tube(Array.from({length:7},(_,i)=>{const a=i/6*PI;return [.32-Math.cos(a)*.088,1.893+Math.sin(a)*.07,0] as V}),.004,M.steel,{n:5})) as G[])
 g.push(rock([x-.02,0,.1],[.24,.16,.2],{detail:1}),rock([x+.1,0,-.09],[.22,.13,.18],{detail:1}),rock([x-.1,0,-.1],[.16,.1,.14],{detail:0}))
 return g
},[.8,2.33,.38])
const smoker=(full:boolean)=>()=>{
 const g:G[]=[],X=.68,H=1.62
 for(const s of [-1,1])for(const e of [-1,1])g.push(log([s*X,0,e*.45],[s*(X-.06),H+.1,e*.03],.032,{peel:true,n:7,bark:W.larch}))
 g.push(log([-X-.06,H,0],[X+.06,H,0],.03,{peel:true,n:7,bark:W.warm}),log([-X+.02,1.1,.2],[X-.02,1.1,.2],.022,{peel:true,n:6,bark:W.warm}),log([-X+.02,1.1,-.2],[X-.02,1.1,-.2],.022,{peel:true,n:6,bark:W.warm}))
 for(const s of [-1,1])g.push(lashing([s*(X-.057),H,0],.05,3,.009).map(q=>q),log([s*(X-.04),1.1,-.27],[s*(X-.04),1.1,.27],.02,{peel:true,n:6,bark:W.larch}))
 // a low smouldering fire under it
 g.push(ashes(.3,0),stones(.36,6,.2,{h:.13,detail:0}),teepee(.16,.2,4))
 if(full)for(let i=0;i<5;i++){const x=-.44+i*.22;g.push(rod([x,H-.03,0],[x,H-.16,0],.004,C.rope),skin([[x,H-.16,0],[x-.02,H-.3,.045],[x,H-.52,.01],[x+.02,H-.3,-.045],[x-.035,H-.58,0],[x+.035,H-.6,0]],[[0,1,2],[0,2,3],[0,3,2],[0,2,1],[2,4,5],[2,5,4]],mix(C.leather,E.brick,.35),{crease:60}))}
 return g
}
/** 1.5 x 1.75 x .95: a frame of poles over a small fire, to smoke fish on; `full` with five fish hung. */
export const smoke_rack=made(386,smoker(false),[1.5,1.75,.95])
export const smoke_rack_full=made(386,smoker(true),[1.5,1.75,.95])
/** .92 x 1.4 x .74: a rain barrel on a stand of planks, its lid on. */
export const water_barrel=made(388,()=>{
 const g:G[]=[],y=.42,n=16
 for(const s of [-1,1])for(const e of [-1,1])g.push(plank([s*.36,.2,e*.27],[.08,.4,.08],W.beam,{r:.012,grain:1}))
 for(let i=0;i<4;i++)g.push(plank([-.34+i*.227,y-.02,0],[.215,.04,.72],tone(W.fresh,.08),{r:.008,grain:2,end:W.end}))
 g.push(lathe([[0,y],[.27,y],[.3,y+.03],[.345,y+.3],[.355,y+.46],[.345,y+.62],[.3,y+.89],[.29,y+.92],[.27,y+.9],[0,y+.9]],n,(k,i)=>k===0||k>=7?W.larch:tone(i%2?W.warm:W.tan,.03),{grain:'up',crease:50}))
 for(const [h,r] of [[.12,.324],[.3,.349],[.62,.349],[.8,.322]])g.push(lathe([[r-.004,y+h-.025],[r+.006,y+h-.022],[r+.006,y+h+.022],[r-.004,y+h+.025]],n,M.iron,{crease:30}))
 g.push(drum(.3,y+.93,.03,W.larch,n,.008),plank([0,y+.975,0],[.16,.03,.05],W.beam,{r:.008}),fine(()=>[turn(drum(.016,0,.07,M.brass,7,.003),-PI/2).translate(0,y+.14,-.31),box([0,y+.17,-.37],[.05,.012,.014],M.brass,{r:.004})]) as G[])
 return g
},[.92,1.4,.74])

// ------------------------------------------------------------------------------------------------ what one carries
/** A split billet, .98 long, along x: what the hand carries and the racks are filled with. */
export const firewood=made(390,()=>[billet([-.49,-.055,0],[.49,-.055,0],.115,{ang:1.75,roll:PI/2*0})])
/** The axe in the hand. */
export const axe_=made(392,()=>axe())
/** A steel can of fuel: pressed sides, three grips, a spout with its cap. */
export const jerrycan=made(394,()=>{
 const X=.175,H=.42,Z=.075,p=E.green
 return [box([0,H/2,0],[X*2,H,Z*2],p,{r:.03}),...[-1,1].map(s=>box([0,H*.47,s*Z],[X*1.5,H*.62,.008],mix(p,E.sage,.22),{r:.004})),
  ...fine(()=>[-1,1].flatMap(s=>[beam([-X*.6,H*.25,s*(Z+.004)],[X*.6,H*.69,s*(Z+.004)],.014,.006,p,{r:.002}),beam([-X*.6,H*.69,s*(Z+.004)],[X*.6,H*.25,s*(Z+.004)],.014,.006,p,{r:.002})])),
  ...[-.045,0,.045].map(z=>tube([[-.12,H-.004,z],[-.11,H+.04,z],[.03,H+.04,z],[.045,H-.004,z]],.009,p,{n:6})),
  turn(drum(.028,0,.05,p,8,.005),0,0,-.5).translate(.105,H-.012,0),turn(drum(.034,0,.022,M.brass,8,.005),0,0,-.5).translate(.128,H+.03,0)]
})
/** A blanket rolled and strapped: .74 wide, 1.86 long when it lies open along z; rolled it is carried. */
export const bedroll=made(396,()=>{
 const g:G[]=[box([0,.03,0],[.72,.05,1.84],C.sand,{r:.02}),pod([0,.1,.1],[.68,.14,1.5],C.indigo,{round:.42,nu:12,nv:6}),pod([0,.13,-.74],[.5,.14,.32],C.cream,{round:.5})]
 g.push(fine(()=>[-.3,.1,.5].map(z=>box([0,.165,z],[.64,.012,.03],mix(C.indigo,C.hide,.4),{r:.004}))),sheet(3,2,(u,v)=>[-.32+u*.64,.18-Math.abs(u-.5)*.09,-.5+v*.24],C.cream,{two:true}))
 return g
})
/** A cooking pot of blackened steel with a bail and a lid. */
export const pot=made(398,()=>[lathe([[0,0],[.12,0],[.145,.02],[.15,.13],[.156,.14],[.148,.142],[.14,.03],[0,.03]],14,M.black,{crease:50}),lathe([[.15,.14],[.152,.148],[.06,.17],[0,.172]],14,mix(M.black,M.steel,.2)),lathe([[0,.172],[.016,.172],[.02,.19],[0,.198]],7,M.brass),
 tube(Array.from({length:7},(_,i)=>{const a=i/6*PI;return [Math.cos(a)*.155,.135+Math.sin(a)*.06,.0] as V}),.005,M.steel,{n:5}),...[-1,1].map(s=>pod([s*.155,.135,0],[.025,.03,.03],M.black))])
/** A wooden mallet for pegs. */
export const mallet=made(400,()=>[tube([[0,0,0],[0,.32,0]],(i)=>i?.013:.016,W.fresh,{n:7,cap:true}),turn(drum(.05,-.1,.2,W.larch,10,.012),PI/2).translate(0,.37,0),fine(()=>[-1,1].map(s=>turn(lathe([[.051,-.006],[.053,0],[.051,.006]],10,M.iron),PI/2).translate(0,.37,s*.07)))])

// ------------------------------------------------------------------------------------------------ cloth and wood
/** 2.05 x .03 x 1.3: a woven rug: madder ground, bands at both ends, three lozenges, fringes on the short sides. */
export const camp_rug=made(402,()=>{
 const X=.965,Z=.65,g:G[]=[box([0,.011,0],[X*2,.018,Z*2],mix(C.madder,C.hide,.35),{r:.006})]
 const col=(u:number,v:number):Paint=>{const e=Math.min(u,1-u),x=Math.abs(u-.5)*2,z=Math.abs(v-.5)*2
  if(e<.035)return C.indigo;if(e<.07)return C.cream;if(e<.1)return E.mustard;if(e<.13)return C.indigo
  if(z>.86)return C.indigo;if(z>.78)return C.cream
  const k=Math.abs(((u-.13)/.74*3)%1-.5)*2+z*1.15;return k<.32?C.indigo:k<.62?C.cream:k<.74?E.mustard:C.madder}
 g.push(sheet(28,10,(u,v)=>[-X+u*2*X,.0215+.004*Math.sin(u*37)*Math.sin(v*23),-Z+v*2*Z],col,{keep:true,crease:80,out:[0,-9,0]}))
 const n=near()?22:8,v:V[]=[],f:number[][]=[];for(const s of [-1,1])for(let i=0;i<n;i++){const z=-Z+(i+.5)*2*Z/n,h=near()?.011:.05,k=v.length;v.push([s*X,.016,z-h],[s*(X+.06),.006,z-h*1.3],[s*(X+.06),.006,z+h*1.3],[s*X,.016,z+h]);f.push([k,k+1,k+2,k+3])}
 g.push(skin(v,f,C.cream,{out:[0,-9,0],crease:80}))
 return g
},[2.05,.03,1.3])
/** 3.1 x 1.25 x .9: a hammock of striped sailcloth on its own stand of beech. One lies along x; the cloth hangs to .45. */
export const hammock=made(404,()=>{
 const g:G[]=[],w=W.fresh
 for(const s of [-1,1]){g.push(beam([s*1.12,.04,-.45],[s*1.12,.04,.45],.07,.09,w,{r:.014}),beam([s*.95,.1,0],[s*1.5,1.2,0],.075,.06,w,{r:.014,up:[0,0,1]}),beam([s*.6,.1,0],[s*1.28,.72,0],.055,.05,W.warm,{r:.012,up:[0,0,1]}))
  g.push(torus(.022,.006,0,M.iron,8,4).rotateX(PI/2).translate(s*1.44,1.1,0),beam([s*1.06,.98,-.4],[s*1.06,.98,.4],.035,.035,W.warm,{r:.01}))
  for(const z of [-.36,-.12,.12,.36])g.push(rod([s*1.43,1.09,0],[s*1.06,.98,z],.005,C.rope,{n:4}))}
 g.push(beam([-1.2,.09,0],[1.2,.09,0],.08,.07,w,{r:.014}))
 const bed=(u:number,v:number):V=>{const x=-1.05+u*2.1,a=Math.sin(u*PI),z=(v-.5)*.8*(1-.16*a);return [x,.98-.53*a**.85+.16*a*(Math.abs(v-.5)*2)**2,z]}
 g.push(sheet(10,6,bed,(u,v)=>{const z=Math.abs(v-.5)*2;return z>.66?C.madder:z>.34?C.cream:C.madder},{two:true,keep:true,crease:75}))
 g.push(fine(()=>pod([-.68,.71,0],[.3,.09,.44],C.cream,{round:.5})))
 return g
},[3.1,1.25,.9])
const SPLIT=[W.pale,W.fresh,W.end,W.warm]
/** A row of split wood between two stakes: 1.7 x .78 x .46. */
export const split_logs=made(406,()=>{
 const g:G[]=[],r=.085,fineN=near()
 for(const s of [-1,1])g.push(log([s*.79,0,0],[s*.79,.78,0],.04,{peel:true,n:7,bark:W.larch}))
 for(let j=0;j<5;j++)for(let i=0;i<(fineN?9:5);i++){const n=fineN?9:5,x=-.7+(i+(j%2)*.5)*(1.4/(n-.5)),y=.06+r*.9+j*r*1.72;if(x>.72)continue
  if(fineN)g.push(billet([x,y-r*.1,-.2-rnd(.02)],[x,y-r*.1,.2+rnd(.02)],r*1.12,{ang:rnd(1.5,2.0),wood:SPLIT[(i+j*2)%4],roll:((i+j)%2?PI:0)+rnd(-.35,.35),m:2}));else g.push(box([x,y,0],[.3,r*1.8,.42],mix(W.fresh,W.bark,.3),{r:.01}))}
 g.push(plank([0,.03,-.15],[1.7,.05,.06],W.beam,{r:.01}),plank([0,.03,.15],[1.7,.05,.06],W.beam,{r:.01}))
 return g
},[1.7,.78,.46])
const woodRack=(full:number)=>()=>{
 const g:G[]=[],X=.93,Z=.4,fineN=near()
 for(const s of [-1,1]){g.push(plank([s*X,.81,Z],[.09,1.62,.09],W.larch,{r:.014,grain:1}),plank([s*X,.72,-Z],[.09,1.44,.09],W.larch,{r:.014,grain:1}),plank([s*X,.16,0],[.08,.08,Z*2],W.beam,{r:.012,grain:2}))
  g.push(board([s*X,1.44,-Z-.1],[s*X,1.62,Z+.13],.09,.08,W.larch,{r:.012}),fine(()=>board([s*X,.3,-Z],[s*X,1.3,Z],.08,.05,W.larch,{r:.01})))}
 for(const e of [-1,1])g.push(plank([0,.16,e*Z*.8],[X*2,.08,.09],W.beam,{r:.012,grain:0}),plank([0,e>0?1.61:1.43,e*Z],[X*2+.1,.1,.1],W.larch,{r:.014,grain:0}))
 // the roof: four rows of shingles, the upper over the lower
 for(let i=0;i<4;i++){const f=(i+.5)/4,n=fineN?7:2;for(let k=0;k<n;k++){const wd=2.1/n,x=-1.05+(k+.5)*wd;g.push(turn(plank([0,0,0],[wd-.008,.022,.3],tone(i%2?W.tan:W.larch,.1),{r:.005,grain:2}),-.245).translate(x,1.78-.25*f-.004*i,.52-1.03*f))}}
 const r=.082,rows=7,cols=11,want=Math.round(rows*cols*full/10);let k=0
 for(let j=0;j<rows&&k<want;j++)for(let i=0;i<cols&&k<want;i++){
  k++;const cx=-X+.13+(i+(j%2)*.5)*((2*X-.26)/(cols-.5)),cy=.2+r*.92+j*r*1.86;if(cx>X-.1)continue
  const l=Z*.92+rnd(.05);if(!fineN){if(i%2===0)g.push(box([cx+r*.7,cy,0],[r*3.4,r*2,l*2],mix(W.fresh,W.bark,.3),{r:.01}));continue}
  g.push(billet([cx,cy-r*.1,-l],[cx,cy-r*.1,l],r*1.16,{ang:(i*3+j*5)%4===0?2.6:rnd(1.5,2.0),wood:SPLIT[(i+j)%4],roll:((i+j)%2?PI:0)+rnd(-.35,.35),m:2,back:false}))}
 return g
}
/** 2.1 x 1.8 x 1.02: the woodshed: a frame, a shingle roof, split wood stacked as full as it is. */
export const wood_rack=made(408,woodRack(9.4),[2.1,1.8,1.02]),wood_rack_10=made(408,woodRack(10),[2.1,1.8,1.02]),wood_rack_8=made(408,woodRack(8),[2.1,1.8,1.02]),wood_rack_6=made(408,woodRack(6),[2.1,1.8,1.02]),
 wood_rack_4=made(408,woodRack(4),[2.1,1.8,1.02]),wood_rack_2=made(408,woodRack(2),[2.1,1.8,1.02]),wood_rack_0=made(408,woodRack(0),[2.1,1.8,1.02])
/** 4.6 x 1.35 x 2.3: trunks piled at the roadside, held by four stakes. */
export const log_pile=made(410,()=>{
 const g:G[]=[],r=.22,fineN=near();let row=0
 for(const n of [5,4,3]){for(let i=0;i<n;i++){const z=(i-(n-1)/2)*r*2.04,y=r+row*r*1.76,x0=-2.24+rnd(.1),x1=2.24-rnd(.1);g.push(log([x0,y,z],[x1,y,z+rnd(-.03,.03)],r*rnd(.9,1.02),{n:fineN?10:6,bark:row%2?W.bark2:W.bark}))}row++}
 for(const s of [-1,1])for(const e of [-1,1])g.push(log([s*1.5,0,e*1.09],[s*1.5,1.0,e*1.02],.055,{peel:true,n:6,bark:W.larch}))
 return g
},[4.6,1.35,2.3])
