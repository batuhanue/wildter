// What lies about to be picked up, by the hand of atelier.ts. These keep the box of the models they replace, so they are
// drawn in those proportions: the bake fits them to it.
import {type G,M,N,W,made,mix,near,rnd,rock,rod,tone,tube,type V} from './atelier.ts'
import {billet,log} from './parts.ts'
const PI=Math.PI
/** .36 x .4 x .81: an armful of firewood tied twice, lying along z. */
export const pickup_wood=made(660,()=>{
 const g:G[]=[],n=near()?8:5
 for(const [x,y,r] of [[-.075,.095,.095],[.115,.09,.09]])g.push(log([x,y,-.39+rnd(.02)],[x,y,.39+rnd(.02)],r,{n,r2:r*.95}))
 g.push(...billet([.03,.215,-.4],[.03,.215,.38],.105,{ang:PI/2,roll:PI*.5,m:2}),...billet([-.09,.26,-.37],[-.09,.26,.4],.09,{ang:PI/2,roll:PI*1.2,m:2}),...billet([.13,.255,-.38],[.13,.255,.37],.085,{ang:PI/2,roll:-.2,m:2}))
 for(const z of [-.2,.22])g.push(tube([[-.175,.03,z],[-.185,.2,z],[-.12,.345,z],[.02,.372,z],[.16,.33,z],[.205,.18,z],[.19,.02,z],[0,-.012,z]],.011,mix(N.soil,W.tan,.6),{n:4,closed:true}))
 return g
})
/** 1.85 x .44 x .24: a length of pipe left by the road, one end on a stone. */
export const pickup_metal=made(662,()=>{
 const a:V=[-.94,.035,.0],b:V=[.86,.345,.0],at=(t:number,r=0):V=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+r,0],n=near()?8:5,galv=mix(M.steel,M.tin,.5)
 const g:G[]=[rod(a,b,.036,galv,{n,cap:true} as never)]
 for(const [t0,t1] of [[.0,.05],[.47,.5],[.95,1]])g.push(rod(at(t0),at(t1),.045,tone(M.iron,.05),{n,cap:true} as never))
 for(const [t0,t1] of near()?[[.16,.26],[.62,.74]]:[])g.push(rod(at(t0),at(t1),.0372,M.rust,{n}))
 g.push(rock([.3,0,.02],[.3,.2,.23],{detail:1,rough:.14,moss:.1,seed:5,crease:30}))
 return g
})
/** 1.16 x .31 x .88: dry brushwood, gathered in a heap. */
export const pickup_brush=made(664,()=>{
 const g:G[]=[],k=near()?16:9
 for(let i=0;i<k;i++){const a=i*2.4+rnd(-.3,.3),l=rnd(.34,.56),c:V=[rnd(-.1,.1),.06+i/k*.2,rnd(-.08,.12)],d:V=[Math.cos(a)*l,rnd(-.03,.05),Math.sin(a)*l*.78],p=tone(i%3?W.larch:W.bark,.08)
  const e0:V=[c[0]-d[0],Math.max(.04,c[1]-d[1]),c[2]-d[2]],e1:V=[c[0]+d[0],c[1]+d[1],c[2]+d[2]];g.push(rod(e0,e1,rnd(.011,.018),p,{n:near()?4:3,r2:.006}))
  if(near()&&i%2){const m:V=[c[0]+d[0]*.3,c[1]+d[1]*.3,c[2]+d[2]*.3];g.push(rod(m,[m[0]-d[2]*.4,m[1]+.05,m[2]+d[0]*.4],.008,p,{n:3,r2:.004}))}}
 return g
})
