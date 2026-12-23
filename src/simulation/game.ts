import {Herds,type Threat} from './herds.ts'
import {LiveAxle,unsprungKg} from './liveAxle.ts'
import {Impact,bodyOn,sprung} from './impact.ts'
import {SoilMesh} from './soilMesh.ts'
import {rockHull} from './rockHull.ts'
import {valley,waterLevel,type Site} from '../valley.ts'
import {Ignition} from './ignition.ts'
import {FILLER,Fuel} from './fuel.ts'
import {dynamics} from './telemetry.ts'
import R from '@dimforge/rapier3d-compat'
import {Drive,angles} from './drive.ts'
import {Winch} from './winch.ts'
import {HOME} from '../home.ts'
import {Afloat,flowAt} from './afloat.ts'
import {Walker,type WalkInput} from './walker.ts'
import {CampSystem,ROOF} from './camp.ts'
import {cutAt} from './chop.ts'
import {SAW,Saw} from './saw.ts'
import {KINDS,stoneKg,type Placed} from './things.ts'
import {BOAT,Boat,launch,room,type Water} from './rowing.ts'
import {CABIN,FINISHED,LandSystem} from './land.ts'
import {Story} from './story.ts'
import {windAt} from './wind.ts'
import {campgrounds} from '../townPlans.ts'
import {DayCycle} from './time.ts'
import {Freight,FREIGHT} from './freight.ts'
import {ThermalSystem} from './thermal.ts'
import {CLEAR,RADIO,forecast,groundOf,weatherAt,type Weather} from './weather.ts'
import {buildWorld,height,roadX,laneX,lanes,SIZE,surfaceAt,type Block} from '../world.ts'
import {soilAt} from './ruts.ts'
import {Quaternion,Vector3} from 'three'
import {Action,config,EntityRegistry,FIXED_DT,GRAVITY,sanitize,type InputFrame,type Snapshot} from './core.ts'

const {car,crate}=config
const zero={x:0,y:0,z:0},identity={...zero,w:1}
const invalid=(p:R.Vector)=>![p.x,p.y,p.z].every(Number.isFinite)||Math.max(Math.abs(p.x),Math.abs(p.z))>SIZE/2||p.y< -18||p.y>160
export class Game {
 world=new R.World({x:0,y:-GRAVITY,z:0})
 terrain=buildWorld()
 registry=new EntityRegistry()
 chassis:R.RigidBody
 vehicle:R.DynamicRayCastVehicleController
 crates:R.RigidBody[]=[]
 drive=new Drive()
 soil?:SoilMesh
 winch=new Winch()
 // +1 reel in, −1 pay out, 0 hold (set by the client each frame).
 winchWind=0
 ignition=new Ignition()
 /** When the radio last spoke, in game minutes. */
 radio=-1e9
 fuel=new Fuel()
 private dry=false
 time=new DayCycle()
 thermal=new ThermalSystem()
 /** The sky now. With `skies` on it follows the clock and tells the tyres how wet the ground is. */
 sky:Weather={...CLEAR}
 skies=false
 herds=new Herds(this.terrain.herds)
 private threats:Threat[]=[]
 camp!:CampSystem
 land!:LandSystem
 freight!:Freight
 story=new Story()
 private seen={running:false,job:'',cargo:false,trips:0,litres:0}
 // Roof-rack timber load (mass only; the view draws the logs).
 cargo?:R.Collider
 // Firewood tied to the front of the rack.
 private bundle?:R.Collider
 private strapped=0
 lane=-1
 roof?:R.Collider
 wall?:R.Collider
 // On foot: the truck is parked with the brake held and the player walks.
 walker?:Walker
 seatPending=false
 walk:WalkInput={forward:0,strafe:0,run:false,jump:false,yaw:0}
 /** What crashes and landings did to the truck, for the camera, the ear and the hands. */
 impact=new Impact()
 private shell:R.Collider[]=[]
 private skinned=''
 private speed0:R.Vector={x:0,y:0,z:0}
 // The body scrapes and bounces by what it lies on: dry tarmac bites, mud and snow let it slide.
 private skin(){
  const p=this.chassis.translation(),kind=this.ground(p.x,p.z),wet=this.drive.scenario==='wet'?1:this.drive.scenario==='damp'?.5:0
  if(kind+wet===this.skinned)return
  this.skinned=kind+wet;const {grip,bounce}=bodyOn(kind,wet)
  for(const c of this.shell){c.setFriction(grip);c.setRestitution(bounce)}
 }
 private ground(x:number,z:number){const kind=surfaceAt(x,z),soil=soilAt(x,z,kind);return soil==='sand'||soil==='snow'?soil:kind}
 // Driver's door side (left-hand drive, +X is the truck's left) and exit limits.
 static seat={exitSpeed:1.6,reach:3.2,door:[[1.55,.05],[-1.55,.05],[1.6,-1.2],[-1.6,-1.2],[0,-3.1],[0,3.1]] as const}
 get steer(){return this.drive.steer}
 get gear(){return this.drive.gear}
 tick=0
 resets=0
 private blockGrid=new Map<number,typeof this.terrain.blocks>()
 private activeCells=new Map<number,R.Collider[]>()
 private lastCellKey=Number.NaN
 private static readonly COLLIDER_CELL=64
 private cellKey(cx:number,cz:number){return (cx+512)*1024+(cz+512)}
 /** A thing was taken away or put down: its collider goes with it. */
 private solids(out?:Block,into?:Block){
  const C=Game.COLLIDER_CELL,list=this.terrain.blocks,at=(b:Block)=>this.cellKey(Math.floor(b.x/C),Math.floor(b.z/C))
  if(out){
   const i=list.indexOf(out);if(i>=0)list.splice(i,1)
   const g=this.blockGrid.get(at(out)),j=g?.indexOf(out)??-1;if(j>=0)g!.splice(j,1)
   const c=this.colliderOf.get(out);if(c&&this.world.getCollider(c.handle)){this.world.removeCollider(c,true);const l=this.activeCells.get(at(out)),k=l?.indexOf(c)??-1;if(k>=0)l!.splice(k,1)}
  }
  if(into){
   list.push(into);const g=this.blockGrid.get(at(into));if(g)g.push(into);else this.blockGrid.set(at(into),[into])
   this.activeCells.get(at(into))?.push(this.collide(into))
  }
 }
 private colliderOf=new WeakMap<Block,R.Collider>()
 private collide(b:Block){
  const t=b.turn,w=t?.w??b.w,d=t?.d??b.d
  // Natural boulders have shoulders; the block is a little narrower than the stone.
  const hull=b.kind==='rock'?R.ColliderDesc.convexHull(rockHull(w/.9,b.h,d/.9)):null
  const desc=hull?hull.setTranslation(b.x,b.y-b.h/2,b.z):R.ColliderDesc.cuboid(w/2,b.h/2,d/2).setTranslation(b.x,b.y,b.z)
  if(t){const a=Math.cos(t.yaw/2),b=Math.sin(t.yaw/2),p=Math.cos((t.tilt??0)/2),q=Math.sin((t.tilt??0)/2);desc.setRotation({x:b*q,y:b*p,z:a*q,w:a*p})}
  const c=this.world.createCollider(desc);this.colliderOf.set(b,c);return c
 }
 private syncColliders(x:number,z:number){
  if(!valley)return
  const C=Game.COLLIDER_CELL
  const cx=Math.floor(x/C),cz=Math.floor(z/C),centerKey=this.cellKey(cx,cz)
  if(centerKey===this.lastCellKey)return
  this.lastCellKey=centerKey
  const wanted=new Set<number>()
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++)wanted.add(this.cellKey(cx+dx,cz+dz))
  for(const [k,cols] of this.activeCells){
   if(wanted.has(k))continue
   for(const c of cols)this.world.removeCollider(c,false)
   this.activeCells.delete(k)
  }
  for(const k of wanted){
   if(this.activeCells.has(k))continue
   const list=this.blockGrid.get(k)
   if(!list){this.activeCells.set(k,[]);continue}
   const cols:R.Collider[]=[]
   for(const b of list){
    cols.push(this.collide(b))
   }
   this.activeCells.set(k,cols)
  }
 }
 /** How hard leaves are brushing the body, for the ear (client/brush.ts). */
 brushed=0
 /** The player's own mark on the map. */
 mark:{x:number,z:number}|null=null
 /** The truck in water: how deep it stands, how full it is. */
 readonly afloat=new Afloat()
 /** The boat under way: with the player aboard, or sliding down the bank to `to`. */
 boat:{hull:Boat,site:Placed,level:number,aboard:boolean,to:{x:number,z:number}|null}|null=null
 private hullShape=new R.Cuboid(.68,.22,1.8)
 private readonly waters:Water={
  level:waterLevel,bed:height,flow:flowAt,
  free:(x,z,yaw)=>!this.world.intersectionWithShape({x,y:waterLevel(x,z)+.42,z},{x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},this.hullShape,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,this.walker?.collider)
 }
 /** [E] at a boat: off the shore, aboard, and out of it again. */
 private sail(site:Site|null){
  if(!site)return this.ashore()
  if(this.boat||!this.walker)return ''
  const hull=new Boat(site.x,site.z,site.yaw-Math.PI/2),w=this.waters
  if(room(w,hull.x,hull.z,hull.yaw)>=0){
   this.camp.things.take(site);const s=this.camp.things.out={id:site.id,x:site.x,y:site.y,z:site.z,yaw:site.yaw,w:site.w,h:site.h,d:site.d,...site.tint!==undefined?{tint:site.tint}:{}}
   this.boat={hull,site:s,level:w.level(hull.x,hull.z),aboard:true,to:null};this.camp.aboard={ashore:true};this.heard.push('board')
   return '[W] Kürek çek · [A] [D] Dön'
  }
  // Its own collider stands where it lies: out of the way before the place is looked for.
  this.camp.things.take(site)
  const to=launch(w,hull.x,hull.z,hull.yaw)
  if(!to){this.camp.things.put({...site},!!site.solid);return 'Su çok uzak'}
  const s=this.camp.things.out={id:site.id,x:site.x,y:site.y,z:site.z,yaw:site.yaw,w:site.w,h:site.h,d:site.d,tilt:site.tilt??0,...site.tint!==undefined?{tint:site.tint}:{}}
  this.boat={hull,site:s,level:w.level(to.x,to.z),aboard:false,to};this.heard.push('scrape')
  return ''
 }
 private stepBoat(){
  const b=this.boat!,h=b.hull,w=this.waters
  if(b.to){
   // Down the bank at a walking push, settling onto the water.
   const dx=b.to.x-h.x,dz=b.to.z-h.z,l=Math.hypot(dx,dz),go=Math.min(l,1.6*FIXED_DT);if(l>1e-4){h.x+=dx/l*go;h.z+=dz/l*go}
   const top=w.level(h.x,h.z),lie=Math.max(height(h.x,h.z)-.06,b.level-BOAT.draft)
   b.site.y+=(lie-b.site.y)*.2;b.site.tilt=(b.site.tilt??0)*.96;b.site.x=h.x;b.site.z=h.z
   if(l<.02&&top>-1e8){b.site.y=b.level-BOAT.draft;this.moor();this.heard.push('dip')}
   return
  }
  const quiet=!!this.camp.line||!!this.camp.work
  h.step(w,quiet?0:this.walk.forward,quiet?0:this.walk.strafe,this.walk.run,FIXED_DT);this.heard.push(...h.heard.splice(0))
  const level=w.level(h.x,h.z);if(level>-1e8)b.level+=(level-b.level)*.1
  Object.assign(b.site,{x:h.x,z:h.z,y:b.level-BOAT.draft,yaw:h.yaw+Math.PI/2})
  const s=Math.sin(h.yaw),c=Math.cos(h.yaw),walker=this.walker!
  walker.rigid.setTranslation({x:h.x+s*BOAT.seat,y:b.level+.95,z:h.z+c*BOAT.seat},false)
  walker.seat={x:h.x+s*BOAT.seat,y:b.level+BOAT.eye+h.bob+h.pitch*BOAT.seat,z:h.z+c*BOAT.seat};walker.depth=0;walker.swim=false
  if(this.tick%12===0)this.camp.aboard={ashore:h.speed<1.2&&!!this.landing()}
 }
 /** Ground, a pier or shallows within a stride of the boat; the driest and nearest. */
 private landing(){
  const b=this.boat;if(!b)return null
  const h=b.hull,s=Math.sin(h.yaw),c=Math.cos(h.yaw);let best:{x:number,y:number,z:number}|null=null,worth=-9
  for(const [a,l] of [[-.7,1.45],[-.7,-1.45],[.5,1.5],[.5,-1.5],[-.7,2],[-.7,-2],[2.55,0],[2.3,.8],[2.3,-.8],[-2.5,0]]){
   const x=h.x+s*a+c*l,z=h.z+c*a-s*l;if(Math.max(Math.abs(x),Math.abs(z))>SIZE/2-3)continue
   const hit=this.world.castRay(new R.Ray({x,y:b.level+1.7,z},{x:0,y:-1,z:0}),3.4,true,R.QueryFilterFlags.EXCLUDE_SENSORS|R.QueryFilterFlags.EXCLUDE_DYNAMIC,undefined,this.walker?.collider)
   const y=Math.max(height(x,z),hit?b.level+1.7-hit.timeOfImpact:-1e9),dry=y-b.level
   if(dry< -.95||dry>1.1)continue
   const score=Math.min(.3,dry)-Math.hypot(a+.7,l)*.12;if(score<=worth)continue
   if(!this.standsAt({x,y,z}))continue
   worth=score;best={x,y,z}
  }
  return best
 }
 private standsAt(p:{x:number,y:number,z:number}){
  return !this.world.intersectionWithShape({x:p.x,y:p.y+.97,z:p.z},{x:0,y:0,z:0,w:1},new R.Capsule(.55,.3),undefined,undefined,this.walker?.collider)
 }
 private ashore(){
  const to=this.landing();if(!to||!this.walker)return 'Kıyıya ya da iskeleye yanaş'
  this.walker.seat=undefined;this.walker.rigid.setTranslation({x:to.x,y:to.y+.87,z:to.z},false);this.walker.vx=this.walker.vz=this.walker.vy=0
  this.moor();this.heard.push('board');return ''
 }
 /** The boat is let lie where it is, a thing of the valley again. */
 private moor(){
  const b=this.boat;if(!b)return
  this.boat=null;this.camp.aboard=null;this.camp.things.out=null;this.camp.things.put(b.site,true)
 }
 /** Where the mission goes on, and sounds the screen asks for. */
 guide:{x:number,y:number,z:number}|null=null
 heard:string[]=[]
 constructor(){
  const w=this.world
  w.timestep=FIXED_DT
  if(valley)this.soil=new SoilMesh(w,this.terrain.verts,this.drive.ruts)
  else w.createCollider(R.ColliderDesc.trimesh(this.terrain.verts,this.terrain.idx).setFriction(.9))
  if(valley){
   const C=Game.COLLIDER_CELL
   for(const b of this.terrain.blocks){
    const k=this.cellKey(Math.floor(b.x/C),Math.floor(b.z/C))
    let list=this.blockGrid.get(k)
    if(!list){list=[];this.blockGrid.set(k,list)}
    list.push(b)
   }
  }else{
   for(const b of this.terrain.blocks){
    const collider=w.createCollider(R.ColliderDesc.cuboid(b.w/2,b.h/2,b.d/2).setTranslation(b.x,b.y,b.z))
    if(b.x===laneX(12)&&b.kind==="fixture")this.wall=collider
   }
  }
  for(let i=0;i<8;i++){
   const z=valley?-65+Math.floor(i/4)*1.3:-22+i*2.1,x=valley?12+i%4*1.4:roadX(z)+5.7
   const b=w.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(x,height(x,z)+.7,z))
   w.createCollider(R.ColliderDesc.cuboid(...crate.half).setMass(crate.mass).setFriction(.75),b)
   this.crates.push(b)
   this.registry.add({id:'crate-'+i,kind:'crate',handle:b.handle})
  }
  const b=this.chassis=w.createRigidBody(R.RigidBodyDesc.dynamic().setLinearDamping(car.linear).setAngularDamping(car.angular).setCcdEnabled(true))
  const shell=[
   R.ColliderDesc.cuboid(...car.half).setMass(valley?0:car.mass-250),
   R.ColliderDesc.cuboid(.83,.45,1).setTranslation(0,.77,-.45).setMass(valley?0:200),
   ...[-1.91,1.91].map(z=>R.ColliderDesc.cuboid(.91,.14,.11).setTranslation(0,0,z).setMass(valley?0:25))]
  shell[0].setFriction(.5)
  // On the ground the body slides on its own friction, whatever the ground's is (see `skin`).
  if(valley)for(const c of shell)c.setFriction(.5).setFrictionCombineRule(R.CoefficientCombineRule.Min).setRestitutionCombineRule(R.CoefficientCombineRule.Max)
  this.shell=shell.map(c=>w.createCollider(c,b))
  if(valley)b.setAdditionalMassProperties(sprung.kg,{x:0,y:sprung.y,z:sprung.z},{x:sprung.pitch,y:sprung.yaw,z:sprung.roll},identity,true)
  b.recomputeMassPropertiesFromColliders()
  this.registry.add({id:'trail-01',kind:'vehicle',handle:b.handle})
  const v=this.vehicle=w.createVehicleController(b)
  v.indexUpAxis=1
  v.setIndexForwardAxis=2
  car.axles.forEach(([x,y,z],i)=>{
   v.addWheel({x,y,z},{x:0,y:-1,z:0},{x:-1,y:0,z:0},car.rest,car.radius)
   v.setWheelSuspensionStiffness(i,car.stiffness)
   v.setWheelSuspensionCompression(i,car.compression)
   v.setWheelSuspensionRelaxation(i,car.relaxation)
   v.setWheelMaxSuspensionTravel(i,car.travel)
   v.setWheelMaxSuspensionForce(i,car.limit)
  })
  if(valley)this.drive.axles=[new LiveAxle(w,b,false),new LiveAxle(w,b,true)]
  this.camp=new CampSystem(w,this.terrain.blocks,this.terrain.services,this.terrain.sites,(out,into)=>this.solids(out,into))
  this.freight=new Freight(this.terrain.yards,this.terrain.depots,config.seed)
  this.land=new LandSystem(w,this.terrain.blocks,this.freight)
  this.camp.land=this.land
  const kit=this.camp.gear=this.drive.kit;this.camp.fuel=this.fuel;this.fuel.pumps=this.camp.pumps;this.fuel.messages=this.drive.kit.messages
  this.camp.layBoards=(wheel,side)=>{const p=b.translation(),q=b.rotation();kit.lay(p.x,p.z,Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x)),wheel,side)}
  this.camp.sail=site=>this.sail(site)
  this.camp.about=()=>{
   const p=b.translation(),q=b.rotation(),h=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x)),c=Math.cos(h),s=Math.sin(h),out=[-.9,0,.9].flatMap(u=>[-2.2,-1.5,-.75,0,.75,1.5,2.2].map(v=>({x:p.x+u*c+v*s,z:p.z-u*s+v*c})))
   if(this.walker)out.push(this.walker.rigid.translation());return out
  }
  this.camp.change=wheel=>{const q=b.rotation(),v=b.linvel();return kit.spare.press(wheel,1-2*(q.x*q.x+q.z*q.z),Math.hypot(v.x,v.z))}
  const freight=this.freight
  this.camp.wallet=this.fuel.wallet={get:()=>freight.money,spend:n=>{if(freight.money<n)return false;freight.money-=n;return true}}
  const story=this.story
  this.camp.tell=(what,n)=>story.tell(what,n);story.pay=n=>{freight.money+=n}
  story.fact=what=>{
   const own=this.land.plots.filter(p=>p.state.owned),far=Math.max(0,...own.map(p=>Math.min(1,p.state.wood/CABIN.wood)*50+Math.min(1,p.state.metal/CABIN.metal)*50)),psi=kit.cold.reduce((a,b)=>a+b,0)/4
   switch(what){
    case 'money':return freight.money
    case 'plot':return own.length
    case 'stock':return own.some(p=>p.state.stage>0)?100:far
    case 'built':return own.some(p=>p.state.stage>=FINISHED)?1:0
    case 'level':return story.level
    case 'soft':return psi<18?1:0
    case 'hard':return psi>25?1:0
   }
   return this.camp.campFact(what)
  }
  this.reset()
 }
 /** What happened with the truck since the last tick, for the story. */
 private watch(){
  const s=this.seen,f=this.freight,on=this.ignition.phase==='RUNNING',job=f.active?.id??'',l=this.fuel.nozzle?.litres??0,t=this.story
  if(on&&!s.running&&!this.walker&&this.tick>30)t.tell('start')
  if(job&&job!==s.job)t.tell('accept')
  if(f.cargo&&!s.cargo)t.tell('load')
  if(f.deliveries>s.trips&&s.job)t.tell('deliver')
  if(l>s.litres)t.tell('fuel',l-s.litres)
  s.running=on;s.job=job;s.cargo=!!f.cargo;s.trips=f.deliveries;s.litres=l
  if(this.tick%15)return
  const p=this.chassis.translation(),c=campgrounds[1]
  if(valley&&t.step?.step.on==='summit'&&Math.hypot(p.x-c[1],p.z-c[2])<32)t.tell('summit')
  t.look()
 }
 // Keep the roof-rack collider in step with the freight load: logs on the rack raise the
 // centre of mass and add weight, so a loaded truck rolls more and climbs slower.
 syncCargo(){
  const wood=this.camp?.roofWood??0
  if(wood!==this.strapped){
   if(this.bundle){this.world.removeCollider(this.bundle,true);this.bundle=undefined}
   this.strapped=wood
   if(wood)this.bundle=this.world.createCollider(R.ColliderDesc.cuboid(.5,.1,.2).setTranslation(0,1.42,.3).setMass(wood*ROOF.kg).setSensor(true),this.chassis)
   this.chassis.recomputeMassPropertiesFromColliders();this.chassis.wakeUp()
  }
  const logs=this.freight?.cargo?.logs??0
  const have=this.cargo?Math.round(this.cargo.mass()/FREIGHT.logMass):0
  if(logs===have)return
  if(this.cargo){this.world.removeCollider(this.cargo,true);this.cargo=undefined}
  if(logs)this.cargo=this.world.createCollider(
   R.ColliderDesc.cuboid(.6,.12+logs*.05,1.25).setTranslation(0,1.5+logs*.05,-.45).setMass(logs*FREIGHT.logMass).setSensor(true),this.chassis)
  this.chassis.recomputeMassPropertiesFromColliders()
  this.chassis.wakeUp()
 }
 setLoad(loaded:boolean){
  if(loaded&&!this.roof)this.roof=this.world.createCollider(
   R.ColliderDesc.cuboid(.68,.22,.76).setTranslation(0,1.44,-.45).setMass(car.roof),this.chassis)
  if(!loaded&&this.roof){this.world.removeCollider(this.roof,true);this.roof=undefined}
  this.chassis.recomputeMassPropertiesFromColliders()
  this.chassis.wakeUp()
 }
 select(lane:number){
  if(!Number.isInteger(lane)||lane< -1||lane>=lanes.length)throw Error('Invalid lane')
  this.lane=lane
  this.camp.reset()
  this.land.reset()
  this.story.reset()
  this.time.reset()
  this.thermal.reset()
  this.freight.abandon()
  this.reset()
 }
 telemetry(){
  const b=this.chassis,d=this.drive
  return {tick:this.tick,suspensionMode:this.drive.suspensionMode,resets:this.resets,dynamics:dynamics(b,d),lane:this.lane,range:d.range,gear:d.gear,ratio:d.ratio,rpm:d.rpm,
   throttle:d.throttle,brake:d.brake,handbrake:d.handbrake,signedSpeed:d.speed,position:b.translation(),...angles(b),
   mass:b.mass()+this.drive.axles.reduce((n,a)=>n+a.body.mass(),0),com:b.localCom(),terrainScenario:d.scenario,wheels:d.wheels,day:this.time.day,time:this.time.format(),
   warmth:Math.round(this.thermal.warmth),ambientC:this.thermal.ambientC}
 }
 reset(request?:R.Vector){
  const b=this.chassis
  this.freight?.spill('Araç kurtarıldı · tomruklar geride kaldı, iş başarısız')
  this.syncCargo()
  if(this.lane===13){
   const box=this.crates[7]
   box.setTranslation({x:laneX(13),y:.6,z:-116},true)
   box.setLinvel(zero,true);box.setAngvel(zero,true);box.setRotation(identity,true)
  }
  const course=this.lane<0?[]:[-128,-134,-140].map(z=>({x:laneX(this.lane),y:this.lane===14?7.35:1.35,z}))
  const candidates=[request,...course,...[...(valley?[-93]:[]),-65,-72,-79,-86,-93,-100,-107,-114,-121,-128].map(z=>{
   const x=roadX(z)
   return {x,y:height(x,z)+1.35,z}
  })]
  const p=candidates.find(p=>p&&this.room(p))
  if(!p)throw Error('Güvenli başlangıç alanı bulunamadı')
  // Place a fresh truck just above the highest tyre footprint, not half
  // a metre in the air. Preserve explicitly requested recovery positions.
  const spawn=valley&&p!==request?{...p,y:Math.max(...car.axles.map(([x,y,z])=>
   height(p.x+x,p.z+z)-y+car.rest+car.radius+.035))}:p
  b.setTranslation(spawn,true)
  b.setRotation(identity,true)
  b.setLinvel(zero,true)
  b.setAngvel(zero,true)
  b.resetForces(true)
  this.syncColliders(p.x,p.z)
  for(const a of this.drive.axles)a.reset(b)
  this.drive.reset();this.winch.release();this.impact.reset();this.afloat.flood=0;this.speed0=zero
  this.camp.trunkOpen=false;this.camp.trunkTarget=0
  this.resets++
  this.board()
 }
 private room(p:R.Vector){
  return !invalid(p)&&Math.max(Math.abs(p.x),Math.abs(p.z))<SIZE/2-3&&
   Math.abs(p.y-height(p.x,p.z)-(this.lane===14&&p.x===laneX(14)?7.35:1.35))<.1&&
   !this.terrain.blocks.some(o=>o.y+o.h/2>p.y-1.3&&Math.abs(o.x-p.x)<o.w/2+1.2&&Math.abs(o.z-p.z)<o.d/2+2.2)&&
   !this.crates.some(c=>{const a=c.translation();return Math.abs(a.x-p.x)<2.2&&Math.abs(a.z-p.z)<3.2&&Math.abs(a.y-p.y)<2.3})
 }
 /** Seconds the truck has lain on its side or roof without getting anywhere. */
 fallen=0
 /** Puts the truck back on its wheels where it lies, or at the nearest free spot; the way it was headed is kept. */
 rescue(){
  const b=this.chassis,o=b.translation(),q=b.rotation(),yaw=Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y))
  if(valley&&this.lane<0&&!invalid(o))for(const r of [0,2,4,7,11,16])for(let i=0;i<(r?10:1);i++){
   const x=o.x+Math.sin(i*.628)*r,z=o.z+Math.cos(i*.628)*r,p={x,y:height(x,z)+1.35,z}
   if(!this.room(p))continue
   this.reset(p)
   const c=Math.cos(yaw),s=Math.sin(yaw)
   b.setTranslation({x,y:Math.max(...car.axles.map(([ax,y,az])=>height(x+ax*c+az*s,z-ax*s+az*c)-y+car.rest+car.radius+.035)),z},true)
   this.turn(yaw)
   return
  }
  this.reset()
 }
 turn(yaw:number){
  this.chassis.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true)
  for(const axle of this.drive.axles)axle.reset(this.chassis)
 }
 // The start of a new game: the truck parked at the camp and, unless `seated`, the player on foot by the fire.
 goHome(seated=false){
  const t=HOME.truck
  this.reset({x:t.x,y:height(t.x,t.z)+1.35,z:t.z});this.turn(t.yaw)
  const feet={x:HOME.x,y:height(HOME.x,HOME.z),z:HOME.z}
  if(seated||!Walker.clear(this.world,feet))return
  this.walker=new Walker(this.world,feet)
  this.walk={forward:0,strafe:0,run:false,jump:false,yaw:HOME.yaw}
 }
 // Exit next to the driver's door if there is room, otherwise try the other sides.
 leave(){
  const b=this.chassis,v=b.linvel()
  if(this.walker||Math.hypot(v.x,v.y,v.z)>Game.seat.exitSpeed)return false
  const p=b.translation(),q=b.rotation()
  const yaw=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x))
  const c=Math.cos(yaw),s=Math.sin(yaw)
  for(const [x,z] of Game.seat.door){
   const wx=p.x+x*c+z*s,wz=p.z-x*s+z*c
   const feet={x:wx,y:Math.max(height(wx,wz),p.y-.6),z:wz}
   if(Math.max(Math.abs(wx),Math.abs(wz))>SIZE/2-2||!Walker.clear(this.world,feet))continue
   this.walker=new Walker(this.world,feet)
   this.walk={forward:0,strafe:0,run:false,jump:false,yaw}
   return true
  }
  return false
 }
 /** Sits the player on a bench, a chair or a log. */
 sit(s:Site){
  if(this.walker)this.walker.seat=this.camp.sit(s,this.walker.feet())
 }
 board(){
  if(!this.walker)return false
  this.moor()
  if(this.camp.hand)this.camp.putDown(this.walker.feet(),this.walk.yaw)
  this.camp.stand();this.camp.work=null;this.camp.stow()
  this.walker.dispose();this.walker=undefined;this.drive.kit.spare.job=null
  return true
 }
 near(){
  if(!this.walker)return false
  const a=this.walker.feet(),b=this.chassis.translation()
  return Math.hypot(a.x-b.x,a.z-b.z)<Game.seat.reach&&Math.abs(a.y-b.y)<2.5
 }
 step(raw:Partial<InputFrame>){
  const input=sanitize(raw,this.tick++)
  const b=this.chassis,v=this.vehicle
  const focusPos=this.walker?this.walker.feet():b.translation()
  this.syncColliders(focusPos.x,focusPos.z)
  this.time.step(FIXED_DT)
  if(this.skies&&this.tick%6===0){
   const dry=!this.sky.rain;this.sky=weatherAt(this.time.day,this.time.minutes);this.drive.scenario=groundOf(this.sky)
   if(dry&&this.sky.rain)this.camp.messages.push('Yağmur başladı · yerler kayganlaşır')
  }
  this.camp.rain=this.sky.rain;this.camp.clock=(this.time.day-1)*1440+this.time.minutes
  // Standing still by a burning fire rests the body (sitting by the camp).
  this.camp.needs.resting=!!this.walker&&(!!this.walker.seat||this.walker.speed<.2&&this.thermal.fireBonus>.3)
  this.camp.needs.step(this.time,!!this.walker&&!!this.walk?.run,this.walker?0:.15)
  this.camp.walking=!!this.walker
  this.camp.step(FIXED_DT)
  this.land.step(FIXED_DT)
  if(this.seatPending){
   this.seatPending=false
   if(this.walker){if(this.near()){if(this.drive.kit.spare.lift)this.camp.messages.push('Araç krikoda · önce tekerleği bitir');else this.board()}}
   else this.leave()
  }
  if(this.walker){input.throttle=input.steer=0;input.brake=1}
  if(input.actions&Action.reset||invalid(b.translation())){this.drive.kit.rescue();this.fuel.rescue();this.rescue()}
  if(valley){
   const p=b.translation(),q=b.rotation(),yaw=Math.atan2(2*(q.w*q.y+q.x*q.z),1-2*(q.y*q.y+q.x*q.x)),v=b.linvel(),s=Math.sin(yaw),c=Math.cos(yaw)
   this.fuel.step(FIXED_DT,this.walker?this.walker.feet():null,{x:p.x+FILLER[0]*c+FILLER[2]*s,z:p.z-FILLER[0]*s+FILLER[2]*c},Math.hypot(v.x,v.z))
   if(this.camp.hand?.id==='nozzle'&&!this.fuel.nozzle)this.camp.hand=null
   // Nothing in the tank: the engine dies, and the starter turns it for nothing.
   if(!this.fuel.tank){if(this.ignition.phase==='RUNNING')this.ignition.change('OFF');this.dry=this.ignition.failNext=true}
   else if(this.dry)this.dry=this.ignition.failNext=false
  }
  const cold=this.ignition.phase,running=this.ignition.step(FIXED_DT)
  // The radio comes on with the engine: a word about the sky, not more than every three hours.
  if(valley&&running&&cold==='CATCHING'){const t=this.time.day*1440+this.time.minutes;if(Math.abs(t-this.radio)>=RADIO.rest){this.radio=t;this.heard.push('radio');this.camp.messages.push('Radyo: '+forecast(this.time.day,this.time.minutes))}}
  if(!running)input.throttle=0
  else if(valley){this.fuel.burn(FIXED_DT,this.drive.train.engineNm*this.drive.train.omegaE/1000);input.throttle*=this.fuel.gulp(this.tick*FIXED_DT)}
  const misfires=this.drive.train.misfires
  this.drive.update(b,v,input,this.world,running,this.winch.attached)
  if(!this.drive.kit.spare.hold(b,FIXED_DT))this.camp.messages.push('Araç krikodan kaydı · yeniden başla')
  // A misfire jolts the engine on its mounts: a small roll kick about the truck's long axis.
  if(this.drive.train.misfires!==misfires){
   const q=b.rotation(),x=2*(q.x*q.z+q.w*q.y),y=2*(q.y*q.z-q.w*q.x),z=1-2*(q.x*q.x+q.y*q.y)
   b.applyTorqueImpulse({x:x*28,y:y*28,z:z*28},true)
  }
  // A stalled engine dies; the driver restarts it with the ignition.
  if(this.drive.train.stalled&&this.ignition.phase==='RUNNING'){this.drive.train.stalled=false;this.drive.train.shift(0);this.ignition.change('OFF')}
  if(!running)this.drive.rpm=this.drive.train.rpm
  if(this.walker){
   // Work with the axe is put away by walking off, once the keys have been let go of.
   const axe=this.camp.work,going=Math.hypot(this.walk.forward,this.walk.strafe)>.35
   if(axe){if(!going)axe.still=true;else if(axe.still&&!axe.stroke)this.camp.work=null}
   const rod=this.camp.line
   if(rod){
    if(!going)rod.still=true;else if(rod.still&&rod.phase!=='fight'&&rod.phase!=='fly')this.camp.stow()
    const f=this.walker.feet();rod.aim(f.x,f.z,this.walk.yaw)
   }
   const h=this.camp.hand,load=h&&KINDS[h.id]==='stone'?Math.min(.72,.15+stoneKg(h)/900):0
   // The saw is short: its owner steps up to the wood.
   let near:{yaw:number,forward:number}|null=null
   if(axe instanceof Saw){const f=this.walker.feet(),c=cutAt(axe.site,f),x=c.x-f.x,z=c.z-f.z,over=Math.hypot(x,z)-SAW.reach[axe.job==='nail'?'split':axe.job];if(over>.12)near={yaw:Math.atan2(x,z),forward:Math.min(.8,.25+over)}}
   this.walker.step(near?{...this.walk,...near,strafe:0,jump:false,run:false}:this.camp.work||this.camp.line||this.boat?.aboard?{...this.walk,forward:0,strafe:0,jump:false}:load?{...this.walk,run:false,jump:false}:this.walk,FIXED_DT,load)
   if(this.boat)this.stepBoat()
   if(!this.walker.seat)this.camp.stand()
   const f=this.walker.feet();this.camp.follow(f.x,f.z)
   // The hand: an arm's length ahead and below the eye.
   const e=this.walker.eye(),y=this.walk.yaw;this.camp.holding=!!this.walk.hold
   const roof=this.camp.shelter
   if(!roof.done||!roof.at||Math.hypot(f.x-roof.at.x,f.z-roof.at.z)<45)this.camp.stepShelter(FIXED_DT,{x:e.x+Math.sin(y)*.55,y:e.y-.38+Math.max(-.5,Math.min(.45,this.walk.pitch??0))*.5,z:e.z+Math.cos(y)*.55},windAt(f.x,f.z,this.tick*FIXED_DT))
   if(!Number.isFinite(f.x+f.y+f.z)||Math.max(Math.abs(f.x),Math.abs(f.z))>SIZE/2||f.y< -18)this.board()
  }
  else{const s=this.camp.shelter,p=b.translation();if(s.at&&s.out&&Math.hypot(p.x-s.at.x,p.z-s.at.z)<45)this.camp.stepShelter(FIXED_DT,null,windAt(p.x,p.z,this.tick*FIXED_DT))}
  const actorPos=this.walker?this.walker.feet():b.translation()
  {
   const v=b.linvel(),p=b.translation();this.threats.length=0
   this.threats.push({x:p.x,z:p.z,vx:v.x,vz:v.z,truck:true})
   if(this.walker){const s=this.walker.speed;this.threats.push({x:actorPos.x,z:actorPos.z,vx:s,vz:0,truck:false})}
   this.herds.step(FIXED_DT,actorPos,this.threats)
  }
  this.thermal.step(FIXED_DT,actorPos,!this.walker,running,this.camp.fires,this.time.state(),this.camp.roofed(actorPos.x,actorPos.z)?0:this.sky.rain)
  this.winch.step(b,this.walker?0:this.winchWind,running,FIXED_DT)
  if(this.camp.trunkOpen){
   const lv=b.linvel()
   if(Math.hypot(lv.x,lv.z)>3.5){this.camp.trunkOpen=false;this.camp.trunkTarget=0}
  }
  // Update before broad-phase so the next wheel query sees the same ground as bodies.
  this.soil?.approach(focusPos.x,focusPos.z,b.translation(),this.crates)
  if(this.soil&&this.tick%6===0)this.soil.sync(focusPos.x,focusPos.z,b.translation())
  if(this.afloat.step(b,FIXED_DT,running)){this.ignition.change('OFF');this.camp.messages.push('Motor su aldı · araç sudan çıkınca yeniden çalıştır')}
  const m=b.mass(),v0=b.linvel(),F=b.userForce()
  this.world.step()
  if(valley){
   if(this.tick%6===0)this.skin()
   const v=b.linvel(),q=b.rotation(),rot=new Quaternion(q.x,q.y,q.z,q.w),on=this.drive.wheels.find(w=>w.contact&&w.terrain)?.terrain
   this.impact.step(FIXED_DT,{v,turn:b.angvel(),kg:m+unsprungKg,down:this.drive.wheels.map(w=>w.contact),
    known:{x:v0.x-this.speed0.x+F.x/m*FIXED_DT,y:v0.y-this.speed0.y+(F.y/m-9.81)*FIXED_DT,z:v0.z-this.speed0.z+F.z/m*FIXED_DT},
    left:new Vector3(1,0,0).applyQuaternion(rot),up:new Vector3(0,1,0).applyQuaternion(rot),fwd:new Vector3(0,0,1).applyQuaternion(rot),
    ground:on?.normal??null,kind:on?this.ground(b.translation().x,b.translation().z):'grass'})
   this.speed0=v
  }
  b.resetForces(false)
  b.resetTorques(false)
  if(invalid(b.translation()))this.reset()
  {const q=b.rotation(),v=b.linvel();this.fallen=1-2*(q.x*q.x+q.z*q.z)<.45&&Math.hypot(v.x,v.y,v.z)<1.5?this.fallen+FIXED_DT:0}
  {const p=b.translation(),lv=b.linvel(),q=b.rotation()
   this.freight.step(FIXED_DT,{x:p.x,y:p.y,z:p.z,vx:lv.x,vy:lv.y,vz:lv.z,up:1-2*(q.x*q.x+q.z*q.z),onFoot:!!this.walker})
   this.syncCargo()}
  this.watch()
  this.crates.forEach((body,i)=>{
   if(!invalid(body.translation()))return
   const z=valley?-65+Math.floor(i/4)*1.3:-22+i*2.1,x=valley?12+i%4*1.4:roadX(z)+5.7
   body.setTranslation({x,y:height(x,z)+2,z},true)
   body.setLinvel(zero,true);body.setAngvel(zero,true)
  })
 }
 contacts(){if(this.drive.axles.length||this.drive.tireModel==='experimental-tire'&&this.drive.suspensionMode!=='controller')return this.drive.wheels.map(w=>w.contact)
  return car.axles.map((_,i)=>this.vehicle.wheelIsInContact(i))}
 snapshot():Snapshot{
  return {tick:this.tick,seed:config.seed,version:config.version,bodies:[...this.registry.entries.values()].map(({id,handle})=>{
   const b=this.world.getRigidBody(handle),p=b.translation(),q=b.rotation(),v=b.linvel()
   return {id,position:[p.x,p.y,p.z],rotation:[q.x,q.y,q.z,q.w],velocity:[v.x,v.y,v.z]}
  })}
 }
 dispose(){this.world.free()}
}
