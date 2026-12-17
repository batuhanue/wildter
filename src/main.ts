import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import {height, roadX, surfaceAt,surfaces,seedRandom,SIZE} from './world';
import './style.css';
import {SoftwareRenderer} from './software';
const el=(id:string)=>document.getElementById(id)!;
const rng=seedRandom(84);
const keys=new Set<string>();
let cameraMode=0, showStats=false;
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
let reset=()=>{};
addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if(!e.repeat){if(e.code==='KeyC')cameraMode=(cameraMode+1)%3;if(e.code==='KeyR')reset();if(e.code==='KeyT')toggleStats();}});
addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());
for(const b of document.querySelectorAll<HTMLButtonElement>('[data-key]')) {const k=b.dataset.key!;b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(k)};b.onpointerup=b.onpointercancel=b.onlostpointercapture=()=>keys.delete(k)}
el('camera').onclick=()=>cameraMode=(cameraMode+1)%3;el('reset').onclick=()=>reset();el('debug').onclick=()=>toggleStats();function toggleStats(){showStats=!showStats;el('telemetry').hidden=!showStats}
function material(c:number,roughness=0.85){return new THREE.MeshStandardMaterial({color:c,roughness,flatShading:true})}
async function start(){
 await RAPIER.init();
 let renderer:THREE.WebGLRenderer|SoftwareRenderer;try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.22;}catch{renderer=new SoftwareRenderer()}renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));el('game').appendChild(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0xb4cfd3);scene.fog=new THREE.FogExp2(0xb9cfd1,.0045);
 const cam=new THREE.PerspectiveCamera(63,innerWidth/innerHeight,.15,850);
 const skyLight=new THREE.HemisphereLight(0xf4f5df,0x7c8467,2.1);scene.add(skyLight);
 const sun=new THREE.DirectionalLight(0xffe4b5,3.0);sun.position.set(-45,70,-30);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=42;sun.shadow.camera.bottom=-42;sun.shadow.camera.near=1;sun.shadow.camera.far=155;sun.shadow.bias=-.0002;sun.shadow.normalBias=.035;scene.add(sun,sun.target);
 const world=new RAPIER.World({x:0,y:-9.81,z:0}); world.timestep=1/60;
 // The rendering mesh and collision mesh share exactly the same triangulated heights.
 const n=180, verts:number[]=[],idx:number[]=[],colors:number[]=[];
 for(let iz=0;iz<=n;iz++)for(let ix=0;ix<=n;ix++){const x=(ix/n-.5)*SIZE,z=(iz/n-.5)*SIZE;verts.push(x,height(x,z),z)}
 for(let iz=0;iz<n;iz++)for(let ix=0;ix<n;ix++){const a=iz*(n+1)+ix,b=a+1,c=a+n+1,d=c+1;idx.push(a,c,b,b,c,d)}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setIndex(idx);
 const groundGeo=geo.toNonIndexed();const pos=groundGeo.getAttribute('position');for(let i=0;i<pos.count;i+=3){const x=(pos.getX(i)+pos.getX(i+1)+pos.getX(i+2))/3,z=(pos.getZ(i)+pos.getZ(i+1)+pos.getZ(i+2))/3;let c=new THREE.Color(surfaces[surfaceAt(x,z)].color);c.multiplyScalar(.93+rng()*.13);for(let q=0;q<3;q++)colors.push(c.r,c.g,c.b)}groundGeo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));groundGeo.computeVertexNormals();
 const terrain=new THREE.Mesh(groundGeo,new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1}));terrain.receiveShadow=true;scene.add(terrain);
 world.createCollider(RAPIER.ColliderDesc.trimesh(new Float32Array(verts),new Uint32Array(idx)).setFriction(.9));
 // Distant mountains and the lake give this prototype a recognizable valley.
 const mountainMat=material(0x81978a);
 for(let i=0;i<23;i++){const a=i/23*Math.PI*2;const m=new THREE.Mesh(new THREE.ConeGeometry(32+rng()*45,50+rng()*85,5),mountainMat);m.position.set(Math.sin(a)*220,-1,Math.cos(a)*220);m.rotation.y=rng()*6;scene.add(m)}
 const lake=new THREE.Mesh(new THREE.CircleGeometry(34,60),new THREE.MeshStandardMaterial({color:0x71aeb3,roughness:.22,metalness:.13,transparent:true,opacity:.92}));lake.rotation.x=-Math.PI/2;lake.scale.set(1,1.22,1);lake.position.set(65,-1.8,55);scene.add(lake);
 // Instanced forest, with three different canopy layers and varied scale.
 const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.24,1,5),material(0x675240),540);
 const crown1=new THREE.InstancedMesh(new THREE.ConeGeometry(1.5,3.2,6),material(0x405c3d),540);
 const crown2=new THREE.InstancedMesh(new THREE.ConeGeometry(1.15,2.8,6),material(0x55734b),540);
 const crown3=new THREE.InstancedMesh(new THREE.ConeGeometry(.73,2.2,6),material(0x6a8855),540);
 const dummy=new THREE.Object3D();let count=0;
 for(let i=0;i<2800&&count<540;i++){let x=(rng()-.5)*290,z=(rng()-.5)*290;const s=surfaceAt(x,z);if(s!=='grass'||Math.abs(x-roadX(z))<10||Math.hypot(x-65,z-55)<44||Math.hypot(x+3,z+55)<20||x>13&&x<53&&z>-20&&z<35)continue;
 const h=height(x,z),k=.7+rng()*1.25, rot=rng()*6;const set=(o:THREE.InstancedMesh,y:number,sx:number,sy:number)=>{dummy.position.set(x,h+y*k,z);dummy.scale.set(sx*k,sy*k,sx*k);dummy.rotation.set(0,rot,0);dummy.updateMatrix();o.setMatrixAt(count,dummy.matrix)};
 set(trunk,1.1,.8,2.3);set(crown1,2.5,1,1);set(crown2,3.9,1,1);set(crown3,5.1,1,1);
 if(Math.abs(x)<65&&Math.abs(z)<110)world.createCollider(RAPIER.ColliderDesc.cylinder(1.4*k,.24*k).setTranslation(x,h+1.4*k,z));count++}
 for(const m of [trunk,crown1,crown2,crown3]){m.count=count;m.castShadow=true;m.receiveShadow=true;scene.add(m)}
 const grass=new THREE.InstancedMesh(new THREE.ConeGeometry(.15,.55,3),material(0x688550),1800);let g=0;
 for(let i=0;i<4200&&g<1800;i++){let x=(rng()-.5)*290,z=(rng()-.5)*290;if(surfaceAt(x,z)!=='grass')continue;dummy.position.set(x,height(x,z)+.16,z);dummy.rotation.set(0,rng()*6,0);dummy.scale.set(.6+rng(),.6+rng(),.6+rng());dummy.updateMatrix();grass.setMatrixAt(g++,dummy.matrix)}grass.count=g;scene.add(grass);
 const rockmat=material(0x96988b);for(let i=0;i<49;i++){let x=-39-rng()*48,z=29+rng()*81;let r=.35+rng()*1.55;const m=new THREE.Mesh(new THREE.DodecahedronGeometry(r,0),rockmat);m.position.set(x,height(x,z)+r*.35,z);m.scale.set(1,.6,1.2);m.rotation.set(rng(),rng()*6,rng());m.castShadow=true;m.receiveShadow=true;scene.add(m);world.createCollider(RAPIER.ColliderDesc.ball(r*.72).setTranslation(m.position.x,m.position.y,m.position.z))}
 const box=(parent:THREE.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,c:number)=>{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(c));mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh}
 // Original small trail station and signs.
 const cabin=new THREE.Group();let cx=-15,cz=-54;cabin.position.set(cx,height(cx,cz),cz);scene.add(cabin);box(cabin,0,1.45,0,5,2.9,4.2,0x826549);box(cabin,0,.22,0,5.7,.44,4.8,0xaaa38b);box(cabin,0,1.25,2.13,1,2.15,.12,0x554a36);box(cabin,1.55,1.73,2.14,1.1,.85,.14,0x91b4b4);box(cabin,-1.55,1.73,2.14,1.1,.85,.14,0x91b4b4);
 for(const side of [-1,1]){let roof=box(cabin,side*1.25,3.06,0,2.95,.22,4.9,0x4b574b);roof.rotation.z=side*-.35}
 for(let i=0;i<5;i++)box(cabin,-1.8+i*.9,1.45,-2.12,.08,2.7,.06,0x5b4836);
 world.createCollider(RAPIER.ColliderDesc.cuboid(2.5,1.45,2.1).setTranslation(cx,height(cx,cz)+1.45,cz));
 function sign(x:number,z:number,label:string){const y=height(x,z),group=new THREE.Group();group.position.set(x,y,z);scene.add(group);box(group,0,.9,0,.13,1.8,.13,0x6c513d);const can=document.createElement('canvas');can.width=512;can.height=128;let ctx=can.getContext('2d')!;ctx.fillStyle='#645340';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#d0bd8b';ctx.lineWidth=7;ctx.strokeRect(9,9,494,110);ctx.font='bold 42px system-ui';ctx.fillStyle='#f4e8c7';ctx.textAlign='center';ctx.fillText(label,256,80);let p=new THREE.Mesh(new THREE.PlaneGeometry(2.9,.73),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(can),side:THREE.DoubleSide}));p.position.set(0,1.8,.09);group.add(p);group.rotation.y=Math.PI}
 sign(roadX(-40)+6,-40,'TEST VADİSİ');sign(roadX(5)+6,5,'ÇAMUR  ▶');sign(roadX(37)-7,37,'◀  KAYALIK');
 const crates:{body:RAPIER.RigidBody,mesh:THREE.Mesh}[]=[];
 for(let i=0;i<8;i++){let z=-22+i*2.1,x=roadX(z)+5.7;let b=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(x,height(x,z)+.7,z));world.createCollider(RAPIER.ColliderDesc.cuboid(.52,.5,.52).setMass(35).setFriction(.75),b);let mesh=box(scene,x,0,z,1.04,1,1.04,0xb18b59);for(const dx of [-.4,.4])box(mesh,dx,0,.526,.1,1,.03,0x745635);crates.push({body:b,mesh})}
 // Vehicle chassis has real mass and colliders. Wheels apply suspension/contact forces through Rapier.
 const spawnZ=-65,spawnX=roadX(spawnZ),spawnY=height(spawnX,spawnZ)+1.35;
 const chassis=world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(spawnX,spawnY,spawnZ).setLinearDamping(.16).setAngularDamping(.6).setCcdEnabled(true));
 world.createCollider(RAPIER.ColliderDesc.cuboid(.89,.34,1.83).setMass(1550).setFriction(.5),chassis);
 const vehicle=world.createVehicleController(chassis);vehicle.indexUpAxis=1;vehicle.setIndexForwardAxis=2;
 const wheels:THREE.Group[]=[];const axlePositions=[[-.94,-.13,1.25],[.94,-.13,1.25],[-.94,-.13,-1.25],[.94,-.13,-1.25]];
 const car=new THREE.Group();scene.add(car);
 box(car,0,.02,0,1.8,.65,3.69,0x6d8054);box(car,0,.43,1.06,1.77,.32,1.43,0x798b5e);box(car,0,.72,-.65,1.7,1.0,2.03,0x6f8256);box(car,0,1.26,-.67,1.8,.12,2.13,0x4d5945);
 // Dark glass inset and pillars, bumpers, lamps, rack and secured cargo.
 box(car,0,.91,.4,1.46,.58,.06,0x334c52);box(car,0,.92,-1.68,1.42,.57,.05,0x344e53);
 for(const side of [-1,1]){for(const z of [-.28,-1.07])box(car,side*.859,.89,z,.035,.52,.69,0x3e5960);box(car,side*.92,.40,0,.07,.11,2.9,0x43513e);box(car,side*1.01,.78,.55,.25,.16,.28,0x28312a);for(const z of [-1.25,1.25])box(car,side*.94,.12,z,.15,.37,.96,0x303931)}
 box(car,0,-.03,1.94,1.95,.28,.26,0x303a33);box(car,0,-.03,-1.94,1.95,.24,.21,0x303a33);box(car,0,.31,1.87,.87,.29,.06,0x29332c);for(let x of [-.62,.62]){box(car,x,.34,1.87,.36,.28,.07,0xffe7ad);box(car,x,.35,-1.86,.26,.32,.08,0x9a4232)}
 for(let x of [-.72,.72])box(car,x,1.43,-.62,.07,.11,2.03,0x313b31);for(let z of [-1.4,-.7,0])box(car,0,1.43,z,1.5,.07,.08,0x313b31);box(car,-.36,1.57,-.75,.64,.25,.8,0x8c7651);box(car,.41,1.57,-1.01,.36,.23,.55,0x97764a);
 for(let i=0;i<4;i++){const [x,y,z]=axlePositions[i];vehicle.addWheel({x,y,z},{x:0,y:-1,z:0},{x:-1,y:0,z:0},.30,.43);vehicle.setWheelSuspensionStiffness(i,24);vehicle.setWheelSuspensionCompression(i,4.4);vehicle.setWheelSuspensionRelaxation(i,5);vehicle.setWheelMaxSuspensionTravel(i,.26);vehicle.setWheelMaxSuspensionForce(i,11500);vehicle.setWheelFrictionSlip(i,2.2);let pivot=new THREE.Group(),rolling=new THREE.Group();pivot.add(rolling);car.add(pivot);wheels.push(pivot);const tire=new THREE.Mesh(new THREE.CylinderGeometry(.43,.43,.32,16),material(0x262b27));tire.rotation.z=Math.PI/2;tire.castShadow=true;rolling.add(tire);const rim=new THREE.Mesh(new THREE.CylinderGeometry(.24,.24,.335,12),material(0x919589));rim.rotation.z=Math.PI/2;rolling.add(rim);for(let j=0;j<12;j++){const a=j*Math.PI/6;let tread=box(rolling,0,Math.cos(a)*.422,Math.sin(a)*.422,.34,.064,.095,0x353c35);tread.rotation.x=a}}
 reset=()=>{keys.clear();chassis.setTranslation({x:spawnX,y:spawnY,z:spawnZ},true);chassis.setRotation({x:0,y:0,z:0,w:1},true);chassis.setLinvel({x:0,y:0,z:0},true);chassis.setAngvel({x:0,y:0,z:0},true);cam.position.set(spawnX,spawnY+5.5,spawnZ-10)};
 reset();
 const map=el('map') as HTMLCanvasElement,ctx=map.getContext('2d')!;const base=document.createElement('canvas');base.width=180;base.height=180;const bc=base.getContext('2d')!;for(let y=0;y<180;y+=3)for(let x=0;x<180;x+=3){let wx=(x/180-.5)*SIZE,wz=(.5-y/180)*SIZE;bc.fillStyle='#'+surfaces[surfaceAt(wx,wz)].color.toString(16).padStart(6,'0');bc.fillRect(x,y,3,3)}bc.strokeStyle='#ded4ae';bc.lineWidth=3;bc.beginPath();for(let i=0;i<=180;i++){let z=(.5-i/180)*SIZE,x=(roadX(z)/SIZE+.5)*180;i?bc.lineTo(x,i):bc.moveTo(x,i)}bc.stroke();bc.fillStyle='#f1e8d1';bc.font='10px system-ui';bc.fillText('N',86,13);
 function drawMap(p:RAPIER.Vector,q:RAPIER.Rotation){ctx.drawImage(base,0,0);ctx.save();ctx.translate((p.x/SIZE+.5)*180,(.5-p.z/SIZE)*180);const v=V(0,0,1).applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w));ctx.rotate(Math.atan2(v.x,v.z));ctx.fillStyle='#fff2c4';ctx.strokeStyle='#243027';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}
 const fixed=1/60;let prev=performance.now(),acc=0,steer=0,frames=0,fps=0,teleTime=prev,physicsMs=0;let currentSurface=surfaceAt(spawnX,spawnZ);let calls=0;
 function step(){const st=performance.now();let p=chassis.translation(),vel=chassis.linvel(),q=chassis.rotation();let speed=Math.hypot(vel.x,vel.z);let forward=V(0,0,1).applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w));let signed=forward.x*vel.x+forward.z*vel.z;let gas=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0);let turn=(keys.has('KeyA')||keys.has('ArrowLeft')?1:0)-(keys.has('KeyD')||keys.has('ArrowRight')?1:0);
 steer+=(turn*(.52/(1+speed*.035))-steer)*.15;currentSurface=surfaceAt(p.x,p.z);let surf=surfaces[currentSurface];let braking=keys.has('Space')||gas*signed<-.8;const engine=braking?0:gas*Math.max(0,1-speed/24)*2350;
 for(let i=0;i<4;i++){let a=axlePositions[i],wp=V(a[0],a[1],a[2]).applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w)).add(V(p.x,p.y,p.z));let s=surfaces[surfaceAt(wp.x,wp.z)];vehicle.setWheelFrictionSlip(i,s.grip);vehicle.setWheelEngineForce(i,engine);vehicle.setWheelBrake(i,braking?140:gas===0?2.6:0);vehicle.setWheelSteering(i,i<2?steer:0)}
 chassis.addForce({x:-vel.x*surf.drag*1550,y:0,z:-vel.z*surf.drag*1550},true);vehicle.updateVehicle(fixed,undefined,undefined,c=>c.parent()?.handle!==chassis.handle);world.step();chassis.resetForces(false);physicsMs=performance.now()-st;calls++;
 if(p.y<-18||Math.abs(p.x)>151||Math.abs(p.z)>151)reset();
 el('gear').textContent=gas<0?'R':gas>0?'D':speed>.3?'D':'N';
 }
 const look=V();
 function frame(now:number){requestAnimationFrame(frame);let dt=Math.min((now-prev)/1000,.1);prev=now;acc+=dt;while(acc>=fixed){step();acc-=fixed}
 const p=chassis.translation(),q=chassis.rotation(),v=chassis.linvel();car.position.set(p.x,p.y,p.z);car.quaternion.set(q.x,q.y,q.z,q.w);
 for(let i=0;i<4;i++){let a=axlePositions[i],len=vehicle.wheelSuspensionLength(i)??.3;wheels[i].position.set(a[0],a[1]-len,a[2]);wheels[i].rotation.y=i<2?steer:0;wheels[i].children[0].rotation.x=-(vehicle.wheelRotation(i)??0)}
 for(const c of crates){let p=c.body.translation(),q=c.body.rotation();c.mesh.position.set(p.x,p.y,p.z);c.mesh.quaternion.set(q.x,q.y,q.z,q.w)}
 const f=V(0,0,1).applyQuaternion(car.quaternion);let yaw=Math.atan2(f.x,f.z);let target=V(p.x,p.y,p.z);let offset=cameraMode===0?V(0,4.25,-8.6):cameraMode===1?V(0,1.18,.23):V(0,7.1,-13.5);offset.applyAxisAngle(V(0,1,0),yaw);let goal=target.clone().add(offset);if(cameraMode!==1)goal.y=Math.max(goal.y,height(goal.x,goal.z)+1.4);cam.position.lerp(goal,cameraMode===1?.38:1-Math.exp(-dt*5.5));look.copy(target).add(V(0,cameraMode===1?1.06:.85, cameraMode===1?18:4).applyAxisAngle(V(0,1,0),yaw));cam.lookAt(look);car.visible=cameraMode!==1;sun.target.position.copy(target);sun.position.copy(target).add(V(-45,70,-30));renderer.render(scene,cam);frames++;
 if(now-teleTime>220){fps=Math.round(frames*1000/(now-teleTime));frames=0;teleTime=now;const speed=Math.hypot(v.x,v.z)*3.6;el('speed').textContent=Math.round(speed).toString();el('surface').textContent=surfaces[currentSurface].label;for(let i=0;i<4;i++)el('wheels').children[i].classList.toggle('contact',vehicle.wheelIsInContact(i));drawMap(p,q);if(showStats)el('stats').textContent=`FPS          ${fps}\nFizik         60 Hz\nAdım         ${physicsMs.toFixed(2)} ms\nHız          ${speed.toFixed(1)} km/sa\nKonum        ${p.x.toFixed(1)}, ${p.z.toFixed(1)} m\nYüzey        ${surfaces[currentSurface].label}\nYol tutuşu   ${surfaces[currentSurface].grip.toFixed(2)}\nTemas        ${[0,1,2,3].map(i=>vehicle.wheelIsInContact(i)?'●':'○').join(' ')}\nSüspansiyon  ${[0,1,2,3].map(i=>(vehicle.wheelSuspensionLength(i)??0).toFixed(2)).join(' / ')} m\nAdım sayısı  ${calls}\nAğ           Çevrimdışı test`;}
 }
 addEventListener('resize',()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
 el('status').textContent=renderer instanceof SoftwareRenderer?'Yerel fizik · düşük grafik':'Yerel fizik';el('loading').hidden=true;requestAnimationFrame(frame);
}
start().catch(e=>{console.error(e);el('loading').querySelector('p')!.textContent='3B sahne başlatılamadı. Tarayıcı WebGL desteğini kontrol edip yeniden deneyin.';el('retry').hidden=false;el('retry').onclick=()=>location.reload()});
