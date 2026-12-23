// What the tyres throw: mud clods, dirt crumbs, torn grass, gravel and water droplets.
// Ballistic particles (gravity + air drag) in two instanced draws (solid bits, water).
// Each wheel emits from the back of its contact patch in proportion to wheel spin and
// rolling speed; the throw follows the tread (ω·r) plus the truck's own velocity. Solid bits
// land and lie on the ground for a moment before they shrink away; drops vanish on landing.
import * as T from 'three'
import type {Game} from '../simulation/game.ts'
import {config} from '../simulation/core.ts'

type Kind='mud'|'dirt'|'grass'|'gravel'|'water'
// rate: bits per second per (m/s of tread slip); roll: per (m/s of rolling speed);
// size: metres; colors: random pick; blade: flat torn-grass shape.
const STYLE:Record<Kind,{rate:number,roll:number,size:[number,number],colors:number[],blade?:boolean,throw:number}>={
 mud:{rate:30,roll:2.2,size:[.05,.11],colors:[0x3d2814,0x4d3218,0x2e1f10,0x5a3c1e],throw:1},
 dirt:{rate:18,roll:1.1,size:[.03,.07],colors:[0x7a5a36,0x8a6a42,0x634a2e],throw:.9},
 grass:{rate:16,roll:.9,size:[.04,.09],colors:[0x4f7a22,0x64902c,0x3e641c,0x5c4426],blade:true,throw:.8},
 gravel:{rate:8,roll:.35,size:[.018,.035],colors:[0x8d887d,0x76726a,0xa29d90],throw:.75},
 water:{rate:45,roll:4,size:[.025,.055],colors:[0xbcd0d6,0xd8e6ea,0xa9bfc6],throw:1.2},
}
const SOLID_MAX=420,WATER_MAX=260

type Bit={life:number,max:number,x:number,y:number,z:number,vx:number,vy:number,vz:number,
 ground:number,size:number,blade:boolean,landed:boolean,rx:number,ry:number,spin:number}

export function wheelSpray(scene:T.Scene,budget=1){
 const solidCap=Math.max(60,Math.round(SOLID_MAX*budget)),waterCap=Math.max(40,Math.round(WATER_MAX*budget))
 const solidMat=new T.MeshStandardMaterial({roughness:1,metalness:0})
 const waterMat=new T.MeshStandardMaterial({roughness:.12,metalness:0,transparent:true,opacity:.6,depthWrite:false})
 const clod=new T.IcosahedronGeometry(1,0)
 const drop=new T.SphereGeometry(1,6,4)
 const make=(g:T.BufferGeometry,m:T.Material,n:number)=>{
  const mesh=new T.InstancedMesh(g,m,n)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled=false
  mesh.count=0
  mesh.castShadow=false
  mesh.setColorAt(0,new T.Color())
  scene.add(mesh)
  return mesh
 }
 const solid=make(clod,solidMat,solidCap),water=make(drop,waterMat,waterCap)
 const pools={solid:[] as Bit[],water:[] as Bit[]}
 const colors={solid:[] as T.Color[],water:[] as T.Color[]}
 const carry=[0,0,0,0]
 let seed=99991
 const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
 const tint=new T.Color(),fwd=new T.Vector3(),side=new T.Vector3(),q=new T.Quaternion(),e=new T.Euler(),m=new T.Matrix4(),s=new T.Vector3(),p=new T.Vector3()
 let lastResets=-1

 function emit(kind:Kind,x:number,y:number,z:number,dir:number,tread:number,vel:{x:number,y:number,z:number},spin:number){
  const st=STYLE[kind],wet=kind==='water'
  const pool=wet?pools.water:pools.solid,cap=wet?waterCap:solidCap
  if(pool.length>=cap)pool.shift(),(wet?colors.water:colors.solid).shift()
  // Thrown back off the top of the tread: speed is a share of the tread speed, angled up.
  const out=Math.min(14,Math.abs(tread))*(.25+rand()*.55)*st.throw
  const up=(.8+rand()*1.6+Math.min(3,spin*.4))*st.throw
  const lat=(rand()-.5)*(1.4+Math.abs(tread)*.15)
  const size=st.size[0]+(st.size[1]-st.size[0])*rand()
  pool.push({life:0,max:wet?.5+rand()*.5:1.2+rand()*.9,
   x:x+(rand()-.5)*config.car.width*.8*side.x,y:y+.04+rand()*.08,z:z+(rand()-.5)*config.car.width*.8*side.z,
   vx:-fwd.x*dir*out+side.x*lat+vel.x*.55,vy:up+vel.y*.3,vz:-fwd.z*dir*out+side.z*lat+vel.z*.55,
   ground:y,size,blade:!!st.blade&&rand()<.7,landed:false,rx:rand()*6.3,ry:rand()*6.3,spin:(rand()-.5)*18})
  ;(wet?colors.water:colors.solid).push(new T.Color(st.colors[Math.floor(rand()*st.colors.length)]))
 }

 function draw(mesh:T.InstancedMesh,pool:Bit[],cols:T.Color[],light:number){
  if(!pool.length&&!mesh.count)return
  for(let i=0;i<pool.length;i++){
   const b=pool[i]
   // Shrink away over the last part of its life.
   const fade=Math.min(1,(b.max-b.life)/.35)
   e.set(b.rx,b.ry,0);q.setFromEuler(e)
   const k=b.size*fade
   if(b.blade)s.set(k*.35,k*.08,k*1.6);else s.set(k,k*(b.landed?.55:.85),k*1.1)
   m.compose(p.set(b.x,b.y,b.z),q,s)
   mesh.setMatrixAt(i,m)
   mesh.setColorAt(i,tint.copy(cols[i]).multiplyScalar(light))
  }
  mesh.count=pool.length
  // Only the pieces in the air are sent, not the whole pool.
  for(const a of [mesh.instanceMatrix,mesh.instanceColor])if(a){a.clearUpdateRanges();a.addUpdateRange(0,pool.length*a.itemSize);a.needsUpdate=true}
 }

 function step(pool:Bit[],cols:T.Color[],dt:number,wet:boolean){
  for(let i=pool.length-1;i>=0;i--){
   const b=pool[i]
   b.life+=dt
   if(b.life>=b.max||(wet&&b.landed)){pool.splice(i,1);cols.splice(i,1);continue}
   if(b.landed)continue
   const drag=1-Math.min(.9,(wet?.9:.45)*dt)
   b.vx*=drag;b.vz*=drag;b.vy=b.vy*drag-9.81*dt
   b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt
   b.rx+=b.spin*dt;b.ry+=b.spin*.6*dt
   // The ground near the wheel is close to the patch height the bit left from.
   if(b.vy<0&&b.y<b.ground+b.size*.4){
    b.y=b.ground+b.size*.3;b.landed=true
    b.max=Math.min(b.max,b.life+1.4)
   }
  }
 }

 return {
  /** Water thrown up round a point. */
  drops(s:{x:number,y:number,z:number,h:number}){
   for(let i=0,n=Math.floor(5+s.h*26);i<n&&pools.water.length<waterCap;i++){
    const a=rand()*6.283,o=(.35+rand())*s.h*1.5
    pools.water.push({life:0,max:.45+rand()*.5,x:s.x+Math.cos(a)*s.h*.2,y:s.y+.03,z:s.z+Math.sin(a)*s.h*.2,vx:Math.cos(a)*o,vy:(.8+rand()*1.7)*(.7+s.h*2.2),vz:Math.sin(a)*o,ground:s.y-.05,size:.012+rand()*.03*(.6+s.h),blade:false,landed:false,rx:rand()*6,ry:rand()*6,spin:0})
    colors.water.push(new T.Color(STYLE.water.colors[Math.floor(rand()*3)]))
   }
  },
  /** Leaves and petals off a bush the truck runs through; `dust` for what a saw throws: many small crumbs. */
  leaves(s:{x:number,y:number,z:number,h:number},tints:number[],vel:{x:number,y:number,z:number},dust=false){
   const n=Math.floor((dust?6:3)+s.h*14*Math.min(1,Math.hypot(vel.x,vel.z)/6))
   for(let i=0;i<n&&pools.solid.length<solid.instanceMatrix.count;i++){
    const k=.15+rand()*.35
    pools.solid.push({life:0,max:.9+rand()*1.2,x:s.x+(rand()-.5)*s.h,y:s.y+rand()*s.h,z:s.z+(rand()-.5)*s.h,
     vx:vel.x*k+(rand()-.5)*1.7,vy:.8+rand()*1.7,vz:vel.z*k+(rand()-.5)*1.7,ground:dust?s.y-1.4:s.y,size:dust?.004+rand()*.007:.02+rand()*.025,blade:!dust,landed:false,rx:rand()*6.3,ry:rand()*6.3,spin:(rand()-.5)*14})
    colors.solid.push(new T.Color(tints[Math.floor(rand()*tints.length)]))
   }
  },
  update(game:Game,car:T.Object3D,dt:number,daylight:number){
   const h=Math.min(.05,Math.max(0,dt))
   if(game.resets!==lastResets){lastResets=game.resets;pools.solid.length=pools.water.length=colors.solid.length=colors.water.length=0}
   const v=game.chassis.linvel(),r=config.car.radius
   for(let i=0;i<4;i++){
    const w=game.drive.wheels[i]
    // Rain lies on hard ground: the tread lifts it as it does the shallows of a lake.
    const under=w.terrain?.kind,film=(under==='asphalt'||under==='rock')&&game.sky.wet>.3,kind=(film?'water':under) as Kind|undefined
    if(!w.contact||!kind||!(kind in STYLE)||game.walker){carry[i]=0;continue}
    const st=STYLE[kind]
    const tread=w.omega*r,rolling=Math.abs(w.longitudinalMps??0)
    // Slip speed between tread and ground drives most of the spray; rolling adds a little.
    const slip=Math.abs(tread-(w.longitudinalMps??tread))
    const deep=film?.34*game.sky.wet*Math.min(1,rolling/9):kind==='water'?Math.min(1,(w.terrain?.waterDepth??0)*4+.3):1
    const rate=(st.rate*Math.max(0,slip-.3)+st.roll*Math.max(0,rolling-1.2))*deep
    carry[i]+=rate*h
    if(carry[i]<1)continue
    fwd.set(Math.sin(w.angle),0,Math.cos(w.angle)).applyQuaternion(car.quaternion)
    side.set(fwd.z,0,-fwd.x)
    const dir=Math.sign(tread)||1
    // Leave from the back of the patch (relative to the way the tread turns).
    const x=w.point.x-fwd.x*dir*r*.55,z=w.point.z-fwd.z*dir*r*.55
    let n=Math.min(12,Math.floor(carry[i]))
    carry[i]-=n
    while(n-->0)emit(kind,x,w.point.y,z,dir,tread,v,slip)
   }
   step(pools.solid,colors.solid,h,false)
   step(pools.water,colors.water,h,true)
   const light=.35+.65*daylight
   draw(solid,pools.solid,colors.solid,light)
   draw(water,pools.water,colors.water,light)
  },
  dispose(){
   for(const mesh of [solid,water]){mesh.removeFromParent();mesh.dispose()}
   clod.dispose();drop.dispose();solidMat.dispose();waterMat.dispose()
  }
 }
}
