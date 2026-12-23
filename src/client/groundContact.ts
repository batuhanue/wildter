import {valley} from '../valley.ts'
import * as THREE from 'three'
import type {Game} from '../simulation/game.ts'
import {config} from '../simulation/core.ts'
import {surfaceAt} from '../world.ts'

const TRACK_MAX=180
// Height of contact shadows above the physics contact: road tiles are drawn ~5 cm above it.
const LIFT=0.085
const PUFF_MAX=110

function makeTrackTexture():THREE.CanvasTexture|null{
 if(typeof document==='undefined')return null
 const canvas=document.createElement('canvas')
 canvas.width=32;canvas.height=32
 const ctx=canvas.getContext('2d')
 if(!ctx)return null
 ctx.clearRect(0,0,32,32)
 // Subtle tread-rib pattern with soft outer edges.
 const g=ctx.createLinearGradient(0,0,32,0)
 g.addColorStop(0,'rgba(255,255,255,0)')
 g.addColorStop(0.18,'rgba(255,255,255,0.72)')
 g.addColorStop(0.5,'rgba(255,255,255,0.55)')
 g.addColorStop(0.82,'rgba(255,255,255,0.72)')
 g.addColorStop(1,'rgba(255,255,255,0)')
 ctx.fillStyle=g
 ctx.fillRect(0,0,32,32)
 ctx.fillStyle='rgba(0,0,0,0.22)'
 for(let y=2;y<32;y+=6){
  ctx.fillRect(4,y,10,2)
  ctx.fillRect(18,y+3,10,2)
 }
 const tex=new THREE.CanvasTexture(canvas)
 tex.needsUpdate=true
 return tex
}

type Puff={
 active:boolean
 life:number
 maxLife:number
 px:number;py:number;pz:number
 vx:number;vy:number;vz:number
 ballistic:boolean
 baseScale:number
}

function surfaceColors(kind:string){
 switch(kind){
  case 'mud':return {track:0x2b2016,puff:0x5b4631,dustChance:1.25}
  case 'dirt':return {track:0x4a3a28,puff:0x9b8466,dustChance:1.35}
  case 'gravel':return {track:0x57524a,puff:0xaba498,dustChance:1.15}
  case 'grass':return {track:0x363d24,puff:0x7d7458,dustChance:0.75}
  case 'water':return {track:0x243d44,puff:0xd4ecf2,dustChance:1.6}
  case 'asphalt':
  case 'rock':
  default:return {track:0x141517,puff:0xc8cacd,dustChance:0.15}
 }
}

// Contact shadows are computed in the shader (no texture): rect=0 is a round blob (tyres),
// rect=1 a rounded rectangle that hugs the body outline. Opacity is a plain uniform.
function contactMaterial(rect:number,opacity:number,offset:number){
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
  polygonOffset:true,polygonOffsetFactor:offset,polygonOffsetUnits:offset,
  uniforms:{opacity:{value:opacity},rect:{value:rect}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform float opacity,rect;varying vec2 vUv;
   void main(){
    vec2 p=abs(vUv-.5)*2.;
    float round=1.-smoothstep(.15,1.,length(p));
    float box=1.-smoothstep(0.,.36,length(max(p-vec2(.62,.64),0.)));
    float a=mix(round*round,box*.95,rect)*opacity;
    gl_FragColor=vec4(0.,0.,0.,a);
   }`})
 return Object.assign(m,{get opacity(){return m.uniforms.opacity.value},set opacity(v:number){m.uniforms.opacity.value=v}})
}

export function createGroundContact(scene:THREE.Scene){
 const trackTex=makeTrackTexture()

 // 1. Under-chassis AO shadow + 4 per-wheel contact shadow discs.
 const shadowGeo=new THREE.PlaneGeometry(1,1)
 shadowGeo.rotateX(-Math.PI/2)

 const chassisMat=contactMaterial(1,0.6,-4)
 const chassisShadow=new THREE.Mesh(shadowGeo,chassisMat)
 chassisShadow.scale.set(2.45,1,4.75)
 // Road tiles draw at renderOrder 1+ and sit a few centimetres above the physics ground:
 // the contact shadows go after them and ride LIFT above the contact point.
 chassisShadow.renderOrder=6
 chassisShadow.frustumCulled=false
 scene.add(chassisShadow)

 const wheelMats:ReturnType<typeof contactMaterial>[]=[]
 const wheelShadows:THREE.Mesh[]=[]
 for(let i=0;i<4;i++){
  const m=contactMaterial(0,0.62,-5)
  const mesh=new THREE.Mesh(shadowGeo,m)
  mesh.scale.set(config.car.width*1.75,1,config.car.radius*1.85)
  mesh.renderOrder=7
  mesh.frustumCulled=false
  scene.add(mesh)
  wheelMats.push(m)
  wheelShadows.push(mesh)
 }

 // 2. Pooled tire track / skid mark decals (single InstancedMesh draw call).
 const trackGeo=new THREE.PlaneGeometry(config.car.width*1.12,0.62)
 trackGeo.rotateX(-Math.PI/2)
 const trackMat=new THREE.MeshBasicMaterial({
  map:trackTex??undefined,
  color:0xffffff,
  transparent:true,
  opacity:0.42,
  depthWrite:false,
  polygonOffset:true,
  polygonOffsetFactor:-2,
  polygonOffsetUnits:-2
 })
 const tracks=new THREE.InstancedMesh(trackGeo,trackMat,TRACK_MAX)
 tracks.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
 tracks.frustumCulled=false
 tracks.renderOrder=5
 const zeroMat=new THREE.Matrix4().makeScale(0,0,0)
 const colTmp=new THREE.Color(0x222222)
 for(let i=0;i<TRACK_MAX;i++){
  tracks.setMatrixAt(i,zeroMat)
  tracks.setColorAt(i,colTmp)
 }
 tracks.instanceMatrix.needsUpdate=true
 if(tracks.instanceColor)tracks.instanceColor.needsUpdate=true
 scene.add(tracks)

 // 3. Pooled wheel dust / mud / water / smoke puffs (single InstancedMesh draw call).
 // Soft camera-facing billboards: a solid ball reads as a grey sphere, dust is a haze.
 const puffGeo=new THREE.PlaneGeometry(0.62,0.62)
 const puffMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,
  uniforms:{opacity:{value:.38}},
  vertexShader:`varying vec2 vUv;varying vec3 vColor;
   void main(){
    vec3 center=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz;
    float size=length(instanceMatrix[0].xyz);
    vec4 mv=viewMatrix*vec4(center,1.);
    mv.xy+=position.xy*size;
    gl_Position=projectionMatrix*mv;
    vUv=uv;
    #ifdef USE_INSTANCING_COLOR
    vColor=instanceColor;
    #else
    vColor=vec3(1.);
    #endif
   }`,
  fragmentShader:`uniform float opacity;varying vec2 vUv;varying vec3 vColor;
   void main(){
    vec2 p=vUv-.5;
    float d=length(p)*2.;
    // Lumpy edge so overlapping puffs do not look like discs.
    float lump=.12*sin(atan(p.y,p.x)*5.+vColor.r*20.);
    float a=(1.-smoothstep(.15,1.+lump,d));
    gl_FragColor=vec4(vColor,a*a*opacity);
   }`})
 const puffsMesh=new THREE.InstancedMesh(puffGeo,puffMat,PUFF_MAX)
 puffsMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
 puffsMesh.frustumCulled=false
 puffsMesh.renderOrder=3
 for(let i=0;i<PUFF_MAX;i++){
  puffsMesh.setMatrixAt(i,zeroMat)
  puffsMesh.setColorAt(i,colTmp)
 }
 puffsMesh.instanceMatrix.needsUpdate=true
 if(puffsMesh.instanceColor)puffsMesh.instanceColor.needsUpdate=true
 scene.add(puffsMesh)

 const puffs:Puff[]=Array.from({length:PUFF_MAX},()=>({
  active:false,ballistic:false,life:0,maxLife:1,px:0,py:0,pz:0,vx:0,vy:0,vz:0,baseScale:1
 }))
 let trackCursor=0,puffCursor=0,lastResets=-1
 const lastStamp=Array.from({length:4},()=>new THREE.Vector3(1e9,1e9,1e9))
 const emitAccum=[0,0,0,0]

 // Scratch objects (zero per-frame heap allocations).
 const up=new THREE.Vector3(0,1,0)
 const nrm=new THREE.Vector3()
 const avgNrm=new THREE.Vector3()
 const avgPt=new THREE.Vector3()
 const fwd=new THREE.Vector3()
 const right=new THREE.Vector3()
 const dir=new THREE.Vector3()
 const rotMat=new THREE.Matrix4()
 const qAlign=new THREE.Quaternion()
 const dummy=new THREE.Object3D()
 const scaleVec=new THREE.Vector3()
 const posVec=new THREE.Vector3()
 let rngState=1337
 const rand=()=>{rngState=(rngState*1664525+1013904223)>>>0;return rngState/4294967296}

 function alignToNormalAndForward(normal:THREE.Vector3,forwardHint:THREE.Vector3,outQuat:THREE.Quaternion){
  fwd.copy(forwardHint).addScaledVector(normal,-forwardHint.dot(normal))
  if(fwd.lengthSq()<1e-5)fwd.set(0,0,1).addScaledVector(normal,-normal.z)
  if(fwd.lengthSq()<1e-5)fwd.set(1,0,0)
  fwd.normalize()
  right.crossVectors(normal,fwd).normalize()
  fwd.crossVectors(right,normal).normalize()
  rotMat.makeBasis(right,normal,fwd)
  outQuat.setFromRotationMatrix(rotMat)
 }

 function clearMarks(){
  for(let i=0;i<TRACK_MAX;i++)tracks.setMatrixAt(i,zeroMat)
  tracks.instanceMatrix.needsUpdate=true
  for(let i=0;i<PUFF_MAX;i++){
   puffs[i].active=false
   puffsMesh.setMatrixAt(i,zeroMat)
  }
  puffsMesh.instanceMatrix.needsUpdate=true
  for(const p of lastStamp)p.set(1e9,1e9,1e9)
 }

 // Contact shadows hang from the drawn wheels, not from the physics contact point: that point
 // hops between the triangles of a rutted track, and the shadows trembled with it.
 const wheelNormal=Array.from({length:4},()=>new THREE.Vector3(0,1,0))
 const wheelFoot=Array.from({length:4},()=>new THREE.Vector3())
 const wheelShade=[0,0,0,0]
 let chassisShade=0
 // A hard hit throws up what it lands on: outwards from every tyre that touched, or from the bumper that
 // struck, more of it the harder the hit and the looser the ground. Uses the same pool as the wheel dust.
 let hits=-1
 function burst(game:Game,car:THREE.Object3D,daylight:number){
  const i=game.impact,part=Math.min(1,i.force/7),v=game.chassis.linvel(),from=i.crash.from
  const spots=i.crashed?[posVec.set(from.x*.9,-.35,from.z*1.95).applyQuaternion(car.quaternion).add(car.position).clone()]:game.drive.wheels.filter(w=>w.contact&&w.point).map(w=>new THREE.Vector3(w.point!.x,w.point!.y,w.point!.z))
  for(const at of spots){
   const kind=surfaceAt(at.x,at.z),style=surfaceColors(kind),n=Math.round((i.crashed?14:9)*part*Math.min(1.2,.25+style.dustChance*.75))
   for(let k=0;k<n;k++){
    const p=puffs[puffCursor],a=(k+rand())/n*Math.PI*2,out=(1.2+2.6*rand())*(.5+part);p.active=true;p.life=0;p.maxLife=.7+rand()*.7
    p.px=at.x+Math.cos(a)*.3;p.py=at.y+.08+rand()*.12;p.pz=at.z+Math.sin(a)*.3
    p.vx=Math.cos(a)*out+v.x*.3;p.vz=Math.sin(a)*out+v.z*.3;p.vy=(.5+rand()*1.3)*(.5+part);p.baseScale=(.9+rand()*.8)*(.7+part*.7)
    p.ballistic=(kind==='mud'||kind==='water')&&k%3>0
    if(p.ballistic){p.vy=1.6+rand()*2.4*part;p.maxLife=2*p.vy/9.81;p.baseScale*=.2;p.vx*=1.3;p.vz*=1.3}
    puffsMesh.setColorAt(puffCursor,colTmp.setHex(style.puff).multiplyScalar(.38+.62*daylight));puffCursor=(puffCursor+1)%PUFF_MAX
   }
  }
  if(puffsMesh.instanceColor)puffsMesh.instanceColor.needsUpdate=true
 }
 function update(game:Game,car:THREE.Object3D,dt:number,daylight:number,hubs:THREE.Object3D[]){
  const settle=dt<=0||game.resets!==lastResets?1:1-Math.exp(-dt*9)
  if(game.resets!==lastResets){
   lastResets=game.resets
   clearMarks()
  }
  const safeDt=Math.min(0.05,Math.max(0,dt))
  if(hits!==game.impact.hits){if(hits>=0&&game.impact.hits>hits)burst(game,car,daylight);hits=game.impact.hits}
  const carFwd=dir.set(0,0,1).applyQuaternion(car.quaternion)
  const carSpeed=Math.abs(game.drive.speed)
  let grounded=0
  avgNrm.set(0,0,0)
  avgPt.set(0,0,0)
  let tracksDirty=false

  // Light-level modulation so shadows don't look pitch-black at night.
  const shadowLight=0.32+0.68*daylight

  for(let i=0;i<4;i++){
   const w=game.drive.wheels[i]
   const ws=wheelShadows[i]
   const wm=wheelMats[i]
   const foot=wheelFoot[i],n=wheelNormal[i]
   if(w.contact&&w.terrain)n.lerp(nrm.set(w.terrain.normal.x,w.terrain.normal.y,w.terrain.normal.z),settle).normalize()
   foot.copy(hubs[i].position).applyQuaternion(car.quaternion).add(car.position).addScaledVector(n,game.drive.soft.squash[i]-config.car.radius)
   wheelShade[i]+=((w.contact?1:0)-wheelShade[i])*settle
   ws.visible=wheelShade[i]>.02
   if(!w.contact){
    wm.opacity*=1-settle
    ws.position.copy(foot).addScaledVector(n,LIFT)
    lastStamp[i].set(1e9,1e9,1e9)
    continue
   }
   grounded++
   if(w.terrain)nrm.set(w.terrain.normal.x,w.terrain.normal.y,w.terrain.normal.z).normalize()
   else nrm.copy(up)

   // Wheel heading in world space (includes front steering angle).
   const wheelFwd=posVec.set(Math.sin(w.angle),0,Math.cos(w.angle)).applyQuaternion(car.quaternion)
   alignToNormalAndForward(n,wheelFwd,qAlign)

   ws.position.copy(foot).addScaledVector(n,LIFT)
   ws.quaternion.copy(qAlign)
   const loadFactor=Math.min(1.25,Math.max(0.25,w.load/4200))
   wm.opacity+=(Math.min(0.78,(0.36+0.34*loadFactor)*shadowLight)*wheelShade[i]-wm.opacity)*settle
   ws.scale.set(config.car.width*1.8,1,config.car.radius*1.9)

   // Stamp tire track / skid mark when moving along the ground.
   const kind=w.terrain?.kind??'dirt'
   const style=surfaceColors(kind)
   const slipMag=Math.abs(w.slip)
   const latMag=Math.abs(w.lateral)
   const hardSurface=kind==='asphalt'||kind==='rock'
   const skid=w.lockCandidate||slipMag>0.22||latMag>11||(game.drive.handbrake&&carSpeed>1.2)
   const shouldTrack=hardSurface?skid:!valley&&(carSpeed>0.6||slipMag>0.12)
   const distSq=lastStamp[i].distanceToSquared(w.point as THREE.Vector3)
   if(shouldTrack&&distSq>0.18){
    if(distSq<16){
     const segLen=Math.min(1.05,Math.max(0.48,Math.sqrt(distSq)*1.18))
     const travel=posVec.set(w.point.x-lastStamp[i].x,w.point.y-lastStamp[i].y,w.point.z-lastStamp[i].z)
     alignToNormalAndForward(nrm,travel,qAlign)
     dummy.position.set(
      (w.point.x+lastStamp[i].x)*0.5+nrm.x*(LIFT-.012),
      (w.point.y+lastStamp[i].y)*0.5+nrm.y*(LIFT-.012),
      (w.point.z+lastStamp[i].z)*0.5+nrm.z*(LIFT-.012)
     )
     dummy.quaternion.copy(qAlign)
     dummy.scale.set(1,1,segLen/0.62)
     dummy.updateMatrix()
     tracks.setMatrixAt(trackCursor,dummy.matrix)
     colTmp.setHex(style.track)
     if(skid)colTmp.multiplyScalar(0.72)
     tracks.setColorAt(trackCursor,colTmp)
     trackCursor=(trackCursor+1)%TRACK_MAX
     tracksDirty=true
    }
    lastStamp[i].set(w.point.x,w.point.y,w.point.z)
   }

   // Spawn surface-matched dust / mud / water / tire smoke puffs.
   const intensity=hardSurface
    ?(skid&&carSpeed>2.2?Math.min(1.5,slipMag*2.2+latMag*0.04):0)
    :(Math.max(0,carSpeed-2.2)*0.075+Math.max(0,slipMag-0.14)*1.9)*style.dustChance*(kind==='mud'||kind==='water'?1:1-.9*game.sky.wet) // wet ground raises no dust
   if(intensity>0.06){
    emitAccum[i]+=safeDt*intensity*16
    while(emitAccum[i]>=1){
     emitAccum[i]-=1
     const p=puffs[puffCursor]
     puffCursor=(puffCursor+1)%PUFF_MAX
     p.active=true
     p.life=0
     p.maxLife=(kind==='water'?0.45:0.65)+rand()*0.4
     const spread=0.14
     p.px=w.point.x+(rand()-0.5)*spread-carFwd.x*0.22
     p.py=w.point.y+0.09+rand()*0.06
     p.pz=w.point.z+(rand()-0.5)*spread-carFwd.z*0.22
     const kick=Math.min(3.2,0.5+carSpeed*0.18+slipMag*1.8)
     p.vx=-carFwd.x*kick*0.45+(rand()-0.5)*0.9
     p.vy=0.45+rand()*0.65+(kind==='water'?0.7:0)
     p.vz=-carFwd.z*kick*0.45+(rand()-0.5)*0.9
     p.baseScale=(0.65+Math.min(1.2,intensity*0.55))*(0.8+rand()*0.4)
     // Reuse the particle pool for small ballistic clods and wheel spray.
     p.ballistic=valley&&!hardSurface&&(kind==='mud'||kind==='water'||(w.terrain?.waterDepth??0)>.008)
     if(p.ballistic){
      p.vy=1.1+rand()*1.3
      p.maxLife=2*p.vy/9.81
      p.baseScale*=.18
      p.vx*=1.65;p.vz*=1.65
     }
     colTmp.setHex(p.ballistic&&kind!=='mud'?0xadc0c2:style.puff)
     // Darken dust slightly at night so it doesn't glow.
     colTmp.multiplyScalar(0.38+0.62*daylight)
     puffsMesh.setColorAt(puffCursor===0?PUFF_MAX-1:puffCursor-1,colTmp)
     if(puffsMesh.instanceColor)puffsMesh.instanceColor.needsUpdate=true
    }
   }else{
    emitAccum[i]=Math.max(0,emitAccum[i]-safeDt*2)
   }
  }

  // Position under-chassis ambient occlusion shadow.
  chassisShade+=((grounded>=2?.42+.07*grounded:0)-chassisShade)*settle
  if(chassisShade>.02){
   // The plane through the four wheels: diagonals of the footprint.
   const [a,b,c,d]=wheelFoot
   avgPt.copy(a).add(b).add(c).add(d).multiplyScalar(.25)
   avgNrm.crossVectors(right.subVectors(d,a),fwd.subVectors(c,b)).normalize()
   if(avgNrm.y<0)avgNrm.negate()
   alignToNormalAndForward(avgNrm,carFwd,qAlign)
   chassisShadow.visible=true
   chassisShadow.position.set(
    avgPt.x+avgNrm.x*LIFT,
    avgPt.y+avgNrm.y*LIFT,
    avgPt.z+avgNrm.z*LIFT
   )
   chassisShadow.quaternion.copy(qAlign)
   chassisMat.opacity=chassisShade*shadowLight
  }else{
   chassisShadow.visible=false
  }

  if(tracksDirty){
   tracks.instanceMatrix.needsUpdate=true
   if(tracks.instanceColor)tracks.instanceColor.needsUpdate=true
  }

  // Integrate active dust/spray particles.
  let puffsDirty=false
  for(let i=0;i<PUFF_MAX;i++){
   const p=puffs[i]
   if(!p.active)continue
   p.life+=safeDt
   if(p.life>=p.maxLife){
    p.active=false
    puffsMesh.setMatrixAt(i,zeroMat)
    puffsDirty=true
    continue
   }
   const t=p.life/p.maxLife
   p.vx*=1-safeDt*2.4
   p.vz*=1-safeDt*2.4
   p.vy-=safeDt*(p.ballistic?9.81:.85)
   p.px+=p.vx*safeDt
   p.py+=p.vy*safeDt
   p.pz+=p.vz*safeDt
   // Expand quickly, then shrink smoothly out at the end of life.
   const s=p.baseScale*(0.55+t*1.65)*(1-t*t)
   dummy.position.set(p.px,p.py,p.pz)
   dummy.rotation.set(p.life*1.2,p.life*0.9,0)
   scaleVec.set(s,s*0.82,s)
   dummy.scale.copy(scaleVec)
   dummy.updateMatrix()
   puffsMesh.setMatrixAt(i,dummy.matrix)
   puffsDirty=true
  }
  if(puffsDirty)puffsMesh.instanceMatrix.needsUpdate=true
 }

 function dispose(){
  chassisShadow.removeFromParent()
  for(const ws of wheelShadows)ws.removeFromParent()
  tracks.removeFromParent()
  puffsMesh.removeFromParent()
  shadowGeo.dispose()
  trackGeo.dispose()
  puffGeo.dispose()
  chassisMat.dispose()
  for(const wm of wheelMats)wm.dispose()
  trackMat.dispose()
  puffMat.dispose()
  trackTex?.dispose()
 }

 return {update,dispose}
}
