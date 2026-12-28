import {test} from 'node:test'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import {paintCurvature} from '../tools/godot/art/wildter/curvature.mjs'
import {relief} from '../tools/godot/art/relief.mjs'
import {Kit} from '../tools/godot/art/wildter/kit.mjs'
import {build} from '../tools/godot/art/wildter/truck.mjs'
import {Home} from '../src/client/village.ts'

test('signed panel bends stop at flat seams, open edges and independent doors',()=>{
 const a=[0,0,0],b=[1,0,0],f=(p,b=0)=>({p,b,m:{kind:1}})
 const face=f([a,b,[0,1,0]])
 const read=(z,bone)=>paintCurvature([face,f([b,a,[0,-1,z]],bone)]).get(face)
 assert.deepEqual(read(0),[0,0,0])
 assert.deepEqual(read(-1,2),[0,0,0])
 assert(read(-1)[0]>.6&&read(1)[0]<-.6)
 assert.equal(read(-1)[2],0)
})
test('the playable truck has worn and recessed paint but no curvature on trim or cabin',()=>{
 const k=new Kit(false)
 build(k,['outside'])
 const curves=paintCurvature(k.t)
 let proud=0,groove=0
 for(const [face,m] of curves){
  assert.equal(face.m.kind,1)
  for(const v of m){
   assert(Number.isFinite(v)&&Math.abs(v)<=1)
   if(v>.32)proud++
   if(v<-.26)groove++
  }
 }
 console.log({proud,groove})
 assert(proud>30&&groove>30)
})
test('four relief charts preserve a flat normal, concavity and dielectric/iron separation',()=>{
 const n=32,N=n*2,h=new Float32Array(N*N)
 const normal=Buffer.alloc(n*n*12),orm=Buffer.alloc(n*n*16)
 h[0]=-.5
 for(let k=0;k<4;k++)relief(k,n,h,()=>1,2,normal,orm)
 for(let k=0;k<4;k++){
  const i=k*n*n,j=i+16*n+16
  assert.deepEqual([...normal.subarray(3*j,3*j+3)],[128,128,128])
  assert.equal(orm[4*j],255)
  assert(orm[4*i]<235&&orm[4*i+3]<128)
  assert(orm[4*i+1]>orm[4*j+1])
  assert.equal(orm[4*j+2]>0,k===3)
 }
})
test('web relief atlas is linear RGB with four wrapped borders and no flat tiles',async()=>{
 const {data,info}=await sharp('public/art/craft.png').raw().toBuffer({resolveWithObject:true})
 assert.deepEqual([info.width,info.height,info.channels],[512,512,3])
 for(const x of [0,256])for(const y of [0,256]){
  const at=(u,v)=>data.readUIntBE(3*(x+u+512*(y+v)),3)
  const tones=new Set()
  for(let i=0;i<256;i++){
   assert.equal(at(i,1),at(i,249))
   assert.equal(at(2,i),at(250,i))
   tones.add(at(i,128))
  }
  assert(tones.size>100)
 }
})
test('carved entrance adds twelve faces to close LOD only and preserves bounds',()=>{
 function gate(fine,carved){
  const h=new Home({w:4,d:4,foot:.4,eave:3,bands:[{to:99,skin:'log',hex:0x8d5630}],roof:{rise:1,eave:.3,gable:.2,kind:'shingle',hex:[0x34291f]},trim:0x67402a},fine,77)
  if(!carved)h.compass=()=>{}
  h.gate(0,0,.4,1,2.1,{hex:0x85532f,glass:[.42,.5]})
  return h.m.pos
 }
 const a=gate(true,true),b=gate(true,false)
 assert.equal(a.length-b.length,12*9)
 for(let i=0;i<3;i++){
  const extent=p=>p.filter((_,j)=>j%3===i)
  assert.equal(Math.max(...extent(a)),Math.max(...extent(b)))
  assert.equal(Math.min(...extent(a)),Math.min(...extent(b)))
 }
 assert.deepEqual(gate(false,true),gate(false,false))
})
