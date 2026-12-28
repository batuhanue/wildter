import fs from 'node:fs'
import * as T from 'three'
import {BEAM,BRASS,both,CREAM,DARK,GLOW,GREY,Hall,IRON,LARCH,OXIDE,RUBBER,STEEL,WOOD} from './hall.ts'
import {turned,type G,type P} from '../../../src/client/craft.ts'

// The house of WILDTER at the camp's end of Çamlıgöl: a timber hall one drives out of, two boarded leaves on an iron
// rail, a lantern along the ridge that lets the light in, and a roofed counter at the side where the catalogue lies.
// Metres in the frame of the lot, road at +Z, the middle of the hall at 0. The leaves and what is behind them are
// models of their own (hangar_door, hangar_inside), as with the barns; godot/scripts/hangar.gd knows these numbers.
const W=13,D=15,EAVE=4.75,RISE=3.35,HALF=3.1,HEAD=4.05,WALL=.26
const SAGE=0x5f7867,SAGE2=0x4f6757,TIMBER=0x8b6543,ROOF=[0x56605c,0x4d5753,0x616b67]
type Ring=[number,number][]
const marks=JSON.parse(fs.readFileSync(new URL('./letters.json',import.meta.url),'utf8')) as Record<'word'|'sub'|'kat',{o:Ring,h:Ring[]}[]>
/** Letters standing out from a wall: `cap` their height, [u, y] the middle of the line they stand on. */
const letters=(b:Hall,t:number,set:keyof typeof marks,u:number,y:number,cap:number,a:number,o:number,hex:number)=>{for(const {o:l,h} of marks[set])b.plate(t,l.map(p=>[u+p[0]*cap,y+p[1]*cap] as [number,number]),a,o,hex,{vary:.015,holes:b.fine?h.map(r=>r.map(p=>[u+p[0]*cap,y+p[1]*cap] as [number,number])):h.map(r=>r.map(p=>[u+p[0]*cap,y+p[1]*cap] as [number,number])),rim:b.fine})}
/** The windows as one sees them from within: wall, middle, width and height. */
export const WINDOWS:[number,number,number,number,number][]=[...[-5.4,-1.8,1.8,5.4].map(u=>[1,u,2.85,1.75,1.05] as [number,number,number,number,number]),[3,-6,2.85,1.75,1.05],[3,-3.4,2.85,1.75,1.05],[3,2.75,2.1,1.2,1.05],[2,-4.3,2.85,1.75,1.05],[2,4.3,2.85,1.75,1.05],[2,0,6.1,1.5,.95],[0,0,7.06,.7,.56]]
const plan={w:W,d:D,foot:.6,eave:EAVE,trim:LARCH,quoin:GREY,bands:[{to:99,skin:'board' as const,hex:TIMBER}],roof:{rise:RISE,eave:.75,gable:.8,kind:'metal' as const,hex:ROOF}}
/** A lamp on a bent arm over a sign or a door: enamel shade, a bulb that burns all night. */
const swan=(b:Hall,t:number,u:number,y:number,reach:number,g:G[],fine:boolean)=>{
 b.tube([b.at(t,u,y,.05),b.at(t,u,y+.34,.2),b.at(t,u,y+.42,reach*.55),b.at(t,u,y+.34,reach),b.at(t,u,y+.2,reach)],.022,IRON,5)
 const [x,,z]=b.at(t,u,y,reach);g.push(turned([[.03,.2],[.09,.16],[.24,.0],[.25,-.02],[.2,.0],[.03,.13]],fine?14:7,SAGE2).translate(x,y+.02,z))
 const q=turned([[0,-.07],[.055,-.05],[.07,.01],[.03,.08]],fine?8:5,GLOW,{vary:.02}).translate(x,y+.04,z),uv=q.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,2.05);g.push(q)
}
export const hangar=both(fine=>{
 const b=new Hall(plan,fine,301),g:G[]=[];b.slim=[0];b.cut(0,-HALF,HALF,HEAD)
 // The doorway: heavy posts and a beam, the rail with its hangers, a board that keeps the rain off.
 for(const s of [-1,1])b.rect(0,s*(HALF+.12),HEAD/2,.24,HEAD,-.24,.06,BEAM)
 b.rect(0,0,HEAD+.14,2*HALF+.7,.28,-.24,.07,BEAM);b.rect(0,0,HEAD+.36,2*6.42,.065,.09,.16,IRON);b.rect(0,0,HEAD+.62,2*6.46,.06,.03,.44,LARCH);b.rect(0,0,HEAD+.55,2*6.46,.16,.4,.45,LARCH)
 if(fine){for(let i=0;i<9;i++)b.rect(0,-6.2+i*1.55,HEAD+.42,.06,.3,.05,.15,IRON);for(let i=0;i<7;i++)b.prism(0,-6.1+i*2.033,.1,[[.05,HEAD+.36],[.36,HEAD+.58],[.05,HEAD+.58]],LARCH)}
 // The name over the doors: a painted board in a frame, letters cut from wood, two lamps on bent arms.
 const Y=5.56;b.rect(0,0,Y,5.2,1.36,.05,.13,SAGE2,.03);for(const s of [-1,1]){b.rect(0,s*2.65,Y,.1,1.56,.05,.2,CREAM,.04);b.rect(0,0,Y+s*.73,5.4,.1,.05,.2,CREAM,.04)}
 letters(b,0,'word',0,Y-.13,.68,.13,.2,CREAM);letters(b,0,'sub',0,Y-.5,.215,.13,.165,CREAM);if(fine)for(const s of [-1,1])b.rect(0,s*1.12,Y-.21,2.12,.02,.13,.145,CREAM)
 b.holes.push([0,-2.8,2.8,Y-.8,Y+.8]);for(const u of [-2.62,2.62])swan(b,0,u,Y+.72,.72,g,fine)
 b.look(0,0,7.06,.7,.56,{frame:CREAM,trim:LARCH,panes:[2,2]})
 // Side walls: high windows between the posts, so that benches and racks can stand under them.
 for(const u of [-5.4,-1.8,1.8,5.4])b.look(1,u,2.85,1.75,1.05,{frame:CREAM,panes:[4,2],trim:LARCH})
 for(const u of [-6,-3.4])b.look(3,u,2.85,1.75,1.05,{frame:CREAM,panes:[4,2],trim:LARCH})
 b.look(3,2.75,2.1,1.2,1.05,{frame:CREAM,panes:[3,2],trim:LARCH});b.gate(3,-.75,.2,1.05,2.15,{hex:SAGE,glass:[.6,.7],wood:LARCH});b.steps(3,-.75,.2,1.3,1)
 for(const u of [-4.3,4.3])b.look(2,u,2.85,1.75,1.05,{frame:CREAM,panes:[4,2],trim:LARCH});b.look(2,0,6.1,1.5,.95,{frame:CREAM,trim:LARCH,panes:[4,2]})
 b.shell();b.edges(LARCH,.6,.26,.08);b.hat();b.gutter(1,-1,0x4b5250);b.gutter(3,1,0x4b5250)
 b.rect(2,0,EAVE+.02,W+.1,.2,0,.12,LARCH);for(const s of [-1,1])b.rect(0,s*4.95,EAVE+.75,.0001,.0001,0,.001,LARCH)
 // The lantern on the ridge.
 const l=new Hall({w:2.3,d:8.6,foot:0,eave:.98,trim:LARCH,bands:[{to:99,skin:'board',hex:TIMBER}],roof:{rise:.62,eave:.34,gable:.4,kind:'metal',hex:ROOF}},fine,302)
 for(const t of [1,3])for(let i=0;i<5;i++)l.look(t,-3.3+i*1.65,.58,1.25,.44,{frame:CREAM,trim:LARCH,panes:[3,1],lintel:'none',sill:LARCH});l.shell();l.hat();g.push(l.m.done().translate(0,EAVE+RISE-.62,0))
 // The roofed counter on the camp's side.
 const X=-W/2,x1=X-3.05,z0=1.0,z1=7.35
 b.lean(3,z0,z1,[.04,3.75],[3.35,2.86],'metal',ROOF)
 for(const z of [z0+.25,(z0+z1)/2,z1-.25]){b.box(x1-.11,x1+.11,.2,2.72,z-.11,z+.11,LARCH,.07);b.box(x1-.21,x1+.21,0,.22,z-.21,z+.21,GREY[2],.07);for(const s of [-1,1])if(z+s*.8<z1&&z+s*.8>z0)b.bar([x1,2.05,z+s*.07],[x1,2.68,z+s*.7],[1,0,0],.1,.12,LARCH);if(fine)b.bar([X,3.5,z],[x1-.1,2.76,z],[0,0,1],.12,.15,LARCH)}
 b.bar([x1,2.74,z0],[x1,2.74,z1],[1,0,0],.17,.2,LARCH)
 {const nx=fine?5:2,nz=fine?9:3;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)b.box(x1-.3+(3.3)*i/nx+.012,x1-.3+3.3*(i+1)/nx-.012,-.06,.075+b.jog(.006),z0-.1+(z1-z0+.2)*j/nz+.012,z0-.1+(z1-z0+.2)*(j+1)/nz-.012,b.any(GREY),.05)}
 // Counter, the slanted desk for the catalogue on it, a brass bell and a lamp; a board with the word on the wall.
 const cx=X-1.15,cz=5.15,wood=0x8a5a34;b.box(cx-.42,cx+.42,.98,1.05,cz-1.35,cz+1.35,WOOD[1],.05);b.box(cx-.36,cx+.36,.08,.98,cz-1.28,cz+1.28,wood,.05)
 if(fine){for(let i=0;i<9;i++)b.box(cx-.385,cx-.36,.16,.92,cz-1.26+i*.282,cz-1.26+i*.282+.262,SAGE,.05);b.box(cx-.4,cx-.36,.08,.17,cz-1.29,cz+1.29,LARCH);b.box(cx-.4,cx-.36,.9,.98,cz-1.29,cz+1.29,LARCH)}
 {const tilt=(u:number,v:number,h:number):P=>[cx-.3+u*.56,1.06+u*.17+h*.96,cz-.15+v],pg=(u0:number,u1:number,v0:number,v1:number,h:number,H:number,hex:number)=>{const q:P[]=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>tilt(u,v,H)),d:P[]=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>tilt(u,v,h));b.m.face(q,[cx,-5,cz],hex,.02);for(let i=0;i<4;i++)b.m.face([q[i],q[(i+1)%4],d[(i+1)%4],d[i]],tilt((u0+u1)/2,(v0+v1)/2,(h+H)/2),hex,.03)}
  pg(-.02,1.0,-.52,.52,-.17,0,LARCH);pg(.04,.9,-.44,.44,0,.02,0x6b3f26);for(const s of [-1,1])pg(.07,.87,s>0?.012:-.42,s>0?.42:-.012,.02,.05,0xe8dcbc);if(fine)for(const s of [-1,1])for(let i=0;i<5;i++)pg(.2+i*.11,.23+i*.11,s>0?.07:-.36,s>0?.36:-.07,.05,.052,i===1?0x7d8d7c:0x8f7d62)}
 g.push(turned([[.07,0],[.075,.015],[.06,.05],[.02,.075],[.012,.095],[0,.1]],fine?12:6,BRASS).translate(cx-.18,1.05,cz-.95))
 b.rect(3,cz,1.98,1.7,.72,.06,.1,0x2f3733,.02);for(const s of [-1,1]){b.rect(3,cz+s*.87,1.98,.07,.86,.06,.13,LARCH);b.rect(3,cz,1.98+s*.39,1.8,.07,.06,.13,LARCH)}
 b.holes.push([3,4.1,6.2,1.5,2.4]);letters(b,3,'kat',cz,1.85,.27,.1,.104,0xe3dccb);b.lamp(3,6.75,2.35);b.lamp(0,-4.55,3.2);b.lamp(0,4.55,3.2)
 // Along the wall behind the counter: tyres, cans, a bench for those who wait.
 if(fine){for(let i=0;i<4;i++)g.push(turned([[.2,-.1],[.34,-.11],[.39,-.05],[.39,.05],[.34,.11],[.2,.1],[.2,-.1]],16,RUBBER).translate(X-.55,.2+i*.215,1.75));for(let i=0;i<3;i++){const z=2.6+i*.24;b.box(X-.42,X-.14,.08,.54,z,z+.17,i===1?OXIDE:SAGE2,.04);b.box(X-.34,X-.22,.54,.59,z+.04,z+.13,IRON)}}else b.box(X-.94,X-.16,.08,.94,1.36,2.14,RUBBER)
 b.box(x1+.2,x1+.62,.44,.5,1.7,3.6,WOOD[2],.06);for(const z of [1.85,3.45])b.box(x1+.24,x1+.58,.08,.44,z-.05,z+.05,LARCH)
 return [b.m.done(),...g]
})
/** One leaf of the doors, its middle at x 0, foot at y 0, its back at z 0: sage boards in a cream frame, seven panes on top. */
export const LEAF={w:3.2,h:4.3}
export const hangar_door=both(fine=>{
 const b=new Hall({w:1,d:.0,foot:0,eave:9,trim:LARCH,bands:[],roof:{rise:0,eave:0,gable:0,kind:'flat',hex:ROOF}},fine,303),{w,h}=LEAF,n=fine?14:4,g:G[]=[]
 const slab=(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,hex:number,v=.05)=>b.box(x0,x1,y0,y1,z0,z1,hex,v)
 for(let i=0;i<n;i++)slab(-w/2+w*i/n+.004,-w/2+w*(i+1)/n-.004,.06,h-.16,.02,.06+b.rng()*.006,SAGE,.07)
 for(const [z0,z1] of [[.06,.1],[-.015,.02]]){
  for(const s of [-1,1])slab(s>0?w/2-.17:-w/2,s>0?w/2:-w/2+.17,.02,h-.12,z0,z1,CREAM,.04);for(const y of [.02,1.32,2.62,h-.3])slab(-w/2+.17,w/2-.17,y,y+.18,z0,z1,CREAM,.04)
  for(const [y0,y1] of [[.2,1.32],[1.5,2.62]] as const)for(const s of [-1,1])b.bar([-s*(w/2-.2),y0+.05,(z0+z1)/2],[s*(w/2-.2),y1-.05,(z0+z1)/2],[0,0,1],z1-z0-.004,.15,CREAM,.04)
 }
 // Panes in the upper field, seen from both sides.
 const y0=2.84,y1=h-.34;for(const [z,s] of [[.074,1],[-.004,-1]] as const){const k=fine?4:2;b.glass(()=>{for(let i=0;i<k;i++){const a=-w/2+.24+(w-.48)*i/k+.03,c=-w/2+.24+(w-.48)*(i+1)/k-.03;b.m.face([[a,y0,z],[c,y0,z],[c,y1,z],[a,y1,z]],[0,y0,-s*9],0x323c46,.06)}},.3)}
 if(fine){for(let i=0;i<5;i++){const x=-w/2+.24+(w-.48)*i/4;slab(x-.035,x+.035,y0-.05,y1+.05,.03,.1,CREAM);slab(x-.035,x+.035,y0-.05,y1+.05,-.02,.0,CREAM)}
  // Hangers with their wheels, the handle, the bolt.
  for(const s of [-1,1]){slab(s*1.15-.04,s*1.15+.04,h-.45,h+.02,.1,.12,IRON);g.push(turned([[0,-.02],[.075,-.02],[.075,.02],[0,.02]],12,IRON).rotateX(Math.PI/2).translate(s*1.15,h+.03,.09))}
  for(const s of [-1,1]){b.tube([[s*(w/2-.085),1.02,.1],[s*(w/2-.085),1.02,.17],[s*(w/2-.085),1.3,.17],[s*(w/2-.085),1.3,.1]],.014,IRON,5)}}
 return [b.m.done(),...g]
})
/** What one sees when they slide apart: boarded walls, trusses, a floor of worn planks with a turned lane for the car. */
export const hangar_inside=both(fine=>{
 const b=new Hall(plan,fine,304),g:G[]=[],X=W/2-WALL,Z=D/2-WALL;b.cut(0,-HALF,HALF,HEAD)
 const box=(x0:number,x1:number,y0:number,y1:number,z0:number,z1:number,hex:number,v=.05)=>b.box(x0,x1,y0,y1,z0,z1,hex,v)
 b.lining(WALL,0x9d7a55)
 // Behind the boards it is dark, wherever one of them warps; the windows let the day in between them (hangar_view.gd).
 for(let t=0;t<4;t++){const h=b.half(t)-.02,o=-WALL+.03,q=(u:number,y:number):P=>b.at(t,u,y,o),F=(l:P[])=>b.m.face(l,b.at(t,0,2,9),DARK,.02);if(t)F([q(-h,0),q(h,0),q(h,EAVE),q(-h,EAVE)]);else{for(const s of [-1,1])F([q(s*HALF,0),q(s*h,0),q(s*h,EAVE),q(s*HALF,EAVE)]);F([q(-HALF,HEAD),q(HALF,HEAD),q(HALF,EAVE),q(-HALF,EAVE)])}if(t%2===0)F([q(-h,EAVE),q(h,EAVE),q(0,EAVE+RISE)])}
 for(const [t,u,y,w,h] of WINDOWS){const o=-WALL-.07,e=.075,slat=(a:number,c:number,k:number,m:number)=>{const A=b.at(t,a,k,o),B=b.at(t,c,m,-WALL+.02);b.box(Math.min(A[0],B[0]),Math.max(A[0],B[0]),k,m,Math.min(A[2],B[2]),Math.max(A[2],B[2]),CREAM,.04)};for(const s of [-1,1]){slat(u+s*(w/2+.03)-e/2,u+s*(w/2+.03)+e/2,y-h/2-.07,y+h/2+.07);slat(u-w/2,u+w/2,y+s*(h/2+.03)-e/2,y+s*(h/2+.03)+e/2)}if(fine){const n=Math.round(w/.44);for(let i=1;i<n;i++)slat(u-w/2+w*i/n-.02,u-w/2+w*i/n+.02,y-h/2,y+h/2);slat(u-w/2,u+w/2,y-.02,y+.02)}}
 // Floor: a lane of flagstones where the wheels go, planks on both sides.
 for(let i=0,n=fine?12:3;i<n;i++)for(let k=0,m=fine?4:1;k<m;k++){const a=-1.75+3.5*k/m,z=-Z+2*Z*i/n;box(a+.012,a+3.5/m-.012,-.05,.028,z+.012,z+2*Z/n-.012,[0x8b857a,0x7f796f,0x969084][Math.floor(b.rng()*3)],.05)}
 for(const s of [-1,1])for(let i=0,n=fine?16:3;i<n;i++){const w=(X-1.8)/n,a=1.8+w*i;for(const [z0,z1] of fine?[[-Z,b.jog(4)],[0,0]]:[[-Z,Z]]){const c=z1||Z;if(z0<z1||!fine)box(s>0?a+.006:-a-w+.006,s>0?a+w-.006:-a-.006,-.05,.034,z0+.004,c-.004,0x86644a,.13);if(fine&&z0<z1)box(s>0?a+.006:-a-w+.006,s>0?a+w-.006:-a-.006,-.05,.034,z1+.004,Z-.004,0x86644a,.13)}}
 for(const s of [-1,1])box(s*1.78-.035,s*1.78+.035,-.05,.045,-Z,Z,BEAM)
 // Posts at the walls and four trusses: tie beam, king post, struts. Purlins and boards under the roof.
 const slope=RISE/(W/2),under=(x:number)=>EAVE+RISE-Math.abs(x)*slope-.16
 for(const z of [-5.6,-1.9,1.9,5.6]){
  for(const s of [-1,1]){box(s*(X-.12)-.12,s*(X-.12)+.12,.03,EAVE-.2,z-.12,z+.12,LARCH,.05);b.bar([s*(X-.2),3.3,z],[s*(X-1.45),4.42,z],[0,0,1],.15,.17,LARCH);b.bar([s*.1,EAVE+.35,z],[s*3.2,under(3.2)-.1,z],[0,0,1],.14,.16,LARCH);b.bar([s*(X+.1),EAVE-.12,z],[0,EAVE+RISE-.32,z],[0,0,1],.17,.22,LARCH)}
  b.bar([-X,EAVE-.28,z],[X,EAVE-.28,z],[0,0,1],.2,.28,BEAM);box(-.1,.1,EAVE-.2,EAVE+RISE-.3,z-.1,z+.1,LARCH)
  if(fine)for(const x of [0])box(x-.12,x+.12,EAVE-.47,EAVE-.1,z-.12,z+.12,IRON)
 }
 for(const s of [-1,1]){const n=fine?20:3;for(let i=0;i<n;i++){const a=-Z+2*Z*i/n+.004,c=-Z+2*Z*(i+1)/n-.004,p=(x:number,z:number):P=>[s*x,under(x)+.06,z];b.m.face([p(0,a),p(0,c),p(X+.1,c),p(X+.1,a)],[0,99,0],0xa07c56,.09)}for(const x of [1.7,3.4,5.1])b.bar([s*x,under(x)-.03,-Z],[s*x,under(x)-.03,Z],[1,0,0],.12,.14,LARCH)}
 // Back wall: the bench under the window, a board with every tool in its place, drawers, a vice.
 const zb=-Z;box(-5.6,.9,.9,.99,zb+.02,zb+.78,WOOD[1],.05);for(const x of [-5.45,-3.4,-1.3,.75])box(x-.06,x+.06,.03,.9,zb+.08,zb+.72,LARCH);box(-5.4,-3.5,.3,.88,zb+.1,zb+.7,SAGE,.04);if(fine)for(let i=0;i<3;i++)for(let k=0;k<2;k++){box(-5.36+i*.63,-4.79+i*.63,.34+k*.27,.58+k*.27,zb+.7,zb+.725,SAGE2);box(-5.12+i*.63,-5.02+i*.63,.45+k*.27,.475+k*.27,zb+.725,zb+.75,BRASS)}
 box(-5.6,-3.35,1.25,2.15,zb+.0,zb+.05,0x6f5238);box(-1.2,.9,1.25,2.15,zb,zb+.05,0x6f5238)
 if(fine){for(const [a,c] of [[-5.45,-3.5],[-1.05,.75]])for(let x=a,i=0;x<c;x+=.17,i++){const h=.22+.34*b.rng();box(x-.014,x+.014,2.02-h,2.02,zb+.05,zb+.075,i%3?STEEL:IRON);box(x-.026,x+.026,1.96,2.07,zb+.05,zb+.09,[WOOD[3],OXIDE,SAGE2][i%3]);if(i%4===1)box(x-.06,x+.06,2.02-h,2.09-h,zb+.05,zb+.08,STEEL)}
  box(-2.55,-2.25,.99,1.2,zb+.42,zb+.62,0x46606a);box(-2.6,-2.2,1.14,1.2,zb+.62,zb+.86,STEEL);b.tube([[-2.55,1.1,zb+.92],[-2.25,1.1,zb+.92]],.013,STEEL,5)
  for(let i=0;i<5;i++){const x=-1.0+i*.2;g.push(turned([[0,0],[.055,0],[.055,.15],[.03,.19],[0,.19]],9,[OXIDE,BRASS,SAGE,0x46606a,CREAM][i]).translate(x,.99,zb+.25))}
  box(-.2,.35,.99,1.03,zb+.4,zb+.68,CREAM,.03);box(-3.3,-2.8,.99,1.22,zb+.2,zb+.42,OXIDE)}
 // Shelves with crates and the things a journey needs at the other end.
 const S=(z0:number,z1:number)=>{for(const y of [.35,1.05,1.75])box(X-.62,X-.04,y-.035,y,z0,z1,WOOD[2],.06);for(const z of [z0+.04,(z0+z1)/2,z1-.04])for(const x of [X-.6,X-.06])box(x-.03,x+.03,.03,2.2,z-.035,z+.035,LARCH)}
 S(-7.0,-3.4);if(fine)for(const y of [.35,1.05,1.75])for(let i=0;i<5;i++){const z=-6.72+i*.7,q=b.rng();if(q<.42)b.crate(X-.33,y,z,.46,.5,.3,q<.2?[0x8f8a7c,0x77736a]:undefined);else if(q<.72){box(X-.52,X-.14,y,y+.4,z-.2,z+.2,[SAGE2,OXIDE,0x7a7450][Math.floor(q*20)%3]);box(X-.4,X-.26,y+.4,y+.45,z-.08,z+.08,IRON)}else g.push(turned([[0,0],[.17,0],[.18,.17],[.17,.34],[0,.34]],10,0xb7a47a,{vary:.08}).rotateZ(Math.PI/2).translate(X-.16,y+.18,z))}
 // Tyres on their rack along the left wall, spare rims above.
 box(-X+.04,-X+.86,.42,.48,-6.9,-3.3,LARCH);box(-X+.04,-X+.86,1.32,1.38,-6.9,-3.3,LARCH);for(const z of [-6.86,-5.1,-3.34])for(const x of [-X+.1,-X+.82])box(x-.04,x+.04,.03,2.1,z-.04,z+.04,LARCH)
 for(const y of [.9,1.8])for(let i=0;i<(fine?10:3);i++){const z=-6.6+i*(fine?.34:1.5)+(y>1&&i>6?.05:0);g.push(turned([[.21,-.11],[.35,-.12],[.4,-.05],[.4,.05],[.35,.12],[.21,.11],[.21,-.11]],fine?16:7,RUBBER).rotateX(Math.PI/2).translate(-X+.46,y,z));if(fine&&y>1)g.push(turned([[0,.0],[.05,.05],[.18,.02],[.22,.09],[.2,-.06],[0,-.04]],12,CREAM).rotateX(Math.PI/2).translate(-X+.46,y,z))}
 // Two more cars that wait under canvas for their day: a small one and a tall one.
 const under2=(x:number,z:number,wide:number,line:[number,number][],hex:number,seed:number,turn=0)=>{
  const n=fine?26:9,k=fine?9:4,z0=line[0][0],z1=line.at(-1)![0],top=(v:number)=>{for(let i=1;i<line.length;i++)if(v<=line[i][0]){const f=(v-line[i-1][0])/(line[i][0]-line[i-1][0]);return line[i-1][1]+(line[i][1]-line[i-1][1])*f}return line.at(-1)![1]}
  const c=Math.cos(turn),s=Math.sin(turn),wob=(a:number,q:number)=>Math.sin(a*2.9+seed+q)*.5+Math.sin(a*6.7+seed*2.3+q*3)*.35+Math.sin(a*12.1+seed)*.15
  const at=(i:number,j:number):P=>{ // j runs over the car from one hem to the other
   const e=i===0||i===n,v=z0+(z1-z0)*i/n,h=top(Math.max(z0+.12,Math.min(z1-.12,v))),J=j/(2*k)*2-1,a=Math.abs(J),side=Math.sign(J)
   let X0:number,Y:number;if(a<.46){X0=a/.46*(wide/2-.12);Y=h-.05*(a/.46)**3+.012*wob(v+J*2,1)}else{const f=(a-.46)/.54,fold=wob(v,side)*.055*f*f;X0=wide/2-.12+(.12+.05*f)*Math.min(1,f*4)+fold;Y=(h-.05)*(1-f)+.05*f-.0;if(f>.99)Y=.045+Math.max(0,wob(v*1.7,4))*.05}
   const V=e?v+Math.sign(i-1)*(.06+.05*(1-Y/h)+.04*wob(X0*side*3,2)):v;if(e&&a<.46){Y=h-.1}
   return [x+(X0*side)*c+V*s,Y,z-(X0*side)*s+V*c]}
  const O:P=[x,.7,z];for(let i=0;i<n;i++)for(let j=0;j<2*k;j++)b.m.face([at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)],O,hex,.045)
  // The two ends hang down to the floor.
  for(const [i,e] of [[0,-1],[n,1]] as const){const hem=(j:number):P=>{const q=at(i,j),d=e*(.05+.05*wob(j,3)),J=j/(2*k)*2-1;void J;return [q[0]+d*s,Math.min(q[1],.045),q[2]+d*c]};for(let j=0;j<2*k;j++){const A=at(i,j),B=at(i,j+1),C=hem(j),E=hem(j+1);if(Math.max(A[1],B[1])>.12)b.m.face([A,B,E,C],[x-e*s*-2*0+(z0+z1)/2*s,.7,z+(z0+z1)/2*c],hex,.06)}}
 }
 under2(-4.0,2.6,1.72,[[-1.95,.62],[-1.8,.95],[-1.35,1.05],[-.75,1.44],[.75,1.5],[1.35,1.0],[1.85,.92],[2.0,.6]],0xb3a88c,3,.03)
 under2(4.05,1.9,2.0,[[-2.3,1.1],[-2.2,1.75],[-1.9,1.98],[1.2,2.0],[1.75,1.55],[2.2,1.15],[2.3,.7]],0x9c9a86,8,-.02)
 // Lamps over the lane hang from the ties; the chain hoist waits at the back.
 for(const [x,z] of [[0,-1.9],[0,1.9],[-4,-1.9],[4,-1.9]] as const){b.tube([[x,EAVE-.42,z],[x,3.72,z]],.012,IRON,4);g.push(turned([[.03,.22],[.1,.17],[.33,.0],[.34,-.025],[.29,.0],[.03,.14]],fine?16:8,SAGE2).translate(x,3.5,z));const q=turned([[0,-.08],[.07,-.05],[.085,.02],[.03,.1]],fine?9:5,GLOW,{vary:.02}).translate(x,3.53,z),uv=q.attributes.uv;for(let i=0;i<uv.count;i++)uv.setX(i,2.05);g.push(q)}
 b.bar([1.9,EAVE-.5,-5.6],[1.9,EAVE-.5,-1.9],[1,0,0],.12,.18,IRON);if(fine){box(1.76,2.04,EAVE-.95,EAVE-.6,-4.5,-4.15,OXIDE);b.tube([[1.9,EAVE-.95,-4.32],[1.9,2.5,-4.32]],.014,STEEL,5);b.tube([[1.9,2.5,-4.32],[1.98,2.42,-4.32],[1.9,2.32,-4.32],[1.84,2.38,-4.32]],.02,IRON,5)}
 // On the wall behind the car hangs the mark of the house.
 {const y=2.72,z=zb+.02;box(-2.3,2.3,y-.2,y+.72,z,z+.05,SAGE2,.03);const h=new Hall({w:1,d:-2*(z+.05),foot:0,eave:9,trim:LARCH,bands:[],roof:{rise:0,eave:0,gable:0,kind:'flat',hex:ROOF}},fine,305);void h
  for(const {o,h:hh} of marks.word){const q=(p:[number,number]):[number,number]=>[p[0]*.62,y-.04+p[1]*.62],tri=T.ShapeUtils.triangulateShape(o.map(p=>new T.Vector2(...p)),hh.map(r=>r.map(p=>new T.Vector2(...p)))),all=[...o,...hh.flat()];for(const f of tri)b.m.face(f.map(i=>{const [u,v]=q(all[i]);return [u,v,z+.056] as P}),[0,y,-99],CREAM,.01)}}
 void DARK
 return [b.m.done(),...g]
})
/** Solid: [x0, x1, z0, z1, height]. Walls first, then what stands within; the shut gate comes and goes with hangar.gd. */
export const SOLID:[number,number,number,number,number][]=[
 [-W/2-.08,-W/2+.26,-D/2,D/2,EAVE],[W/2-.26,W/2+.08,-D/2,D/2,EAVE],[-W/2,W/2,-D/2-.08,-D/2+.26,EAVE],[-W/2,-HALF,D/2-.26,D/2+.1,EAVE],[HALF,W/2,D/2-.26,D/2+.1,EAVE],
 [-W/2-1.6,-W/2-.72,3.8,6.5,1.1],[-W/2-2.94-.12,-W/2-2.94-.0,1.1,1.4,2.7],[-W/2-3.16,-W/2-2.94,4.06,4.28,2.7],[-W/2-3.16,-W/2-2.94,6.99,7.21,2.7],[-W/2-.95,-W/2,1.35,2.15,1],
 [-5.6,.9,-7.24,-6.45,1.05],[5.6,6.24,-7.0,-3.4,2.2],[-6.2,-5.35,-6.9,-3.3,2.1],[-4.95,-3.05,.55,4.65,1.4],[3.0,5.1,-.45,4.25,1.95]]
