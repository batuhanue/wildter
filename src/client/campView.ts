import * as T from 'three'
import type {CampSystem,Campfire,Tent} from '../simulation/camp.ts'
import * as kit from './kit.ts'

// Camp visuals: trunk cargo (wooden tray, matchbox, stored firewood & metal stock), collectible
// firewood bundles and scrap metal, campfires (stone ring, log teepee, shader flames, smoke) and
// ridge tents. Models come from kit.ts.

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

 // --- 1) Trunk cargo: open wooden tray, matchbox, stored firewood and metal stock ---
 const cargoGroup=new T.Group()
 cargoGroup.position.set(-.08,.12,-1.55)
 cargoGroup.add(kit.cargoTray())

 const matchbox=kit.matchbox()
 matchbox.position.set(-.04,.25,-.1)
 matchbox.rotation.y=.22
 cargoGroup.add(matchbox)

 // Firewood logs stacked on the left of the tray (up to 6 visible)
 const trunkWoodMeshes:T.Mesh[]=[]
 for(let i=0;i<6;i++){
  const col=i%3,row=Math.floor(i/3)
  const log=kit.trunkLog()
  log.position.set(-.34+col*.105,.08+row*.09,.04)
  log.rotation.y=(i%2?.05:-.04)
  log.visible=false
  cargoGroup.add(log)
  trunkWoodMeshes.push(log)
 }
 // Metal stock (pipes) stacked on the right (up to 6 visible)
 const trunkMetalMeshes:T.Mesh[]=[]
 for(let i=0;i<6;i++){
  const col=i%3,row=Math.floor(i/3)
  const bar=kit.trunkBar()
  bar.position.set(.18+col*.07,.06+row*.06,.04)
  bar.rotation.y=(i%2?-.06:.05)
  bar.visible=false
  cargoGroup.add(bar)
  trunkMetalMeshes.push(bar)
 }

 car.add(cargoGroup)

 // Fallback tailgate pivot (only shown when offroad.glb skin is not active)
 const grayTailPivot=new T.Group()
 grayTailPivot.position.set(.82,.45,-1.84)
 const grayTailDoor=new T.Mesh(boxGeo(1.62,.78,.09),mat(0x687e88))
 grayTailDoor.position.set(-.81,0,0);grayTailDoor.castShadow=true
 grayTailPivot.add(grayTailDoor)
 car.add(grayTailPivot)

 // --- 2) Collectible firewood bundles and scrap metal ---
 const pickupGroup=new T.Group()
 pickupGroup.name='camp-pickups'
 scene.add(pickupGroup)
 const woodModel=kit.woodBundle(),metalModel=kit.scrapMetal()
 track(woodModel.geometry);track(metalModel.geometry)

 const pickupNodes=new Map<string,T.Object3D>()
 for(const item of camp.pickups){
  const g=(item.kind==='wood'?woodModel:metalModel).clone()
  g.position.set(item.x,item.y,item.z)
  g.rotation.y=item.yaw
  pickupGroup.add(g)
  pickupNodes.set(item.id,g)
 }

 // --- 3) Campfires: stone ring + log teepee, shader flames, smoke puffs, embers ---
 type FireNode={
  root:T.Group
  flames:T.Group
  fire:ReturnType<typeof kit.flames>
  embers:T.Mesh
  smokes:T.Sprite[]
  light:T.PointLight
 }
 const fireNodes=new Map<string,FireNode>()
 const ring=kit.fireRing()
 track(ring.geometry)

 function buildFireNode(fire:Campfire):FireNode{
  const root=new T.Group()
  root.position.set(fire.x,fire.y,fire.z)
  root.rotation.y=fire.yaw
  root.add(ring.clone())
  const flames=new T.Group()
  const f=kit.flames()
  const glow=kit.embers()
  flames.add(f.mesh,glow)
  const smokes:T.Sprite[]=[]
  for(let i=0;i<5;i++){const sm=kit.smokePuff();flames.add(sm);smokes.push(sm)}
  const light=new T.PointLight(0xff8c34,0,20,1.5)
  light.position.set(0,.78,0)
  flames.add(light)
  flames.visible=false
  root.add(flames)
  scene.add(root)
  return {root,flames,fire:f,embers:glow,smokes,light}
 }

 // --- 4) Camping tents: canvas ridge tent with poles, pegs and guy lines ---
 const tentNodes=new Map<string,T.Group>()
 function buildTentNode(tent:Tent){
  const root=kit.tent()
  root.position.set(tent.x,tent.y,tent.z)
  root.rotation.y=tent.yaw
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
     node.fire.uniforms.uTime.value=timeSec+fire.x
     node.fire.uniforms.uBurn.value=Math.min(1,burn)
     node.fire.mesh.scale.set(.8+.2*burn,.65+.4*burn,.8+.2*burn)
     node.light.intensity=(5.4+pulse*1.1)*nightBoost*(.45+.55*burn)
     node.light.distance=(14+night*10)*(.6+.4*burn)
     node.smokes.forEach((sm,i)=>{
      const phase=(timeSec*.32+i/node.smokes.length)%1
      sm.position.set(Math.sin(timeSec*.9+i*2)*.25*phase,.9+phase*2.6,Math.cos(timeSec*.7+i*2)*.25*phase)
      sm.scale.setScalar((.35+phase*1.4)*Math.min(1,burn+.25))
      ;(sm.material as T.SpriteMaterial).opacity=.55*(1-phase)*Math.min(1,phase*4)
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
