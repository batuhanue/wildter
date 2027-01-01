// The roadside and the wood's floor, by the hand of atelier.ts. The many of them stand a thousand times in the valley, so they
// are drawn with few triangles and a sure outline. Metres; front towards +z; long things lie along x.
import {band,beam,board,box,C,drum,E,fine,type G,lathe,loft,M,made,mix,N,near,own,type Paint,pick,plain,plank,pod,rnd,rock,rod,S,skin,tone,torus,tube,turn,type V,W} from './atelier.ts'
import {log} from './parts.ts'
const PI=Math.PI,TAU=PI*2
const tar=W.dark,porcelain=plain(0xd9d4c4),galv=mix(M.steel,M.tin,.5),white=plain(0xd8d5cb)
/** 3.2 x 9.2 x .55: a larch pole; the insulators sit where the wires begin (infrastructure.ts, TIPS). */
export const utility_pole=made(620,()=>{
 const n=near()?9:5,R=(y:number)=>.17-.055*y/9.2,g:G[]=[lathe([[0,0],[R(0),0],[R(.5),.5],[R(.5)-.002,.52],[R(3.1),3.1],[R(6.2),6.2],[R(8.95),8.95],[0,9.03]],n,k=>k<2?tar:k===6?galv:tone(W.larch,.03),{grain:'up',crease:60} as never)]
 g.push(turn(plank([0,8.69,.13],[2.5,.14,.11],W.larch,{r:.014,grain:0}),0,0,-.024,[0,8.69,.13]))
 for(const s of [-1,1])g.push(rod([s*.62,8.66,.15],[s*.06,8.02,.14],.022,M.iron,{n:4}))
 for(const [x,y,z] of [[-1.06,9.08,.13],[1.06,9.0,.13],[.22,9.2,.05]] as V[])g.push(near()?lathe([[.02,-.15],[.06,-.15],[.065,-.12],[.035,-.07],[.05,-.05],[.035,-.01],[0,0]],8,porcelain,{crease:50}).translate(x,y,z):box([x,y-.15,z],[.1,.3,.1],porcelain),fine(()=>rod([x,y-.34,z],[x,y-.12,z],.014,M.iron,{n:3})))
 g.push(fine(()=>[rod([.05,9.0,.05],[.22,8.93,.05],.016,M.iron,{n:3}),...Array.from({length:9},(_,i)=>{const y=2.6+i*.62,s=i%2?1:-1;return rod([s*(R(y)-.02),y,0],[s*(R(y)+.16),y,0],.013,M.iron,{n:3})}),plank([0,1.84,R(1.8)+.004],[.2,.18,.014],E.cream,{r:.004}),rod([0,8.4,R(8.4)+.01],[0,8.75,.13],.02,M.iron,{n:3})]))
 return g
},[3.2,9.2,.55])
/** 3.0 x 1.15 x .14: the pasture fence: two split posts, three boards; one length follows the next. */
export const fence=made(622,()=>{
 const g:G[]=[];for(const x of [-1.42,.08])g.push(box([x,.56,0],[.11,1.12,.11],tone(W.larch,.05),{r:.016,grain:1,taper:.72}))
 for(const [y,t] of [[.28,.0],[.62,.012],[.94,-.01]])g.push(turn(plank([0,y,.045],[3.0,.1,.035],tone(W.tan,.07),{r:.008,grain:0,end:W.end}),0,0,t))
 return g
},[3.0,1.15,.14])
/** 3.09 x 1.23 x .18: a wire fence: three stakes and four wires. */
export const wire_fence=made(624,()=>{
 const g:G[]=[];for(const x of [-1.5,0,1.5])g.push(box([x,.6,0],[.09,1.2,.09],tone(W.larch,.06),{r:.014,grain:1,taper:.7}))
 for(const y of [.25,.52,.8,1.06])g.push(rod([-1.54,y,.05],[1.54,y,.05],.006,galv,{n:3}))
 return g
},[3.09,1.23,.18])
/** 4.0 x .82 x .3: a crash barrier: a corrugated rail on three posts, a reflector on each. */
export const guardrail=made(626,()=>{
 const P=(x:number):V[]=>[[x,.8,.06],[x,.74,.11],[x,.68,.07],[x,.62,.07],[x,.56,.11],[x,.5,.06]].map(p=>p as V),g:G[]=[skin([...P(-2),...P(2)],[0,1,2,3,4].map(i=>[i,i+1,i+7,i+6]),galv,{two:mix(galv,M.iron,.3),crease:60})]
 for(const x of [-1.6,0,1.6])g.push(box([x,.36,0],[.09,.72,.11],mix(galv,M.iron,.25),{r:.01}),fine(()=>box([x,.65,.118],[.07,.05,.01],own(x?E.white:E.orange),{r:.004})))
 return g
},[4.0,.82,.3])
/** 2.4 x 1.0 x .76: a concrete barrier of the road service, cast in one piece, chipped at its foot, with its red bands. */
export const concrete_barrier=made(628,()=>{
 const P=(x:number,k:number):V[]=>[[x,0,.36*k],[x,.08,.36*k],[x,.28,.18*k],[x,.93,.1*k],[x,.95,.08*k],[x,.95,-.08*k],[x,.93,-.1*k],[x,.28,-.18*k],[x,.08,-.36*k],[x,0,-.36*k]].map(p=>p as V)
 return [...loft([P(-1.2,.96),P(-1.17,1),P(1.17,1),P(1.2,.96)],(k,i)=>i===3||i===5?S.light:i===4?S.chalk:tone(S.mid,.02),{caps:true,cap:S.mid,crease:40}),fine(()=>[-.6,.6].map(x=>box([x,.12,.345],[.16,.07,.03],S.deep,{r:.01}))),fine(()=>[-1,1].flatMap(s=>[-.744,-.149,.446,1.03].map(x=>turn(box([x,.605,s*.147],[.28,.64,.012],own(E.red),{r:0}),-s*.1225,0,0,[x,.605,s*.147]))))]
})
/** A trunk along x from `-L` to `L`, `r` thick, that narrows a little; stubs of broken branches; moss where the rain stands. */
function trunk(L:number,r:number,o:{n?:number,bark?:Paint,moss?:number,stubs?:[number,number,number][],peel?:[number,number]}={}):G[]{
 const n=near()?o.n??9:5,bark=o.bark??W.bark,g:G[]=[log([-L,r,0],[L,r*.93,0],r,{n,bark,r2:r*.86})]
  for(const [x,a,l] of o.stubs??[])g.push(rod([x,r+Math.sin(a)*r*.7,Math.cos(a)*r*.7],[x+.05,r+Math.sin(a)*(r+l),Math.cos(a)*(r+l)],r*.2,mix(bark,W.dark,.2),{n:near()?5:3,cap:true,r2:r*.15} as never))
 if(o.moss)for(let i=0;i<(near()?3:1);i++){const w=L*(near()?.26:.8),x=near()?-L*.62+i*L*.6+rnd(-.05,.05):0,a=PI+rnd(-.3,.3),h=rnd(.55,.9);g.push(turn(lathe([[r*.99,x-w],[r*1.05,x-w*.6],[r*1.06,x],[r*1.05,x+w*.6],[r*.98,x+w]],near()?5:3,tone(i%2?N.moss2:N.moss,.06),{arc:[a-h,a+h],crease:80} as never),0,0,-PI/2).translate(0,r,0))}
 return g
}
/** 1.95 x .54 x .55: a trunk the storm laid down: three stubs, moss along its back. */
export const fallen_log=made(630,()=>trunk(.94,.245,{moss:1,stubs:[[-.35,1.0,.2],[.42,2.3,.17],[.1,.35,.15]]}))
/** 1.63 x .45 x .46: older: the bark coming off, bracket fungus on its side. */
export const fallen_log_2=made(632,()=>[trunk(.94,.24,{bark:W.bark2,moss:1,stubs:[[.5,.6,.16]]}),fine(()=>[[-.3,.2,.1],[-.17,.23,.08],[-.42,.235,.07]].map(([x,z,s])=>pod([x,.27,z+.04],[s*1.6,s*.45,s*1.5],plain(0xc9b08a),{round:.8,nu:6,nv:3})))])
/** A stump: roots that hold the slope, bark in ribs, the rings of its years on the cut. */
function stump(h:number,roots:number[],o:{old?:boolean}={}):G[]{
 const n=near()?14:7,wave=(i:number)=>{const a=i/n*TAU;return Math.max(...roots.map(r=>Math.max(0,Math.cos(a-r))**7))},R=(k:number,f:number)=>(i:number)=>k+f*wave(i)
 const ring=(y:number,r:(i:number)=>number,lean=0):V[]=>Array.from({length:n},(_,i)=>{const a=i/n*TAU;return [Math.cos(a)*r(i)+lean,y,Math.sin(a)*r(i)] as V})
 const bark=o.old?W.bark2:W.bark,g:G[]=loft([ring(0,R(.29,.17)),ring(.1,R(.26,.09)),ring(h*.5,R(.24,.03)),ring(h-.02,R(.232,.01))],(k,i)=>tone(i%2?bark:mix(bark,W.dark,.18),.03),{crease:70})
 g.push(lathe([[.232,h-.02],[.215,h],[.15,h+.004],[.07,h],[0,h+.003]],n,k=>o.old?(k<1?bark:k%2?mix(W.grey,W.tan,.5):W.grey):(k<1?W.tan:k%2?W.end:W.pale),{crease:80}))
 if(!o.old)g.push(fine(()=>plank([-.02,h+.018,.19],[.24,.036,.018],W.pale,{r:.004,grain:0}).rotateY(.2)))
 g.push(lathe([[.253,h*.4],[.251,h*.6],[.243,h*.84]],n,tone(N.moss,.05),{arc:[.4,1.9],crease:80} as never))
 if(o.old)g.push(lathe([[.245,h-.03],[.236,h+.004],[.12,h+.022],[0,h+.026]],n,N.moss2,{arc:[2.2,5.6],crease:80} as never),fine(()=>[[.36,.12],[.42,-.02],[.33,.24]].map(([x,z],i)=>[rod([x,0,z],[x+.01,.06+i*.015,z],.012,plain(0xe6dcc6),{n:4}),pod([x+.01,.07+i*.015,z],[.085,.04,.085],plain(0xb5533c),{round:.8,nu:6,nv:3})])))
 return g
}
/** .88 x .65 x .88: sawn last winter: rings, the hinge the saw left, roots that hold the slope. */
export const tree_stump=made(634,()=>stump(.6,[.3,1.5,2.55,3.8,5.1]))
/** .88 x .6 x .88: sawn long ago: grey wood, moss on top, toadstools at its foot. */
export const tree_stump_2=made(636,()=>stump(.56,[.9,2.2,3.5,4.9],{old:true}))
/** 2.94 x .9 x .55: a dry-stone wall: fitted stones in three courses with broken joints, flat coping stones, moss on top. */
export const stone_wall=made(638,()=>{
 const g:G[]=[box([0,.38,0],[2.84,.74,.34],mix(S.deep,E.black,.45),{r:0})],tones=[S.light,S.mid,S.dark,S.warm,S.sand,S.mid]
 const course=(y:number,h:number,cuts:number[],d:number,cope=false)=>{for(let i=0;i+1<cuts.length;i++){const a=cuts[i],b=cuts[i+1],hh=h*rnd(.9,1),x=(a+b)/2,z=rnd(-.012,.012),base=cope?mix(pick([S.chalk,S.sand,S.light]),S.mid,rnd(0,.4)):tone(pick(tones),.06)
  g.push(turn(box([x,y+hh/2,z],[b-a-.014,hh,d+rnd(-.03,.03)],base,{r:cope?.03:.04,wear:.16,taper:cope?1:rnd(.95,1),top:cope&&i%2===0?mix(base,N.moss,.32):undefined}),0,rnd(-.03,.03),rnd(-.012,.012),[x,y,z]))}}
 course(0,.3,[-1.47,-.98,-.42,.02,.6,1.0,1.47],.5)
 course(.3,.26,[-1.47,-1.16,-.7,-.2,.26,.82,1.2,1.47],.47)
 course(.56,.22,[-1.47,-.9,-.5,.04,.44,.96,1.47],.44)
 course(.78,.12,[-1.47,-.78,-.16,.5,1.02,1.47],.54,true)
 return g
})
/** .95 x 1.05 x .9: a cairn where the path forks. */
export const cairn=made(640,()=>[[.86,.3,.8,.15],[.7,.24,.64,.4],[.56,.2,.5,.58],[.42,.16,.38,.74],[.3,.14,.26,.86],[.18,.14,.16,.97]].map(([w,h,d,y],i)=>rock([rnd(-.03,.03),Math.max(0,y-h/2-.02*i),rnd(-.03,.03)],[w,h,d],{detail:1,rough:.12,moss:i<2?.25:0,seed:i*11+3,flat:.45,crease:30}).rotateY(i*1.3)),[.95,1.05,.9])
/** 1.45 x .5 x 1.0: what the slope let go: broken stone and a beam. */
export const rubble=made(642,()=>[...[[-.4,.12,-.15,.6,.3,.5],[.2,.14,.1,.7,.34,.56],[-.1,.1,.3,.4,.22,.34],[.48,.09,-.28,.36,.2,.3],[-.5,.08,.28,.3,.18,.26],[0,.3,-.05,.42,.24,.36],[.32,.08,.38,.24,.14,.2]].map(([x,y,z,w,h,d],i)=>rock([x,Math.max(0,y-h/2),z],[w,h,d],{detail:1,rough:.2,moss:0,seed:i*7+1,crease:26})),turn(plank([-.1,.22,.0],[1.2,.09,.12],W.grey,{r:.012,grain:0,end:W.tan}),0,.5,.2)])
/** A stake in the ground with a red band: marks what is to be found. */
export const pole=made(644,()=>[rod([0,-.3,0],[0,.98,0],.026,white,{n:6,cap:true} as never),lathe([[.028,.7],[.028,.86]],6,E.red,{crease:80}),lathe([[.028,.3],[.028,.42]],6,E.red,{crease:80})])
/** A felled trunk along x, as long as the game draws it: bark, the cut at both ends, the knots where the boughs were. */
const felled=(bark:Paint,birch:boolean)=>()=>{
 const g:G[]=[log([-3,.25,0],[3,.25,0],.25,{n:near()?10:6,bark,r2:.2})]
 if(birch&&near())for(let i=0;i<7;i++){const x=-2.6+i*.85+rnd(-.15,.15),r=.25-.05*(x+3)/6+.003;g.push(turn(lathe([[r,-.03],[r+.002,0],[r,.03]],10,E.black,{arc:[i*2.1,i*2.1+rnd(1.2,2.6)],crease:80} as never),0,0,-PI/2).translate(x,.25,0))}
 for(let i=0;i<(near()?5:0);i++){const x=-2.2+i*1.1+rnd(-.2,.2),a=rnd(TAU),r=.24-.05*(x+3)/6;g.push(rod([x,.25+Math.sin(a)*r*.8,Math.cos(a)*r*.8],[x+.03,.25+Math.sin(a)*(r+.05),Math.cos(a)*(r+.05)],.045,mix(bark,W.dark,.3),{n:5,r2:.035,cap:true} as never))}
 return g
}
export const felled_trunk=made(646,felled(W.bark,false),[6,.5,.5]),felled_birch=made(648,felled(W.birch,true),[6,.5,.5])
/** .95 x 2.55 x .12: a warning triangle on a galvanised post: the road winds ahead. */
export const road_sign=made(650,()=>{
 const z=.03,c=.045,P=(x:number,y:number,k=z):V=>[x,y,k],tri=(s:number,k:number):V[]=>{const t=2.55-(1-s)*.26,b=1.745+(1-s)*.13,w=.47*s-(1-s)*.02;return [P(-w+c*s,b,k),P(w-c*s,b,k),P(w,b+c*1.6*s,k),P(c*.6*s,t,k),P(-c*.6*s,t,k),P(-w,b+c*1.6*s,k)]}
 const fan=[[0,1,2],[0,2,3],[0,3,4],[0,4,5]],g:G[]=[rod([0,0,0],[0,2.2,0],.028,galv,{n:near()?6:4,cap:true} as never),box([0,.03,0],[.2,.06,.12],S.mid,{r:.012})]
 g.push(skin(tri(1,z),fan,own(E.red),{two:galv}),skin(tri(.74,z+.004),fan,own(E.cream)))
 g.push(tube([P(-.035,1.93,z+.008),P(-.035,2.02,z+.008),P(.035,2.12,z+.008),P(.035,2.24,z+.008)],.017,own(E.black),{n:3,flat:true} as never))
 g.push(fine(()=>[1.9,2.1].map(y=>box([0,y,.012],[.09,.03,.03],M.iron,{r:.004}))))
 return g
})
/** 3.02 x 1.22 x .55: the promenade rail by the lake: a stone kerb, a post, two rails and a box of geraniums. */
export const lake_rail=made(652,()=>{
 const g:G[]=[];for(let i=0;i<(near()?5:2);i++){const w=3.02/(near()?5:2);g.push(box([-1.51+(i+.5)*w,.19,-.045],[w-.012,.38,.46],tone(i%2?S.mid:S.light,.03),{r:.02}))}
 g.push(box([0,.415,-.045],[3.02,.07,.55],mix(S.light,S.chalk,.45),{r:.022}),box([-1.4,.84,-.1],[.17,.78,.17],S.light,{r:.02,taper:.88}),box([-1.4,1.25,-.1],[.21,.05,.21],mix(S.light,S.chalk,.45),{r:.015}))
 for(const y of [1.02,.74])g.push(plank([.08,y,-.1],[2.86,.085,.05],tone(W.tan,.05),{r:.01,grain:0,end:W.end}))
 g.push(box([.1,.88,.06],[1.5,.2,.22],tone(W.larch,.04),{r:.016,grain:0}),box([.1,.975,.06],[1.42,.02,.16],N.soil))
 g.push(pod([.1,1.03,.06],[1.46,.16,.27],tone(N.leaf,.04),{round:.75,nu:near()?10:6,nv:3}))
 for(let i=0;i<(near()?11:5);i++){const k=near()?11:5,x=.1-.62+i*1.24/(k-1);g.push(pod([x+rnd(-.03,.03),1.105+rnd(.03),.06+(i%2?.06:-.05)],[near()?.125:.27,.1,.125],own(tone(i%3?E.red:E.brick,.05)),{round:1,nu:near()?7:5,nv:near()?4:3}))}
 return g
})
