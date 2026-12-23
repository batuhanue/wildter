// WILDTER Vehicle Dynamics Lab. SI units, FL FR RL RR. Pure reference mode and Rapier adapter share the solver.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),lerp=(a,b,t)=>a+(b-a)*t,rad=180/Math.PI,V=(x,y,z)=>[x,y,z],add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),length=a=>Math.hypot(...a),norm=a=>mul(a,1/(length(a)||1)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sum=a=>a.reduce((s,x)=>s+x,0),fmt=(v,d=1)=>Number(v||0).toFixed(d);
const P={g:9.81,ms:1500,ma:170,m:1840,Ip:2050,Ir:880,Ia:81,Iz:2950,Iw:3.8,Ie:.42,wb:2.7,L:2.7,half:.81,R:.43,body0:1,axle0:.393,dt:1/480,final:4.1};
const names=['ÖN SOL','ÖN SAĞ','ARKA SOL','ARKA SAĞ'],colors=['#b6e894','#71b9e3','#f6bd72','#e2789b'],side=[1,-1,1,-1],ax=[0,0,1,1],axleX=[1.35,-1.35],XY=[[1.35,.81],[1.35,-.81],[-1.35,.81],[-1.35,-.81]],gears={'-1':-3.6,0:0,1:3.8,2:2.25,3:1.45,4:1,5:.79};
let q
function smooth(x){x=clamp(x,0,1);return x*x*(3-2*x)}
function hump(x,start,width){return smooth((x-start)/(.32*width))*smooth((start+width-x)/(.32*width))}
function capRamp(x,start,end){return clamp(x-start,0,end-start)}
function terrainBase(c,x,y){let h=c.height,lr=smooth((y+.40)/.80);switch(c.scenario){case'cross':return h*(hump(x,2.2,2.7)*lr+hump(x,5.0,2.7)*(1-lr)+hump(x,9,2.0)*lr);case'ditch':return -h*hump(x,2.2,2.6)*(lr*.8+.2)+h*.45*hump(x,5.6,2.3)*(1-lr);case'mud':return Math.tan(9/rad)*capRamp(x,1.8,10)+h*.24*hump(x,4,3)*lr;case'split':return Math.tan(7/rad)*capRamp(x,1.8,14)+h*.2*hump(x,4.5,3)*lr;case'ramp':return Math.tan(20/rad)*capRamp(x,2.2,2.2+Math.max(2,h*7));case'washboard':return h*.27*Math.sin((x-2)*Math.PI*2/1.15)*smooth((x-2)/1.2)*smooth((12-x)/1.2);default:return 0}}
function terrainMat(s,x,y){let sc=s.c.scenario;if(sc==='mud'&&x>1.2&&x<15)return 'mud';if(sc==='split'&&x>1.4&&x<15)return y<0?'ice':'rock';if(sc==='flat'||sc==='manual'||sc==='lift')return 'asphalt';if(sc==='ditch'&&x>2&&x<5)return 'gravel';return 'rock'}
const CELL=.30;function rut(s,x,y){let a=x/CELL,b=y/CELL,X=Math.floor(a),Y=Math.floor(b),u=a-X,v=b-Y,g=(i,j)=>s.ruts.get(i+','+j)||0;return lerp(lerp(g(X,Y),g(X+1,Y),u),lerp(g(X,Y+1),g(X+1,Y+1),u),v)}
function worldXY(s,x,y){let co=Math.cos(s.yaw),si=Math.sin(s.yaw);return [s.x+x*co-y*si,s.y+x*si+y*co]}
function localTerrain(s,x,y){let p=worldXY(s,x,y);return terrainBase(s.c,...p)-rut(s,...p)}
function localRut(s,x,y){return rut(s,...worldXY(s,x,y))}
function deform(s,x,y,depth){let a=x/CELL,b=y/CELL,X=Math.floor(a),Y=Math.floor(b),u=a-X,v=b-Y;for(const [i,j,w] of [[X,Y,(1-u)*(1-v)],[X+1,Y,u*(1-v)],[X,Y+1,(1-u)*v],[X+1,Y+1,u*v]]){let k=i+','+j,old=s.ruts.get(k)||0,next=clamp(old+depth*w,0,.28);s.ruts.set(k,next);s.rutMax=Math.max(s.rutMax,next)}}
function materialColor(k,r,n){if(k==='mud')return r>.035?'#3c3028':n?'#66513c':'#695541';if(k==='ice')return n?'#637d83':'#78969c';if(k==='asphalt')return n?'#3b4648':'#414c4e';return n?'#475549':'#4a584c'}
function rot(p,r,pitch){let [x,y,z]=p,c=Math.cos(r),si=Math.sin(r),yy=y*c-z*si,zz=y*si+z*c;return [x*Math.cos(pitch)-zz*Math.sin(pitch),yy,x*Math.sin(pitch)+zz*Math.cos(pitch)]}
function B(p){return add(rot(p,q[2],q[1]),[0,0,q[0]])}
function axleKin(a){ // two side-view links, in chassis coordinates
 const d=a===0?-1:1, X=axleX[a], center=B([X,0,0]), delta=q[3+a*2]-center[2]; 
 const A=[d*.85,-.43],C=[d*.68,-.15],lower=[0,-.11],upper=[0,.18],d0=P.axle0-P.body0;
 const L1=Math.hypot(lower[0]-A[0],d0+lower[1]-A[1]),L2=Math.hypot(upper[0]-C[0],d0+upper[1]-C[1]);
 function e(x,p){let rr=(u)=>[x+u[0]*Math.cos(p)-u[1]*Math.sin(p),delta+u[0]*Math.sin(p)+u[1]*Math.cos(p)];let l=rr(lower),u=rr(upper);return [Math.hypot(l[0]-A[0],l[1]-A[1])-L1,Math.hypot(u[0]-C[0],u[1]-C[1])-L2]}
 let x=0,p=0;for(let i=0;i<9;i++){let f=e(x,p),g=e(x+.0001,p),h=e(x,p+.0001),j=(g[0]-f[0])*1e4,k=(h[0]-f[0])*1e4,l=(g[1]-f[1])*1e4,m=(h[1]-f[1])*1e4,det=j*m-k*l;if(Math.abs(det)<1e-6)break;x=clamp(x-clamp((m*f[0]-k*f[1])/det,-.08,.08),-.48,.48);p=clamp(p-clamp((-l*f[0]+j*f[1])/det,-.12,.12),-.85,.85)}
 const roll=q[4+a*2], yawlessPitch=p+q[1], panB=B([X,.67,-.33]),off=rot([0,-.67,.13],roll,yawlessPitch), panL=Math.hypot(1.34,P.body0-.33-(P.axle0+.13)), xx=center[0]+x, dz=q[3+a*2]+off[2]-panB[2],dx=xx+off[0]-panB[0], yy=panB[1]-off[1]-Math.sqrt(Math.max(.04,panL*panL-dz*dz-dx*dx));
 const pos=[xx,yy,q[3+a*2]],point=u=>add(pos,rot(u,roll,yawlessPitch));
 return {a,pos,point,p:yawlessPitch,roll,shift:yy,panB,panA:point([0,-.67,.13]),links:{A,C,lower,upper},err:Math.hypot(...e(x,p)),d,X}
}
function springPoints(i,k){let a=ax[i],y=side[i];return [B([axleX[a]+.04,y*.59,-.05]),k.point([0,y*.59,.09])]}
const staticLen=Math.hypot(.04,P.body0-.05-P.axle0-.09), preload=P.ms*P.g/4;
const surfaces={rock:{name:'Kuru kaya',color:'#797b6d',mu:.90,peak:.11,side:.19,scrub:.86,slide:.73,rr:.025},asphalt:{name:'Asfalt',color:'#444e51',mu:1.03,peak:.10,side:.17,scrub:.86,slide:.78,rr:.014},gravel:{name:'Çakıl',color:'#8b806b',mu:.68,peak:.19,side:.26,scrub:.95,slide:.78,rr:.035},ice:{name:'Buz',color:'#80a6b4',mu:.09,peak:.07,side:.11,scrub:.7,slide:.55,rr:.012},wet:{name:'Islak kaya',color:'#596c6a',mu:.42,peak:.13,side:.20,scrub:.8,slide:.69,rr:.022},mud:{name:'Çamur',color:'#67513c',soft:true,c:1800,phi:19,K:.064,k:180000,n:1.12,rr:.08,wear:.39},sand:{name:'Kum',color:'#a18c65',soft:true,c:350,phi:30,K:.045,k:310000,n:1.08,rr:.055,wear:.25},air:{name:'Havada',color:'#182329',mu:0,peak:.15,slide:0,rr:0}};
function engine(rpm){let pts=[[0,0],[500,95],[850,165],[1500,235],[2500,275],[3500,265],[4500,220],[5200,130],[5700,0]];for(let i=1;i<pts.length;i++)if(rpm<=pts[i][0])return lerp(pts[i-1][1],pts[i][1],clamp((rpm-pts[i-1][0])/(pts[i][0]-pts[i-1][0]),0,1));return 0}
function steer(c,i){if(i>1)return 0;let a=c.steer/450*34/rad;if(Math.abs(a)<1e-6)return 0;return Math.sign(a)*Math.atan(P.L/(P.L/Math.tan(Math.abs(a))-Math.sign(a)*XY[i][1]))}
function slip(w,v){return (P.R*w-v)/Math.max(.55,Math.abs(P.R*w),Math.abs(v))}
function ground(s,N,psi,sink){if(N<=0||s===surfaces.air)return {peak:0,length:0,sink:0,rr:0};let A=clamp(N/(psi*6894.76*.85+21000),.012,.24),length=clamp(A/.28,.08,.8);if(!s.soft)return {peak:s.mu*N,length,sink:0,rr:s.rr};let z=clamp(Math.pow(N/(A*s.k),1/s.n),0,.32);return {peak:s.c*A+N*Math.tan(s.phi/rad),length,sink:z,rr:s.rr+Math.max(sink,z)*.65}}
function tire(s,m,k){let a=Math.abs(k);if(m.peak<=0||a===0)return 0;let u=a/s.peak,f=s.soft?(1-Math.exp(-a*m.length/s.K))*(1-s.wear*clamp((a-.35)/.65,0,1)):u<=1?u*(2-u):s.slide+(1-s.slide)*Math.exp(-2.1*(u-1));return Math.sign(k)*m.peak*f}
/** Shares of the peak force along and across one live tyre, from its slip ratio k and the tangent of its slip angle.
 * Both draw on one budget: the rubber shears along a single direction, so a wheel that spins or locks past its peak has
 * little left to hold the truck's line, and a wheel already sliding sideways pulls less. Dragged sideways the shoulder
 * ploughs into the ground, so past the peak it keeps more (`scrub`) than a wheel sliding along its tread (`slide`). */
function shear(s,m,k,ta){
 if(m.peak<=0)return [0,0]
 const x=s.soft?k:k/s.peak,y=s.soft?ta*2.5:ta/s.side,u=Math.sqrt(x*x+y*y)
 if(u<1e-9)return [0,0]
 const f=s.soft?(1-Math.exp(-u*m.length/s.K))*(1-s.wear*clamp((u-.35)/.65,0,1))/u:u<=1?2-u:(1-(1-s.slide-(s.scrub-s.slide)*y*y/u/u)*(1-Math.exp(-2.1*(u-1))))/u
 return [x*f,y*f]
}
const F=[.5,.5,0,0],R=[0,0,.5,.5],A=[.25,.25,.25,.25],DF=[1,-1,0,0],DR=[0,0,1,-1],DC=[.5,.5,-.5,-.5];function carrier(c){return c.drive==='rwd'?R:c.drive==='fwd'?F:A}
function fresh(c){return {c:{...c,manual:c.manual.slice()},t:0,x:0,y:0,yaw:0,vx:0,vy:0,r:0,q:[P.body0,0,0,P.axle0,0,P.axle0,0],v:Array(7).fill(0),w:[0,0,0,0],angle:[0,0,0,0],e:850*2*Math.PI/60,sink:[0,0,0,0],prevLen:Array(4).fill(staticLen),prevDef:Array(4).fill(P.R-P.axle0),temps:Array(4).fill(24),platform:[0,0,0,0],liftActual:0,ruts:new Map(),rutMax:0,tele:[],power:{},dist:0,loss:0,frontT:0,rearT:0,ratio:0,ct:0,et:0,cs:0,belly:0,hoist:0,maxLoad:0,airTime:0,peakRoll:0,peakPitch:0}}
function contact(s,i,k){
 let w=k.point([0,side[i]*P.half,0]),z=-Infinity,best=[w[0],w[1]],c=s.c;
 if(c.scenario==='manual'){z=s.platform[i]+P.R;}else{let a=steer(c,i);for(let n=-6;n<=6;n++){let dx=P.R*n/6,xx=w[0]+dx*Math.cos(a),yy=w[1]+dx*Math.sin(a),v=localTerrain(s,xx,yy)+Math.sqrt(Math.max(0,P.R*P.R-dx*dx));if(v>z){z=v;best=[xx,yy]}}}
 let ep=.075,gx=c.scenario==='manual'?0:clamp((localTerrain(s,best[0]+ep,best[1])-localTerrain(s,best[0]-ep,best[1]))/(2*ep),-1.8,1.8),gy=c.scenario==='manual'?0:clamp((localTerrain(s,best[0],best[1]+ep)-localTerrain(s,best[0],best[1]-ep))/(2*ep),-1.8,1.8);let n=norm([-gx,-gy,1]),p=[best[0],best[1],c.scenario==='manual'?s.platform[i]:localTerrain(s,...best)];return {w,surface:z-P.R,def:z-w[2],n,p}
}
function physics(s,c,dt=P.dt,settle=false){
 s.c=c;q=s.q;let v=s.v,co=Math.cos(s.yaw),sn=Math.sin(s.yaw),bench=c.scenario==='manual'||c.scenario==='lift';s.platform=s.platform.map((x,i)=>x+clamp(c.manual[i]-x,-dt*.35,dt*.35));s.liftActual+=clamp(c.lift-s.liftActual,-dt*.3,dt*.3);
 const live=s.live
 let kin=live?null:[axleKin(0),axleKin(1)],VF=[-P.ms*P.g,0,0,-P.ma*P.g,0,-P.ma*P.g,0],data=[],all=live?[]:Array.from({length:4},(_,i)=>springPoints(i,kin[ax[i]])),cs=all.map(([a,b])=>staticLen-length(sub(a,b))),N=[],Fs=0,shockPower=0;
 // same suspension geometry and forces from original Suspension Lab, using contact normal projected on vertical
 if(live){data=live;N=data.map(o=>o.normal);shockPower=sum(data.map(o=>o.power))}else for(let i=0;i<4;i++){let a=ax[i],j=3+2*a,k=kin[a],[top,btm]=all[i],len=length(sub(top,btm)),axis=norm(sub(top,btm)),x=cs[i],vel=clamp((s.prevLen[i]-len)/dt,-8,8);s.prevLen[i]=len;let rate=c.spring*1000,fs=Math.max(0,preload+rate*x+rate*.9*Math.max(0,x-.09)),zone=1+2.6*smooth((x-.09)/.09)+1.2*smooth((-x-.10)/.09),fd=(vel>=0?c.comp:c.reb)*vel/(1+Math.abs(vel)/2.4)*zone*clamp(1-(s.temps[i]-65)*.003,.55,1),bump=Math.max(0,x-.145),droop=Math.max(0,-x-.195),fstop=185000*bump+1300000*bump*bump-265000*droop-1600000*droop*droop;if(bump>0)fstop+=Math.max(0,vel)*4200;if(droop>0)fstop+=Math.min(0,vel)*4200;let anti=c.sway/100*24000*(cs[i]-cs[i^1]),force=fs+fd+fstop+anti,fz=force*axis[2];VF[0]+=fz;VF[1]+=top[0]*fz;VF[2]+=top[1]*fz;VF[j]-=fz;VF[j+1]-=(btm[1]-k.pos[1])*fz;
 let ct=contact(s,i,k),dvel=clamp((ct.def-s.prevDef[i])/dt,-8,8);s.prevDef[i]=ct.def;let kt=65000+c.psi*4800,normal=ct.def>0?Math.max(0,kt*ct.def+850*dvel):0;N.push(normal);VF[j]+=normal*ct.n[2];VF[j+1]+=(ct.w[1]-k.pos[1])*normal*ct.n[2];let p=Math.max(0,fd*vel);shockPower+=p;s.temps[i]+=dt*(p/2100-(s.temps[i]-24)/220);data.push({x,vel,fs,fd,fstop,anti,force,len,top,btm,ct,normal,power:p,temp:s.temps[i],zone,axis,steer:steer(c,i),Fx:0,Fy:0,RR:0,drive:0,brake:0,slip:0})
 }
 function localV(i){let o=data[i],x=o.ct.w[0],y=o.ct.w[1],a=o.steer,cs=Math.cos(a),ss=Math.sin(a),vx=(s.vx*co+s.vy*sn)-s.r*y,vy=(-s.vx*sn+s.vy*co)+s.r*x;return {x,y,cs,ss,u:vx*cs+vy*ss+(o.du||0),v:-vx*ss+vy*cs+(o.dv||0)}}
 // apply horizontal contact force (link reactions) and approximate moment at sprung CG
 function bodyForce(fx,fy,p,apply=true){if(apply&&!bench&&!settle){s.vx+=(fx*co-fy*sn)*dt/P.m;s.vy+=(fx*sn+fy*co)*dt/P.m;if(!c.guide)s.r+=(p[0]*fy-p[1]*fx)*dt/P.Iz}let arm=clamp(q[0]-p[2],.15,1.6);VF[1]+=arm*fx;VF[2]+=arm*fy}
 let rpm=s.e*60/(2*Math.PI),gas=settle?0:c.gas/100,G=settle?0:gears[c.gear]*P.final*(c.range==='low'?2.7:1),cv=carrier(c);
 // Automatic torque converter at launch. Couple the effective ratio back
 // into the engine impulse so that both sides exchange the same power.
 // Speed ratio of turbine to pump, read before the converter's torque multiplication.
 let speedRatio=0
 if(live&&c.autoBox&&G){
  speedRatio=clamp(Math.abs(G*dot(cv,s.w))/Math.max(1,s.e),0,1)
  G*=2.1-1.1*Math.min(speedRatio,.86)/.86
 }
 const yielding=live&&data.some(o=>surfaces[o.kind].soft&&o.normal>0)
 // Throttle opening is not torque: at low engine speed a part-open throttle already fills the
 // cylinders, so the live truck pulls from idle like an engine rather than a linear dimmer.
 if(live&&gas>0)gas=1-Math.pow(1-gas,1+2.5*clamp(1-rpm/5700,0,1))
 // Traction control, same in both directions. A floored pedal in mud is the driver asking for
 // wheelspin, so it lets go there; elsewhere it trims the throttle and brakes the loose wheel.
 const way=G<0?-1:1,free=live&&c.gas>85&&data.some((o,i)=>N[i]>0&&o.kind==='mud')
 const excess=(k,th,span)=>free?0:clamp((k*way-th)/span,0,1)
 if(c.tcs){let mx=Math.max(0,...s.tele.map((o,i)=>cv[i]&&N[i]>0?excess(o.slip,yielding ? .48:.18,.55):0));gas*=1-.68*mx
 }
 if(live)s.cut=gas
 let combustion=c.off?0:(gas*engine(rpm)+clamp((850-rpm)/400,0,1)*100)*clamp((5700-rpm)/350,0,1),et=combustion-(16+.014*rpm+.000001*rpm*rpm);s.e=Math.max(0,s.e+et/P.Ie*dt);
 let mag=Math.hypot(s.vx,s.vy);if(mag>.001){s.vx-=.46*mag*s.vx/P.m*dt;s.vy-=.46*mag*s.vy/P.m*dt}
 let J=[0,0,0,0],BJ=[0,0,0,0],LJ=[0,0,0],CJ=0,closs=0,dloss=0,bloss=0,bearingloss=0;
 for(let i=0;i<4;i++){let w=s.w[i],k=slip(w,localV(i).u),tc=c.tcs&&cv[i]?excess(k,yielding ? .45:.16,.45)*750:0,abs=c.abs?1-.82*clamp((-k-.17)/.55,0,1):1,cap=((c.park&&i>=2?2800:0)+1700*c.brake/100*abs*(i<2?1:.78)+tc)*dt,b=clamp(-w*P.Iw,-cap,cap);BJ[i]=b;s.w[i]+=b/P.Iw;bloss+=Math.abs(b*w);let bd=clamp(-s.w[i]*P.Iw,-(4+.12*Math.abs(s.w[i]))*dt,(4+.12*Math.abs(s.w[i]))*dt);bearingloss+=Math.abs(bd*s.w[i]);s.w[i]+=bd/P.Iw}
 let engagement=c.clutch==='manual'?c.engage/100:clamp((rpm-560)/420,0,1)*(c.gas>1?.95:clamp((rpm-800)/350,0,1)),cap=440*engagement*dt;
 // Torque converter: pump torque grows with the square of engine speed (K factor, stall near
 // 2300 rpm at full throttle) and fades as the turbine catches up; it locks up once coupled.
 // A load therefore lets the engine flare to its torque band instead of bogging at idle.
 if(live&&c.autoBox){
  const pump=290*Math.min(1.25,(rpm/2300)**2)*clamp((1-speedRatio)/.12,0,1),locked=speedRatio>.9&&rpm>1250
  engagement=locked?1:clamp(pump/440,0,1);cap=(locked?440:pump)*dt
 }
 if(live)s.engagement=engagement;
 function clutch(){if(!G)return;let re=s.e-G*dot(cv,s.w),den=1/P.Ie+G*G*dot(cv,cv)/P.Iw,d=clamp(re/den,-cap-CJ,cap-CJ);if(s.e-d/P.Ie<0)d=s.e*P.Ie;CJ+=d;s.e-=d/P.Ie;closs+=Math.max(0,d*re-.5*d*d*den);for(let i=0;i<4;i++){let x=G*cv[i]*d;s.w[i]+=x/P.Iw;J[i]+=x}}
 function diff(vec,type,j,capacity){if(type==='open')return;let rel=dot(vec,s.w),den=dot(vec,vec)/P.Iw,lim=type==='lock'?Infinity:capacity,d=clamp(-rel/den,-lim-LJ[j],lim-LJ[j]);LJ[j]+=d;dloss+=Math.max(0,-d*rel-.5*d*d*den);for(let i=0;i<4;i++){let x=vec[i]*d;s.w[i]+=x/P.Iw;J[i]+=x}}
 const dc=T=>(35+Math.abs(T)*.5*(c.bias-1)/(c.bias+1))*dt;
 function solve(){clutch();diff(DC,c.drive==='4lock'?'lock':c.drive==='4lsd'?'lsd':'open',2,dc(CJ*G/dt));diff(DF,c.front,0,dc(sum(J.slice(0,2))/dt));diff(DR,c.rear,1,dc(sum(J.slice(2))/dt))}
 for(let j=0;j<6;j++)solve();let sloss=0,soilLoss=0,net=0;
 // actual dynamic tyre load from suspension, no quasi-static Fz reassignment
 for(let i=0;i<4;i++){
  let o=data[i],a=localV(i),j=3+ax[i]*2,pos=worldXY(s,o.ct.p[0],o.ct.p[1]),mat=live?o.kind:terrainMat(s,...pos),sf=surfaces[mat],m=ground(sf,N[i],o.psi||c.psi,s.sink[i]),ow=s.w[i],k=slip(ow,a.u),target=sf.soft&&N[i]>0?clamp(m.sink*(1+Math.abs(k)*.65),0,.32):0;s.sink[i]+=clamp((target-s.sink[i])*dt*3,-dt*.16,dt*.16);
  // Mud tyres clear their tread by throwing the mud out: wheel speed buys grip back.
  if(live&&mat==='mud')m.peak*=1+.7*clamp((Math.abs(ow)*P.R-2.5)/8,0,1)
  if(live){m.peak*=o.scale;o.limit=m.peak;if(!sf.soft)m.rr*=o.roll??1;if(sf.soft)m.rr=sf.rr*Math.min(1,Math.abs(a.u)/2)+.65*o.rut}
  let n=o.ct.n,forward=norm(sub([a.cs,a.ss,0],mul(n,dot([a.cs,a.ss,0],n)))),lateral=norm(cross(n,forward)),bx=c.guide?0:a.x*a.ss-a.y*a.cs,by=c.guide?0:a.x*a.cs+a.y*a.ss,invX=bench?0:1/P.m+bx*bx/P.Iz,invY=bench?0:1/P.m+by*by/P.Iz,den=Math.max(.7,Math.abs(a.u)),ta=a.v/den,fy=0,bound=m.peak
  if(!live){fy=clamp(-ta*m.peak*5.5,-m.peak,m.peak)/(1+dt*invY*m.peak*5.5/den);bound=Math.sqrt(Math.max(0,m.peak*m.peak-fy*fy))}
  let lo=-bound,hi=bound,fx=0
  if(live){
   // Force and slip settle each other within the step. Starting from the last answer the root takes a few looks, not 14.
   let glo=-2*bound,ghi=2*bound,side=0;fx=clamp(o.Fx??0,lo,hi)
   for(let j=0;j<12&&bound>0;j++){
    const g=fx-m.peak*shear(sf,m,slip(s.w[i]-P.R*fx*dt/P.Iw,a.u+fx*dt*invX),ta)[0]
    if(Math.abs(g)<.25)break
    if(g>0){hi=fx;ghi=g;if(side>0)glo*=.5;side=1}else{lo=fx;glo=g;if(side<0)ghi*=.5;side=-1}
    fx=(lo*ghi-hi*glo)/(ghi-glo)
   }
  }else{
   for(let j=0;j<14;j++){let f=(lo+hi)/2,kk=slip(s.w[i]-P.R*f*dt/P.Iw,a.u+f*dt*invX),pred=clamp(tire(sf,m,kk),-bound,bound);if(f>pred)hi=f;else lo=f}
   fx=(lo+hi)/2
  }
  if(live&&ta){
   // The walls of a rut lean on the tyre whatever its tread is doing.
   const wall=sf.soft?Math.min(.45,o.rut*3)*Math.min(1/Math.abs(ta),5.5):0
   const hold=m.peak*(shear(sf,m,slip(s.w[i]-P.R*fx*dt/P.Iw,a.u+fx*dt*invX),ta)[1]/ta+wall)
   fy=-ta*hold/(1+dt*invY*hold/den)
  }
  let rr=-Math.sign(a.u)*Math.min(N[i]*m.rr,Math.abs(a.u)/Math.max(dt*invX,1e-6)),ft=add(mul(forward,fx+rr),mul(lateral,fy)),nf=mul(n,N[i]);s.w[i]-=P.R*fx*dt/P.Iw;
  // normal's horizontal component opposes step / slope, tire shear has vertical component
  if(live){o.ix+=(fx+rr)*dt;o.iy+=fy*dt}
  bodyForce(ft[0]+nf[0],ft[1]+nf[1],o.ct.p);if(!live){VF[j]+=ft[2];VF[j+1]+=(o.ct.w[1]-kin[ax[i]].pos[1])*ft[2]}
  let sp=Math.max(0,fx*(P.R*ow-a.u)-fy*a.v);sloss+=sp;soilLoss+=Math.max(0,-rr*a.u);net+=ft[0]+nf[0];
  if(!live&&!settle&&sf.soft&&N[i]>20)deform(s,...pos,dt*clamp((Math.abs(k)*N[i]/5000*.015+Math.abs(a.u)*.005),0,.09));
  Object.assign(o,{Fx:fx,Fy:fy,RR:rr,slip:k,material:mat,sink:s.sink[i],groundVel:a.u,normHorizontal:nf[0]})
 }
 // chassis belly contact with terrain, no fake velocity stop
 let belly=0;if(!live)for(let x of [-.9,0,.9])for(let y of [-.40,.40]){let p=B([x,y,-.52]),z=localTerrain(s,p[0],p[1]),penetration=z-p[2];if(penetration>0&&c.scenario!=='manual'){let vz=v[0]+v[1]*p[0]+v[2]*p[1],f=Math.max(0,penetration*155000-4500*vz);belly+=f;VF[0]+=f;VF[1]+=p[0]*f;VF[2]+=p[1]*f;let u=s.vx*co+s.vy*sn;bodyForce(-clamp(u*1800,-.45*f,.45*f),0,p)}}
 s.hoist=0;if(c.scenario==='lift'&&s.liftActual>.001){let goal=P.body0+s.liftActual;s.hoist=Math.max(0,P.ms*P.g+65000*(goal-q[0])-15000*v[0]);VF[0]+=s.hoist;VF[1]+=-18000*q[1]-7000*v[1];VF[2]+=-18000*q[2]-7000*v[2]}
 for(let j=0;j<12;j++)solve();for(let i=0;i<4;i++){data[i].slip=slip(s.w[i],localV(i).u);data[i].drive=J[i]/dt;data[i].brake=-BJ[i]/dt;s.angle[i]+=s.w[i]*dt}
 if(!live){const mass=[P.ms,P.Ip,P.Ir,P.ma,P.Ia,P.ma,P.Ia];for(let j=0;j<7;j++){v[j]+=VF[j]/mass[j]*dt;q[j]+=v[j]*dt}
 }
 if(c.guide||bench||settle){s.vy=0;s.r=0;s.yaw=0}if(bench||settle)s.vx=0;s.yaw+=s.r*dt;
 s.e=clamp(s.e,0,6500*2*Math.PI/60);s.tele=data;s.t+=dt;s.x+=s.vx*dt;s.y+=s.vy*dt;s.dist+=Math.hypot(s.vx,s.vy)*dt;s.loss+=sloss*dt;s.ct=CJ/dt;s.et=et;s.ratio=G;s.cs=s.e-G*dot(cv,s.w);s.frontT=sum(J.slice(0,2))/dt;s.rearT=sum(J.slice(2))/dt;s.belly=belly;s.net=net;s.acc=VF[0]/P.ms;s.maxLoad=Math.max(s.maxLoad,...N);s.airTime+=N.filter(x=>x<20).length/4*dt;s.peakRoll=Math.max(s.peakRoll,Math.abs(q[2]));s.peakPitch=Math.max(s.peakPitch,Math.abs(q[1]));s.power={engine:combustion*s.e,wheel:sum(data.map((o,i)=>o.drive*s.w[i])),traction:sum(data.map(o=>o.Fx*o.groundVel)),slip:sloss,soil:soilLoss,clutch:closs/dt,diff:dloss/dt,brake:bloss/dt,bearing:bearingloss/dt,shock:shockPower};
 if(![s.x,s.y,s.e,s.r,...q,...v,...s.w].every(Number.isFinite)||Math.abs(q[0])>30||Math.max(...[q[1],q[2],q[4],q[6]].map(Math.abs))>1.10){s.invalid='Modelin geometri sınırı aşıldı; devrilme/yan yüz çarpışması bu prototipte çözülmüyor.';throw Error(s.invalid)}return s
}
function settled(c){let b=fresh(c),init={...c,gas:0,brake:0,gear:0,lift:0,manual:[0,0,0,0]};for(let j=0;j<600;j++)physics(b,init,P.dt,true);b.c=c;b.t=0;b.dist=b.loss=b.airTime=b.maxLoad=b.peakRoll=b.peakPitch=0;return b}
export {fresh,physics,settled,ground,tire,shear,surfaces,axleKin,steer,slip}
export function defaults(){
 return {scenario:'flat',gas:0,brake:0,steer:0,height:.42,spring:30,comp:2600,reb:4200,psi:18,sway:15,engage:100,bias:3,lift:0,manual:[0,0,0,0],gear:1,range:'high',drive:'4lock',front:'open',rear:'open',clutch:'auto',guide:false,tcs:true,abs:true}
}
// Contacts come from the real axle manifolds. Only integrate in-plane
// slip here. Rapier alone integrates the vehicle pose and vertical load.
export function advance(s,c,inputs){
 s.live=inputs
 s.x=s.y=s.yaw=s.vx=s.vy=s.r=0
 for(let i=0;i<8;i++)physics(s,c)
 s.live=null
}
/** Road-wheel angle the driver's hands ask for. At speed the rim is not geared down to a fixed few degrees: a full turn
 * of it holds the front tyres at the slip where they give their best on this ground, so the truck always turns as
 * tightly as the ground lets it and never scrubs past that. `nose` and `tail` are the directions (tangents) in which the front
 * and rear axles travel over the ground; `mu` and `side` the grip under the front wheels and the slip its tyres peak at.
 * Once the tail steps out, caster swings the front wheels along the travel and steering into the slide starts there. */
export function steerAim(input,speed,nose,tail,mu,side){
 const v=Math.abs(speed),low=Math.max(0,1-v/7),lock=.54+.11*low*low,fast=clamp((speed-3)/3,0,1)
 const best=Math.max(P.L*mu*P.g/Math.max(1,v*v)+.05,Math.atan(nose)*Math.sign(input)+Math.atan(side)*1.05)
 const cap=lerp(lock,Math.min(lock,best),fast)
 const out=Math.atan(tail),loose=(out-clamp(out,-.09,.09))*fast
 return clamp(input*cap+loose*(1-Math.abs(input)),-lock,lock)
}
/** Water on the hull. The body is a leaking box: `under` 0..1 is how much of it is below the surface at one
 * corner, u the corner's speed against the flow along the body [forward, side, up]. Returns newtons, same axes. */
export const HULL={long:3.6,wide:1.62,high:1.2,keel:-.34,seal:.42,rho:1000}
export function wade(under,u,flood,mass,dt){
 if(under<=0)return [0,0,0]
 const H=HULL,lift=H.rho*P.g*H.long*H.wide*H.high/4*under*H.seal*(1-.9*flood)
 const area=[H.wide*H.high/4*under*.95,H.long*H.high/4*under*1.15,H.long*H.wide/4*Math.min(1,under*4)*1.1]
 // Quadratic drag, and never more than would stop the corner in this step.
 const f=u.map((v,i)=>-Math.sign(v)*Math.min(.5*H.rho*area[i]*v*v,mass/4*Math.abs(v)/dt*.4))
 f[2]+=lift
 return f
}
