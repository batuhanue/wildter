import {SIZE,height,surfaceAt,surfaces} from '../world.ts'
import {config} from '../simulation/core.ts'
import {Color} from 'three'

export const axis=(i:number)=>(i/config.grid-.5)*SIZE
export function identity(cx:number,cz:number){
 return {worldVersion:config.version,seed:config.seed,level:0,cx,cz}
}
export function layout(size=64){
 if(![32,64,128].includes(size))throw Error('Unsupported tile size')
 const spans=new Map<number,number[]>()
 // Snap ownership to whole source quads. Never interpolate a new boundary vertex.
 for(let i=0;i<config.grid;i++){
  const n=Math.floor((axis(i)+axis(i+1))/(2*size))
  if(!spans.has(n))spans.set(n,[i])
  spans.get(n)![1]=i+1
 }
 return Array.from(spans).flatMap(([cz,[z0,z1]])=>Array.from(spans,([cx,[x0,x1]])=>{
  const id=identity(cx,cz)
  return {id,key:[id.worldVersion,id.seed,id.level,size,cx,cz].join('/'),x0,x1,z0,z1}
 }))
}
export type Tile=ReturnType<typeof layout>[number]
export function generate(t:Tile){
 const length=(t.x1-t.x0)*(t.z1-t.z0)*18
 const position=new Float32Array(length),color=new Float32Array(length)
 const c=new Color()
 let k=0
 function vertex(i:number,j:number){
  const x=axis(i),z=axis(j)
  position[k++]=x;position[k++]=height(x,z);position[k++]=z
 }
 for(let j=t.z0;j<t.z1;j++)for(let i=t.x0;i<t.x1;i++){
  const start=k
  vertex(i,j);vertex(i,j+1);vertex(i+1,j)
  vertex(i+1,j);vertex(i,j+1);vertex(i+1,j+1)
  for(let q=start;q<k;q+=9){
   const x=(position[q]+position[q+3]+position[q+6])/3
   const z=(position[q+2]+position[q+5]+position[q+8])/3
   c.setHex(surfaces[surfaceAt(x,z)].color)
   for(let n=0;n<9;n+=3)c.toArray(color,q+n)
  }
 }
 return {position,color}
}
export type Job={tile:Tile,epoch:number}
export type Reply=Job&ReturnType<typeof generate>&{ms:number}
