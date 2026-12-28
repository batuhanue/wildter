// The numbers one car drives by: what the report says of it (specs.mjs) put together with what its model measures.
import {SPECS,GROUND,TREAD,AIDS} from './specs.mjs'
const {PI,abs,min,max,atan,asin,tan,round}=Math,G=9.81,r3=v=>round(v*1000)/1000
// The Wildter, by which everything is told: what one of its springs carries, and how often it swings in a second.
const W={corner:3720,hz:1.57}
export const DRIVE={fwd:{modes:['4H'],drive:'fwd'},rwd:{modes:['2H'],drive:'4open'},part:{modes:['2H','4H','4L'],drive:'4lock'},full:{modes:['4H','4L'],drive:'4open'},awd:{modes:['4H'],drive:'4lsd'}}
/** Newton metres at the crankshaft over the speed of the engine, before its own friction. */
function engine(hp,pr,nm,tr,red,idle,kind,drag){
 const d=kind.includes('d'),t=kind.includes('t'),P=n=>drag*(16+.014*n+1e-6*n*n),at=hp*7022/pr,low=d?(t?.55:.80):t?.62:.74,o=[[0,0],[idle*.6,nm*low*.6],[idle,nm*low]],mid=(idle+tr)/2
 if(tr-idle>500)o.push([mid,nm*(d&&t?.90:t?.86:.91)])
 o.push([tr,nm]);if(pr-tr>900)o.push([(pr+tr)/2,(nm+at)/2+(nm-at)*.18]);o.push([pr,min(at,nm)],[pr+(red-pr)*.55,at*(d?.60:.78)],[red,0]);return o.map(([n,m])=>[round(n),r3(m&&m*.93+P(n))]) // the shafts keep the rest
}
export function numbers(id,s,c){
 const [hp,pr,nm,tr,red,idle,kind,box,final,shift,way,low,locks,kg,fw,circle,hz,travel,bars,damp,x={}]=SPECS[id],D=DRIVE[way],R=s.R,wb=2*s.F,Y=y=>r3(y-.43-R),U=c.under??{},UF=U.front??{},UR=U.rear??{}
 const solid=[(UF.kind??'solid')==='solid',['solid','twist'].includes(UR.kind??'solid')],wheel=R*R*s.tw*(s.R>.38?760:640),tr2=s.trackB??s.track
 const axle=[solid[0]?kg*.030+18:kg*.010+10,solid[1]&&UR.kind!=='twist'?kg*.034+22:kg*.012+10],un=axle[0]+axle[1]+4*wheel,sprung=kg-un
 const top=s.roof?s.roof(0,s.A[1][0]-.3)[1]:1.8,roofed=c.noroof?1.3:top,cg=.235*roofed+.225+(s.sill-.3)*.42,up=(kg*cg-un*R)/sprung,z=(fw-.5)*wb,zs=(z*kg-((axle[0]+2*wheel)-(axle[1]+2*wheel))*s.F)/sprung
 const L=s.NOSE-s.TAIL0,B=2*s.hw,turn=[kg*((.288*L)**2),kg*((.30*L)**2),kg*(.235*B*B+.02*top*top)*.70]
 const corner=[(sprung*G*(s.F+zs)/wb)/2,(sprung*G*(s.F-zs)/wb)/2],disp=nm/(kind.includes('t')?(kind.includes('d')?150:125):kind.includes('d')?68:84),drag=max(.12,min(1.7,disp/3.4))
 const lock=atan(wb/max(1.5,Math.sqrt((circle/2-.12)**2-wb*wb)-s.track/2)*.97)
 const [cl,ap,dp]=GROUND[id],belt=s.edge(0),nose=s.NOSE+.10,tail=-(s.TAIL0)+.10,bot=max(cl+.06,s.sill*.62),f0=s.F+R*.6,fo=nose-s.F,ro=tail-s.F,fy=ap?tan(ap*PI/180)*max(.1,fo-R*.5)*.80:max(cl+.03,(s.lowF??s.sill)-.10),ry=dp?tan(dp*PI/180)*max(.1,ro-R*.5)*.80:max(cl+.05,s.sill-.08),C=s.deck==='bed'?s.cab[0]:(s.C?s.C[1][0]:s.TAIL0+.08),za=(s.A[0][0]+s.A[1][0])/2,cap=min(belt-.14,.9)
 const boxes=[[-f0+.0,f0,bot,belt],[f0,nose,min(fy,cap),belt-.02],[-tail,-f0,min(ry,cap),belt-.02],[C,za,belt,top-.02]].map(([a,b,l,h],i)=>[r3(2*(i===3?s.hw-.10:s.hw-.02)),r3(h-l),r3(b-a),0,Y((h+l)/2),r3((a+b)/2)])
 const press=fw+.82*cg/wb // how much of it leans on the front wheels under hard braking
 const T=TREAD[x.tread??c.wheel?.tread??'road'],beat=(hz/W.hz)**2,psi=x.tread==='van'?44:id==='36'?70:id==='11'?48:c.wheel?.tread==='mud'?26:c.wheel?.tread==='at'?29:31
 return {kg,R,width:r3(s.tw),half:r3(s.F),track:[r3(s.track),r3(tr2)],solid,axle:axle.map(r3),wheel:r3(wheel),sprung:r3(sprung),at:[0,Y(up),r3(zs)],turn:turn.map(round),iz:round(turn[1]),boxes,
  corner:corner.map(v=>r3(v/W.corner)),rate:r3(beat*travel),travel,bars:solid[0]?[bars,bars]:[r3(bars*1.15),bars],damp,
  engine:engine(hp,pr,nm,tr,red,idle,kind,drag),drag:r3(drag),spin:r3(.42*(.35+.65*disp/3.4)*(kind.includes('d')?1.35:1)),idle,red,peak:nm,hp,box:box,reverse:shift==='CVT'?-2.4:-r3(box[0]*.93),final,shift,low:low||1,modes:low?D.modes:D.modes.filter(m=>m!=='4L'),drive:D.drive,locks,lsd:x.lsd??0,abs:+AIDS.abs.includes(id),tcs:+AIDS.tcs.includes(id),
  lock:r3(lock),circle,brake:r3(1700*kg*R/(1840*.43)*(x.air?.95:1.06)),tread:T,foot:r3(.27*.43/(s.tw*R)),psi,tail:r3(max(.22,min(.85,(1-press)/press*.92))),area:r3(.6*(x.cd??(top>1.92?.46:top>1.64?.42:.36))*.86*B*(top-cl*.5)),sound:[U.engine?.type??'I',U.engine?.n??4,kind]}
}
