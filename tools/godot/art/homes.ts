import {across,BEAM,BLOOM,both,CLAY,CREAM,DARK,GLOW,GREY,Hall,IRON,LARCH,LEAF,LIME,OXIDE,PINE,SAND,SHINGLE,SLATE,STEEL,TEAL,WOOD} from './hall.ts'
import {turned,type G,type P} from '../../../src/client/craft.ts'

// Where the valley lives and meets: log cabin, chapel, church, the old customs house, the water mill. Metres in the
// frame of the site, front at +Z.
const none=(fine:boolean,seed:number)=>new Hall({w:1,d:1,foot:0,eave:99,trim:LARCH,bands:[],roof:{rise:0,eave:0,gable:0,kind:'shingle',hex:SHINGLE}},fine,seed)

/** 6.7 x 7.1 x 7.1. Logs notched at the corners, the roof drawn out over a porch in front and the firewood behind. */
export const wooden_cabin=both(fine=>{
 const b=new Hall({w:5.0,d:4.3,foot:.42,eave:2.95,trim:LARCH,stack:.42,bands:[{to:99,skin:'log',hex:0x744c2f}],roof:{rise:2.95,eave:.72,gable:1.28,kind:'shingle',hex:SHINGLE}},fine,91)
 b.gate(0,-.95,.42,1.0,2.02,{hex:PINE,wood:LARCH,ring:true});b.look(0,1.05,1.62,1.05,.95,{frame:CREAM,shut:PINE,cut:true,curtain:true,box:true,trim:LARCH})
 b.look(0,0,4.1,.75,.8,{frame:CREAM,panes:[2,2],trim:LARCH});b.look(2,0,4.0,.7,.75,{frame:CREAM,panes:[2,2],trim:LARCH})
 b.look(1,-.9,1.65,.9,.9,{frame:CREAM,shut:PINE,cut:true,trim:LARCH,box:true});for(const u of [-1,1])b.look(3,u,1.65,.8,.85,{frame:CREAM,shut:PINE,cut:true,trim:LARCH})
 b.shell();b.hat()
 // Porch floor, two posts with knees, a rail on the side away from the door, one stone step.
 {const n=fine?7:1;for(let i=0;i<n;i++)b.rect(0,0,.36,5.3,.09,.02+1.16*i/n,.02+1.16*(i+1)/n-.012,b.any([0x8d6846,0x81603f,0x977250]),.07)}
 for(const u of [-2.5,0,2.5])b.rect(0,u,.16,.3,.32,.75,1.08,GREY[2],.07);b.steps(0,-.95,.22,1.3,1,GREY,1.1)
 for(const s of [-1,1]){b.rect(0,s*2.45,1.65,.17,2.5,.94,1.11,LARCH);b.bar(b.at(0,s*2.4,2.1,1.02),b.at(0,s*1.75,2.78,1.02),[0,0,1],.12,.13,LARCH)}
 b.rect(0,0,2.92,5.3,.2,.92,1.13,BEAM);for(const y of [.72,1.14])b.rect(0,1.25,y,2.3,.08,.98,1.06,LARCH);if(fine)for(let i=0;i<9;i++)b.rect(0,.25+i*.25,.92,.05,.36,1.0,1.04,LARCH)
 b.lamp(0,-1.72,2.05);b.logs(2,0,3.6,1.45);b.bench(0,1.05,1.3)
 b.stack(1.35,-1.0,4.1,6.72,.8,GREY,'stone',GREY);
 if(fine){ // An axe in its block, snow shoes, a tin tub.
  const t=turned([[0,-.03],[.3,-.03],[.36,.1],[.33,.1],[.28,0],[0,0]],12,0x7f8a8e).rotateZ(Math.PI/2).translate(-2.64,1.75,0);return [b.m.done(),t]}
 return [b.m.done()]
})

/** Louvred belfry opening, a clock, both on a tower wall. */
const louvre=(b:Hall,t:number,u:number,y:number,w:number,h:number)=>{b.lancet(t,u,y,w,h,SAND,false);const o=b.skin(y);for(let i=0,n=b.fine?Math.floor((h-w*.4)/.2):2;i<n;i++)b.rect(t,u,y+.1+i*(h-w*.4)/n,w-.03,b.fine?.13:.3,o+.02,o+.07,0x7a5f46,.08)}
const clock=(b:Hall,t:number,y:number,r:number,out:number)=>{
 const n=b.fine?24:10,p=(i:number,R:number,o:number):P=>b.at(t,Math.sin(i/n*6.2832)*R,y+Math.cos(i/n*6.2832)*R,out+o),O=b.at(t,0,y,-3)
 for(let i=0;i<n;i++){b.m.face([p(i,r,.05),p(i+1,r,.05),b.at(t,0,y,out+.05)],O,0xefe6d0,.01);b.m.face([p(i,r,.05),p(i+1,r,.05),p(i+1,r*1.14,.08),p(i,r*1.14,.08)],O,0xa8874a,.05);b.m.face([p(i,r*1.14,.08),p(i+1,r*1.14,.08),p(i+1,r*1.14,0),p(i,r*1.14,0)],b.at(t,0,y,out),0x8a6c3a,.05)}
 if(b.fine)for(let i=0;i<12;i++){const a=i/12*6.2832,c=(R:number,d:number):P=>b.at(t,Math.sin(a)*R+Math.cos(a)*d,y+Math.cos(a)*R-Math.sin(a)*d,out+.058),w=i%3?.012:.024;b.m.face([c(r*.78,-w),c(r*.78,w),c(r*.93,w),c(r*.93,-w)],O,0x2b2a28,.01)}
 for(const [a,l,w] of [[5.2,.55,.035],[.9,.8,.024]] as const){const c=(R:number,d:number):P=>b.at(t,Math.sin(a)*R+Math.cos(a)*d,y+Math.cos(a)*R-Math.sin(a)*d,out+.066);b.m.face([c(-r*.12,-w),c(-r*.12,w),c(r*l,w*.4),c(r*l,-w*.4)],O,0x2b2a28,.01)}
}
const cross=(b:Hall,x:number,y:number,z:number,h=1.3)=>{b.box(x-.05,x+.05,y,y+h,z-.05,z+.05,0xa8874a,.03);b.box(x-h*.25,x+h*.25,y+h*.58,y+h*.66,z-.045,z+.045,0xa8874a,.03);b.m.face([[x-.1,y+.02,z+.1],[x+.1,y+.02,z+.1],[x,y+.2,z]],[x,y,z-1],0xa8874a)}

/** 7.3 x 18 x 12.45. The chapel: white lime, field stone at the corners, a slate needle one steers by. */
export const chapel=both(fine=>{
 const b=new Hall({w:6.1,d:8.5,foot:.8,eave:4.5,trim:0x6f5038,quoin:GREY,bands:[{to:99,skin:'plaster',hex:0xebe4d2}],roof:{rise:3.35,eave:.5,gable:.35,kind:'slate',hex:SLATE}},fine,92)
 for(const t of [1,3])for(const u of [-2.6,0,2.6])b.lancet(t,u,1.75,.8,2.1);b.lancet(2,0,1.9,1.0,2.4);b.lancet(2,0,5.3,.55,.8)
 // Buttresses between the windows.
 b.shell();b.hat();for(const t of [1,3])for(const u of [-1.3,1.3]){b.rect(t,u,1.45,.5,2.9,0,.42,LIME,.03);b.prism(t,u,.56,[[0,3.35],[.48,2.86],[.48,2.76],[0,2.76]],SLATE[0]);b.rect(t,u,.3,.62,.6,0,.52,GREY[1],.07)}
 const T=new Hall({w:3.0,d:3.0,foot:1.0,eave:10.1,trim:0x6f5038,quoin:GREY,bands:[{to:99,skin:'plaster',hex:0xebe4d2}],roof:{rise:0,eave:0,gable:0,kind:'slate',hex:SLATE,hip:0}},fine,93)
 T.gate(0,0,.36,1.35,2.75,{hex:0x5d3f29,arch:.68,stone:SAND,ring:true});T.steps(0,0,.34,2.0,2);T.lancet(0,0,4.35,.6,1.3)
 for(let t=0;t<4;t++)louvre(T,t,0,8.0,.95,1.65);T.shell();for(const t of [0,1,3])clock(T,t,6.75,.62,.0)
 for(let t=0;t<4;t++){T.rect(t,0,7.62,3.12,.14,0,.1,SAND[2],.04);T.rect(t,0,10.05,3.3,.12,0,.12,SAND[2],.04);T.rect(t,0,10.17,3.5,.12,0,.24,SAND[0],.04)}
 T.spire(0,0,10.2,1.62,6.3,8,'slate',SLATE,.3);cross(T,0,16.45,0,1.4)

 return [b.m.done().translate(0,0,-1.35),T.m.done().translate(0,0,4.25)]
})

/** 7.6 x 13.4 x 13. The church of the eastern valley: stone to the sills, larch shingles above, a tower with a saddle roof. */
export const church=both(fine=>{
 const b=new Hall({w:6.3,d:9.0,foot:.6,eave:4.5,trim:LARCH,bands:[{to:3.0,skin:'plaster',hex:CREAM},{to:99,skin:'board',hex:0x6b4a33}],roof:{rise:3.6,eave:.55,gable:.45,kind:'shingle',hex:SHINGLE}},fine,95)
 for(const t of [1,3])for(const u of [-2.9,-.7,1.5])b.lancet(t,u,1.45,.75,2.0);b.lancet(2,0,1.6,.9,2.3);b.roundel(b.at(2,0,5.7,.09),[0,0,-1],.5,0x323c46,SAND[2])
 b.shell();b.corners(0,2.95,GREY,.34,.56,.36,.075);b.edges(BEAM,3.05,.2);b.hat();for(let t=0;t<4;t++)b.rect(t,0,3.0,2*b.half(t)+.16,.16,0,.11,BEAM)
 const T=new Hall({w:3.3,d:3.3,foot:.9,eave:10.0,trim:LARCH,bands:[{to:7.2,skin:'plaster',hex:CREAM},{to:99,skin:'board',hex:0x6b4a33}],roof:{rise:2.35,eave:.42,gable:.4,kind:'shingle',hex:SHINGLE}},fine,96)
 T.gate(0,0,.36,1.4,2.7,{hex:OXIDE,arch:.7,stone:GREY,ring:true});T.steps(0,0,.34,2.1,2);for(let t=0;t<4;t++)louvre(T,t,0,7.75,1.0,1.6);T.lancet(0,0,4.0,.6,1.2)
 T.shell();T.corners(0,7.1,GREY,.34,.56,.36,.075);T.edges(BEAM,7.25,.2);T.hat();for(let t=0;t<4;t++)T.rect(t,0,7.2,3.5,.2,0,.14,BEAM);for(const t of [0,1,3])clock(T,t,6.1,.6,0)
 // Porch roof over the door, on brackets.
 T.lean(0,-1.35,1.35,[.03,3.95],[1.0,3.42],'shingle',SHINGLE);for(const s of [-1,1])T.console(0,s*1.15,3.52,.9,LARCH,.16,true,.7)
 cross(T,0,12.45,1.6,.95)
 return [b.m.done().translate(0,0,-1.75),T.m.done().translate(0,0,4.15)]
})

/** 15.9 x 16.6 x 12.4. The old customs house at the lake: dressed corners, red shutters, clay tiles, a round tower. */
export const manor=both(fine=>{
 const R=0x8f3a2c,x:Parameters<Hall['look']>[5]={shut:R,cut:true,frame:CREAM,curtain:true,lintel:'key',sill:SAND[1],panes:[2,4]}
 const b=new Hall({w:9.0,d:12.9,foot:1.05,eave:7.35,trim:0x74503a,quoin:SAND,bands:[{to:99,skin:'plaster',hex:0xead9b4}],roof:{rise:4.1,eave:.75,gable:.75,kind:'flat',hex:CLAY,hip:.66}},fine,97)
 b.gate(1,.6,1.0,1.7,2.75,{hex:0x5b3d28,arch:.72,stone:SAND,ring:true});b.steps(1,.6,1.0,2.5,4,SAND)
 for(const u of [-1.9,3.2,5.25])b.look(1,u,2.55,.95,1.7,x);for(const u of [-1.9,3.2,5.25])b.look(1,u,5.75,.95,1.6,{...x,box:true});b.look(1,.6,5.6,1.2,2.0,{...x,panes:[3,4]})
 b.gallery(1,4.45,-.75,1.95,1.05,{hex:0x74503a,cut:'baluster',posts:3,brackets:3,boxes:[.6],drop:.7})
 for(const t of [0,2])for(const u of [-2.9,0,2.9]){b.look(t,u,2.55,.95,1.7,x);b.look(t,u,5.75,.95,1.6,{...x,box:u===0})}
 for(const u of [-4.8,-1.7,1.7,4.8]){b.look(3,u,2.55,.95,1.6,x);b.look(3,u,5.75,.95,1.6,x)}
 b.shell();b.hat();for(let t=0;t<4;t++){b.rect(t,0,4.1,2*b.half(t)+.14,.2,0,.09,SAND[2],.04);b.rect(t,0,7.12,2*b.half(t)+.2,.2,0,.14,SAND[0],.04)}
 b.stack(-1.4,-2.6,9.6,12.4,.95,SAND,'slate',CLAY);b.stack(1.3,2.4,9.6,12.2,.95,SAND,'slate',CLAY);for(const t of [1,3])b.gutter(t,-1,0x5a5f5e)
 const g:G[]=[]
 // Three dormers towards the water.
 for(const u of [-2.6,.6,3.8]){const d=new Hall({w:1.35,d:2.6,foot:0,eave:1.25,trim:0x74503a,bands:[{to:99,skin:'plaster',hex:0xead9b4}],roof:{rise:.62,eave:.2,gable:.18,kind:'flat',hex:CLAY}},fine,98+u);d.look(0,0,.72,.72,.8,{frame:CREAM,panes:[2,3],trim:0x74503a,lintel:'none'});for(const t of [0,1,3])d.band(t,0,d.p.bands[0]);d.hat(true);g.push(d.m.done().translate(u,8.05,2.35))}
 // The tower: rounds of stone at the foot, lime above, windows that look three ways, a tall hat of tiles.
 const T=none(fine,99),n=fine?18:9,rad=1.98,X=-6.0,Z=3.55,p=(i:number,r:number,y:number):P=>[Math.sin(i/n*6.2832)*r,y,Math.cos(i/n*6.2832)*r]
 {const rows=fine?4:1;for(let k=0;k<rows;k++)for(let i=0;i<n;i++){const y0=1.15*k/rows,y1=1.15*(k+1)/rows,o=.14-.02*k+T.rng()*.03,j=(k%2)*.5;T.m.face([p(i+j+.02,rad+o,y0+.01),p(i+j+.98,rad+o,y0+.01),p(i+j+.98,rad+o-.02,y1-.012),p(i+j+.02,rad+o-.02,y1-.012)],[0,y0,0],T.any(SAND),.07)};for(let i=0;i<n;i++)T.m.face([p(i,rad+.05,0),p(i+1,rad+.05,0),p(i+1,rad+.05,1.15),p(i,rad+.05,1.15)],[0,.6,0],0x6b6255,.03)}
 for(const [a,c] of [[1.15,4.1],[4.1,7.35],[7.35,10.4]] as const)for(let i=0;i<n;i++)T.m.face([p(i,rad,a),p(i+1,rad,a),p(i+1,rad,c),p(i,rad,c)],[0,(a+c)/2,0],0xead9b4,.015)
 for(const y of [4.1,7.3,10.3])for(let i=0;i<n;i++){for(const [r0,y0,r1,y1] of [[rad,y-.1,rad+.13,y-.06],[rad+.13,y-.06,rad+.13,y+.08],[rad+.13,y+.08,rad,y+.1]] as const)T.m.face([p(i,r0,y0),p(i+1,r0,y0),p(i+1,r1,y1),p(i,r1,y1)],[0,y0===y-.1?y+5:y0===y+.08?y-5:y,0],SAND[2],.04)}
 T.spire(0,0,10.4,rad+.34,5.0,fine?12:8,'flat',CLAY,.34);T.tube([[0,15.25,0],[0,16.5,0]],.035,IRON,5);T.box(-.02,.45,16.0,16.28,-.012,.012,R,.04);g.push(T.m.done().translate(X,0,Z))
 // Its windows hang on small walls of their own, tangent to the round.
 for(const [y,h] of [[2.55,1.5],[5.75,1.5],[8.75,1.45]] as const)for(const a of [-1.2,-.25,.7]){const w=new Hall({w:1.6,d:rad*2-.06,foot:0,eave:99,trim:CREAM,bands:[{to:99,skin:'plaster',hex:0}],roof:{rise:0,eave:0,gable:0,kind:'flat',hex:CLAY}},fine,120+y*10+a);w.look(0,0,y,.68,h,{...x,shut:undefined,panes:[2,4]});g.push(w.m.done().rotateY(a).translate(X,0,Z))}

 return [across(b.m.done()).translate(.65,0,-.45),...g.map((q,i)=>i<3?q.translate(.65,0,-.45):q)]
})

/** 10.3 x 9.5 x 10.3. Water mill: stone in the wet, boards above, a flume on trestles; the wheel stands to the right (mill_wheel). */
export const WHEEL={x:3.15,y:2.55,z:.1,r:2.42}
export const watermill=both(fine=>{
 const b=new Hall({w:5.9,d:8.3,foot:.9,eave:5.1,trim:LARCH,stone:GREY,quoin:undefined,bands:[{to:3.0,skin:'rubble',hex:0},{to:99,skin:'board',hex:0x7a563a}],roof:{rise:3.1,eave:.6,gable:.75,kind:'shingle',hex:SHINGLE}},fine,101)
 b.gate(0,-.9,.55,1.35,2.25,{hex:PINE,wood:BEAM,ring:true});b.steps(0,-.9,.55,1.7,2);b.look(0,1.55,2.0,.85,.95,{frame:CREAM,shut:PINE,trim:LARCH,panes:[2,3]})
 for(const u of [-1.5,1.5])b.look(0,u,4.2,.8,1.0,{frame:CREAM,shut:PINE,cut:true,trim:LARCH,curtain:true,box:true});b.gate(0,0,5.6,1.1,1.3,{hex:PINE,wood:LARCH});b.bar([0,7.45,4.1],[0,7.45,5.0],[1,0,0],.15,.18,LARCH);if(fine)b.tube([[0,7.35,4.9],[0,6.3,4.9]],.014,0xb9a27a,4)
 for(const u of [-2.6,0,2.6])b.look(3,u,3.95,.8,.95,{frame:CREAM,shut:PINE,cut:true,trim:LARCH});b.look(3,-1.3,1.95,.7,.75,{frame:CREAM,trim:LARCH,panes:[2,2]})
 for(const u of [-2.7,2.7])b.look(1,u,4.1,.75,.9,{frame:CREAM,shut:PINE,trim:LARCH});b.look(2,0,4.1,.8,1,{frame:CREAM,shut:PINE,trim:LARCH});b.look(2,0,6.3,.7,.8,{frame:CREAM,trim:LARCH})
 b.shell();b.edges(BEAM,3,.2);b.hat();for(let t=0;t<4;t++)b.rect(t,0,3.05,2*b.half(t)+.24,.2,0,.15,BEAM);b.lamp(0,.15,2.6);b.gutter(3,1,0x5a5f5e)
 b.stack(-1.4,-1.6,6.0,8.75,.85,GREY,'slate',SHINGLE)
 const o=none(fine,102),X=WHEEL.x
 // Bearing wall in the water and the axle; the flume on its trestles, always wet at the lip.
 o.box(X+.72,X+1.0,-.6,WHEEL.y-.22,-.55,.75,GREY[3],.07);o.box(X+.68,X+1.04,WHEEL.y-.24,WHEEL.y+.2,-.2,.4,BEAM);{const n=fine?8:5,q=(i:number,x:number):P=>[x,WHEEL.y+Math.sin(i/n*6.2832)*.13,WHEEL.z+Math.cos(i/n*6.2832)*.13];for(let i=0;i<n;i++)o.m.face([q(i,1.7),q(i+1,1.7),q(i+1,X+1.1),q(i,X+1.1)],[2.5,WHEEL.y,WHEEL.z],BEAM,.06)}
 {const y=WHEEL.y+WHEEL.r+.12,a=X-.5,c=X+.5,z0=-5.1,z1=.35;o.box(a,c,y,y+.08,z0,z1,LARCH,.07);for(const x of [a,c])o.box(x-.04,x+.04,y,y+.48,z0,z1,LARCH,.08);o.m.face([[a+.05,y+.3,z0],[c-.05,y+.3,z0],[c-.05,y+.28,z1],[a+.05,y+.28,z1]],[X,0,0],0x5f98a0,.03)
  for(const z of [-4.7,-2.5]){for(const x of [a,c])o.bar([x+(x<X?-.25:.25),-.6,z],[x,y,z],[0,0,1],.15,.15,BEAM);o.bar([a-.2,y-.1,z],[c+.2,y-.1,z],[0,0,1],.16,.16,BEAM);o.bar([a-.15,1.2,z],[c+.05,y-.5,z],[0,0,1],.08,.12,LARCH)}
  for(let i=0;i<(fine?6:2);i++)o.box(a-.06,c+.06,y+.44,y+.5,z0+.4+i*.9,z0+.5+i*.9,BEAM)
  // The water falling on the wheel.
  const f=(t:number):P=>[0,y+.28-2.3*t*t,z1+.55*t];for(let i=0;i<4;i++){const p=f(i*.14),q=f((i+1)*.14);for(const s of [1,-1])o.m.face([[a+.08,p[1],p[2]],[c-.08,p[1],p[2]],[c-.08,q[1],q[2]],[a+.08,q[1],q[2]]],[X,p[1]-s,p[2]-s],0xa9cdd0,.05)}}
 // Sacks by the door, a worn millstone against the wall.
 for(const [u,d] of [[.45,.35],[.95,.4],[.7,.8]] as const){const q=b.at(0,u-.02,0,d);o.box(q[0]-.2-1.15,q[0]+.2-1.15,.02,.55,q[2]-.15,q[2]+.15,0xc3ae86,.06)}
 const st=turned([[.1,-.11],[.62,-.11],[.64,-.08],[.64,.08],[.62,.11],[.1,.11],[.1,-.11]],fine?16:8,GREY[2],{vary:.05}).rotateX(Math.PI/2-.22).translate(1.35,.64,4.45)
 return [b.m.done().translate(-1.15,0,-.05),o.m.done(),st]
})
/** The wheel on its own, axle along X through the origin, one metre across the paddles to scale: 2.42 m radius. */
export const mill_wheel=both(fine=>{
 const o=none(fine,103),n=fine?20:12,R=WHEEL.r,W=.46,q=(a:number,r:number,x:number):P=>[x,Math.sin(a)*r,Math.cos(a)*r],D=6.2832/n
 for(const s of [-1,1])for(let i=0;i<n;i++){const a=i*D,x=s*W;for(const [r0,r1] of [[R*.8,R]] as const)for(const e of [-1,1])o.m.face([q(a,r0,x+e*.035),q(a+D,r0,x+e*.035),q(a+D,r1,x+e*.035),q(a,r1,x+e*.035)],q(a,r0,x-e),i%2?LARCH:0x75553a,.08);o.m.face([q(a,R,x-.035),q(a+D,R,x-.035),q(a+D,R,x+.035),q(a,R,x+.035)],[x,0,0],LARCH,.07);o.m.face([q(a,R*.8,x-.035),q(a+D,R*.8,x-.035),q(a+D,R*.8,x+.035),q(a,R*.8,x+.035)],q(a+D/2,R*2,x),BEAM,.07)}
 for(let i=0;i<n;i++){const a=i*D;for(const e of [-1,1]){const h=.012*e;o.m.face([q(a+h,R*.79,-W),q(a+h,R*.79,W),q(a+.09+h,R*1.03,W),q(a+.09+h,R*1.03,-W)],q(a-e,R,0),0x6a4d36,.1)}if(fine)o.m.face([q(a,R*.8,-W),q(a+D,R*.8,-W),q(a+D,R*.8,W),q(a,R*.8,W)],q(a+D/2,R*2,0),0x5c4431,.07)}
 for(const s of [-1,1])for(let i=0;i<4;i++){const a=i*Math.PI/4;o.bar(q(a,-R*.82,s*W*.8),q(a,R*.82,s*W*.8),[1,0,0],.09,.13,LARCH)}
 for(let i=0;i<8;i++){const a=i/8*6.2832;o.m.face([q(a,.24,-W-.1),q(a+.7854,.24,-W-.1),q(a+.7854,.24,W+.1),q(a,.24,W+.1)],[0,0,0],IRON,.05)}
 return [o.m.done()]
})
void BLOOM;void LEAF;void GLOW;void STEEL;void TEAL;void WOOD
