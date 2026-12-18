import type RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {valley,type Site} from '../valley.ts'
import {roadX,surfaceAt,surfaces,SIZE} from '../world.ts'
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z)
export function createMap(el:(id:string)=>HTMLElement,sites:Site[]=[]){
 const map=el('map') as HTMLCanvasElement,ctx=map.getContext('2d')!;const base=document.createElement('canvas');base.width=180;base.height=180;const bc=base.getContext('2d')!;for(let y=0;y<180;y+=3)for(let x=0;x<180;x+=3){let wx=(x/180-.5)*SIZE,wz=(.5-y/180)*SIZE;bc.fillStyle='#'+surfaces[surfaceAt(wx,wz)].color.toString(16).padStart(6,'0');bc.fillRect(x,y,3,3)}bc.strokeStyle='#ded4ae';bc.lineWidth=3;bc.beginPath();for(let i=0;i<=180;i++){let z=(.5-i/180)*SIZE,x=(roadX(z)/SIZE+.5)*180;i?bc.lineTo(x,i):bc.moveTo(x,i)}bc.stroke();bc.fillStyle='#f1e8d1';bc.font='10px system-ui';bc.fillText('N',86,13);
 if(valley){
  for(let y=0;y<180;y++)for(let x=0;x<180;x++){
   const surface=surfaceAt((.5-x/180)*SIZE,(.5-y/180)*SIZE)
   bc.fillStyle=surface==='water'?'#4e96a0':surface==='grass'?'#657d52':surface==='mud'?'#865e42':'#e0c59a'
   bc.fillRect(x,y,1,1)
  }
  for(const s of sites)if(s.solid?.kind==='station'){
   bc.fillStyle='#542f1c';bc.fillRect(88-s.x*.6,88-s.z*.6,4,4)
  }
  bc.fillStyle='#fff3d5';bc.font='bold 10px system-ui'
  bc.fillText('N',86,12);bc.fillText('Göl',48,66);bc.fillText('Köy',104,124)
 }
 function drawMap(p:RAPIER.Vector,q:RAPIER.Rotation){ctx.drawImage(base,0,0);ctx.save();ctx.translate(((valley?-1:1)*p.x/SIZE+.5)*180,(.5-p.z/SIZE)*180);const v=V(0,0,1).applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w));ctx.rotate(Math.atan2(valley?-v.x:v.x,v.z));ctx.fillStyle='#fff2c4';ctx.strokeStyle='#243027';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()}

 return drawMap
}