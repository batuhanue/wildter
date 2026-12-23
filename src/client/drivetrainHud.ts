// Top-down drivetrain for the vehicle HUD, animated from the live simulation:
// the engine fan turns with rpm, the prop shafts spin with the wheels they drive, the
// differentials turn with their axle and show their spider gears working when the two
// sides run at different speeds, each tyre's tread rolls with its wheel, the front tyres
// steer, and torque glows along the path it takes. No panel behind it: dark outlines
// keep it readable over the scene.
import type {Game} from '../simulation/game.ts'
import {config} from '../simulation/core.ts'

const C={line:'#0b100dcc',metal:'#c9d2c6',dim:'#6b766e',power:'#ffd36a',hot:'#ff8a4c',slip:'#ff5d5d',grip:'#9fd47e',air:'#4a524d',brake:'#7fb7ff',lock:'#ffd36a'}
const TAU=Math.PI*2

export function drivetrainHud(canvas:HTMLCanvasElement){
 const dpr=devicePixelRatio||1,W=canvas.width,H=canvas.height
 canvas.style.width=W+'px';canvas.style.height=H+'px'
 canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr)
 const ctx=canvas.getContext('2d')!
 // Wheel order follows config.car.axles: +z is the front, +x the left.
 const slots=config.car.axles.map(([x,,z])=>({left:x>0,front:z>0}))
 const idx=(front:boolean,left:boolean)=>slots.findIndex(s=>s.front===front&&s.left===left)
 const FL=idx(true,true),FR=idx(true,false),RL=idx(false,true),RR=idx(false,false)
 const torque=[0,0,0,0]
 let fan=0,frontShaft=0,rearShaft=0,frontDiff=0,rearDiff=0,frontSpider=0,rearSpider=0,flow=0,last=0
 const R=config.car.radius

 // Outlined stroke: dark halo under a light line, so it reads on sky and on grass.
 const stroke=(draw:()=>void,color:string,width:number)=>{
  ctx.strokeStyle=C.line;ctx.lineWidth=width+2.5;ctx.beginPath();draw();ctx.stroke()
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();draw();ctx.stroke()
 }
 // A spinning shaft: light tube with dark bands that travel with its rotation.
 const shaft=(x1:number,y1:number,x2:number,y2:number,angle:number,k:number,on:boolean,w=4)=>{
  ctx.lineCap='round'
  stroke(()=>{ctx.moveTo(x1,y1);ctx.lineTo(x2,y2)},on?C.metal:C.dim,w)
  const len=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/len,uy=(y2-y1)/len,gap=7
  const phase=((angle/TAU*gap)%gap+gap)%gap
  ctx.strokeStyle='#26302a';ctx.lineWidth=1.4;ctx.lineCap='butt'
  for(let s=phase;s<len-1;s+=gap){
   const px=x1+ux*s,py=y1+uy*s
   ctx.beginPath();ctx.moveTo(px-uy*w*.5,py+ux*w*.5);ctx.lineTo(px+uy*w*.5,py-ux*w*.5);ctx.stroke()
  }
  if(on&&k>.03){
   ctx.strokeStyle=k>.75?C.hot:C.power;ctx.globalAlpha=Math.min(1,.25+k);ctx.lineWidth=w*.55;ctx.lineCap='round'
   ctx.setLineDash([3,6]);ctx.lineDashOffset=-flow*18;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
   ctx.setLineDash([]);ctx.globalAlpha=1
  }
 }
 // Differential: ring gear turning with the axle, spider gears turning with the
 // speed difference between the two sides.
 const diff=(x:number,y:number,ring:number,spider:number,locked:boolean,on:boolean)=>{
  ctx.beginPath();ctx.arc(x,y,9,0,TAU);ctx.fillStyle=C.line;ctx.fill()
  ctx.beginPath();ctx.arc(x,y,7.5,0,TAU);ctx.fillStyle=locked?'#6b5420':'#2a332d';ctx.fill()
  ctx.strokeStyle=locked?C.lock:on?C.metal:C.dim;ctx.lineWidth=1.6;ctx.stroke()
  ctx.strokeStyle=on?C.metal:C.dim;ctx.lineWidth=1
  for(let i=0;i<8;i++){const a=ring+i*TAU/8;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*5.6,y+Math.sin(a)*5.6);ctx.lineTo(x+Math.cos(a)*7.5,y+Math.sin(a)*7.5);ctx.stroke()}
  if(locked){ctx.fillStyle=C.lock;ctx.fillRect(x-3,y-1,6,2);ctx.fillRect(x-1,y-3,2,6);return}
  for(const s of [-1,1]){
   const cx=x,cy=y+s*2.6
   ctx.beginPath();ctx.arc(cx,cy,2,0,TAU);ctx.fillStyle='#3b463f';ctx.fill()
   ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(spider*s)*2,cy+Math.sin(spider*s)*2);ctx.strokeStyle=C.metal;ctx.stroke()
  }
 }

 let drawn:number[]=[]
 return (g:Game,now:number)=>{
  if(now-last<33)return
  const dt=Math.min(.1,(now-last)/1000);last=now
  const d=g.drive,t=d.train,w=d.wheels,running=g.ignition.phase==='RUNNING'||g.ignition.phase==='CATCHING'||g.ignition.phase==='CRANKING'
  const front=t.range!=='2H',rear=!front||d.center!=='fwd'
  const peak=Math.max(3000,...w.map(x=>Math.abs(x.requestedN)))
  w.forEach((x,i)=>{torque[i]+=(Math.min(1,Math.abs(x.requestedN)/peak)-torque[i])*Math.min(1,dt*10)})
  // Visual speeds are slowed (÷ ~8) so the motion stays readable at 30 fps.
  const slow=1/8,final=3.5
  fan+=d.rpm/60*TAU*dt*slow*.25
  const fAvg=(w[FL].omega+w[FR].omega)/2,rAvg=(w[RL].omega+w[RR].omega)/2
  rearShaft+=(rear?rAvg:0)*final*dt*slow
  frontShaft+=(front?fAvg*final:0)*dt*slow
  rearDiff+=rAvg*dt*slow*2;frontDiff+=fAvg*dt*slow*2
  rearSpider+=(w[RL].omega-w[RR].omega)*dt*slow*4;frontSpider+=(w[FL].omega-w[FR].omega)*dt*slow*4
  flow=(flow+dt*(.6+d.rpm/1200))%1

  // A truck at rest with its engine off gives the same picture again: leave the one that is there.
  const glow=running&&torque.some(k=>k>.03)
  const state=[+running,+front,+rear,t.range==='4L'?1:0,+t.lockFront,+t.lockRear,+d.handbrake,fan,frontShaft,rearShaft,frontDiff,rearDiff,frontSpider,rearSpider,glow?flow:-1,
   ...torque,...w.flatMap((x,i)=>[x.rotation*4,x.length*20,+x.contact,+(x.length<.095),+(x.barN>120),x.slip*4,x.angle*4,+(d.tcBrake[i]>0)])]
  if(state.length===drawn.length&&state.every((v,i)=>Math.abs(v-drawn[i])<.004))return
  drawn=state
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H)
  const cx=W/2,fy=26,ry=H-26,ax=W/2-18,ey=fy+34,ty=ry-34
  const fK=front?Math.max(torque[FL],torque[FR]):0,rK=rear?Math.max(torque[RL],torque[RR]):0
  // Engine with its fan, gearbox to the transfer case.
  ctx.beginPath();ctx.roundRect(cx-11,ey-12,22,24,5);ctx.fillStyle=C.line;ctx.fill()
  ctx.beginPath();ctx.roundRect(cx-9.5,ey-10.5,19,21,4);ctx.fillStyle=running?'#3a4a3f':'#2a312c';ctx.fill()
  ctx.strokeStyle=running?C.metal:C.dim;ctx.lineWidth=1.3
  for(let i=0;i<4;i++){const a=fan+i*TAU/4;ctx.beginPath();ctx.moveTo(cx,ey);ctx.lineTo(cx+Math.cos(a)*7,ey+Math.sin(a)*7);ctx.stroke()}
  shaft(cx,ey+12,cx,ty-7,rearShaft+frontShaft,Math.max(fK,rK),running,5)
  ctx.beginPath();ctx.roundRect(cx-10,ty-8,20,16,4);ctx.fillStyle=C.line;ctx.fill()
  ctx.beginPath();ctx.roundRect(cx-8.5,ty-6.5,17,13,3);ctx.fillStyle=front?'#5a4a1c':'#2a332d';ctx.fill()
  ctx.fillStyle=front?C.lock:C.metal;ctx.font='700 8px system-ui';ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.fillText(rear?t.range:"F",cx,ty+.5)
  // Prop shafts: front (idle in 2H) and rear.
  shaft(cx,ty-8,cx,fy+9,frontShaft,fK,front&&running)
  shaft(cx,ty+8,cx,ry-9,rearShaft,rK,running&&rear)
  // Half shafts, differentials.
  for(const isFront of [true,false]){
   const y=isFront?fy:ry,l=isFront?FL:RL,r=isFront?FR:RR,on=running&&(isFront?front:rear)
   shaft(cx-9,y,cx-ax+7,y,w[l].rotation,torque[l],on,3.2)
   shaft(cx+9,y,cx+ax-7,y,w[r].rotation,torque[r],on,3.2)
   diff(cx,y,isFront?frontDiff:rearDiff,isFront?frontSpider:rearSpider,isFront?t.lockFront:t.lockRear,on)
  }
  // End elevations in the outer margins. Both axles viewed along the car,
  // left on screen = driver's left. Magnify stroke for the small mobile canvas.
  for(const frontView of [true,false]){
   const l=frontView?FL:RL,r=frontView?FR:RR
   const base=frontView?2:H-23
   const end=(i:number)=>base+6+15*Math.max(0,Math.min(1,w[i].length/(d.axles?.length ? .46 : config.car.rest)))
   const yl=end(l),yr=end(r)
   ctx.save()
   ctx.lineCap='round'
   const line=(x:number,y:number,a:number,b:number,color:string,width:number)=>{
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b)
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()
   }
   for(const [ink,width] of [[C.line,5],[C.metal,1.8]] as const){
    line(cx-22,base,cx+22,base,ink,width)
    line(cx-24,yl,cx+24,yr,ink,width)
   }
   for(const [side,i] of [[-1,l],[1,r]]){
    const x=cx+side*17,y=end(i)+(end(i===l?r:l)-end(i))*7/48
    const color=!w[i].contact?C.air:w[i].length<.095?C.slip:w[i].barN>120?C.power:C.grip
    const dy=(y-base)/6
    ctx.beginPath();ctx.moveTo(x,base)
    for(let n=1;n<=6;n++)ctx.lineTo(x+(n===6?0:n%2?3:-3),base+n*dy)
    ctx.strokeStyle=C.line;ctx.lineWidth=4;ctx.stroke()
    ctx.strokeStyle=color;ctx.lineWidth=1.6;ctx.stroke()
    line(x-side*8,base,x-side*8,y+(end(i===l?r:l)-end(i))*8/48,C.brake,2)
   }
   ctx.restore()
  }
  // Tyres: tread rolls with the wheel; colour is grip → slip, dark in the air; blue edge
  // when ATC or the handbrake brakes it; front tyres turn with the steering.
  w.forEach((x,i)=>{
   const s=slots[i],px=cx+(s.left?-ax:ax),py=s.front?fy:ry
   const slip=Math.min(1,Math.abs(x.slip)/.5)
   ctx.save();ctx.translate(px,py);if(s.front)ctx.rotate(-x.angle)
   ctx.beginPath();ctx.roundRect(-7.5,-14,15,28,4);ctx.fillStyle=C.line;ctx.fill()
   ctx.beginPath();ctx.roundRect(-6,-12.5,12,25,3)
   ctx.fillStyle=!x.contact?C.air:slip>.35?C.slip:mix(C.grip,C.slip,slip/.35);ctx.fill()
   ctx.save();ctx.clip()
   const gap=5,off=(((-x.rotation*R)*12)%gap+gap)%gap
   ctx.strokeStyle='#1c241fb0';ctx.lineWidth=1.6
   for(let yy=-12.5-gap+off;yy<13;yy+=gap){ctx.beginPath();ctx.moveTo(-6,yy);ctx.lineTo(6,yy+1.5);ctx.stroke()}
   ctx.restore()
   const braking=d.tcBrake[i]>0||d.handbrake&&!s.front
   if(braking){ctx.strokeStyle=C.brake;ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-6,-12.5,12,25,3);ctx.stroke()}
   ctx.restore()
  })
 }
}
function mix(a:string,b:string,k:number){
 const p=(s:string)=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))
 const A=p(a),B=p(b)
 return '#'+A.map((v,i)=>Math.round(v+(B[i]-v)*k).toString(16).padStart(2,'0')).join('')
}
