import R from '@dimforge/rapier3d-compat'
import {Game} from '../../src/simulation/game.ts'
import {createView} from '../../src/client/view.ts'
import {height} from '../../src/world.ts'

export async function run(){
 await R.init()
 const g=new Game()
 g.select(0)
 for(let i=0;i<90;i++)g.step({})
 const rows=[]
 const poses=[[30,-128,0,0],[-18,0,0,1],[-18,0,Math.PI,1],[-32,65,1.2,2],[0,-135,0,1]]
 const count=g.terrain.blocks.filter(b=>b.kind==='tree').length
 const colliders=g.world.colliders.len()
 const pixels=[]
 for(const profile of ['baseline','spatial','fog-baseline','fog-test']){
  const view=createView(g,document.body,profile)
  if(view.mode!=='WebGL 2')throw Error('No WebGL')
  const gl=view.renderer.getContext()
  for(const [i,[x,z,yaw,mode]] of poses.entries()){
   g.chassis.setTranslation({x,y:height(x,z)+1,z},true)
   g.chassis.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true)
   g.resets++
   view.draw(1/60,mode)
   const uploads=view.visibility?.uploads
   // Re-snap to the identical camera. Follow mode otherwise interpolates after collision.
   g.resets++
   view.draw(1/60,mode)
   if(uploads!==view.visibility?.uploads)throw Error('redundant upload '+profile+' '+i)
   const p=new Uint8Array(innerWidth*innerHeight*4)
   gl.readPixels(0,0,innerWidth,innerHeight,gl.RGBA,gl.UNSIGNED_BYTE,p)
   if(gl.getError()||!p.some((v,k)=>k%4===0&&v!==p[0]))throw Error('bad frame')
   if(profile.endsWith('baseline'))pixels[i]=p
   let diff=0,max=0
   for(let k=0;k<p.length;k+=4){
    const v=Math.max(...[0,1,2].map(j=>Math.abs(p[k+j]-pixels[i][k+j])))
    if(v>3)diff++
    max=Math.max(v,max)
   }
   if(g.world.colliders.len()!==colliders)throw Error('physics changed')
   const {calls,triangles}=view.renderer.info.render
   rows.push({profile,i,calls,triangles,diff,max,...view.visibility})
  }
  view.dispose()
 }
 g.dispose()
 return {count,colliders,rows}
}
