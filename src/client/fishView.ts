import * as T from 'three'
import type {Game} from '../simulation/game.ts'
import {LINE,type Angling} from '../simulation/angling.ts'
import {waterLevel} from '../valley.ts'
import {height} from '../world.ts'
import {bare,shade} from './craft.ts'
import {rodPiece,rodRing,rodGrip,floatModel,fishModel,fishLength} from './fishModels.ts'
import type {Rings} from './waterRings.ts'

// The rod in the hands: a blank of fourteen pieces that bends with the pull, the line from its tip to
// the float, the float on the water, and the fish once it is out. Six draw calls while fishing, none otherwise.
const N=14,BLANK=1.95,LINE_N=22
export function createFishView(scene:T.Scene,game:Game,rings:Rings,drops:(s:{x:number,y:number,z:number,h:number})=>void){
 const camp=game.camp,paint=new T.MeshLambertMaterial({vertexColors:true}),bin:{dispose():void}[]=[paint]
 const solid=(g:T.BufferGeometry)=>{bin.push(g);const m=new T.Mesh(g,paint);m.frustumCulled=false;m.visible=false;m.matrixAutoUpdate=false;scene.add(m);return m}
 const many=(g:T.BufferGeometry,n:number)=>{bin.push(g);const m=new T.InstancedMesh(g,paint,n);m.frustumCulled=false;m.visible=false;scene.add(m);return m}
 const made=(l:T.BufferGeometry[])=>{shade(l);return bare(l)}
 const blank=many(bare(rodPiece()),N),eyes=many(bare(rodRing()),7),grip=solid(made(rodGrip())),bob=solid(bare(floatModel()))
 const lineG=new T.BufferGeometry();lineG.setAttribute('position',new T.BufferAttribute(new Float32Array(LINE_N*6),3).setUsage(T.DynamicDrawUsage));lineG.setIndex(Array.from({length:LINE_N-1},(_,i)=>[i*2,i*2+1,i*2+2,i*2+2,i*2+1,i*2+3]).flat())
 const lineM=new T.MeshBasicMaterial({color:0xe9e6da,transparent:true,opacity:.62,side:T.DoubleSide,depthWrite:false});bin.push(lineG,lineM)
 const line=new T.Mesh(lineG,lineM);line.frustumCulled=false;line.visible=false;line.renderOrder=5;scene.add(line)
 const DARK=new T.Color(0x2b3034)
 for(let i=0;i<N;i++)blank.setColorAt(i,DARK)
 const fishes=new Map<string,T.Mesh>()
 let fish:T.Mesh|null=null,was:Angling|null=null,up=0,bend=0,swing=0,draw=0,twitch=0,float={x:0,y:0,z:0},ripple=0,phase='',held=0
 const m=new T.Matrix4(),q=new T.Quaternion(),r=new T.Quaternion(),p=new T.Vector3(),d=new T.Vector3(),k=new T.Vector3(),e=new T.Euler(),tip=new T.Vector3(),want=new T.Vector3(),Y=new T.Vector3(0,1,0),v=new T.Vector3(),right=new T.Vector3(),back=new T.Vector3(),basis=new T.Matrix4()
 /** The line from the tip to `end`, a ribbon turned to the eye that never gets thinner than the eye can hold. */
 const pa=new T.Vector3(),pb=new T.Vector3(),pc=new T.Vector3(),pd=new T.Vector3()
 const thread=(cam:T.Camera,end:T.Vector3,sag:number,floor:number)=>{
  const pos=lineG.attributes.position as T.BufferAttribute,put=(u:number,o:T.Vector3)=>o.set(tip.x+(end.x-tip.x)*u,Math.max(floor,tip.y+(end.y-tip.y)*u-Math.sin(u*Math.PI)*sag),tip.z+(end.z-tip.z)*u)
  for(let i=0;i<LINE_N;i++){
   const u=i/(LINE_N-1);put(u,pa);put(Math.min(1,u+.01),pb).sub(put(Math.max(0,u-.01),pc));pd.setFromMatrixPosition(cam.matrixWorld).sub(pa);const w=.0003+.0005*pd.length()
   pb.cross(pd).normalize().multiplyScalar(w);pos.setXYZ(i*2,pa.x+pb.x,pa.y+pb.y,pa.z+pb.z);pos.setXYZ(i*2+1,pa.x-pb.x,pa.y-pb.y,pa.z-pb.z)
  }
  pos.needsUpdate=true
 }
 const ease=(x:number)=>x<0?0:x>1?1:x*x*(3-2*x)
 const splash=(x:number,y:number,z:number,h:number)=>drops({x,y,z,h})
 return {
  /** Where the eye likes to rest while a fish pulls, or null. */
  aim:null as T.Vector3|null,
  update(cam:T.PerspectiveCamera,dt:number,now:number,walk:{x:number,y:number},shot:boolean){
   const a=camp.line,on=!!a&&!!game.walker&&!shot;this.aim=null
   if(a!==was){was=a;up=0;bend=swing=draw=0;phase=''}
   up=Math.min(1,up+dt*3)
   blank.visible=eyes.visible=grip.visible=on;if(!on){bob.visible=line.visible=false;if(fish)fish.visible=false;return}
   if(a.phase!==phase){
    if(a.phase==='wait')ripple=0
    if(phase==='fight'&&a.phase!=='landed'&&a.phase!=='fight')twitch=-.5
    if(a.phase==='fight')twitch=.55
    phase=a.phase;held=0
   }
   held+=dt;twitch*=Math.exp(-dt*5)
   // Where the float is.
   const s=a.spot(),level=waterLevel(s.x,s.z),wet=level>-1e8&&level>height(s.x,s.z),top=wet?level:height(s.x,s.z)
   // The swing: back over the shoulder while it loads, forward and through on release.
   const load=a.phase==='load'?.45+.55*a.power:0;draw+=(load-draw)*(1-Math.exp(-dt*(load?7:22)))
   swing=a.phase==='fly'?Math.sin(Math.min(1,a.t/.5)*Math.PI)*.55:0
   const pull=a.phase==='fight'?.16+.95*a.tension+Math.sin(now*31)*.05*a.strain:a.phase==='landed'?.32:a.phase==='wait'?.035+.13*a.dip:.02
   bend+=(pull-bend)*(1-Math.exp(-dt*9))
   cam.updateMatrixWorld()
   const lift=a.phase==='fight'?.22+.12*a.tension:a.phase==='landed'?.26:0,rise=(1-ease(up))*.7
   // Grip in the lower right corner of the picture, tip up and to the middle.
   e.set(-1.06+lift+draw*1.05-swing+walk.y*1.2-twitch*.25,.10,.20-walk.x*2);q.setFromEuler(e)
   p.set(.44+walk.x,-.40+walk.y-rise+lift*.05,-.46);k.set(1,1,1)
   grip.matrix.compose(p,q,k).premultiply(cam.matrixWorld);grip.matrixWorldNeedsUpdate=true
   // Its blank, piece by piece, leaning over towards the pull.
   m.copy(grip.matrix);p.set(0,.5,0).applyMatrix4(m);d.set(0,1,0).transformDirection(m);back.set(0,0,-1).transformDirection(m)
   want.set(float.x,float.y,float.z).sub(p).normalize();const long=BLANK/N
   for(let i=0;i<N;i++){
    const u=(i+.5)/N,turn=bend*(.12+2.1*u*u)/N*1.9
    right.crossVectors(d,want);const sin=right.length();if(sin>1e-4){right.divideScalar(sin);const ang=Math.min(turn,Math.atan2(sin,d.dot(want)));d.applyAxisAngle(right,ang);back.applyAxisAngle(right,ang)}
    // Frame with the rings below the blank.
    v.copy(back).addScaledVector(d,-back.dot(d)).normalize();right.crossVectors(d,v.clone().negate()).normalize();basis.makeBasis(right,d,v.clone().negate())
    const thick=.0085*(1-u)+.0016
    m.copy(basis).scale(k.set(thick,long*1.02,thick)).setPosition(p);blank.setMatrixAt(i,m)
    if(i%2===1){const o=.0065+.0085*(1-u);m.copy(basis).scale(k.set(o,o,o)).setPosition(v.copy(p).addScaledVector(d,long));eyes.setMatrixAt(i>>1,m)}
    p.addScaledVector(d,long)
   }
   tip.copy(p);blank.instanceMatrix.needsUpdate=eyes.instanceMatrix.needsUpdate=true
   // The float hangs from the tip until it is cast.
   const home=a.phase==='ready'||a.phase==='load',big=.075+.0115*Math.max(0,Math.hypot(s.x-tip.x,s.z-tip.z)-2)
   if(home){want.set(tip.x,tip.y-.42,tip.z);if(!float.y||Math.hypot(float.x-tip.x,float.z-tip.z)>6)float={x:tip.x,y:tip.y-.42,z:tip.z};const c=1-Math.exp(-dt*12);float.x+=(want.x-float.x)*c;float.y+=(want.y-float.y)*c;float.z+=(want.z-float.z)*c}
   else if(a.phase==='fly'){const u=Math.min(1,a.t/LINE.fly),arc=1.1+a.cast*.16;float={x:tip.x+(s.x-tip.x)*u,y:tip.y+(top-tip.y)*u*u+Math.sin(u*Math.PI)*arc*(1-u*.4),z:tip.z+(s.z-tip.z)*u}}
   else if(a.phase==='landed'){const u=ease(a.t/.5);float={x:s.x+(tip.x-s.x)*u,y:top+(tip.y-.55-top)*u,z:s.z+(tip.z-s.z)*u}}
   else{const c=1-Math.exp(-dt*16);float.x+=(s.x-float.x)*c;float.z+=(s.z-float.z)*c;float.y+=(top+Math.sin(now*2.3)*.012-a.dip*big*1.9-float.y)*c}
   bob.visible=a.phase!=='landed'
   q.setFromEuler(e.set(Math.sin(now*1.9)*.1+(a.phase==='fight'?.5:a.dip*.35),0,Math.sin(now*2.3+1)*.1+(a.phase==='fight'?a.side*.08:0)))
   bob.matrix.compose(p.set(float.x,float.y,float.z),q,k.setScalar(home?.032:big));bob.matrixWorldNeedsUpdate=true
   // The line: slack hangs, pull draws it straight.
   const end=v.set(float.x,float.y+(a.phase==='landed'?0:(home?.032:big)*1.1),float.z),sag=a.phase==='fight'?.35*(1-Math.min(1,a.tension*2.2)):a.phase==='wait'?.5:a.phase==='fly'?-.3:0
   thread(cam,end,sag,home?-1e9:top-.1);line.visible=true
   // What the water shows.
   if(wet&&a.phase==='wait'){
    if(held<dt*1.5){splash(s.x,top+.05,s.z,.22);for(let i=0;i<3;i++)rings.drop(s.x,top,s.z,1+i*.8,1,1.7+i*.5,.1)}
    if((ripple-=dt)<=0){ripple=a.dip>.8?.16:a.dip>.1?.22:1.7;rings.drop(s.x,top,s.z,a.dip>.8?2:a.dip>.1?1.1:1.9,a.dip>.1?1:.75,a.dip>.1?1.2:3,.1)}
   }
   // The eye goes down to the float when it lands, then it is free.
   if(a.phase==='wait'&&held<1.6)this.aim=want.set(s.x,top,s.z)
   if(a.phase==='fight'){
    if((ripple-=dt)<=0){ripple=.2+.2*Math.random();rings.drop(s.x,top,s.z,1+a.tension,.9,1.1,.12);if(Math.random()<.4)splash(s.x,top+.04,s.z,.25+.3*a.tension)}
    this.aim=want.set(s.x,top+.2,s.z)
   }
   // The catch, swinging on the line in front of the eyes.
   if(a.phase==='landed'&&a.fish){
    if(!fish||fish.name!==a.fish.id){
     if(fish)fish.visible=false
     fish=fishes.get(a.fish.id)??null;if(!fish){fish=solid(made(fishModel(a.fish.id)));fish.name=a.fish.id;fishes.set(a.fish.id,fish)}
    }
    if(held<dt*1.5){splash(s.x,top+.1,s.z,.5);for(let i=0;i<3;i++)rings.drop(s.x,top,s.z,1+i*.8,1,1.4+i*.4,.2)}
    const flap=Math.sin(now*17)*.24*Math.exp(-a.t*.8)+Math.sin(now*2.4)*.1,size=fishLength(a.fish.id,a.fish.kg)
    r.setFromRotationMatrix(cam.matrixWorld);q.setFromEuler(e.set(0,0,Math.PI/2+flap,'XYZ'));q.premultiply(r.multiply(new T.Quaternion().setFromAxisAngle(Y,.25+Math.sin(now*1.3)*.35)))
    // Always held where it can be seen: out in front, a little below the eyes.
    p.set(-.06,.06,-.80-size*.25).applyMatrix4(cam.matrixWorld);p.lerp(v.set(s.x,top,s.z),1-ease(a.t/.5))
    thread(cam,p,0,-1e9)
    fish.matrix.compose(p,q,k.setScalar(size));fish.matrixWorldNeedsUpdate=true;fish.visible=true
   }else if(fish)fish.visible=false
  },
  dispose(){for(const b of bin)b.dispose();for(const o of [blank,eyes,grip,bob,line,...fishes.values()])o.removeFromParent();blank.dispose();eyes.dispose()}
 }
}
