export const WORLD_SCALE=1, GRAVITY=9.81, FIXED_DT=1/60
export const config={
 version:1, seed:84, grid:180, maxFrame:.15, budget:6,
 car:{mass:1550, half:[.89,.34,1.83], radius:.43, rest:.30,
 axles:[[-.94,-.13,1.25],[.94,-.13,1.25],[-.94,-.13,-1.25],[.94,-.13,-1.25]],
 stiffness:24,compression:4.4,relaxation:5,travel:.26,limit:11500,
 force:2350,brake:140,coast:2.6,maxSpeed:24,steer:.52,blend:.15},
 crate:{mass:35,half:[.52,.5,.52]}
} as const
export class FixedClock {
 tick=0
 dropped=0
 remainder=0
 peakBacklog=0
 pause(){this.dropped+=this.remainder;this.remainder=0}
 advance(dt:number,step:(tick:number)=>void){
  if(!Number.isFinite(dt)||dt<0)return
  this.dropped+=Math.max(0,dt-config.maxFrame)
  this.remainder+=Math.min(dt,config.maxFrame)
  const due=Math.floor((this.remainder+1e-10)/FIXED_DT)
  this.peakBacklog=Math.max(this.peakBacklog,due)
  this.remainder=Math.max(0,this.remainder-due*FIXED_DT)
  this.dropped+=Math.max(0,due-config.budget)*FIXED_DT
  for(let i=0;i<Math.min(due,config.budget);i++)step(this.tick++)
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
 actions=0
 clear(){this.keys.clear();this.pointers.clear();this.actions=0}
 read(tick:number){
  const down=(...codes:string[])=>Number(codes.some(c=>this.keys.has(c)||[...this.pointers.values()].includes(c)))
  const result=sanitize({throttle:down('KeyW','ArrowUp')-down('KeyS','ArrowDown'),
   steer:down('KeyA','ArrowLeft')-down('KeyD','ArrowRight'),brake:down('Space'),actions:this.actions},tick)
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

