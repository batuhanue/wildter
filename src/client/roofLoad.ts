import * as T from 'three'
import {Facets,flat} from './campModels.ts'
import {beam,box,cyl,V} from './procedural.ts'
import {seedRandom} from '../world.ts'

// What rides on the roof rack: two rolled canvases under orange straps, a black case, a small orange
// box and a folded tarp; and the number plate on the rear bumper. One mesh in the truck's own frame.
const ORANGE=0xc9792c,CASE=0x34383a,LETTERS:Record<string,number[][]>={
 W:[[0,1,.25,0],[.25,0,.5,.7],[.5,.7,.75,0],[.75,0,1,1]],L:[[.1,1,.1,0],[.1,0,.85,0]],D:[[.1,1,.1,0],[.1,1,.6,1],[.6,1,.9,.7],[.9,.7,.9,.3],[.9,.3,.6,0],[.6,0,.1,0]],T:[[0,1,1,1],[.5,1,.5,0]],R:[[.1,1,.1,0],[.1,1,.85,1],[.85,1,.85,.5],[.85,.5,.1,.5],[.4,.5,.9,0]]
}
/** A soft roll lying along Z: sagging twelve-sided rings, a coiled end. */
function roll(x:number,y:number,z:number,r:number,len:number,hex:number,seed:number){
 const f=new Facets(seed),rng=seedRandom(seed),N=11,K=6,R=Array.from({length:K},(_,k)=>Array.from({length:N},()=>r*((k===0||k===K-1)?.9:1)*(.95+.1*rng())))
 const at=(k:number,i:number):[number,number,number]=>{const j=i%N,a=j/N*6.283;return [x+Math.cos(a)*R[k][j]*1.06,y+Math.max(-r*.86,Math.sin(a)*R[k][j]),z+(k/(K-1)-.5)*len]}
 for(let k=0;k+1<K;k++)for(let i=0;i<N;i++)f.quad(at(k,i),at(k,i+1),at(k+1,i+1),at(k+1,i),hex,.08)
 for(const k of [0,K-1])for(let i=0;i<N;i++){const o:[number,number,number]=[x,y,z+(k?.5:-.5)*len];k?f.tri(o,at(k,i),at(k,i+1),0x5a6138,.12):f.tri(o,at(k,i+1),at(k,i),0x5a6138,.12)}
 return f.done()
}
export function roofLoad(){
 const p:T.BufferGeometry[]=[],y=1.27
 for(const [x,r,len,hex,s] of [[-.4,.15,.82,0x6f7743,5],[-.1,.135,.76,0x7c8250,6]] as const){
  p.push(roll(x,y+r*.86,-1,r,len,hex,s))
  for(const z of [-1.24,-.78])p.push(cyl(r*1.09,r*1.09,.045,11,ORANGE,.05).rotateX(Math.PI/2).scale(1.04,1,1).translate(x,y+r*.88,z))
 }
 p.push(box(.4,.27,.56,.27,y+.145,-.86,CASE,.05),box(.42,.05,.58,.27,y+.3,-.86,0x43484a,.05),box(.05,.05,.05,.17,y+.24,-1.15,0x9a9c98,.03),box(.05,.05,.05,.37,y+.24,-1.15,0x9a9c98,.03),box(.16,.025,.03,.27,y+.2,-1.16,0x22262a,.03))
 p.push(box(.3,.15,.2,.33,y+.085,-1.3,ORANGE,.05),box(.31,.03,.21,.33,y+.17,-1.3,0xb0651f,.04),box(.9,.12,.5,-.08,y+.07,-.2,0x7b6c4e,.06),box(.86,.06,.46,-.08,y+.15,-.2,0x8a7a5a,.06))
 for(const x of [-.35,.2])p.push(box(.04,.2,.53,x,y+.095,-.2,0x3b3c36,.05))
 // Plate, seen from behind: x runs the other way.
 const px=.4,py=.03,pz=-2.012,W=.46,H=.115
 p.push(box(W,H,.012,px,py,pz,0xe9e6dc,.01),box(.05,H-.012,.014,px+W/2-.03,py,pz-.001,0x8f3230,.02),box(.05,.016,.016,px+W/2-.03,py,pz-.002,0x2f4a78,.02),box(.014,H-.012,.016,px+W/2-.034,py,pz-.002,0x2f4a78,.02))
 ;[...'WLDTR'].forEach((c,i)=>{const x0=px+W/2-.085-i*.073,h=.07,w=.05;for(const [a,b,d,e] of LETTERS[c])p.push(beam(V(x0-a*w,py-h/2+b*h,pz-.009),V(x0-d*w,py-h/2+e*h,pz-.009),.011,0x23262a))})
 const out=p.map(flat),n=out.reduce((s,g)=>s+g.attributes.position.count,0),g=new T.BufferGeometry()
 for(const [k,size] of [['position',3],['normal',3],['color',3]] as const){const a=new Float32Array(n*size);let o=0;for(const q of out){a.set(q.attributes[k].array as Float32Array,o);o+=q.attributes[k].array.length}g.setAttribute(k,new T.BufferAttribute(a,size))}
 return g
}
