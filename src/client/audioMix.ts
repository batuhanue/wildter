import type {Drive} from '../simulation/drive.ts'
import type {Phase} from '../simulation/ignition.ts'
export const tune={idle:900,drive:1500,heavy:.74,min:.85,max:1.25}
const clamp=(n:number,l=0,h=1)=>Math.max(l,Math.min(h,n))
export function telemetry(d:Drive,phase:Phase,cabin:boolean){
 const grounded=d.wheels.filter(w=>w.contact)
 return {phase,cabin,rpm:phase==='RUNNING'?d.rpm:0,throttle:Math.abs(d.throttle),
  load:clamp(Math.abs(d.engineTorqueNm)/265),gear:d.gear==='R'?-1:d.gear==='D'?d.ratio:0,
  speed:d.speed,brake:d.brake,contact:grounded.length/4,
  gravel:grounded.filter(w=>w.terrain?.kind==='gravel'||(!w.terrain&&w.surface==='Çakıl')).length/4}
}
export type State=ReturnType<typeof telemetry>
export function mix(s:State,ok:Set<string>){
 const weights:Record<string,number>={}
 if(![s.rpm,s.speed,s.gear,s.brake,s.contact,s.gravel,s.throttle,s.load].every(Number.isFinite)||
    s.rpm<0||s.rpm>16000||Math.abs(s.speed)>150||!Number.isInteger(s.gear)||s.gear< -1||s.gear>5||
    [s.brake,s.contact,s.throttle,s.load,s.gravel].some(x=>x<0||x>1)||s.gravel>s.contact)return weights
 const speed=Math.abs(s.speed)
 if(ok.has('road_gravel')&&s.gravel>0&&speed>.15)weights.road_gravel=s.gravel*clamp((speed-.15)/10)
 if(s.phase!=='RUNNING')return weights
 const alt=s.gear===-1&&s.speed<-.25?'engine_reverse':
  s.cabin&&ok.has('engine_drive_interior')?'engine_drive_interior':
  s.load>tune.heavy&&ok.has('engine_heavy_load')?'engine_heavy_load':'engine_drive_exterior'
 const blend=ok.has(alt)?(alt==='engine_reverse'?clamp(speed/1.5):clamp((s.rpm-tune.idle)/(tune.drive-tune.idle))):0
 const gain=.56+.21*s.throttle+.23*s.load
 if(blend<1)weights.engine_idle=(1-blend)*gain
 if(blend>0)weights[alt]=blend*gain
 return weights
}
export function pitch(id:string,s:State){
 return id==='road_gravel'?clamp(.8+Math.abs(s.speed)/35,.8,1.2):
 clamp(1+(s.rpm-(id==='engine_idle'?850:1900))/4500,tune.min,tune.max)
}
