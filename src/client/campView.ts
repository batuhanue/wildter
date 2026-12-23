import {valley} from '../valley.ts'
import * as T from 'three'
import {WATER,type CampSystem,type Campfire,type Tent} from '../simulation/camp.ts'
import * as kit from './kit.ts'
import {bare} from './craft.ts'
import {brushwood,pipeLying,pot} from './storyModels.ts'

// Camp visuals: trunk cargo (wooden tray, matchbox, stored firewood & metal stock), collectible
// firewood bundles and scrap metal, campfires (stone ring, log teepee, shader flames, smoke) and
// ridge tents. Models come from kit.ts.

export function createCampView(scene:T.Scene,car:T.Group,camp:CampSystem,campsite=true,spare?:T.PointLight){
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
 const painted=track(new T.MeshLambertMaterial({vertexColors:true})),model=(g:T.BufferGeometry[])=>{const m=new T.Mesh(track(bare(g)),painted);m.castShadow=m.receiveShadow=true;return m}
 const woodModel=kit.woodBundle(),metalModel=model(pipeLying()),brushModel=model(brushwood()),potModel=model(pot())
 track(woodModel.geometry)

 // Wooden pallet: three deck boards on three runners, leaning slightly.
 const palletModel=new T.Group()
 {const pm=mat(0xb08a5a),pd=mat(0x8a6a44)
  for(let i=0;i<5;i++){const b=new T.Mesh(boxGeo(1.1,.03,.16),pm);b.position.set(0,.13,-.48+i*.24);b.castShadow=b.receiveShadow=true;palletModel.add(b)}
  for(let i=0;i<3;i++){const r=new T.Mesh(boxGeo(.1,.1,1.12),pd);r.position.set(-.48+i*.48,.06,0);r.castShadow=true;palletModel.add(r)}}

 // Survival: fruit on fruit trees. The valley's taps and shops are its own models; the lab, which
 // loads none, gets a plain basin and counter.
 const survival=new T.Group();survival.name='camp-survival';scene.add(survival)
 const stone=mat(0x9a958a),stoneDark=mat(0x77736a),waterMat=mat(0x4f86b0,{roughness:.15,metalness:.1})
 for(const f of valley?[]:camp.fountains){
  const g=new T.Group();g.position.set(f.x,f.y,f.z)
  const basin=new T.Mesh(track(new T.CylinderGeometry(.9,1,.55,12)),stone);basin.position.y=.27
  const water=new T.Mesh(track(new T.CylinderGeometry(.78,.78,.04,12)),waterMat);water.position.y=.5
  const pillar=new T.Mesh(boxGeo(.36,1.4,.36),stoneDark);pillar.position.set(0,.7,-.75)
  const spout=new T.Mesh(boxGeo(.08,.08,.32),mat(0x8a7a50,{metalness:.6}));spout.position.set(0,1.15,-.5)
  for(const m of [basin,pillar,spout]){m.castShadow=m.receiveShadow=true}
  g.add(basin,water,pillar,spout);survival.add(g)
 }
 const fruitGeo=track(new T.SphereGeometry(.09,6,5)),fruitMat=mat(0xc8322a,{roughness:.5})
 const fruitNodes=new Map<string,T.Object3D>()
 for(const t of camp.fruitTrees){
  const g=new T.Group();g.position.set(t.x,t.y,t.z)
  for(let i=0;i<7;i++){const a=i*2.4,r=t.r*.8+.25;const m=new T.Mesh(fruitGeo,fruitMat);m.position.set(Math.cos(a)*r,1.7+((i*37)%5)*.18,Math.sin(a)*r);g.add(m)}
  survival.add(g);fruitNodes.set(t.id,g)
 }
 const awning=mat(0x2f6b4a),plank=mat(0x8c623c)
 for(const sh of valley?[]:camp.shops){
  const g=new T.Group();g.position.set(sh.x,sh.y,sh.z)
  const counter=new T.Mesh(boxGeo(1.8,.9,.7),plank);counter.position.y=.45
  const roof=new T.Mesh(boxGeo(2.1,.08,1.1),awning);roof.position.y=2.05;roof.rotation.x=-.12
  for(const x of [-.85,.85]){const post=new T.Mesh(boxGeo(.08,2,.08),plank);post.position.set(x,1,.4);post.castShadow=true;g.add(post)}
  const rod=new T.Mesh(boxGeo(.03,1.4,.03),mat(0x3a2a1a));rod.position.set(-.5,1.25,-.1);rod.rotation.z=.3
  const axeHead=new T.Mesh(boxGeo(.22,.14,.04),mat(0x9aa3a8,{metalness:.6}));axeHead.position.set(.5,1.05,0)
  for(const m of [counter,roof]){m.castShadow=m.receiveShadow=true}
  g.add(counter,roof,rod,axeHead);survival.add(g)
 }

 const pickupNodes=new Map<string,T.Object3D>()
 let known=camp.pickups.length
 const place=(item:CampSystem['pickups'][number])=>{
  if(pickupNodes.has(item.id))return
  const g=(item.kind==='wood'?woodModel:item.kind==='brush'?brushModel:item.kind==='pallet'?palletModel:metalModel).clone()
  g.position.set(item.x,item.y,item.z)
  g.rotation.y=item.yaw
  pickupGroup.add(g)
  pickupNodes.set(item.id,g)
 }
 camp.pickups.forEach(place)

 // --- 3) Campfires: stone ring + log teepee, shader flames, smoke puffs, embers ---
 type FireNode={
  root:T.Group
  flames:T.Group
  fire:ReturnType<typeof kit.flames>
  embers:T.Mesh
  smokes:T.Sprite[]
  pot?:T.Object3D
  steam?:T.Sprite
 }
 const fireNodes=new Map<string,FireNode>()
 const ring=kit.fireRing()
 track(ring.geometry)
 // One light for whatever burns nearest: the lantern in the hand, a lit fire or a lantern on the
 // ground. It is one of the street's two, so no fire ever adds a light or compiles a shader.
 const glow=spare??new T.PointLight(0xffa04c,0,20,1.5);if(!spare)scene.add(glow)
 const lampMat=track(new T.MeshBasicMaterial({color:0xffc36a,transparent:true,opacity:.95}))
 const flames=new T.InstancedMesh(track(new T.CylinderGeometry(.034,.045,.12,7)),lampMat,24);flames.count=0;flames.frustumCulled=false;scene.add(flames)
 const flameAt=new T.Matrix4(),lampAt=new T.Vector3()

 function buildFireNode(fire:Campfire):FireNode{
  const root=new T.Group()
  root.position.set(fire.x,fire.y,fire.z)
  root.rotation.y=fire.yaw
  if(!fire.fixed||!campsite)root.add(ring.clone())
  const flames=new T.Group()
  const f=kit.flames()
  const glow=kit.embers()
  flames.add(f.mesh,glow)
  const smokes:T.Sprite[]=[]
  for(let i=0;i<5;i++){const sm=kit.smokePuff();flames.add(sm);smokes.push(sm)}
  flames.visible=false
  root.add(flames)
  scene.add(root)
  return {root,flames,fire:f,embers:glow,smokes}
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

 // Interaction marker: a small ring with a dot that floats over whatever [E] would act on.
 // Drawn on top of the scene and sized by distance so it reads the same near and far.
 const markerCanvas=document.createElement('canvas');markerCanvas.width=markerCanvas.height=128
 {const c=markerCanvas.getContext('2d')!
  c.shadowColor='#000a';c.shadowBlur=10
  c.strokeStyle='#f4f1e6';c.lineWidth=7;c.beginPath();c.arc(64,64,38,0,Math.PI*2);c.stroke()
  c.fillStyle='#f4f1e6';c.beginPath();c.arc(64,64,13,0,Math.PI*2);c.fill()}
 const markerTex=new T.CanvasTexture(markerCanvas);markerTex.colorSpace=T.SRGBColorSpace
 const marker=new T.Sprite(new T.SpriteMaterial({map:markerTex,depthTest:false,depthWrite:false,transparent:true,toneMapped:false}))
 marker.renderOrder=999;marker.visible=false;scene.add(marker)
 let markerFade=0
 // Flashlight: a narrow warm spot from just below the eye, aimed where the player looks.
 const torch=new T.SpotLight(0xfff0d6,0,34,.42,.55,1.3)
 // Always in the scene (intensity 0 when off): toggling a light's visibility recompiles every shader.
 scene.add(torch,torch.target)
 const torchDir=new T.Vector3()

 return {
  update(cam:T.Camera,dt:number,timeSec:number,hasSkin:boolean,night=0,lamp:T.Vector3|null=null){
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

   const lit=camp.torchOn&&camp.walking
   torch.intensity=0
   if(lit){
    cam.getWorldDirection(torchDir)
    torch.position.copy(cam.position).addScaledVector(torchDir,.25).y-=.18
    torch.target.position.copy(cam.position).addScaledVector(torchDir,12)
    // A weak battery dims and flickers.
    const weak=camp.torchCharge<15?(Math.random()<.06?.25:.65):1
    torch.intensity=(night>.3?38:14)*weak
   }
   const fp=camp.focusPoint
   markerFade=Math.max(0,Math.min(1,markerFade+(fp?dt*6:-dt*8)))
   marker.visible=markerFade>.01
   if(fp){
    marker.position.set(fp.x,fp.y+.42+Math.sin(timeSec*3.2)*.05,fp.z)
   }
   if(marker.visible){
    const d=cam.position.distanceTo(marker.position)
    const pulse=1+.08*Math.sin(timeSec*5)
    marker.scale.setScalar(Math.max(.16,d*.045)*pulse*(.6+.4*markerFade))
    ;(marker.material as T.SpriteMaterial).opacity=markerFade*.95
   }

   // Cull distant pickups > 140 m and hide collected ones
   const cx=cam.position.x,cz=cam.position.z
   if(camp.pickups.length!==known){known=camp.pickups.length;for(const [id,n] of pickupNodes)if(!camp.pickups.some(p=>p.id===id)){n.removeFromParent();pickupNodes.delete(id)};camp.pickups.forEach(place)}
   for(const item of camp.pickups){
    const node=pickupNodes.get(item.id)
    if(!node)continue
    if(item.collected){node.visible=false;continue}
    const d2=(item.x-cx)**2+(item.z-cz)**2
    node.visible=d2<140*140
   }

   for(const t of camp.fruitTrees){
    const node=fruitNodes.get(t.id)
    if(node)node.visible=camp.clock>=t.readyAt&&(t.x-cx)**2+(t.z-cz)**2<120*120
   }

   // Sync campfires (handle newly placed or reset fires; boost warm light at night)
   for(const [id,node] of fireNodes){
    if(!camp.fires.some(f=>f.id===id)){node.root.removeFromParent();fireNodes.delete(id)}
   }
   const nightBoost=1+night*1.25
   if(lamp)lamp=lampAt.copy(lamp)
   let nearest=1e9
   for(const fire of camp.fires){
    let node=fireNodes.get(fire.id)
    // The valley's own hearths are drawn by the scenery; only their fire is added here.
    if(!node&&fire.fixed&&!fire.lit&&fire.pot===undefined&&campsite)continue
    if(!node){node=buildFireNode(fire);fireNodes.set(fire.id,node)}
    node.flames.visible=fire.lit
    if(fire.pot!==undefined&&!node.pot){
     // On two stones of the ring, beside the flames.
     node.pot=potModel.clone();node.pot.position.set(.36,.3,.34);node.steam=kit.smokePuff();node.root.add(node.pot,node.steam)
    }
    if(node.pot){
     node.pot.visible=fire.pot!==undefined
     const hot=Math.max(0,((fire.pot??0)/WATER.boil-.45)/.55),w=(timeSec*.55)%1,st=node.steam!
     st.visible=node.pot.visible&&hot>0
     if(st.visible){st.position.set(.36+Math.sin(timeSec*1.7)*.05*w,.52+w*.75,.34);st.scale.setScalar(.12+w*.5);(st.material as T.SpriteMaterial).opacity=.5*hot*(1-w)*Math.min(1,w*5)}
     if(hot>=1&&fire.lit)node.pot.rotation.z=Math.sin(timeSec*31)*.008
    }
    if(fire.lit){
     const burn=Math.max(.22,Math.min(1.15,fire.fuel/180))
     const pulse=Math.sin(timeSec*9.5+fire.x)+.5*Math.sin(timeSec*17.3)
     node.fire.uniforms.uTime.value=timeSec+fire.x
     node.fire.uniforms.uBurn.value=Math.min(1,burn)
     node.fire.mesh.scale.set(.8+.2*burn,.65+.4*burn,.8+.2*burn)
     const d=(fire.x-cx)**2+(fire.z-cz)**2
     if(d<nearest&&d<4900&&!(lamp&&d>36)){nearest=d;glow.color.setHex(0xff8c34);glow.position.set(fire.x,fire.y+.78,fire.z);glow.intensity=(5.4+pulse*1.1)*nightBoost*(.45+.55*burn);glow.distance=(14+night*10)*(.6+.4*burn)}
     node.smokes.forEach((sm,i)=>{
      const phase=(timeSec*.32+i/node.smokes.length)%1
      sm.position.set(Math.sin(timeSec*.9+i*2)*.25*phase,.9+phase*2.6,Math.cos(timeSec*.7+i*2)*.25*phase)
      sm.scale.setScalar((.35+phase*1.4)*Math.min(1,burn+.25))
      ;(sm.material as T.SpriteMaterial).opacity=.55*(1-phase)*Math.min(1,phase*4)
     })
    }
   }
   // Lanterns: the one carried, then the lit ones standing about.
   let n=0
   const flicker=1+.05*Math.sin(timeSec*11)+.03*Math.sin(timeSec*23.7)
   if(lamp){
    flames.setMatrixAt(n++,flameAt.makeTranslation(lamp.x,lamp.y-.03,lamp.z))
    if(nearest>36){nearest=0;glow.color.setHex(0xffb768);glow.position.copy(lamp);glow.intensity=(1.6+night*5.4)*flicker;glow.distance=19}
   }
   for(const s of camp.things.near(cx,cz,46)){
    const post=s.id==='lantern_post'
    if(!post&&s.id!=='oil_lantern'||!(s as {lit?:boolean}).lit||n>=24)continue
    // On its post the lantern hangs from the arm.
    const x=s.x+(post?Math.cos(s.yaw)*s.w*.4:0),z=s.z-(post?Math.sin(s.yaw)*s.w*.4:0),up=post?.795:.47
    flames.setMatrixAt(n++,flameAt.makeTranslation(x,s.y+s.h*up,z))
    const d=(x-cx)**2+(z-cz)**2
    if(d<nearest){nearest=d;glow.color.setHex(0xffb768);glow.position.set(x,s.y+s.h*(up+(post?-.02:.13)),z);glow.intensity=(1.6+night*5.4)*flicker;glow.distance=19}
   }
   glow.userData.busy=nearest<1e9;if(nearest===1e9&&!spare)glow.intensity=0;if(nearest<1e9)glow.decay=1.5
   flames.count=n;if(n)flames.instanceMatrix.needsUpdate=true

   // Sync tents (automatically removes packed tents)
   for(const [id,node] of tentNodes){
    if(!camp.tents.some(t=>t.id===id)){node.removeFromParent();tentNodes.delete(id)}
   }
   for(const tent of camp.tents){
    if(tent.id!=='shelter'&&!(tent.fixed&&campsite)&&!tentNodes.has(tent.id))tentNodes.set(tent.id,buildTentNode(tent))
   }

   return trunkAngle
  },
  dispose(){
   cargoGroup.removeFromParent()
   grayTailPivot.removeFromParent()
   pickupGroup.removeFromParent();survival.removeFromParent()
   for(const n of fireNodes.values())n.root.removeFromParent()
   for(const n of tentNodes.values())n.removeFromParent()
   fireNodes.clear();tentNodes.clear();pickupNodes.clear()
   for(const d of disposables)d.dispose()
  }
 }
}
