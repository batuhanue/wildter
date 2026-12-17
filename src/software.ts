import * as THREE from 'three';
import {height,surfaceAt,surfaces,seedRandom} from './world';
// CPU fallback for browsers that cannot create a WebGL context. Same scene/physics, simplified rendering.
export class SoftwareRenderer {
 domElement=document.createElement('canvas');
 private ctx=this.domElement.getContext('2d')!;
 private w=800;private h=450;
 private vp=new THREE.Matrix4();private a=new THREE.Vector3();private b=new THREE.Vector3();private c=new THREE.Vector3();
 private faces:{p:number[],depth:number,color:string}[]=[];
 private ground:{a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,color:string}[]=[];
 constructor(){const r=seedRandom(55), n=72;for(let z=0;z<n;z++)for(let x=0;x<n;x++){let x0=x/n*300-150,z0=z/n*300-150,x1=(x+1)/n*300-150,z1=(z+1)/n*300-150;const a=new THREE.Vector3(x0,height(x0,z0),z0),b=new THREE.Vector3(x1,height(x1,z0),z0),c=new THREE.Vector3(x0,height(x0,z1),z1),d=new THREE.Vector3(x1,height(x1,z1),z1);let color=new THREE.Color(surfaces[surfaceAt((x0+x1)/2,(z0+z1)/2)].color).multiplyScalar(.88+r()*.18).getStyle();this.ground.push({a,b:c,c:b,color},{a:b,b:c,c:d,color})}}
 setSize(w:number,h:number){this.w=Math.min(w,960);this.h=this.w*h/w;this.domElement.width=this.w;this.domElement.height=this.h}
 setPixelRatio(_:number){}
 // Smaller triangles near the vehicle reduce painter sorting errors on the CPU path.
 private patch(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,color:string,level:number){
  if(!level){this.tri(a,b,c,color,true);return}
  const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ca=c.clone().lerp(a,.5)
  this.patch(a,ab,ca,color,level-1)
  this.patch(ab,b,bc,color,level-1)
  this.patch(ca,bc,c,color,level-1)
  this.patch(ab,bc,ca,color,level-1)
 }
 private tri(a:THREE.Vector3,b:THREE.Vector3,c:THREE.Vector3,color:string,ground=false){this.a.copy(a).applyMatrix4(this.vp);this.b.copy(b).applyMatrix4(this.vp);this.c.copy(c).applyMatrix4(this.vp);let p=this.a,q=this.b,r=this.c;if(p.z<-1||q.z<-1||r.z<-1||p.z>1||q.z>1||r.z>1)return;if(Math.max(p.x,q.x,r.x)<-1||Math.min(p.x,q.x,r.x)>1||Math.max(p.y,q.y,r.y)<-1||Math.min(p.y,q.y,r.y)>1)return;this.faces.push({p:[(p.x+1)*this.w/2,(1-p.y)*this.h/2,(q.x+1)*this.w/2,(1-q.y)*this.h/2,(r.x+1)*this.w/2,(1-r.y)*this.h/2],depth:ground?Math.max(p.z,q.z,r.z):(p.z+q.z+r.z)/3,color})}
 render(scene:THREE.Scene,camera:THREE.Camera){camera.updateMatrixWorld();scene.updateMatrixWorld();this.vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);this.faces.length=0;const g=this.ctx.createLinearGradient(0,0,0,this.h);g.addColorStop(0,'#90b9c5');g.addColorStop(.6,'#d8e1d3');g.addColorStop(1,'#b3baa1');this.ctx.fillStyle=g;this.ctx.fillRect(0,0,this.w,this.h);
 for(const f of this.ground){const distance=camera.position.distanceToSquared(f.a);if(distance>135*135)continue;if(distance<20*20)this.patch(f.a,f.b,f.c,f.color,2);else this.tri(f.a,f.b,f.c,f.color)}
 const mat=new THREE.Matrix4(),wm=new THREE.Matrix4(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),center=new THREE.Vector3();
 const draw=(m:THREE.Mesh,matrix:THREE.Matrix4)=>{const attr=m.geometry.getAttribute('position');if(!attr)return;const index=m.geometry.index;const total=index?index.count:attr.count;const color=(m.material as THREE.MeshStandardMaterial).color??new THREE.Color('#d8bc91');for(let i=0;i<total;i+=3){let i0=index?index.getX(i):i,i1=index?index.getX(i+1):i+1,i2=index?index.getX(i+2):i+2;a.fromBufferAttribute(attr,i0).applyMatrix4(matrix);b.fromBufferAttribute(attr,i1).applyMatrix4(matrix);c.fromBufferAttribute(attr,i2).applyMatrix4(matrix);const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(normal.dot(camera.position.clone().sub(a))<=0)continue;let shade=.66+Math.max(0,normal.dot(new THREE.Vector3(-.4,.8,-.3).normalize()))*.34;this.tri(a,b,c,color.clone().multiplyScalar(shade).getStyle())}};
 scene.traverseVisible(obj=>{if(!(obj instanceof THREE.Mesh)||obj.geometry.getAttribute('position').count>5000)return;
 if(obj instanceof THREE.InstancedMesh){if(obj.count>1000)return;for(let i=0;i<obj.count;i++){obj.getMatrixAt(i,mat);wm.multiplyMatrices(obj.matrixWorld,mat);center.setFromMatrixPosition(wm);if(center.distanceToSquared(camera.position)>65*65)continue;draw(obj,wm)}}else{center.setFromMatrixPosition(obj.matrixWorld);if(center.distanceToSquared(camera.position)<170*170)draw(obj,obj.matrixWorld)}});
 this.faces.sort((a,b)=>b.depth-a.depth);for(const f of this.faces){this.ctx.beginPath();this.ctx.moveTo(f.p[0],f.p[1]);this.ctx.lineTo(f.p[2],f.p[3]);this.ctx.lineTo(f.p[4],f.p[5]);this.ctx.closePath();this.ctx.fillStyle=f.color;this.ctx.fill();this.ctx.strokeStyle=f.color;this.ctx.lineWidth=.45;this.ctx.stroke()}
 }
}
