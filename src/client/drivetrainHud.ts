// Top-down drivetrain diagram for the vehicle HUD, drawn every frame from the live
// simulation: engine → gearbox → transfer case → front/rear shafts → differentials →
// wheels. Shafts glow with the torque they carry (off in 2H for the front), wheels show
// ground contact, slip and ATC braking, and the diffs show when they are locked.
import type {Game} from '../simulation/game.ts'
import {config} from '../simulation/core.ts'

const C={dim:'#55625a',shaft:'#9fb3a4',power:'#ffd36a',hot:'#ff8a4c',slip:'#ff5d5d',grip:'#a9d98a',air:'#3a433e',brake:'#7fb7ff',lock:'#ffd36a',text:'#e8ecdf'}

export function drivetrainHud(canvas:HTMLCanvasElement){
 const dpr=Math.min(2,devicePixelRatio||1),W=canvas.width,H=canvas.height
 canvas.style.width=W+'px';canvas.style.height=H+'px'
 canvas.width=W*dpr;canvas.height=H*dpr
 const ctx=canvas.getContext('2d')!
 // Wheel order in the simulation follows config.car.axles: +z is the front, +x the left.
 const slots=config.car.axles.map(([x,,z])=>({left:x>0,front:z>0}))
 const smooth=[0,0,0,0]
 let flow=0,last=0
 return (g:Game,now:number)=>{
  if(now-last<33)return
  const dt=Math.min(.1,(now-last)/1000);last=now
  const d=g.drive,t=d.train,running=g.ignition.phase==='RUNNING'
  const front=t.range!=='2H'
  // Torque share per wheel, 0..1, eased so the glow does not flicker.
  const peak=Math.max(1,...d.wheels.map(w=>Math.abs(w.requestedN)))
  d.wheels.forEach((w,i)=>{smooth[i]+=(Math.min(1,Math.abs(w.requestedN)/Math.max(peak,3000))-smooth[i])*Math.min(1,dt*10)})
  const total=smooth.reduce((a,b)=>a+b,0)
  flow=(flow+dt*(1+d.rpm/900)*(total>.05?1:0))%1

  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H)
  const cx=W/2,fy=34,ry=H-40,ax=W/2-30
  const line=(x1:number,y1:number,x2:number,y2:number,k:number,on:boolean,w=4)=>{
   ctx.lineCap='round'
   ctx.strokeStyle=on?C.shaft:C.dim;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
   if(on&&k>.02){
    // Moving dashes: direction of power flow, brightness with torque.
    ctx.strokeStyle=k>.75?C.hot:C.power;ctx.globalAlpha=.35+.65*k;ctx.lineWidth=w-1
    ctx.setLineDash([5,7]);ctx.lineDashOffset=-flow*24;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
    ctx.setLineDash([]);ctx.globalAlpha=1
   }
  }
  const frontK=front?Math.max(smooth[slots.findIndex(s=>s.front&&s.left)],smooth[slots.findIndex(s=>s.front&&!s.left)]):0
  const rearK=Math.max(smooth[slots.findIndex(s=>!s.front&&s.left)],smooth[slots.findIndex(s=>!s.front&&!s.left)])
  // Engine and gearbox block, transfer case in the middle.
  const ey=fy+36,ty=ry-40
  ctx.fillStyle=running?'#2f3d35':'#252b28';ctx.strokeStyle=running?C.shaft:C.dim;ctx.lineWidth=1.5
  ctx.beginPath();ctx.roundRect(cx-15,ey-14,30,28,5);ctx.fill();ctx.stroke()
  ctx.fillStyle=running?C.text:C.dim;ctx.font='600 9px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText('V8',cx,ey)
  line(cx,ey+14,cx,ty-9,Math.max(frontK,rearK),running,5)
  ctx.beginPath();ctx.roundRect(cx-13,ty-9,26,18,4);ctx.fillStyle='#27322c';ctx.fill();ctx.strokeStyle=front?C.lock:C.shaft;ctx.stroke()
  ctx.fillStyle=C.text;ctx.fillText(t.range,cx,ty+.5)
  // Shafts to the axles.
  line(cx,ty-9,cx,fy+8,frontK,front&&running)
  line(cx,ty+9,cx,ry-8,rearK,running)
  // Axles and differentials.
  for(const isFront of [true,false]){
   const y=isFront?fy:ry,locked=isFront?t.lockFront:t.lockRear,driven=running&&(isFront?front:true)
   const l=slots.findIndex(s=>s.front===isFront&&s.left),r=slots.findIndex(s=>s.front===isFront&&!s.left)
   line(cx-8,y,cx-ax+9,y,smooth[l],driven,3.5)
   line(cx+8,y,cx+ax-9,y,smooth[r],driven,3.5)
   ctx.beginPath();ctx.arc(cx,y,8,0,Math.PI*2)
   ctx.fillStyle=locked?'#5a4a1c':'#27322c';ctx.fill()
   ctx.strokeStyle=locked?C.lock:driven?C.shaft:C.dim;ctx.lineWidth=locked?2.5:1.5;ctx.stroke()
   if(locked){ctx.fillStyle=C.lock;ctx.font='700 8px system-ui';ctx.fillText('⊕',cx,y+.5)}
  }
  // Wheels: grip green, slipping red, in the air dark, ATC braking blue edge; steer angle on the front.
  d.wheels.forEach((w,i)=>{
   const s=slots[i],x=cx+(s.left?-ax:ax),y=s.front?fy:ry
   const slip=Math.min(1,Math.abs(w.slip)/.5)
   ctx.save();ctx.translate(x,y);if(s.front)ctx.rotate(-w.angle*1.4)
   ctx.beginPath();ctx.roundRect(-7,-15,14,30,4)
   ctx.fillStyle=!w.contact?C.air:slip>.35?C.slip:mix(C.grip,C.slip,slip/.35)
   ctx.globalAlpha=w.contact?.55+.45*Math.max(smooth[i],.3):1;ctx.fill();ctx.globalAlpha=1
   const braking=d.tcBrake[i]>0||g.drive.handbrake&&!s.front
   ctx.strokeStyle=braking?C.brake:'#0d1411';ctx.lineWidth=braking?2.5:1.2;ctx.stroke()
   ctx.restore()
  })
  // Legend line under the diagram.
  ctx.font='600 9px system-ui';ctx.textAlign='center';ctx.fillStyle='#b8c4b4'
  const locks=t.lockFront&&t.lockRear?'ÖN+ARKA KİLİT':t.lockRear?'ARKA KİLİT':t.lockFront?'ÖN KİLİT':'AÇIK DİFERANSİYEL'
  ctx.fillText((front?'4×4 · ':'4×2 · ')+locks,cx,H-10)
 }
}
function mix(a:string,b:string,k:number){
 const p=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
 const A=p(a),B=p(b)
 return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*k).toString(16).padStart(2,'0')).join('')
}
