// Pieces that many things share: logs, split wood, rope, a ring of stones.
import * as T from 'three'
import {type G,lathe,loft,mix,N,type Paint,rnd,rock,tone,tube,type V,W,C} from './atelier.ts'
const PI=Math.PI,Y=new T.Vector3(0,1,0),len=(a:V,b:V)=>Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])
/** A piece made standing on the ground along Y, laid so that its foot is at `a` and its axis runs towards `b`. */
export function lay<X extends G|G[]>(g:X,a:V,b:V,roll=0):X{
 const q=new T.Quaternion().setFromUnitVectors(Y,new T.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize())
 for(const e of Array.isArray(g)?g:[g]){if(roll)e.rotateY(roll);e.applyQuaternion(q).translate(a[0],a[1],a[2])}
 return g
}
type LogO={bark?:Paint,end?:Paint,heart?:Paint,n?:number,r2?:number,peel?:boolean}
/** A round log from `a` to `b`: bark outside, pale rings on its sawn ends. `peel`: the bark is off. */
export function log(a:V,b:V,r:number,o:LogO={}):G{
 const L=len(a,b),r2=o.r2??r*.93,bark=tone(o.bark??(o.peel?W.fresh:W.bark),.07),e=o.end??W.end,h=o.heart??mix(e,W.tan,.5),k=Math.min(r*.1,L*.1)
 return lay(lathe([[0,0],[r*.45,0],[r-k,0],[r,k],[(r+r2)/2*1.03,L/2],[r2,L-k],[r2-k,L],[r2*.45,L],[0,L]],o.n??10,q=>q===0||q===7?h:q===1||q===6?e:bark,{grain:'up',turn:rnd(6)}),a,b)
}
/** A split billet from `a` to `b`: a wedge out of a log, bark on its round back. */
export function billet(a:V,b:V,r:number,o:{bark?:Paint,wood?:Paint,ang?:number,roll?:number,m?:number,back?:boolean}={}):G[]{
 const L=len(a,b),A=o.ang??PI/2,bark=tone(o.bark??W.bark,.08),w=tone(o.wood??W.pale,.06),m=o.m??3
 const ring=(y:number):V[]=>[[0,y,0],...Array.from({length:m+1},(_,i)=>{const t=-A/2+A*i/m;return [Math.sin(t)*r,y,Math.cos(t)*r] as V})]
 return lay(loft([ring(0),ring(L)],(_k,i)=>i===0||i===m+1?w:bark,{caps:[o.back!==false,true],cap:mix(w,W.end,.5),crease:50}),a,b,o.roll??rnd(6))
}
/** Stones set in a ring of radius `R` on the ground, each about `s` across. */
export function stones(R:number,n:number,s:number,o:{h?:number,moss?:number,detail?:number,from?:number}={}):G[]{
 return Array.from({length:n},(_,i)=>{const a=(o.from??0)+i/n*PI*2+rnd(-.08,.08),k=rnd(.82,1.12);return rock([Math.cos(a)*R,-.02,Math.sin(a)*R],[s*k,(o.h??s*.7)*rnd(.8,1.1),s*rnd(.8,1.05)],{detail:o.detail??1,moss:o.moss??0}).rotateY(rnd(6))}).map((g,i)=>g) // turned about the middle: the ring stays a ring
}
/** Rope wound round a post at `c`: `turns` rings, one above the other. */
export function lashing(c:V,r:number,turns=4,t=.008,p:Paint=C.rope):G[]{
 return Array.from({length:turns},(_,i)=>tube(Array.from({length:9},(_,k)=>{const a=k/8*PI*2;return [c[0]+Math.cos(a)*(r+t*.6),c[1]+(i-(turns-1)/2)*t*1.9,c[2]+Math.sin(a)*(r+t*.6)] as V}),t,p,{n:5}))
}
/** A hanging rope from `a` to `b` that sags by `sag`. */
export const rope=(a:V,b:V,sag=0,r=.008,p:Paint=C.rope,n=6)=>tube(Array.from({length:n+1},(_,i)=>{const t=i/n;return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-Math.sin(t*PI)*sag,a[2]+(b[2]-a[2])*t] as V}),r,p,{n:5})
/** Burnt wood, ash and embers where a fire is laid: a low heap of radius `r`. */
export function ashes(r:number,y=0):G{return lathe([[0,y],[r,y],[r*.8,y+r*.06],[r*.4,y+r*.1],[0,y+r*.11]],10,k=>k<1?N.soil:k<2?N.ash:mix(N.ash,N.coal,.6),{crease:80})}
