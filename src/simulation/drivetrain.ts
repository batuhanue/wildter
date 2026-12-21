// Engine → torque converter (auto) or clutch (manual) → gearbox → transfer case →
// centre/axle differentials → wheels. SI units, angular speeds in rad/s.
// The wheels own their spin (see tire.ts); the driveline reads their speeds each tick
// and returns the drive torque on every wheel, so slip feeds back into engine rpm.

export const RPM=30/Math.PI
export const train={
 version:1,
 // Engine: full-load torque curve, inertia, friction (engine braking), idle and limiter.
 curve:[[600,150],[850,175],[2000,235],[3500,265],[4700,235],[5700,170],[6100,0]] as [number,number][],
 engineInertia:.22,idle:850,limiter:5950,stallRpm:420,frictionNm:[14,.011],
 // Gearbox and final drive.
 ratios:[3.9,2.28,1.51,1.05,.81],reverse:3.65,final:4.1,low:2.35,efficiency:.88,
 // Torque converter: K factor (rad/s per sqrt(Nm)), stall torque ratio, coupling point, lock-up.
 k:13.5,stallRatio:2.1,coupling:.86,lockGear:3,lockNm:620,lockStiffness:55,
 // Manual auto-clutch: capacity and engagement window (rpm).
 clutchNm:520,clutchStiffness:45,biteRpm:[950,1450] as [number,number],
 // Shift timing (s) and automatic schedule (rpm at closed/open throttle).
 shiftTime:.32,clutchOpen:.12,minHold:.9,upRpm:[1900,4700] as [number,number],downRpm:[1150,2300] as [number,number],kickdownRpm:4300,
 // Locked differentials: torque per rad/s of speed difference, and the cap.
 lockRate:70,lockCapNm:2600,wheelInertia:2.8,
 substeps:6
}
// Misfire: a worn carbureted V8 skips a few firings now and then, more often when lugged
// (high load at low rpm). Most cylinders lose their charge for a moment, the rpm dips and
// the unburnt mixture leaves as a dark puff (exhaust.ts) and a stutter (audioVoice.ts).
export const MISFIRE={perMinute:1.4,lugging:3,cut:.35,seconds:[.09,.28] as [number,number]}
export type Transmission='auto'|'manual'
export type Range='2H'|'4H'|'4L'
const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v))
const smooth=(a:number,b:number,x:number)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}

export function fullLoad(rpm:number){
 const c=train.curve
 if(rpm<=c[0][0])return c[0][1]*clamp(rpm/c[0][0],0,1)
 for(let i=1;i<c.length;i++)if(rpm<=c[i][0]){
  const [a,ta]=c[i-1],[b,tb]=c[i]
  return ta+(tb-ta)*(rpm-a)/(b-a)
 }
 return 0
}
export function friction(rpm:number){return rpm>0?train.frictionNm[0]+train.frictionNm[1]*rpm:0}

export class Drivetrain{
 mode:Transmission='auto'
 range:Range='4H'
 /** Gear: -1 reverse, 0 neutral, 1..5 forward. */
 gear=0
 /** Gear the box is moving into while a shift is in progress. */
 target=0
 shiftClock=0
 holdClock=0
 omegaE=train.idle/RPM
 running=true
 stalled=false
 /** Driver toggles: differential locks. In 4H/4L the centre is locked (part-time 4WD). */
 lockFront=false
 lockRear=false
 // Telemetry
 converterSlip=0
 clutch=1
 lockup=false
 engineNm=0
 turbineNm=0
 limiter=false
 /** Seconds left on the current misfire, and how many there have been. */
 misfire=0
 misfires=0
 /** Misfires per minute at normal load; 0 (the default) keeps physics tests repeatable. */
 misfireRate=0
 private seed=0x2545f491
 private rand(){this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0;return this.seed/4294967296}
 get rpm(){return this.omegaE*RPM}
 ratio(gear=this.gear){
  const g=gear<0?-train.reverse:gear===0?0:train.ratios[gear-1]
  return g*train.final*(this.range==='4L'?train.low:1)
 }
 reset(){this.gear=this.target=0;this.shiftClock=this.holdClock=0;this.omegaE=train.idle/RPM;this.stalled=false}
 /** Manual request (or the auto box): start a timed shift into `gear`. */
 shift(gear:number){
  gear=clamp(Math.round(gear),-1,train.ratios.length)
  if(gear===this.target)return
  this.target=gear
  this.shiftClock=gear===0||this.gear===0?.05:train.shiftTime
 }
 up(){this.shift(this.target===-1?0:this.target+1)}
 down(){this.shift(this.target-1)}
 private schedule(throttle:number,brake:number,shaftOmega:number,speed:number){
  // Direction: drive forward or reverse from standstill, never against the roll.
  const stopped=Math.abs(speed)<.6
  if((stopped||this.target===0)&&throttle<-.05&&this.target>=0)return this.shift(-1)
  if((stopped||this.target===0)&&throttle>.05&&this.target<=0)return this.shift(1)
  if(this.target<1||this.shiftClock>0||this.holdClock>0)return
  const t=Math.abs(throttle)
  const rpmIn=(g:number)=>Math.abs(shaftOmega*this.ratio(g))*RPM
  const up=train.upRpm[0]+(train.upRpm[1]-train.upRpm[0])*t
  const down=train.downRpm[0]+(train.downRpm[1]-train.downRpm[0])*t
  const g=this.target
  if(g<train.ratios.length&&rpmIn(g)>up&&rpmIn(g+1)>down+150&&brake<.1)this.shift(g+1)
  else if(g>1&&rpmIn(g)<down)this.shift(g-1)
  // Kickdown: flooring it drops a gear while the lower one stays under the kickdown rpm.
  else if(g>1&&t>.92&&rpmIn(g-1)<train.kickdownRpm&&this.mode==='auto'&&rpmIn(g)<train.upRpm[1]*.62)this.shift(g-1)
 }
 /**
  * Advance one fixed tick. `wheels` are wheel spin rates (rad/s, + forward) FL, FR, RL, RR.
  * Returns drive torque at each wheel (Nm).
  */
 /** Converter (auto) or auto-clutch (manual) torque: [impeller, turbine, engagement, slip]. */
 private couple(we:number,wt:number,gas:number,running:boolean,auto:boolean,rpm:number):[number,number,number,number]{
  if(auto){
   // Hydrodynamic converter: capacity from impeller speed, torque multiplied at low speed ratio.
   const sr=we>1?wt/we:1
   let Ti=0,Tt=0
   if(sr<1){
    const cap=(we/train.k)**2*clamp((1-sr)/(1-train.coupling*.9),0,1)
    const tr=sr<train.coupling?train.stallRatio+(1-train.stallRatio)*clamp(sr,0,1)/train.coupling:1
    Ti=cap;Tt=cap*tr
   }else{
    // Overrun: the turbine drives the engine (engine braking through the fluid).
    const cap=(wt/train.k)**2*clamp((sr-1)*6,0,1)*.7
    Ti=-cap;Tt=-cap
   }
   this.lockup=this.gear>=train.lockGear&&sr>.82&&gas<.95
   if(this.lockup){const lk=clamp(train.lockStiffness*(we-wt),-train.lockNm,train.lockNm);Ti+=lk;Tt+=lk}
   return [Ti,Tt,1,1-Math.min(1,Math.abs(sr))]
  }
  // Auto-clutch: bites with rpm from standstill, opens before the engine stalls.
  const launch=smooth(train.biteRpm[0],train.biteRpm[1],rpm)
  const rolling=smooth(train.biteRpm[0]*.8,train.biteRpm[1],Math.abs(wt)*RPM)
  const engage=running?Math.max(launch*(gas>.02||Math.abs(wt)*RPM>train.biteRpm[0]?1:0),rolling*(rpm>train.biteRpm[0]*.75?1:0)):1
  const cap=train.clutchNm*engage
  const T=clamp(train.clutchStiffness*(we-wt),-cap,cap)
  return [T,T,engage,0]
 }
 step(dt:number,throttleIn:number,brake:number,wheels:number[],speed:number,running:boolean,road=0,lab=false){
  // Starter catch: the engine fires at a fast idle.
  if(running&&!this.running){this.omegaE=Math.max(this.omegaE,1000/RPM);this.stalled=false}
  this.running=running
  const auto=this.mode==='auto'
  const front=this.range!=='2H'
  // Shaft speed behind the gearbox: centre locked in 4H/4L, open axles average their wheels.
  const rearShaft=(wheels[2]+wheels[3])/2,frontShaft=(wheels[0]+wheels[1])/2
  const shaft=front?(rearShaft+frontShaft)/2:rearShaft
  if(auto)this.schedule(throttleIn,brake,shaft,speed)
  // Throttle: in reverse the pedal is S; in manual S is the brake.
  let gas=auto?(this.target<0?Math.max(0,-throttleIn):Math.max(0,throttleIn)):Math.max(0,throttleIn)
  if(!running)gas=0
  if(this.holdClock>0)this.holdClock-=dt
  if(this.shiftClock>0){
   this.shiftClock-=dt
   if(this.shiftClock<=0){this.gear=this.target;this.holdClock=train.minHold}
  }
  const shifting=this.shiftClock>0
  if(!running)this.misfire=0
  else if(this.misfire>0)this.misfire=Math.max(0,this.misfire-dt)
  else{
   const lug=gas>.3&&this.rpm<1700?MISFIRE.lugging:1
   if(this.rand()<dt*this.misfireRate/60*lug){
    const [a,b]=MISFIRE.seconds
    this.misfire=a+(b-a)*this.rand();this.misfires++
   }
  }
  // Lab owns the engine and axle integration. Keep ignition, misfires and shift timing.
  if(lab)return [0,0,0,0]
  const G=this.ratio(),eta=train.efficiency
  const h=dt/train.substeps
  let out=0,clutchSum=0,slipSum=0,engSum=0
  this.limiter=false
  for(let s=0;s<train.substeps;s++){
   const we=this.omegaE,rpm=we*RPM
   // Idle governor keeps the engine alive; the limiter cuts fuel.
   const idle=running?clamp((train.idle-rpm)/250,0,1)*.35:0
   let fuel=Math.max(gas,idle)
   if(rpm>train.limiter){fuel=0;this.limiter=true}
   if(this.misfire>0)fuel*=MISFIRE.cut
   const Te=running?fuel*fullLoad(rpm)-friction(rpm)*(1-fuel*.6):-friction(Math.max(rpm,300))*2
   // Gearbox input speed as seen from the wheels.
   const wt=shaft*G
   let Ti=0,Tt=0
   if(G!==0&&!shifting){
    const c=this.couple(we,wt,gas,running,auto,rpm)
    Ti=c[0];Tt=c[1];clutchSum+=c[2];slipSum+=c[3]
   }
   this.omegaE=Math.max(0,we+(Te-Ti)*h/train.engineInertia)
   engSum+=Te
   out+=Tt
  }
  this.engineNm=engSum/train.substeps
  this.turbineNm=out/train.substeps
  this.clutch=auto?(shifting||G===0?0:1):clutchSum/train.substeps
  this.converterSlip=slipSum/train.substeps
  // Stall: a running engine dragged below its stall speed dies.
  if(running&&this.omegaE*RPM<train.stallRpm&&G!==0){this.stalled=true}
  if(!running)this.omegaE=Math.max(0,this.omegaE-dt*40)
  // Wheel torque: through the box and final drive, then split.
  // Implicit coupling: the converter/clutch torque falls as the wheels speed up. Taken
  // explicitly at 60 Hz through a 37:1 low range it would ring, so scale it by the
  // backward-Euler factor 1/(1 + D G^2 dt / I) with D = -dTt/dwt and I the driven wheels.
  let total=this.turbineNm*G*eta
  if(G!==0&&!shifting){
   const wt=shaft*G,d=Math.max(1e-3,Math.abs(wt)*.002+.05)
   const D=Math.max(0,-(this.couple(this.omegaE,wt+d,gas,running,auto,this.rpm)[1]-this.couple(this.omegaE,wt-d,gas,running,auto,this.rpm)[1])/(2*d))
   const inertia=train.wheelInertia*(front?4:2)
   // Road torque on the driven wheels (last tick): when the tyres hold, the wheels cannot
   // run away and the full torque goes through; only free spin is damped.
   const k=D*G*G*eta*dt/inertia
   total=(total-k*road)/(1+k)
  }
  const T=[0,0,0,0]
  const axle=(t:number,l:number,r:number,locked:boolean)=>{
   // Open: equal torque, the weaker wheel sets the limit. Locked: speed difference moves torque.
   let a=t/2,b=t/2
   if(locked){const k=clamp(train.lockRate*(wheels[r]-wheels[l]),-train.lockCapNm,train.lockCapNm);a+=k/2;b-=k/2}
   T[l]+=a;T[r]+=b
  }
  if(front){
   // Part-time 4WD: rigid centre. Bias torque from the faster axle to the slower one.
   const k=clamp(train.lockRate*1.5*(frontShaft-rearShaft),-train.lockCapNm,train.lockCapNm)
   axle(total/2-k/2,0,1,this.lockFront)
   axle(total/2+k/2,2,3,this.lockRear)
  }else axle(total,2,3,this.lockRear)
  return T
 }
}
