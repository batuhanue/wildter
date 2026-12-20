import type RAPIER from '@dimforge/rapier3d-compat'
import * as THREE from 'three'
import {valley,roads,snowAt,type Site} from '../valley.ts'
import {roadX,surfaceAt,surfaces,SIZE} from '../world.ts'
import type {CampSystem} from '../simulation/camp.ts'
import type {Freight} from '../simulation/freight.ts'
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z)
export function createMap(el:(id:string)=>HTMLElement,sites:Site[]=[],camp?:CampSystem,freight?:Freight){
 const map=el('map') as HTMLCanvasElement,ctx=map.getContext('2d')!;const base=document.createElement('canvas');base.width=180;base.height=180;const bc=base.getContext('2d')!;for(let y=0;y<180;y+=3)for(let x=0;x<180;x+=3){let wx=(x/180-.5)*SIZE,wz=(.5-y/180)*SIZE;bc.fillStyle='#'+surfaces[surfaceAt(wx,wz)].color.toString(16).padStart(6,'0');bc.fillRect(x,y,3,3)}bc.strokeStyle='#ded4ae';bc.lineWidth=3;bc.beginPath();for(let i=0;i<=180;i++){let z=(.5-i/180)*SIZE,x=(roadX(z)/SIZE+.5)*180;i?bc.lineTo(x,i):bc.moveTo(x,i)}bc.stroke();bc.fillStyle='#f1e8d1';bc.font='10px system-ui';bc.fillText('N',86,13);
 if(valley){
  for(let y=0;y<180;y++)for(let x=0;x<180;x++){
   const wx=(.5-x/180)*SIZE,wz=(.5-y/180)*SIZE
   const surface=surfaceAt(wx,wz),snow=surface!=='water'&&snowAt(wx,wz)>.35
   bc.fillStyle=surface==='water'?'#4e96a0':snow?'#e4eef4':surface==='grass'?'#657d52':surface==='mud'?'#865e42':'#c8b594'
   bc.fillRect(x,y,1,1)
  }
  const k=180/SIZE,P=(x:number,z:number):[number,number]=>[90-x*k,90-z*k]
  const ink:Record<string,string>={asphalt:'#2e2b28',cobble:'#5a4f45',gravel:'#cdbb92',dirt:'#a98a60',mud:'#6e4a30',rock:'#b9b2a6'}
  for(const r of roads){
   bc.strokeStyle=ink[r.kind];bc.lineWidth=r.kind==='asphalt'?2:1.2;bc.beginPath()
   for(let i=0;i<r.x.length;i+=3){const [x,y]=P(r.x[i],r.z[i]);i?bc.lineTo(x,y):bc.moveTo(x,y)}
   bc.stroke()
  }
  for(const s of sites)if(s.solid?.kind==='station'){
   const [x,y]=P(s.x,s.z);bc.fillStyle='#542f1c';bc.fillRect(x-1,y-1,2.5,2.5)
  }
  // Freight stops: logging yards (log stack), sawmill depots (saw-tooth roof).
  for(const y of freight?.yards??[]){
   const [x,yy]=P(y.x,y.z);bc.fillStyle='#3b2a1b';bc.fillRect(x-3.5,yy-2.5,7,5);bc.fillStyle='#d2ab74'
   for(const [dx,dy] of [[-1.7,1],[0,1],[1.7,1],[-.85,-.6],[.85,-.6]])bc.fillRect(x+dx-.6,yy+dy-.6,1.2,1.2)
  }
  for(const d of freight?.depots??[]){
   const [x,yy]=P(d.x,d.z);bc.fillStyle='#2d3b2c';bc.beginPath();bc.moveTo(x-4,yy+3);bc.lineTo(x-4,yy-1);bc.lineTo(x-1.5,yy-3.5);bc.lineTo(x-1.5,yy-1);bc.lineTo(x+1,yy-3.5);bc.lineTo(x+1,yy-1);bc.lineTo(x+4,yy-3.5);bc.lineTo(x+4,yy+3);bc.closePath();bc.fill()
   bc.strokeStyle='#cfe4bf';bc.lineWidth=.8;bc.stroke()
  }
  bc.fillStyle='#fff3d5';bc.font='bold 9px system-ui'
  bc.fillText('N',86,10)
  for(const [t,x,z] of [['Çamlıgöl',-20,-40],['Kayalı',610,-305],['Çiftlikköy',-460,15],['Ova',440,90],['Nehirköy',440,-615],['Gölbaşı',220,175],['Yayla',-50,410],['Güney',-20,-680],['Karlı Dağ',-380,710],['Bataklık',-650,-700],['Taş ocağı',620,560]] as [string,number,number][]){
   const [px,py]=P(x,z);bc.fillText(t,px-bc.measureText(t).width/2,py)
  }
 }
 function drawMap(p:RAPIER.Vector,q:RAPIER.Rotation){
  ctx.drawImage(base,0,0)
  if(camp){
   for(const t of camp.tents){
    const mx=((valley?-1:1)*t.x/SIZE+.5)*180,my=(.5-t.z/SIZE)*180
    ctx.fillStyle='#e5dec9';ctx.strokeStyle='#243027';ctx.lineWidth=1.2
    ctx.beginPath();ctx.moveTo(mx,my-4.5);ctx.lineTo(mx+4.5,my+3.5);ctx.lineTo(mx-4.5,my+3.5);ctx.closePath();ctx.fill();ctx.stroke()
   }
   for(const f of camp.fires){
    const mx=((valley?-1:1)*f.x/SIZE+.5)*180,my=(.5-f.z/SIZE)*180
    ctx.fillStyle=f.lit?'#ff7b24':'#9d8e7c';ctx.strokeStyle='#243027';ctx.lineWidth=1
    ctx.beginPath();ctx.arc(mx,my,3.2,0,Math.PI*2);ctx.fill();ctx.stroke()
   }
  }
  const stop=freight?.target
  if(stop){
   const mx=((valley?-1:1)*stop.x/SIZE+.5)*180,my=(.5-stop.z/SIZE)*180,t=performance.now()/1000
   ctx.strokeStyle=freight!.cargo?'#8fe08a':'#ffc35a';ctx.lineWidth=2
   ctx.beginPath();ctx.arc(mx,my,5+2*Math.sin(t*4),0,Math.PI*2);ctx.stroke()
  }
  ctx.save();ctx.translate(((valley?-1:1)*p.x/SIZE+.5)*180,(.5-p.z/SIZE)*180);const v=V(0,0,1).applyQuaternion(new THREE.Quaternion(q.x,q.y,q.z,q.w));ctx.rotate(Math.atan2(valley?-v.x:v.x,v.z));ctx.fillStyle='#fff2c4';ctx.strokeStyle='#243027';ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore()
 }

 return drawMap
}