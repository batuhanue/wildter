import * as T from 'three'
import type {CampSystem,Campfire,Tent} from '../simulation/camp.ts'

// Pure graybox placeholder visuals for on-foot trunk cargo (matchbox + stored wood & metal),
// collectible wood & metal parts, campfires (unlit + lit with flickering graybox flames & smoke), and tents.

export function createCampView(scene:T.Scene,car:T.Group,camp:CampSystem){
 const disposables:Array<{dispose():void}>=[]
 const track=<X extends {dispose():void}>(x:X)=>{disposables.push(x);return x}
 const mat=(color:number,extra:T.MeshStandardMaterialParameters={})=>
  track(new T.MeshStandardMaterial({color,flatShading:true,roughness:.85,...extra}))
 const boxGeo=(w:number,h:number,d:number)=>track(new T.BoxGeometry(w,h,d))

 // Shared wood & metal materials so trunk cargo matches world pickups
 const woodMatA=mat(0x8c623c),woodMatB=mat(0x6f4c2d),woodBark=mat(0xa47b51)
 const woodLogGeo=boxGeo(.14,.13,.62),woodTopGeo=boxGeo(.13,.12,.56)
 const metalPlateMat=mat(0x6c7780,{metalness:.5,roughness:.45})
 const metalBarMat=mat(0xa3b0b8,{metalness:.62,roughness:.35})
 const metalJointMat=mat(0xc78f42,{metalness:.35,roughness:.5})
 const plateGeo=boxGeo(.46,.05,.32),barGeo=boxGeo(.07,.07,.64),jointGeo=boxGeo(.13,.11,.13)

 // --- 1) Trunk cargo crate + Matchbox + Stored Wood & Metal Stacks inside rear cargo bay ---
 const cargoGroup=new T.Group()
 cargoGroup.position.set(-.08,.12,-1.55)
 const tray=new T.Mesh(boxGeo(.96,.24,.56),mat(0x4a5250))
 tray.position.set(0,.12,0);tray.castShadow=true;tray.receiveShadow=true
 cargoGroup.add(tray)

 const matchbox=new T.Group()
 matchbox.position.set(-.04,.29,-.1)
 matchbox.rotation.y=.22
 const mbSleeve=new T.Mesh(boxGeo(.24,.08,.16),mat(0xd8ad6b))
 const mbStriker=new T.Mesh(boxGeo(.245,.045,.164),mat(0x5c3224))
 const mbDrawer=new T.Mesh(boxGeo(.22,.068,.18),mat(0xe6dcc8))
 mbDrawer.position.z=-.03
 const mbHead=new T.Mesh(boxGeo(.16,.025,.05),mat(0xd64531,{emissive:0x330a05}))
 mbHead.position.set(0,.042,-.085)
 for(const m of [mbSleeve,mbStriker,mbDrawer,mbHead]){m.castShadow=true;matchbox.add(m)}
 cargoGroup.add(matchbox)

 // Visual wood logs stacked on left side of trunk tray (up to 6 visible logs)
 const trunkWoodGeo=boxGeo(.1,.09,.44)
 const trunkWoodMeshes:T.Mesh[]=[]
 for(let i=0;i<6;i++){
  const col=i%3,row=Math.floor(i/3)
  const log=new T.Mesh(trunkWoodGeo,i%2?woodMatA:woodMatB)
  log.position.set(-.34+col*.11,.29+row*.09,.04)
  log.rotation.y=(i%2?.05:-.04)
  log.castShadow=true;log.receiveShadow=true
  log.visible=false
  cargoGroup.add(log)
  trunkWoodMeshes.push(log)
 }

 // Visual metal bars stacked on right side of trunk tray (up to 6 visible bars)
 const trunkMetalGeo=boxGeo(.07,.06,.44)
 const trunkMetalMeshes:T.Mesh[]=[]
 for(let i=0;i<6;i++){
  const col=i%3,row=Math.floor(i/3)
  const bar=new T.Mesh(trunkMetalGeo,i%2?metalBarMat:metalPlateMat)
  bar.position.set(.18+col*.09,.28+row*.07,.04)
  bar.rotation.y=(i%2?-.06:.05)
  bar.castShadow=true;bar.receiveShadow=true
  bar.visible=false
  cargoGroup.add(bar)
  trunkMetalMeshes.push(bar)
 }

 car.add(cargoGroup)

 // Graybox fallback tailgate pivot (only shown when offroad.glb skin is not active)
 const grayTailPivot=new T.Group()
 grayTailPivot.position.set(.82,.45,-1.84)
 const grayTailDoor=new T.Mesh(boxGeo(1.62,.78,.09),mat(0x687e88))
 grayTailDoor.position.set(-.81,0,0);grayTailDoor.castShadow=true
 grayTailPivot.add(grayTailDoor)
 car.add(grayTailPivot)

 // --- 2) Collectible Wood (Odun) & Metal Parts (Metal Parça) Graybox Clusters ---
 const pickupGroup=new T.Group()
 pickupGroup.name='camp-pickups'
 scene.add(pickupGroup)

 const pickupNodes=new Map<string,T.Group>()
 for(const item of camp.pickups){
  const g=new T.Group()
  g.position.set(item.x,item.y,item.z)
  g.rotation.y=item.yaw
  if(item.kind==='wood'){
   const l1=new T.Mesh(woodLogGeo,woodMatA);l1.position.set(-.09,.065,0);l1.rotation.y=.08
   const l2=new T.Mesh(woodLogGeo,woodMatB);l2.position.set(.09,.065,.02);l2.rotation.y=-.1
   const l3=new T.Mesh(woodTopGeo,woodBark);l3.position.set(0,.175,-.01);l3.rotation.y=.32
   for(const m of [l1,l2,l3]){m.castShadow=true;m.receiveShadow=true;g.add(m)}
  }else{
   const base=new T.Mesh(plateGeo,metalPlateMat);base.position.set(0,.025,0)
   const b1=new T.Mesh(barGeo,metalBarMat);b1.position.set(-.08,.085,.02);b1.rotation.y=.18
   const b2=new T.Mesh(barGeo,metalBarMat);b2.position.set(.09,.12,-.02);b2.rotation.set(.12,-.28,.15)
   const jt=new T.Mesh(jointGeo,metalJointMat);jt.position.set(.02,.13,.04)
   for(const m of [base,b1,b2,jt]){m.castShadow=true;m.receiveShadow=true;g.add(m)}
  }
  pickupGroup.add(g)
  pickupNodes.set(item.id,g)
 }

 // --- 3) Placed Campfires (Graybox stone ring + stacked logs + animated graybox fire & smoke) ---
 const stoneGeo=boxGeo(.2,.16,.18),stoneMat=mat(0x7c8082)
 const fireLogGeo=boxGeo(.11,.11,.54)
 const flameOuterGeo=boxGeo(.34,.46,.34),flameMidGeo=boxGeo(.23,.58,.23),flameCoreGeo=boxGeo(.13,.42,.13)
 const flameOuterMat=mat(0xff5e14,{emissive:0xe04808,emissiveIntensity:1.3,roughness:.5})
 const flameMidMat=mat(0xffa424,{emissive:0xf08c10,emissiveIntensity:1.5,roughness:.4})
 const flameCoreMat=mat(0xffe570,{emissive:0xffd24a,emissiveIntensity:1.7,roughness:.3})
 const smokeGeo=boxGeo(.18,.18,.18),smokeMat=mat(0x9ca4a6,{transparent:true,opacity:.48})

 type FireNode={
  root:T.Group
  flames:T.Group
  outer:T.Mesh
  mid:T.Mesh
  core:T.Mesh
  smokes:T.Mesh[]
  light:T.PointLight
 }
 const fireNodes=new Map<string,FireNode>()

 function buildFireNode(fire:Campfire):FireNode{
  const root=new T.Group()
  root.position.set(fire.x,fire.y,fire.z)
  root.rotation.y=fire.yaw
  for(let i=0;i<8;i++){
   const a=i/8*Math.PI*2,s=new T.Mesh(stoneGeo,stoneMat)
   s.position.set(Math.cos(a)*.46,.07,Math.sin(a)*.46)
   s.rotation.y=-a+.2
   s.castShadow=true;s.receiveShadow=true;root.add(s)
  }
  for(let i=0;i<4;i++){
   const a=i/4*Math.PI+.3,l=new T.Mesh(fireLogGeo,i%2?woodMatA:woodMatB)
   l.position.set(Math.cos(a)*.06,.16+i*.02,Math.sin(a)*.06)
   l.rotation.set(.48,a,.15)
   l.castShadow=true;l.receiveShadow=true;root.add(l)
  }
  const flames=new T.Group()
  const outer=new T.Mesh(flameOuterGeo,flameOuterMat);outer.position.y=.32
  const mid=new T.Mesh(flameMidGeo,flameMidMat);mid.position.y=.4;mid.rotation.y=.78
  const core=new T.Mesh(flameCoreGeo,flameCoreMat);core.position.y=.34;core.rotation.y=.4
  flames.add(outer,mid,core)
  const smokes:T.Mesh[]=[]
  for(let i=0;i<3;i++){
   const sm=new T.Mesh(smokeGeo,smokeMat)
   flames.add(sm);smokes.push(sm)
  }
  const light=new T.PointLight(0xff8c34,0,20,1.5)
  light.position.set(0,.78,0)
  flames.add(light)
  flames.visible=false
  root.add(flames)
  scene.add(root)
  return {root,flames,outer,mid,core,smokes,light}
 }

 // --- 4) Placed Camping Tents (Graybox A-frame ridge tent with metal poles) ---
 const tentFloorGeo=boxGeo(2.16,.08,2.64),tentFloorMat=mat(0x46504b)
 const tentSlopeGeo=boxGeo(1.36,.07,2.56),tentCanvasMat=mat(0xb8ab8e),tentTrimMat=mat(0x7c8b74)
 const tentBackGeo=boxGeo(1.92,1.18,.08),tentDoorGeo=boxGeo(.74,.96,.09),tentDarkMat=mat(0x232a28)
 const ridgePoleGeo=boxGeo(.06,.06,2.76),cornerPoleGeo=boxGeo(.055,1.52,.055)
 const tentNodes=new Map<string,T.Group>()

 function buildTentNode(tent:Tent){
  const root=new T.Group()
  root.position.set(tent.x,tent.y,tent.z)
  root.rotation.y=tent.yaw
  const floor=new T.Mesh(tentFloorGeo,tentFloorMat);floor.position.y=.04
  // Two sloped A-frame roof slabs meeting at y = 1.46
  const leftSlope=new T.Mesh(tentSlopeGeo,tentCanvasMat)
  leftSlope.position.set(-.52,.8,0);leftSlope.rotation.z=.84
  const rightSlope=new T.Mesh(tentSlopeGeo,tentCanvasMat)
  rightSlope.position.set(.52,.8,0);rightSlope.rotation.z=-.84
  // Lower side walls
  const leftSkirt=new T.Mesh(boxGeo(.1,.34,2.54),tentTrimMat);leftSkirt.position.set(-.98,.19,0)
  const rightSkirt=new T.Mesh(boxGeo(.1,.34,2.54),tentTrimMat);rightSkirt.position.set(.98,.19,0)
  // Rear closed wall & front recessed graybox doorway (+Z faces player)
  const back=new T.Mesh(tentBackGeo,tentTrimMat);back.position.set(0,.62,-1.22);back.scale.set(.95,1,1)
  const frontLeft=new T.Mesh(boxGeo(.58,1.02,.08),tentTrimMat);frontLeft.position.set(-.62,.54,1.22)
  const frontRight=new T.Mesh(boxGeo(.58,1.02,.08),tentTrimMat);frontRight.position.set(.62,.54,1.22)
  const doorway=new T.Mesh(tentDoorGeo,tentDarkMat);doorway.position.set(0,.52,1.19)
  // Metal ridge pole & upright poles (matching collected metal parts)
  const ridge=new T.Mesh(ridgePoleGeo,metalBarMat);ridge.position.set(0,1.46,0)
  const frontPole=new T.Mesh(cornerPoleGeo,metalBarMat);frontPole.position.set(0,.76,1.33)
  const rearPole=new T.Mesh(cornerPoleGeo,metalBarMat);rearPole.position.set(0,.76,-1.33)
  for(const m of [floor,leftSlope,rightSlope,leftSkirt,rightSkirt,back,frontLeft,frontRight,doorway,ridge,frontPole,rearPole]){
   m.castShadow=true;m.receiveShadow=true;root.add(m)
  }
  scene.add(root)
  return root
 }

 let trunkAngle=0

 return {
  update(cam:T.Camera,dt:number,timeSec:number,hasSkin:boolean,night=0){
   // Smoothly ease tailgate hinge toward open (1.34 rad ~ 77 deg) or closed (0)
   const goal=camp.trunkTarget*1.34
   trunkAngle+=(goal-trunkAngle)*(1-Math.exp(-dt*9))
   if(Math.abs(goal-trunkAngle)<.002)trunkAngle=goal

   const showCargo=trunkAngle>.03||!hasSkin
   cargoGroup.visible=showCargo
   matchbox.visible=camp.matchesInTrunk&&showCargo
   const trunkWood=camp.trunk.count('wood')
   const trunkMetal=camp.trunk.count('metal')
   for(let i=0;i<trunkWoodMeshes.length;i++)trunkWoodMeshes[i].visible=showCargo&&i<trunkWood
   for(let i=0;i<trunkMetalMeshes.length;i++)trunkMetalMeshes[i].visible=showCargo&&i<trunkMetal
   grayTailPivot.visible=!hasSkin
   grayTailPivot.rotation.y=-trunkAngle

   // Cull distant pickups > 140 m and hide collected ones
   const cx=cam.position.x,cz=cam.position.z
   for(const item of camp.pickups){
    const node=pickupNodes.get(item.id)
    if(!node)continue
    if(item.collected){node.visible=false;continue}
    const d2=(item.x-cx)**2+(item.z-cz)**2
    node.visible=d2<140*140
   }

   // Sync campfires (handle newly placed or reset fires; boost warm light at night)
   for(const [id,node] of fireNodes){
    if(!camp.fires.some(f=>f.id===id)){node.root.removeFromParent();fireNodes.delete(id)}
   }
   const nightBoost=1+night*1.25
   for(const fire of camp.fires){
    let node=fireNodes.get(fire.id)
    if(!node){node=buildFireNode(fire);fireNodes.set(fire.id,node)}
    node.flames.visible=fire.lit
    if(fire.lit){
     const burn=Math.max(.22,Math.min(1.15,fire.fuel/180))
     const pulse=Math.sin(timeSec*9.5+fire.x)+.5*Math.sin(timeSec*17.3)
     node.outer.scale.set((1+pulse*.08)*burn,(1+pulse*.14)*burn,(1-pulse*.06)*burn)
     node.mid.scale.set((1-pulse*.07)*burn,(1.05+pulse*.18)*burn,(1+pulse*.07)*burn)
     node.core.scale.setScalar((1+pulse*.1)*burn)
     node.light.intensity=(5.4+pulse*1.1)*nightBoost*(.45+.55*burn)
     node.light.distance=(14+night*10)*(.6+.4*burn)
     node.smokes.forEach((sm,i)=>{
      const phase=(timeSec*.55+i/3)%1
      sm.position.set(Math.sin(timeSec*1.6+i*2)*.14*phase,.72+phase*1.45,Math.cos(timeSec*1.3+i*2)*.14*phase)
      const s=(.55+phase*.95)*Math.min(1,burn+.2)
      sm.scale.setScalar(s)
     })
    }else node.light.intensity=0
   }

   // Sync tents (automatically removes packed tents)
   for(const [id,node] of tentNodes){
    if(!camp.tents.some(t=>t.id===id)){node.removeFromParent();tentNodes.delete(id)}
   }
   for(const tent of camp.tents){
    if(!tentNodes.has(tent.id))tentNodes.set(tent.id,buildTentNode(tent))
   }

   return trunkAngle
  },
  dispose(){
   cargoGroup.removeFromParent()
   grayTailPivot.removeFromParent()
   pickupGroup.removeFromParent()
   for(const n of fireNodes.values())n.root.removeFromParent()
   for(const n of tentNodes.values())n.removeFromParent()
   fireNodes.clear();tentNodes.clear();pickupNodes.clear()
   for(const d of disposables)d.dispose()
  }
 }
}
