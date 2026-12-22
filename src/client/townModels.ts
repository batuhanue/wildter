import * as T from 'three'
import {seedRandom} from '../world.ts'
import {box,cyl,beam,V,paint,loose} from './procedural.ts'

// Models of the planned towns, built in code like the other procedural props: no download, one
// draw call per kind. White paint takes the site's tint.
type Part=T.BufferGeometry

export const townModels:Record<string,()=>Part[][]>={
 // Deck and parapets fill the site box: y runs from the stream bed to the top of the parapet.
 stone_bridge(){
  const p:Part[]=[],arch=new T.Shape([new T.Vector2(-.5,0),new T.Vector2(-.38,0)])
  arch.absellipse(0,0,.38,.62,Math.PI,0,true,0);arch.lineTo(.5,0);arch.lineTo(.5,1);arch.lineTo(-.5,1);arch.closePath()
  for(const s of [-1,1])p.push(paint(new T.ExtrudeGeometry(arch,{depth:.09,bevelEnabled:false,curveSegments:16}).rotateY(-Math.PI/2).translate(s*.455+.045,0,0),0x8f8b81,.1,s+3))
  p.push(box(.84,.05,1,0,.72,0,0x7d7a72,.08))
  // Coursed masonry on the long faces, left open over the arch, and capping stones on the parapet.
  const rng=seedRandom(8),tone=[0xa9a497,0x969185,0xb5afa1,0x87837a]
  for(const s of [-1,1]){
   for(let k=0;k<8;k++)for(let i=0;i<24;i++){
    const y=.06+k*.12,z=-.5+(i+(k%2?.5:0)+.5)/24
    if(z>.49||(z/.4)**2+(y/.67)**2<1)continue
    p.push(box(.014,.112,1/24-.0025,s*.503,y,z,tone[Math.floor(rng()*4)],.06))
   }
   for(let i=0;i<16;i++)p.push(box(.13,.06,1/16-.0015,s*.455,1.02,-.5+(i+.5)/16,tone[Math.floor(rng()*3)],.05))
  }
  for(const s of [-1,1])for(let i=0;i<=18;i++){const a=i*Math.PI/18;p.push(paint(new T.BoxGeometry(.012,.09,.035).rotateX(-(a-Math.PI/2)).translate(s*.505,Math.sin(a)*.66,-Math.cos(a)*.4),i%2?0xaaa599:0x827e74,.06,i))}
  return [p]
 },
}
