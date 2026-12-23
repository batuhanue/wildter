export const WORLD_SCALE=1, GRAVITY=9.81, FIXED_DT=1/60
export const config={
 version:2, seed:84, grid:180, maxFrame:.15, budget:6,
 car:{mass:1550, half:[.90,.32,1.83], radius:.43, rest:.30,
 axles:[[-.81,-.13,1.25],[.81,-.13,1.25],[-.81,-.13,-1.25],[.81,-.13,-1.25]],
 stiffness:24,compression:4.4,relaxation:5,travel:.26,limit:11500,
 width:.30,linear:.04,angular:.45,roof:120,steer:.54,blend:.15},
 crate:{mass:35,half:[.52,.5,.52]}
} as const
export class FixedClock {
 tick=0
 dropped=0
 remainder=0
 peakBacklog=0
 pause(){this.dropped+=this.remainder;this.remainder=0}
 // A stall longer than one frame's budget is caught up over the next frames: the time waits in
 // `remainder` instead of being thrown away. Only what goes past maxFrame is lost, and counted.
 advance(dt:number,step:(tick:number)=>void){
  if(!Number.isFinite(dt)||dt<0)return
  const owed=this.remainder+dt
  this.remainder=Math.min(owed,config.maxFrame+FIXED_DT)
  this.dropped+=owed-this.remainder
  const due=Math.floor((this.remainder+1e-10)/FIXED_DT),now=Math.min(due,config.budget)
  this.peakBacklog=Math.max(this.peakBacklog,due)
  this.remainder=Math.max(0,this.remainder-now*FIXED_DT)
  for(let i=0;i<now;i++)step(this.tick++)
 }
}
/** Which screen refreshes to draw for a chosen frame rate. Frames are due on a fixed calendar, so a late
 *  one does not push the rest back: 60 stays 60 on a 90, 120 or 144 Hz screen. A screen that is no
 *  faster than the chosen rate gets every refresh. */
export class FrameGate {
 private next=0
 private last=NaN
 private seen=0
 private readonly gaps=new Float64Array(15)
 /** Median refresh interval of the screen, ms; 0 until fifteen refreshes have been seen. */
 beat=0
 reset(){this.next=0;this.last=NaN}
 due(now:number,fps:number){
  const gap=now-this.last,period=1000/fps
  this.last=now
  if(gap>0&&gap<100){
   this.gaps[this.seen++]=gap
   if(this.seen===this.gaps.length){this.seen=0;this.beat=this.gaps.sort()[this.gaps.length>>1]}
  }
  const beat=this.beat
  if(!beat||beat>period*.95||!(Math.abs(now-this.next)<period*4)){this.next=now+period;return true}
  if(now<this.next-beat*.25)return false
  const missed=Math.floor(Math.max(0,now-this.next)/period),late=now-this.next-missed*period
  this.next+=(1+missed)*period
  // The rate divides the refresh rate: lean on the screen's own clock, or a 59.94 Hz panel would
  // slip one refresh every few seconds.
  if(Math.abs(Math.round(period/beat)*beat-period)<period*.04)this.next+=late*.1
  return true
 }
}
export const Action={reset:1,camera:2,map:4,debug:8} as const
export type InputFrame={tick:number,throttle:number,steer:number,brake:number,actions:number}
const clamp=(v:unknown,min=-1)=>typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(1,v)):0
export function sanitize(input:Partial<InputFrame>|null,tick:number):InputFrame{
 const a=input?.actions
 return {tick,throttle:clamp(input?.throttle),steer:clamp(input?.steer),brake:clamp(input?.brake,0),
 actions:typeof a==='number'&&Number.isInteger(a)&&a>=0&&a<=15?a:0}
}
export class InputState {
 keys=new Set<string>()
 pointers=new Map<number,string>()
 touchSteer:number|null=null
 actions=0
 clear(){this.keys.clear();this.pointers.clear();this.touchSteer=null;this.actions=0;this.pedal=0}
 // Keyboard pedal: W/S ramp the pedal (≈0.8 s to full) so the throttle can be held part-way;
 // Shift+W/S gives full pedal at once. Releasing drops it quickly.
 pedal=0
 // Gamepad (W3C standard mapping). The client maps buttons to actions; driving axes are
 // read here so a replay sees the same analog values the truck did.
 pad={throttle:0,steer:0,brake:0,active:false,connected:false,id:'',
  axes:[0,0,0,0],buttons:[] as number[],pressed:[] as number[],released:[] as number[]}
 private padPrev:boolean[]=[]
 static dead(v:number,d=.14){return Math.abs(v)<d?0:(v-Math.sign(v)*d)/(1-d)}
 gamepad(){
  const pads=typeof navigator!=='undefined'&&navigator.getGamepads?navigator.getGamepads():[]
  return [...pads].find(p=>p&&p.connected&&p.mapping==='standard')??[...pads].find(p=>p&&p.connected)??null
 }
 poll(){
  const g=this.gamepad(),pad=this.pad
  pad.pressed=[];pad.released=[]
  if(!g){pad.connected=pad.active=false;pad.throttle=pad.steer=pad.brake=0;this.padPrev=[];return}
  const dead=InputState.dead,v=(i:number)=>g.buttons[i]?.value??0
  pad.connected=true;pad.id=g.id
  pad.axes=[0,1,2,3].map(i=>dead(g.axes[i]??0))
  pad.buttons=g.buttons.map(b=>b.value)
  const rt=v(7),lt=v(6)
  pad.throttle=dead(rt,.04)-dead(lt,.04)
  pad.steer=-pad.axes[0]
  pad.brake=v(1)>.5?1:0
  g.buttons.forEach((b,i)=>{
   if(b.pressed&&!this.padPrev[i])pad.pressed.push(i)
   if(!b.pressed&&this.padPrev[i])pad.released.push(i)
   this.padPrev[i]=b.pressed
  })
  if(rt>.04||lt>.04||pad.axes.some(a=>a!==0)||pad.pressed.length)pad.active=true
 }
 // Light rumble: strong motor for impacts, weak motor for wheel spin.
 rumble(strong:number,weak:number,ms=120){
  const g=this.gamepad() as (Gamepad&{vibrationActuator?:{playEffect?:(t:string,o:object)=>Promise<unknown>}})|null
  if(!g||strong+weak<.03)return
  g.vibrationActuator?.playEffect?.('dual-rumble',{duration:ms,strongMagnitude:Math.min(1,strong),weakMagnitude:Math.min(1,weak)})?.catch?.(()=>{})
 }
 read(tick:number,dt=1/60){
  const down=(...codes:string[])=>Number(codes.some(c=>this.keys.has(c)||[...this.pointers.values()].includes(c)))
  const target=down('KeyW','ArrowUp')-down('KeyS','ArrowDown')
  const full=down('ShiftLeft','ShiftRight')
  if(target===0)this.pedal=Math.abs(this.pedal)<dt*5?0:this.pedal-Math.sign(this.pedal)*dt*5
  else if(full)this.pedal=target
  else{if(Math.sign(this.pedal)===-target)this.pedal=0;this.pedal=Math.max(-1,Math.min(1,this.pedal+target*dt*1.25))}
  const keyboard=target!==0||down('KeyA','ArrowLeft','KeyD','ArrowRight','Space')>0
  const usePad=this.pad.active&&!keyboard
  const result=sanitize({throttle:usePad?this.pad.throttle:this.pedal,
   steer:this.touchSteer??(usePad?this.pad.steer:down('KeyA','ArrowLeft')-down('KeyD','ArrowRight')),
   brake:Math.max(down('Space'),usePad?this.pad.brake:0),actions:this.actions},tick)
  this.actions=0
  return result
 }
}
export type Entity={id:string,kind:'vehicle'|'crate',handle:number}
export class EntityRegistry {
 entries=new Map<string,Entity>()
 add(entity:Entity){
  if(this.entries.has(entity.id))throw Error('Duplicate entity '+entity.id)
  this.entries.set(entity.id,entity)
 }
}
export type Snapshot={tick:number,seed:number,version:number,bodies:{id:string,position:number[],rotation:number[],velocity:number[]}[]}

