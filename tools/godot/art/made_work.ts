// What work puts into the valley, by the hand of atelier.ts: the freight on the roof, the stakes round a plot, the boards
// that close a road and what came down the slope. The game sets these where the day's work needs them (trade_view.gd);
// each fills its box, which the game stretches to the size it wants.
import {box,C,E,fine,type G,M,made,mix,N,near,own,plank,pod,rnd,rock,rod,S,tone,tube,W} from './atelier.ts'
import {crate} from './made_village.ts'
const cream=mix(E.cream,E.white,.3)
/** .52 x .34 x .56: a packing crate: boards on a frame, the lid nailed down, a rope handle at each end. */
export const cargo_crate=made(700,()=>{
 const g:G[]=[...crate([0,0,0],[.52,.3,.56],W.fresh,2)]
 for(let i=0;i<3;i++)g.push(plank([-.172+i*.172,.318,0],[.166,.03,.56],tone(W.pale,.06),{r:.005,grain:2}))
 for(const z of [-.2,.2])g.push(plank([0,.334,z],[.5,.012,.05],W.tan,{r:.004,grain:0}))
 g.push(fine(()=>[-1,1].map(s=>tube([[s*.255,.21,-.08],[s*.258,.15,-.045],[s*.258,.15,.045],[s*.255,.21,.08]],.008,C.rope,{n:4}))))
 return g
},[.52,.34,.56])
/** .5 x .4 x .62: glass on its way: an open crate, straw to the brim, a red mark on each side. */
export const cargo_crate_glass=made(702,()=>{
 const g:G[]=[...crate([0,0,0],[.5,.36,.62],W.warm,3),pod([0,.33,0],[.46,.13,.58],C.straw,{round:.6,nu:8,nv:3})]
 if(near())for(let i=0;i<7;i++)g.push(rod([rnd(-.18,.18),.37,rnd(-.24,.24)],[rnd(-.2,.2),.4+rnd(.015),rnd(-.27,.27)],.006,tone(C.straw,.1),{n:3}))
 for(const s of [-1,1])g.push(box([s*.252,.19,0],[.008,.17,.2],own(E.red),{r:.003}))
 return g
},[.5,.4,.62])
/** 1.3 x .65 x .9: stores for the far side of the pass: a strong crate under a painted lid, iron at its corners. */
export const supply_crate=made(704,()=>{
 const g:G[]=[...crate([0,0,0],[1.3,.58,.9],W.tan,3),box([0,.615,0],[1.34,.07,.94],E.teal,{r:.014})]
 for(const a of [-1,1])for(const b of [-1,1])g.push(box([a*.64,.3,b*.44],[.045,.6,.045],M.iron,{r:.006}))
 g.push(fine(()=>[-1,1].map(s=>box([0,.3,s*.452],[.3,.16,.006],own(cream),{r:.003}))))
 return g
},[1.3,.65,.9])
/** .1 x 1.1 x .1: a surveyor's stake: whitewashed, its head dipped in orange. */
export const plot_stake=made(706,()=>[box([0,.5,0],[.075,1.0,.075],E.white,{r:.008,taper:.75}),box([0,.99,0],[.09,.22,.09],own(E.orange),{r:.012})],[.1,1.1,.1])
/** 3.6 x 1.4 x .16: the road is closed: a red and white board on two posts. */
export const road_closed=made(708,()=>{
 const g:G[]=[];for(const x of [-1.35,1.35])g.push(box([x,.69,0],[.13,1.38,.13],tone(W.larch,.05),{r:.018,grain:1}),plank([x,.05,0],[.1,.1,.16],W.larch,{r:.01,grain:2}))
 for(let i=0;i<10;i++)g.push(plank([-1.62+i*.36,1.14,.045],[.36,.37,.05],own(i%2?E.red:cream),{r:i%9?0:.01,grain:0}))
 g.push(plank([0,.62,.03],[3.0,.11,.035],tone(W.tan,.05),{r:.008,grain:0}))
 return g
},[3.6,1.4,.16])
/** 4 x .32 x .18: one rail of a barrier across the road, in red and white. */
export const road_rail=made(710,()=>Array.from({length:8},(_,i)=>plank([-1.75+i*.5,.16,0],[.5,.32,.16],own(i%2?E.red:cream),{r:i%7?0:.012,grain:0})),[4,.32,.18])
/** .2 x 1.6 x .2: the post such a rail hangs on. */
export const gate_post=made(712,()=>[box([0,.8,0],[.17,1.6,.18],tone(W.larch,.04),{r:.02,grain:1}),box([0,1.6,0],[.21,.04,.22],M.iron,{r:.008})],[.2,1.6,.2])
const lamp=(c:typeof E.red)=>()=>[box([0,.19,0],[.48,.38,.25],M.black,{r:.03}),...[-1,1].map(s=>box([0,.19,s*.128],[.34,.25,.012],own(c),{r:.02})),box([0,.395,0],[.52,.03,.3],M.iron,{r:.008})]
/** .48 x .42 x .3: the lamp on the post: red for closed, amber for the light lane, green for open. */
export const signal_red=made(714,lamp(E.red),[.52,.42,.3]),signal_amber=made(716,lamp(E.mustard),[.52,.42,.3]),signal_green=made(718,lamp(E.green),[.52,.42,.3])
/** What the slope let go, to be stretched to any size: a broken block of rock. */
export const slide_rock=made(720,()=>[rock([0,0,0],[1,1,1],{detail:near()?2:1,rough:.2,moss:0,seed:7,crease:30,tones:[S.warm,S.mid,S.dark]})],[1,1,1])
/** And what the pass lets go in winter: a lump of packed snow. */
export const snow_lump=made(722,()=>[pod([0,.42,0],[1,.84,1],N.snow,{round:.75,nu:near()?10:6,nv:near()?5:3}),pod([.16,.72,.1],[.6,.5,.62],tone(N.snow,.03),{round:.8,nu:8,nv:4}),pod([-.24,.6,-.14],[.5,.5,.5],tone(N.snow,.03),{round:.8,nu:8,nv:4})],[1,1,1])
/** 1.16 x .012 x .05: the strap over a pair of crates. */
export const cargo_strap=made(724,()=>[plank([0,.006,0],[1.16,.012,.05],C.olive,{r:.004,grain:0})],[1.16,.012,.05])
