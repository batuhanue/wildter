import {axleHardware} from './axleHardware.ts'
import {valley,valleyHeight,waterDist,waterLevel} from '../valley.ts'
import {scenery,TREE} from './landscape.ts'
import {farForest} from './impostors.ts'
import {Profiler} from './profiler.ts'
import {infrastructure} from './infrastructure.ts'
import {createTerrainMaterial} from './terrainMaterial.ts'
import {createSky} from './sky.ts'
import {rainfall} from './rainView.ts'
import {createHandView} from './handView.ts'
import {createStoryView} from './storyView.ts'
import {createCampsiteView} from './campsiteView.ts'
import {createChopView} from './chopView.ts'
import {createSawView} from './sawView.ts'
import {createRings} from './waterRings.ts'
import {createFishView} from './fishView.ts'
import {createGearView} from './gearView.ts'
import {createBoatView} from './boatView.ts'
import {createBarnView} from './barnView.ts'
import {createVents} from './ventView.ts'
import {createFuelView} from './fuelView.ts'
import {Gait} from '../simulation/gait.ts'
import {roofLoad} from './roofLoad.ts'
import {vista} from './vista.ts'
import {createCampView} from './campView.ts'
import {createLandView} from './landView.ts'
import {createFreightView} from './freightView.ts'
import * as kit from './kit.ts'
import {createGroundContact} from './groundContact.ts'
import {vehicleLook} from './vehicleLook.ts'
import {wheelSpray} from './wheelSpray.ts'
import {createExhaust} from './exhaust.ts'
import {lensSplat} from './lensSplat.ts'
import {motes} from './motes.ts'
import {beamPower,beams as sunbeams} from './beams.ts'
import {Kick} from '../simulation/kick.ts'
import {Chase} from '../simulation/chase.ts'
import {createNightStalker} from './nightStalker.ts'
import {grass,meadow as meadowRule} from './grass.ts'
import {streamTerrain} from './stream.ts'
import {terrainChunks,roadRibbons,groundPatch} from './bigTerrain.ts'
import {water} from './water.ts'
import {foliage,type Profile} from './visibility.ts'
import * as THREE from 'three'
import {current,quality,gpu,frameCap} from './quality.ts'
import {reach,reachBase} from './landscape.ts'
import R from '@dimforge/rapier3d-compat'
import {height,surfaceAt,surfaces,seedRandom} from '../world.ts'
import {config} from '../simulation/core.ts'
import type {Game} from '../simulation/game.ts'
import {SoftwareRenderer} from '../software.ts'
import {installGrade} from './grade.ts'
import {WIND_TURN,airTick,clearAir,installAir,mistAt} from './air.ts'
import {townGround} from './townGround.ts'
import {herdView,crows,parties,type Party} from './herdView.ts'
import {streetLights} from './streetLights.ts'
import {chimneySmoke} from './chimneySmoke.ts'
import {coverage,truck,homeLight,gust} from './fade.ts'
import {createOverview} from './overview.ts'
import type {DayState} from '../simulation/time.ts'
import {towns} from '../townPlans.ts'
import {brush} from './brush.ts'
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z)
const material=(color:number)=>new THREE.MeshStandardMaterial({color,flatShading:true})
export function createView(game:Game,host:HTMLElement,profile:Profile='spatial',streaming=true){
 const rng=seedRandom(config.seed)
 // Always the screen's own resolution (see quality.ts). Ultra supersamples on standard displays:
 // foliage and fences stop shimmering.
 const pixelRatio=()=>Math.max(devicePixelRatio,quality.name==='ultra'?1.5:1)
 if(valley){const q=current();for(const k of ['building','tall','medium','small'] as const)reach[k]=Math.round(reachBase[k]*q.reach)}
  let renderer:THREE.WebGLRenderer|SoftwareRenderer;try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.shadowMap.enabled=true;renderer.shadowMap.type=valley&&current().softShadows?THREE.PCFSoftShadowMap:THREE.PCFShadowMap;renderer.toneMapping=valley?installGrade():THREE.ACESFilmicToneMapping;if(quality.name==='low')coverage.enabled=false;renderer.toneMappingExposure=valley?1.08:1.22;}catch{renderer=new SoftwareRenderer()}renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(pixelRatio());host.appendChild(renderer.domElement);
 const scene=new THREE.Scene();
 const cable=new THREE.Line(new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(new Float32Array(17*3),3)),new THREE.LineBasicMaterial({color:0x1c1c1c}));cable.frustumCulled=false;cable.visible=false;scene.add(cable);scene.background=new THREE.Color(0xb4cfd3);scene.fog=new THREE.FogExp2(0xb9cfd1,.0045);
 // GTA San Andreas-style atmospheric distance fog: keeps dense nearby scenery crisp while veiling distant horizon.
 if(valley)installAir()
 let density=valley?current().fog:profile.startsWith('fog-') ? .025 : .0045
 scene.fog.color.setHex(valley?0xa3b8ce:0xb9cfd1)
 scene.fog.density=density
 // Match the horizon to the fog colour so distant dissolved scenery blends seamlessly.
 if(valley||profile.startsWith('fog-'))scene.background.copy(scene.fog.color)
 const cam=new THREE.PerspectiveCamera(63,innerWidth/innerHeight,.15,valley?current().far:850);
 const detailed=valley&&renderer instanceof THREE.WebGLRenderer
 const sunOffset=valley?V(42,34,88):V(-45,70,-30)
 const sky=detailed?createSky(scene,sunOffset,scene.fog.color,420):null
 const far=detailed&&valley?vista(scene):null
 const skyLight=new THREE.HemisphereLight(valley?0xc6d2e2:0xf4f5df,valley?0x9f9c68:0x7c8467,valley?2.3:2.1);scene.add(skyLight);
 const sun=new THREE.DirectionalLight(valley?0xffe6c2:0xffe4b5,valley?3.65:3.0);sun.position.copy(sunOffset);sun.castShadow=true;
 const shadowMap=detailed?current().shadowMap:1024,shadowSpan=detailed?26:36;
 sun.shadow.mapSize.set(shadowMap,shadowMap);sun.shadow.camera.left=-shadowSpan;sun.shadow.camera.right=shadowSpan;sun.shadow.camera.top=shadowSpan;sun.shadow.camera.bottom=-shadowSpan;sun.shadow.camera.near=1;sun.shadow.camera.far=detailed?150:155;sun.shadow.camera.updateProjectionMatrix();sun.shadow.camera.layers.enable(1);sun.shadow.bias=-.0002;sun.shadow.normalBias=.018;scene.add(sun,sun.target);
 const shadowRight=new THREE.Vector3(),shadowUp=new THREE.Vector3(),shadowFocus=new THREE.Vector3(1e6,0,0),shadowStep=new THREE.Vector3(),worldUp=new THREE.Vector3(0,1,0)

 // Day-night colour palettes (smoothly interpolated from game.time.state())
 const dayFog=new THREE.Color(valley?0xa3b8ce:0xb9cfd1)
 const duskFog=new THREE.Color(0xc98b66)
 const nightFog=new THREE.Color(valley?0x16233c:0x0b1322)
 const daySky=new THREE.Color(valley?0xcad2dc:0xf4f5df)
 const duskSky=new THREE.Color(0xdc9a76)
 const nightSky=new THREE.Color(valley?0x5b7196:0x283a5e)
 const dayGround=new THREE.Color(valley?0x9f9c68:0x7c8467)
 const nightGround=new THREE.Color(valley?0x3a4148:0x101621)
 const daySunCol=new THREE.Color(valley?0xffe2b8:0xffe4b5)
 const duskSunCol=new THREE.Color(0xff924c)
 const moonCol=new THREE.Color(0x88a8dc)
 const lightDir=new THREE.Vector3()
 const fogCol=new THREE.Color(),shine=new THREE.Color()

 const {verts,idx,blocks}=game.terrain
 const colors:number[]=[]
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(new THREE.BufferAttribute(idx,1));
 const maxAniso=renderer instanceof THREE.WebGLRenderer?renderer.capabilities.getMaxAnisotropy():4
 gpu.anisotropy=Math.min({low:2,medium:4,high:6,ultra:16}[quality.name],maxAniso)
 const terrainSurface=detailed?createTerrainMaterial(game.terrain.sites,verts,gpu.anisotropy,quality.name==='ultra'):null
 // The 2 km valley draws LOD chunks; the small map keeps its flat-shaded mesh and tile stream.
 const chunks=terrainSurface?terrainChunks(scene,verts,terrainSurface.material):null
 const yards=terrainSurface?townGround(scene,terrainSurface.areaMaterial):null
 const roadNet=terrainSurface?roadRibbons(scene,terrainSurface.roadMaterial,renderer.domElement):null
 const patch=terrainSurface?groundPatch(scene,verts,terrainSurface.patchMaterial,terrainSurface.uniforms,game.drive.ruts):null
 let terrain:THREE.Mesh
 if(chunks)terrain=new THREE.Mesh()
 else{
  const groundGeo=geo.toNonIndexed();const pos=groundGeo.getAttribute('position');for(let i=0;i<pos.count;i+=3){const x=(pos.getX(i)+pos.getX(i+1)+pos.getX(i+2))/3,z=(pos.getZ(i)+pos.getZ(i+1)+pos.getZ(i+2))/3;let c=new THREE.Color(surfaces[surfaceAt(x,z)].color);for(let q=0;q<3;q++)colors.push(c.r,c.g,c.b)}groundGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));groundGeo.computeVertexNormals();
  terrain=new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));terrain.receiveShadow=true;scene.add(terrain);
 }

 const stream=!chunks&&streaming&&renderer instanceof THREE.WebGLRenderer?streamTerrain(scene,terrain,verts):null
 geo.dispose()
  const mountainMat=material(valley?0x627265:0x919a9e);
 if(!valley)for(let i=0;i<23;i++){const a=i/23*Math.PI*2;const m=new THREE.Mesh(new THREE.ConeGeometry(32+rng()*45,50+rng()*85,5),mountainMat);m.position.set(Math.sin(a)*220,-1,Math.cos(a)*220);m.rotation.y=rng()*6;scene.add(m)}
 const lakeTime={value:0}
 const lakeMat=new THREE.MeshStandardMaterial({color:0x71aeb3,roughness:1})
 const lake=new THREE.Mesh(new THREE.CircleGeometry(34,72),lakeMat);lake.rotation.x=-Math.PI/2;lake.scale.set(1,1.22,1);lake.position.set(65,-1.8,55)
 if(valley){
  lake.scale.set(1.03,1.18,1);lake.position.set(55,-1.35,46)
  lakeMat.color.setHex(0x3a828f)
  if(detailed){
   lakeMat.transparent=true;lakeMat.roughness=.2;lakeMat.metalness=.08
   lakeMat.onBeforeCompile=shader=>{
    shader.uniforms.uLakeTime=lakeTime
    shader.vertexShader=shader.vertexShader
     .replace('#include <common>','#include <common>\nvarying vec2 vLakeLocal;\nvarying vec3 vLakeWorld;')
     .replace('#include <begin_vertex>','#include <begin_vertex>\nvLakeLocal=position.xy/34.0;\nvLakeWorld=(modelMatrix*vec4(transformed,1.0)).xyz;')
    shader.fragmentShader=shader.fragmentShader
     .replace('#include <common>','#include <common>\nuniform float uLakeTime;\nvarying vec2 vLakeLocal;\nvarying vec3 vLakeWorld;')
     .replace('#include <color_fragment>','#include <color_fragment>\nfloat lakeEdge=1.0-length(vLakeLocal);\ndiffuseColor.rgb=mix(vec3(.28,.45,.43),diffuseColor.rgb,smoothstep(.0,.22,lakeEdge));\ndiffuseColor.a*=smoothstep(.0,.13,lakeEdge);')
     .replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nfloat w1=sin(vLakeWorld.x*1.7+uLakeTime*1.4)*cos(vLakeWorld.z*1.5-uLakeTime*1.1);\nfloat w2=sin(vLakeWorld.x*3.3-uLakeTime*1.9+vLakeWorld.z*2.6);\nnormal=normalize(normal+vec3((w1+w2*.5)*.035,(w1-w2*.5)*.035,0.0));')
   }
  }
 }
 const seas=detailed?water(scene,lakeTime):null
 if(!seas)scene.add(lake)

  const box=(parent:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(c));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh}

 const model=(parent:THREE.Object3D,mesh:THREE.Mesh,x:number,y:number,z:number)=>{mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh}
 const things=game.camp.things,landscape=detailed?scenery(scene,game.terrain.sites,renderer.domElement,(id,x,z)=>things.missing(id,x,z)||id!=='pebble'&&id!=='boulder'&&game.camp.bare(x,z)):null
 const trod=()=>{const c=game.camp;return `${c.shelter.done?c.shelter.at!.x:''}|${c.campsite.at?.x??''}|${[...c.campsite.done]}`}
 let trodden=trod()
 if(landscape){things.loose=landscape.near;things.view=landscape.change;things.replant=landscape.replant}
 meadowRule.blades={low:4,medium:5,high:6,ultra:8}[quality.name]
 const meadow=detailed?grass(scene,game.terrain.sites,renderer.domElement,terrainSurface?.uniforms,(x,z)=>game.camp.bare(x,z)):null
 const forest=detailed&&valley&&renderer instanceof THREE.WebGLRenderer?farForest(scene,renderer,game.terrain.sites):null
 forest?.add()
 const infra=detailed&&valley?infrastructure(scene,game.terrain):null
 const herd=detailed&&valley?herdView(scene,game.herds,height):null
 const over=towns.map(t=>({x:t.x,y:height(t.x,t.z),z:t.z}))
 const birds=detailed&&valley?crows(scene,parties(game.terrain.lines,towns),over):null
 let flown:Party|null=null
 scene.add(cam)
 const lamps=detailed&&valley?streetLights(scene,game.terrain.sites):null
 const smoke=detailed&&valley?chimneySmoke(scene,game.terrain.sites):null
 const trees=blocks.filter(b=>!detailed&&b.kind==='tree')
 const trunk=new THREE.InstancedMesh(new THREE.BoxGeometry(),material(0x515958),trees.length)
 const crown=new THREE.InstancedMesh(new THREE.BoxGeometry(),material(0x788783),trees.length)
 const dummy=new THREE.Object3D()
 trees.forEach(({x,y,z,w,h,d},i)=>{
  dummy.position.set(x,y,z)
  dummy.scale.set(w,h,d)
  dummy.updateMatrix()
  trunk.setMatrixAt(i,dummy.matrix)
  dummy.position.y+=h*.24
  dummy.scale.set(w*5,h*.52,d*5)
  dummy.updateMatrix()
  crown.setMatrixAt(i,dummy.matrix)
 })
 for(const m of [trunk,crown]){m.castShadow=true;scene.add(m)}
 const visibility=detailed||profile.endsWith('baseline')||renderer instanceof SoftwareRenderer?null:foliage(trees,[trunk,crown])
 for(const b of blocks){
  if(detailed||b.kind==='tree')continue
  box(scene,b.x,b.y,b.z,b.w,b.h,b.d,b.kind==='rock'?0x808486:0xa7a7a3)
  if(b.kind==='sign')box(scene,b.x,b.y+.7,b.z,2.4,.55,.12,0xd1d0bc)
 }
 // Flush survey marks, ten metres apart, across the four level lanes.
 if(!valley)for(let i=0;i<4;i++)for(let j=0;j<=5;j++)for(const edge of [-1,1])
  box(scene,30+i*7.5+edge*2.9,.012,-128+j*10,.82,.018,.17,j===5?0xd2aa64:0xd8d9cb)
 const nodes=new Map<string,THREE.Object3D>()
 const car=new THREE.Group(),wheels:THREE.Group[]=[]
 scene.add(car)
 for(const e of game.registry.entries.values())
  nodes.set(e.id,e.kind==='vehicle'?car:detailed?model(scene,kit.crate(),0,0,0):box(scene,0,0,0,1.04,1,1.04,0xbb976a))
 box(car,0,0,0,1.80,.64,3.66,0x506574)
 box(car,0,.77,-.45,1.66,.9,2,0x91a3aa)
 box(car,0,.43,1.07,1.75,.2,1.45,0x687e88)
 for(const z of [-1.91,1.91])box(car,0,0,z,1.82,.28,.22,0x37454a)
 const shell=car.children.slice()
 // The geometry follows the physics, never the reverse.
 const beams=game.drive.axles.map(()=>box(car,0,0,0,1.47,.13,.13,0x353936))
 const hardware=axleHardware(car,beams)
 const shocks=game.drive.axles.flatMap(()=>[-1,1].map(()=>box(car,0,0,0,.062,1,.062,0x81795d)))
 const invCar=new THREE.Quaternion(),beamQ=new THREE.Quaternion()
 const roof=detailed?model(car,kit.roofLoad(),0,1.44,-.45):box(car,0,1.44,-.45,1.36,.44,1.52,0xc28d49)
 const radius=config.car.radius
 for(const _ of config.car.axles){
  const pivot=new THREE.Group(),rolling=new THREE.Group()
  pivot.add(rolling);car.add(pivot);wheels.push(pivot)
  const tire=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,config.car.width,16),material(0x262b30))
  tire.rotation.z=Math.PI/2;tire.castShadow=true;rolling.add(tire)
  box(rolling,0,0,0,.304,.08,.64,0x919589)
 }
 // Automatic dusk/night vehicle headlights (dual forward SpotLights attached to front bumper).
 const headlights:THREE.SpotLight[]=[]
 // One wide beam stands in for the pair: every light costs a pass over every lit pixel.
 for(const side of [0]){
  const beam=new THREE.SpotLight(0xfff1d0,0,62,.7,1,1.2)
  beam.position.set(side,.32,1.92)
  const aim=new THREE.Object3D()
  aim.position.set(side*.7,-.45,14)
  car.add(beam,aim)
  beam.target=aim
  headlights.push(beam)
 }
 const campView=createCampView(scene,car,game.camp,detailed&&valley,lamps?.spare)
 const freightView=createFreightView(scene,car,game.freight)
 const landView=createLandView(scene,game.land)
 const groundContact=createGroundContact(scene)
 // Thrown mud, dirt, grass and water; fewer bits on the low preset.
 const spray=wheelSpray(scene,{low:.4,medium:.7,high:1,ultra:1.2}[quality.name])
 const hand=createHandView(scene,car,game,(id,n)=>landscape?.single(id,n)??null,spray.leaves)
 const gear=detailed&&valley?createGearView(scene,car,game,wheels):null,diesel=detailed&&valley?createFuelView(scene,car,game):null
 const story=createStoryView(scene,game),yard=landscape?createCampsiteView(scene,game,(id,n)=>landscape.single(id,n)):null
 const chop=createChopView(scene,game,(id,n)=>landscape?.single(id,n)??null),saw=createSawView(scene,game,spray.leaves)
 const rings=createRings(scene,game),fishing=createFishView(scene,game,rings,spray.drops)
 const barns=landscape?createBarnView(game.camp.barns,landscape):null,vents=landscape?createVents(scene,game.terrain.sites):null
 const boat=createBoatView(scene,game,id=>landscape?.single(id)??null,rings,spray.drops),afloatEye=V()
 const gait=new Gait(),sitting=V();let settle=1,wasSeat=false,foot=0
 const undergrowth=landscape?brush(game,landscape.near,spray.leaves):null
 const exhaust=createExhaust(scene,car)
 // The setting is remembered; someone who asked the system for less motion starts low.
 const kick=new Kick();{const s=localStorage.getItem('wildter.shake');kick.amount=s!==null&&+s>=0&&+s<=1?+s:matchMedia('(prefers-reduced-motion: reduce)').matches?.3:1}
 const shafts=detailed&&quality.name!=='low'?sunbeams(scene,game.terrain.sites,TREE):null
 const rain=detailed?rainfall(scene,game.terrain.sites,seas?rings:null,quality.name,game.camp.barns):null,pale=new THREE.Color(),greyFog=new THREE.Color(0x96a2aa),greySky=new THREE.Color(0xc2ccd2)
 const lens3=detailed?lensSplat(scene):null,air=detailed?motes(scene,{low:120,medium:220,high:320,ultra:460}[quality.name]):null
 const nightStalker=detailed?createNightStalker(scene,game.terrain.sites):null
 let disposed=false
 let skin:Awaited<ReturnType<typeof import('./vehicleSkin.ts').loadSkin>>|undefined
 let skinReady=Promise.resolve()
 let look:ReturnType<typeof vehicleLook>|undefined
 if(renderer instanceof THREE.WebGLRenderer&&new URLSearchParams(location.search).get('vehicle')!=='graybox'){
  const webgl=renderer
  webgl.domElement.dataset.skin='loading'
  skinReady=import('./vehicleSkin.ts').then(({loadSkin})=>loadSkin(webgl)).then(model=>{
   if(disposed){model.dispose();return}
   skin=model
   car.add(model.scene)
   look=vehicleLook(webgl,model.scene)
   const cargo=new THREE.Mesh(roofLoad(),new THREE.MeshLambertMaterial({vertexColors:true}));cargo.castShadow=cargo.receiveShadow=true;model.scene.add(cargo)
   for(const part of [...shell,...wheels])part.visible=false
   webgl.domElement.dataset.skin='offroad'
  }).catch(error=>{
   webgl.domElement.dataset.skin='graybox'
   console.warn('Vehicle skin unavailable',error)
  })
 }
 const ready=Promise.all([landscape?.ready,terrainSurface?.ready,forest?.ready,skinReady]).then(()=>{})
 const resize=()=>{
  const w=Math.max(1,innerWidth),h=Math.max(1,innerHeight)
  cam.aspect=w/h
  cam.updateProjectionMatrix()
  renderer.setPixelRatio(pixelRatio())
  renderer.setSize(w,h)
 }
 let drip=0,trunkLast=0,lastReset=-1,lastMode=-1,lastWalk=false,lensFps=false,doorClock=0
 const turn=new THREE.Quaternion(),tilt=new THREE.Quaternion(),Y=V(0,1,0),X=V(1,0,0),Z=V(0,0,1)
 // Driver's eye in the truck frame: above the seat headrest (.685), below the roof (1.09), behind the wheel.
 const driverEye=V(.34,.85,.05),turn2=V()
 const focus=V()
 // First-person views sit centimetres from the dashboard, so they need a closer near plane.
 function lens(firstPerson:boolean,chase=false,wide=0){
  const fov=(firstPerson?70:chase?54:63)+wide
  if(firstPerson===lensFps&&Math.abs(cam.fov-fov)<.02)return
  lensFps=firstPerson
  cam.near=firstPerson?.04:.15
  cam.fov=fov
  cam.updateProjectionMatrix()
 }
 const profiler=new Profiler(renderer instanceof THREE.WebGLRenderer?renderer:null)
 let shot:[THREE.Vector3,THREE.Vector3]|null=null
 function setShot(eye?:number[],at?:number[]){shot=eye&&at?[new THREE.Vector3(...eye),new THREE.Vector3(...at)]:null}
 // Physics runs at a fixed 60 Hz while frames land in between. The last two physics poses are
 // kept and blended, so the truck, its wheels and its shadow glide instead of stepping.
 type Pose={p:THREE.Vector3,q:THREE.Quaternion}
 const pose=():Pose=>({p:V(),q:new THREE.Quaternion()})
 const poses=new Map([...nodes.keys()].map(id=>[id,{last:pose(),next:pose()}] as const))
 const axlePoses=game.drive.axles.map(()=>({last:pose(),next:pose()}))
 const spins=game.drive.wheels.map(()=>({angle:0,rotation:0,length:0,squash:0}))
 const eyeLast=V(),eyeNext=V()
 const chase=new Chase()
 let trail=0,rise=0,pull=0
 const FORE=V(0,0,1)
 let poseTick=-1,poseReset=-1,eyeKnown=false
 const read=(b:{translation():{x:number,y:number,z:number},rotation():{x:number,y:number,z:number,w:number}},o:Pose)=>{
  const p=b.translation(),q=b.rotation();o.p.set(p.x,p.y,p.z);o.q.set(q.x,q.y,q.z,q.w)
 }
 // Called just before each physics step.
 function capture(){
  for(const [id,o] of poses)read(game.world.getRigidBody(game.registry.entries.get(id)!.handle),o.last)
  axlePoses.forEach((o,i)=>read(game.drive.axles[i].body,o.last))
  game.drive.wheels.forEach((w,i)=>{spins[i].angle=w.angle;spins[i].rotation=w.rotation;spins[i].length=w.length;spins[i].squash=game.drive.soft.squash[i]})
  eyeKnown=!!game.walker;boat.capture()
  if(game.walker){const e=game.walker.eye();eyeLast.set(e.x,e.y,e.z);kick.reset()}
  else{if(poseReset!==game.resets)kick.reset();kick.step(1/60,game.impact)}
  poseTick=game.tick;poseReset=game.resets
 }
 function draw(dt:number,mode:number,pov={yaw:0,pitch:0},alpha=1){
  for(const [id,node] of nodes){
   const o=poses.get(id)!
   read(game.world.getRigidBody(game.registry.entries.get(id)!.handle),o.next)
   // A recovery or a respawned crate jumps; everything else is blended.
   const k=poseTick<0||poseReset!==game.resets||o.last.p.distanceToSquared(o.next.p)>4?1:alpha
   node.position.lerpVectors(o.last.p,o.next.p,k)
   node.quaternion.slerpQuaternions(o.last.q,o.next.q,k)
  }
  const blend=poseTick<0||poseReset!==game.resets?1:alpha
  roof.visible=!!game.roof
  invCar.copy(car.quaternion).invert()
  for(const [j,node] of beams.entries()){
   const o=axlePoses[j]
   read(game.drive.axles[j].body,o.next)
   const k=o.last.p.distanceToSquared(o.next.p)>4?1:blend
   node.position.lerpVectors(o.last.p,o.next.p,k).sub(car.position).applyQuaternion(invCar)
   node.quaternion.copy(invCar).multiply(beamQ.slerpQuaternions(o.last.q,o.next.q,k))
   // The pressed tyres carry the axle that much lower (softTyre.ts).
   const low=[0,1].map(q=>{const n=j*2+q,a=spins[n].squash;return wheels[n].userData.squash=a+(game.drive.soft.squash[n]-a)*blend})
   node.position.y-=(low[0]+low[1])/2;node.quaternion.premultiply(beamQ.setFromAxisAngle(FORE,(low[0]-low[1])/1.62))
  }
  config.car.axles.forEach(([x,y,z],i)=>{
   // Rapier already measures the deformed surface.
   const w=game.drive.wheels[i]
   const axle=beams[i>>1],s=spins[i]
   const steer=s.angle+(w.angle-s.angle)*blend,roll=s.rotation+(w.rotation-s.rotation)*blend
   if(axle){
    wheels[i].position.set(x,0,0).applyQuaternion(axle.quaternion).add(axle.position)
    wheels[i].rotation.set(0,steer,0)
    wheels[i].quaternion.premultiply(axle.quaternion)
    const shock=shocks[i],mount=shock.position
    mount.set(x*.69,0,0).applyQuaternion(axle.quaternion).add(axle.position)
    shock.scale.y=Math.max(.02,y-mount.y)
    mount.y+=shock.scale.y*.5
    wheels[i].children[0].rotation.x=roll
    return
   }
   const squish=w.contact?Math.min(.028,(w.load/4500)*.02):0
   wheels[i].position.set(x,y-squish-(s.length+(w.length-s.length)*blend),z)
   wheels[i].rotation.set(0,steer,w.axleRoll,'ZXY')
   wheels[i].children[0].rotation.x=roll
  })
  const f=V(0,0,1).applyQuaternion(car.quaternion)
  const target=car.position.clone(),origin=target.clone().add(V(0,.85,0))
  const walker=game.walker,cabin=!walker&&mode===1
  if(lastWalk!==!!walker&&lastReset===game.resets)doorClock=.65
  doorClock=Math.max(0,doorClock-dt)
  const doorAngle=doorClock>0?Math.sin(Math.PI*doorClock/.65)*.82:0
  if(walker){
   const at=walker.eye()
   eyeNext.set(at.x,at.y,at.z)
   const rowed=boat.carry(cam,pov,blend,afloatEye),e=rowed?afloatEye:eyeKnown&&eyeLast.distanceToSquared(eyeNext)<4?eyeLast.lerp(eyeNext,blend):eyeNext
   // Getting up and sitting down take half a second; the last eye is carried over.
   if(!!walker.seat!==wasSeat){wasSeat=!!walker.seat;settle=0;sitting.copy(cam.position)}
   settle=Math.min(1,settle+dt*2)
   const sin=Math.sin(pov.yaw),cos=Math.cos(pov.yaw)
   gait.step(dt,walker.vx*sin+walker.vz*cos,-walker.vx*cos+walker.vz*sin,walker.grounded||!!walker.seat,walker.vy);foot=foot||gait.foot
   cam.position.set(e.x-cos*gait.x,e.y+gait.y,e.z+sin*gait.x)
   if(settle<1&&sitting.distanceToSquared(cam.position)<16)cam.position.lerpVectors(sitting,cam.position,settle*settle*(3-2*settle))
   cam.quaternion.multiplyQuaternions(turn.setFromAxisAngle(Y,pov.yaw+Math.PI),tilt.setFromAxisAngle(X,pov.pitch+gait.pitch-hand.kick)).multiply(tilt.setFromAxisAngle(Z,gait.roll))
   if(rowed)boat.lean(cam)
  }else if(cabin){
   // Seated in the truck: the head rides with the body, the mouse only turns it.
   cam.position.copy(driverEye).applyQuaternion(car.quaternion).add(car.position)
   cam.quaternion.copy(car.quaternion).multiply(turn.setFromAxisAngle(Y,pov.yaw+Math.PI)).multiply(tilt.setFromAxisAngle(X,pov.pitch))
  }else{
   const offset=mode===0?V(0,2,-5.7):mode===3?V(0,2.35,-4.6):V(0,7.1,-13.5)
   const snap=lastReset!==game.resets||lastMode!==mode||lastWalk
   // It swings behind the truck and floats over the bumps, but never drops back with speed.
   if(snap){chase.reset(Math.atan2(f.x,f.z));trail=chase.course;rise=target.y;pull=0}
   const going=game.chassis.linvel();chase.head(dt,f,V(0,1,0).applyQuaternion(car.quaternion).y,going.x,going.z)
   // In flight it follows where the truck is going, not where it is turning.
   const head=chase.ahead(dt,kick.way,kick.fly),lean=kick.dive*kick.amount
   trail+=Math.atan2(Math.sin(head-trail),Math.cos(head-trail))*(1-Math.exp(-dt*5))
   rise+=(target.y-rise)*(1-Math.exp(-dt*11))
   pull+=(Math.min(.75,Math.abs(game.drive.speed)*.03)-pull)*(1-Math.exp(-dt*2))
   offset.z-=pull
   offset.applyAxisAngle(X,lean)
   const held=V(target.x,rise,target.z)
   cam.position.copy(held).add(offset.applyAxisAngle(Y,trail))
   cam.position.y=Math.max(cam.position.y,height(cam.position.x,cam.position.z)+.65)
   const dir=cam.position.clone().sub(origin),distance=dir.length()
   // The axles and tyres are bodies of their own: the ray must not stop at the truck itself.
   const hit=game.world.castRay(new R.Ray(origin,dir.normalize()),distance,true,R.QueryFilterFlags.EXCLUDE_SENSORS,undefined,undefined,undefined,c=>{const b=c.parent();return !b||b.handle!==game.chassis.handle&&!game.drive.axles.some(a=>a.body.handle===b.handle)})
   const room=chase.reach(dt,distance,hit?Math.max(.1,hit.timeOfImpact-.35):distance)
   if(room<distance-.01){cam.position.copy(origin).addScaledVector(dir,room);cam.position.y+=Chase.lift(room)}
   cam.lookAt(held.add(V(0,mode===0?.42:.85,mode===3?1.2:4).applyAxisAngle(X,lean).applyAxisAngle(Y,head)))
  }
  // The truck's knocks reach the camera; the driver's own head feels less of them.
  if(!walker){
   kick.pose(dt,game.drive.speed);const m=cabin?.4:1
   cam.quaternion.multiply(turn.setFromAxisAngle(Y,kick.yaw*m)).multiply(tilt.setFromAxisAngle(X,kick.pitch*m)).multiply(tilt.setFromAxisAngle(Z,kick.roll*m))
   cam.position.addScaledVector(turn2.set(1,0,0).applyQuaternion(cam.quaternion),kick.x*m);if(!cabin)cam.position.addScaledVector(turn2.set(0,0,-1).applyQuaternion(cam.quaternion),kick.z);cam.position.y+=kick.y*(cabin?.25:1)
  }
  // Fixed camera for screenshots and spot checks (dev console / test scripts).
  if(shot){cam.position.copy(shot[0]);cam.lookAt(shot[1])}
  lastReset=game.resets;lastMode=mode;lastWalk=!!walker
  lens(!!walker||cabin,mode===0,walker||shot?0:kick.fov*(cabin?.4:1))
  // Without the textured skin the graybox cab would block the driver's view.
  // Hiding the truck would hide its headlights with it, and a changed light count recompiles every shader.
  car.visible=!cabin||!!skin
  const nowSec=performance.now()/1000
  const cycle=game.time.state()
  hand.update(cam,dt,pov.yaw,gait,trunkLast,!!shot);gear?.update(cam,dt,gait,!!shot);diesel?.update(cam,dt,gait,!!shot)
  const trunkAngle=trunkLast=campView.update(cam,dt,nowSec,!!skin,cycle.night,hand.lamp)
  story.update(cam,nowSec,!!shot);yard?.update(cam,nowSec,!!shot);chop.update(dt,!!shot);saw.update(dt,chop.trunk,!!shot);boat.update(dt,blend,cam.position);fishing.update(cam,dt,nowSec,gait,!!shot);if(seas)rings.tint.copy(seas.horizon.value).lerp(seas.sky.value,.3);rings.update(dt,cam.position);if(rings.rose&&Math.hypot(rings.rose.x-cam.position.x,rings.rose.z-cam.position.z)<18)game.camp.sounds.push('nibble')
  const tread=trod()
  if(tread!==trodden){
   const [,site]=trodden.split('|'),c=game.camp,gone=site&&site!==tread.split('|')[1];trodden=tread
   if(gone||!site&&!c.campsite.at&&!c.shelter.done)landscape?.replant()
   for(const [at,r] of [[c.shelter.done?c.shelter.at:null,2.2],[c.campsite.at,8]] as const)if(at){
    if(landscape)for(const p of landscape.near(at.x,at.z,r))if(p.id!=='pebble'&&p.id!=='boulder'&&!c.campsite.owns(p)&&c.bare(p.x,p.z))landscape.change(p,null)
    meadow?.redo(at.x,at.z,r)
   }
  }
  freightView.update(cam,nowSec)
  landView.update(cam,cycle.night)
  hardware(cam.position.distanceTo(target),game.drive.steer)
  skin?.sync(cam.position.distanceTo(target),wheels,cabin,doorAngle,trunkAngle,game.drive.handwheelRad,gear?.spare)
  if(walker){focus.copy(cam.position);focus.y-=1.62}else focus.copy(target)
  // Winch cable: a thin dark line from the bumper hook to the anchor, sagging when slack.
  if(game.winch.attached){
   const h=game.winch.hook(game.chassis),a=game.winch.anchor!,body=game.chassis.translation()
   h.x+=car.position.x-body.x;h.y+=car.position.y-body.y;h.z+=car.position.z-body.z
   const span=Math.hypot(a.x-h.x,a.y-h.y,a.z-h.z)
   const sag=Math.max(0,game.winch.length-span)*.5+(game.winch.tension>0?0:.05)
   const pos=cable.geometry.attributes.position as THREE.BufferAttribute
   for(let i=0;i<=16;i++){const t=i/16;pos.setXYZ(i,h.x+(a.x-h.x)*t,h.y+(a.y-h.y)*t-sag*4*t*(1-t),h.z+(a.z-h.z)*t)}
   pos.needsUpdate=true;cable.geometry.computeBoundingSphere()
  }
  cable.visible=game.winch.attached

  // Dynamic day-night atmosphere, GTA-style valley fog density, directional sun/moon light, and auto headlights
  daylight(cycle)
  if(valley)(scene.fog as THREE.FogExp2).density=density+cycle.twilight*.0012+cycle.night*.0016+.0014*game.sky.rain
  // The shadow camera follows in whole shadow-map texels, counted from where it already is.
  // Counting from the world origin fails here: the sun turns all day, and a kilometre from the
  // origin even a thousandth of a degree slides the whole grid by several texels a frame, which
  // shows as trembling shadow edges around the truck.
  {
   const cam=sun.shadow.camera,texel=(cam.right-cam.left)/sun.shadow.mapSize.x
   shadowRight.crossVectors(worldUp,lightDir)
   if(shadowRight.lengthSq()<1e-6)shadowRight.set(1,0,0)
   shadowRight.normalize();shadowUp.crossVectors(lightDir,shadowRight).normalize()
   shadowStep.subVectors(focus,shadowFocus)
   if(shadowStep.lengthSq()>2500)shadowFocus.copy(focus)
   else{
    const r=shadowStep.dot(shadowRight),u=shadowStep.dot(shadowUp),d=shadowStep.dot(lightDir)
    shadowFocus.addScaledVector(shadowRight,Math.round(r/texel)*texel).addScaledVector(shadowUp,Math.round(u/texel)*texel).addScaledVector(lightDir,d)
   }
  }
  sun.target.position.copy(shadowFocus)
  sun.position.copy(shadowFocus).addScaledVector(lightDir,105)
  const lampPower=cycle.night>.28?(cycle.night-.28)/.72*(game.ignition.phase==='RUNNING'?26:9):0
  // Never toggle visibility: a changed light count recompiles every shader at dusk.
  for(const beam of headlights)beam.intensity=lampPower*5.5

  lakeTime.value=nowSec
  if(valley){
   const x=cam.position.x,z=cam.position.z,up=cycle.sunElevation>=-.02
   // Haze towards the sun takes its colour, as the sky does there.
   shine.copy(up?sun.color:moonCol).convertLinearToSRGB();shafts?.tint.copy(shine);shine.multiplyScalar((up?.34*cycle.daylight+.3*cycle.twilight:.1)*(1-.8*game.sky.cloud))
   const haze=mistAt(cycle.hours,cycle.night,game.sky.rain),open=1-game.sky.cloud,shade=.36*cycle.daylight*open
   airTick(nowSec,dt,waterDist(x,z)<1?waterLevel(x,z):valleyHeight(x,z),haze,lightDir,shade,shine)
   shafts?.update(cam.position,nowSec,lightDir,up?beamPower(lightDir.y,cycle.daylight,haze)*open:0,shade)
  }
  // Rain shows by the light behind it: the haze of the hour, a little brighter.
  rain?.update(cam,nowSec,dt,game.sky.rain,pale.copy(fogCol).multiplyScalar(1.15).addScalar(.02+.1*cycle.daylight),cabin,renderer.domElement.height)
  sky?.update(cam,nowSec,cycle,fogCol,game.sky.cloud)
  far?.update(nowSec,lightDir,sun,skyLight,fogCol,game.sky.cloud)
  if(seas&&sky){seas.sky.value.copy(sky.mid);seas.horizon.value.copy(fogCol);seas.sun.value.copy(lightDir);seas.glint.value.copy(sun.color).multiplyScalar((cycle.sunElevation>=-.02?1.6*cycle.daylight:.35)*(1-.9*game.sky.cloud))}
  truck.at.value.copy(car.position);{const n=Math.atan2(f.x,f.z);truck.way.value.set(Math.sin(n),Math.cos(n))}
  barns?.update(cam.position);landscape?.update(cam);vents?.update(cam.position,nowSec,dt)
  undergrowth?.update()
  forest?.update(cam,density)
  infra?.update(nowSec,cycle.night)
  homeLight(cycle.hours,cycle.night)
  herd?.update(nowSec)
  {const v=game.chassis.linvel();flown=birds?.update(cam,car.position,Math.hypot(v.x,v.z),nowSec)??flown}
  meadow?.update(cam,car.position,nowSec)
  visibility?.update(cam,sun,density)
  chunks?.update(cam)
  roadNet?.update(cam)
  yards?.update(cam)
  if(terrainSurface){const u=terrainSurface.uniforms;u.uRain.value=game.sky.wet;u.uPour.value=game.sky.rain;u.uSkyLow.value.copy(fogCol);if(sky)u.uSkyHigh.value.copy(sky.mid)}
  patch?.update(focus)
  stream?.update(cam,focus,walker?{x:0,z:0}:game.chassis.linvel())
  groundContact.update(game,car,dt,cycle.daylight,wheels)
  look?.update(game,car,dt,cycle.daylight,wheels)
  spray.update(game,car,dt,cycle.daylight)
  if(lens3&&!walker&&!cabin&&(drip+=dt*game.sky.rain*1.3)>=1){drip=Math.random()*.5;lens3.hit('water')}
  lens3?.update(game,kick,dt,nowSec,cam.aspect,cycle.daylight,!walker&&!cabin)
  // Dust, pollen and wings stay down in the rain.
  air?.update(cam.position,nowSec,cycle.daylight,lightDir,cabin?2.6:.7,game.sky.rain)
  exhaust.update(game,dt,cycle.daylight,renderer.domElement.height,cam.fov)
  nightStalker?.update(cam,dt,cycle.hours,nowSec)
  lamps?.update(cam,cycle.night,dt)
  smoke?.update(nowSec,cycle.daylight,renderer.domElement.height,cam)
  profiler.begin()
  renderer.render(scene,cam)
  profiler.end()
 }
 /** Air, sky light, sun or moon for an hour of the day. */
 function daylight(cycle:DayState,above=false){
  fogCol.copy(nightFog).lerp(dayFog,cycle.daylight).lerp(duskFog,cycle.twilight*.72)
  scene.fog!.color.copy(fogCol)
  ;(scene.background as THREE.Color).copy(fogCol)
  skyLight.color.copy(nightSky).lerp(daySky,cycle.daylight).lerp(duskSky,cycle.twilight*.55)
  skyLight.groundColor.copy(nightGround).lerp(dayGround,cycle.daylight)
  const dayHemi=valley?2.3:2.1
  skyLight.intensity=THREE.MathUtils.lerp(valley?.85:.28,dayHemi,cycle.daylight)+cycle.twilight*.2
  if(cycle.sunElevation>=-.02){
   lightDir.set(cycle.sunDir.x,Math.max(.08,cycle.sunDir.y),cycle.sunDir.z).normalize()
   sun.color.copy(daySunCol).lerp(duskSunCol,cycle.twilight*.85)
   sun.intensity=THREE.MathUtils.lerp(.45,valley?3.35:3.0,cycle.daylight)
  }else{
   lightDir.set(cycle.moonDir.x,Math.max(.14,cycle.moonDir.y),cycle.moonDir.z).normalize()
   sun.color.copy(moonCol)
   sun.intensity=(valley?1.3:.52)*THREE.MathUtils.clamp((cycle.moonDir.y+.1)/.4,0,1)+.14
  }
  // A closed sky takes most of the sun and spreads what is left; the picture opens up a little for it.
  const grey=above?0:game.sky.cloud
  if(grey>0){
   const day=cycle.daylight
   fogCol.lerp(pale.copy(nightFog).lerp(greyFog,day),.72*grey);(scene.background as THREE.Color).copy(fogCol);scene.fog!.color.copy(fogCol)
   skyLight.color.lerp(greySky,.6*grey*day);skyLight.intensity*=1+.06*grey*day;sun.intensity*=1-.78*grey
  }
  if(renderer instanceof THREE.WebGLRenderer){
   renderer.toneMappingExposure=THREE.MathUtils.lerp(valley?1.08:1.0,valley?1:1.22,cycle.daylight)*(1+.08*grey*cycle.daylight)
  }
 }
 const mapSun=new THREE.Color(0xfff8ea)
 // The full map (client/overview.ts): the valley from above, by daylight whatever the hour.
 const overview=detailed&&valley&&renderer instanceof THREE.WebGLRenderer&&landscape&&chunks&&roadNet?createOverview({
  scene,renderer,sun,camera:cam,height,
  light(){
   // By day the map has the hour's own light; the night would hide the land, so it keeps the evening's.
   const c=game.time.state(Math.min(17.4*60,Math.max(8*60,game.time.minutes)))
   daylight(c,true);renderer.toneMappingExposure*=1.16;sun.color.lerp(mapSun,.55);terrainSurface!.uniforms.uAloft.value=.6
   clearAir(performance.now()/1000,lightDir,.36*c.daylight);homeLight(12,0)
   far?.update(performance.now()/1000,lightDir,sun,skyLight,fogCol)
   // Looked down on, a lake shows its own blue: more of the sky in it than a low glance would find.
   if(seas&&sky){seas.sky.value.copy(sky.mid).multiplyScalar(4.2);seas.horizon.value.copy(fogCol);seas.sun.value.copy(lightDir);seas.above.value=.75;seas.glint.value.setScalar(0)}
   for(const beam of headlights)beam.intensity=0
   landView.update(cam,0,true)
   return lightDir
  },
  ground(away,zoom){
   const wires=scene.getObjectByName('power-cables');if(wires)wires.visible=zoom>1.6
   chunks.spread(away<140);roadNet.update(cam,Math.min(away,200));yards?.update(cam,true)
  },
  // What the next frame of the game does not set by itself.
  done(){
   chunks.fold();if(seas)seas.above.value=0
   terrainSurface!.uniforms.uAloft.value=0;const wires=scene.getObjectByName('power-cables');if(wires)wires.visible=true
  },
  things:landscape.overview,
  tick(now){lakeTime.value=now;gust.value=now%WIND_TURN;clearAir(now,lightDir,.3);infra?.update(now,0);herd?.update(now)}
 }):null
 // Compile every material behind the loading screen, so nothing stalls the first drive.
 async function warm(){
  if(!(renderer instanceof THREE.WebGLRenderer))return
  await renderer.compileAsync(scene,cam)
 }
 // Live part of a preset change; scenery draw distance follows on the next start.
 function applyQuality(){
  const q=current()
  renderer.setPixelRatio(pixelRatio())
  if(!detailed||!(renderer instanceof THREE.WebGLRenderer))return
  density=q.fog
  cam.far=q.far;cam.updateProjectionMatrix()
  renderer.shadowMap.type=q.softShadows?THREE.PCFSoftShadowMap:THREE.PCFShadowMap
  if(sun.shadow.mapSize.x!==q.shadowMap){sun.shadow.mapSize.set(q.shadowMap,q.shadowMap);sun.shadow.map?.dispose();sun.shadow.map=null}
  renderer.shadowMap.needsUpdate=true
  scene.traverse(o=>{if(o instanceof THREE.Mesh)for(const m of [o.material].flat())m.needsUpdate=true})
 }
 function dispose(){
  disposed=true
  herd?.dispose();birds?.dispose()
  rain?.dispose()
  nightStalker?.dispose()
  groundContact.dispose()
  look?.dispose()
  spray.dispose()
  lens3?.dispose();air?.dispose()
  exhaust.dispose()
  campView.dispose()
  hand.dispose();story.dispose();yard?.dispose();chop.dispose();saw.dispose();fishing.dispose();boat.dispose();vents?.dispose();rings.dispose();gear?.dispose();diesel?.dispose()
  freightView.dispose()
  landView.dispose()
  landscape?.dispose()
  forest?.dispose()
  infra?.dispose()
  meadow?.dispose();shafts?.dispose()
  skin?.dispose()
  stream?.dispose()
  chunks?.dispose()
  roadNet?.dispose()
  yards?.dispose()
  patch?.dispose()
  sky?.dispose()
  far?.dispose()
  terrainSurface?.dispose()
  scene.traverse(o=>{
   if(o instanceof THREE.InstancedMesh)o.dispose()
   if(o instanceof THREE.Mesh){
    o.geometry.dispose()
    for(const m of [o.material].flat()){
     if(m instanceof THREE.MeshStandardMaterial||m instanceof THREE.MeshLambertMaterial)m.map?.dispose()
     m.dispose()
    }
   }
  })
  sun.shadow.dispose()
  if(renderer instanceof THREE.WebGLRenderer)renderer.dispose()
  renderer.domElement.remove()
 }
 return {cam,scene,ready,overview,axeAim:()=>chop.aim,fishAim:()=>fishing.aim,step:()=>{const f=foot;foot=0;return f},flown:()=>{const f=flown;flown=null;return f},capture,warm,kick,lens:lens3,terrainTex:terrainSurface?[terrainSurface.uniforms.uTerrainAlbedo.value,terrainSurface.uniforms.uTerrainPbr.value]:[],profiler,setShot,applyQuality,stream:stream?.stats,chunks:chunks?.stats,roads:roadNet?.stats,yards:yards?.stats,visibility:visibility?.stats,draw,resize,dispose,renderer,canvas:renderer.domElement,mode:renderer instanceof SoftwareRenderer?'CPU':'WebGL 2'}
}
