// What carries the truck: ladder frame, V8, gearboxes, exhaust, live axles on coils and arms. Then the wheels.
import {round,rect,disc,grow,bend,spline,lerp,clamp,smooth,add} from './kit.mjs'
import {text,top} from './body.mjs'
const {sin,cos,PI,abs,min,max,hypot}=Math,Q=PI/2
export const HUB=[.81,-.43,1.25]
const Y=HUB[1],Z=HUB[2],bolt=(k,p,rot,r=.010,h=.008)=>k.on('steel').at(p,rot,()=>k.lathe([[r,0],[r,h*.8],[r*.7,h],[0,h]],6))
/** A box beam swept along points in the Y-Z plane at x: w wide, h high. */
function beam(k,x,p,w,h){const g=grow(p,h/2,true),q=grow(p,-h/2,true),R=.008,ring=i=>{const a=g[i],b=q[i];const m=(t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)],e=R/h;return [[-w/2+R,0],[w/2-R,0],[w/2,e],[w/2,1-e],[w/2-R,1],[-w/2+R,1],[-w/2,1-e],[-w/2,e]].map(([X,t])=>{const [z,y]=m(t);return [x+X,y,z]})};k.loft(p.map((_,i)=>ring(i)),{caps:true,flip:true})}
export const RAIL=[[1.84,-.245],[1.62,-.235],[1.50,-.200],[1.00,-.200],[.80,-.315],[-.72,-.315],[-.92,-.185],[-1.55,-.185],[-1.72,-.215],[-2.075,-.215]]
function frame(k){
 const f=k.far,R=f?RAIL:round(RAIL.map((p,i)=>[...p,i&&i<9?.12:0]),0,3)
 k.on('frame');for(const s of [-1,1])beam(k,s*.40,R,.062,.105)
 for(const [z,y] of [[1.74,-.245],[.70,-.32],[-.60,-.33],[-1.62,-.20],[-2.035,-.215]]){if(f)k.box(.80,.05,.07,[0,y,z],.01);else k.at([0,y,z],[0,0,-Q],()=>k.lathe([[.032,-.385],[.032,.385]],12))}
 k.box(.80,.022,.12,[0,-.355,-.16],.006);if(f)return
 for(const s of [-1,1]){
  for(const [z,y] of [[1.74,-.245],[.70,-.32],[-.60,-.33],[-1.62,-.20]])k.lathe([[.050,-.005],[.050,.005]],14,[s*.369,y,z],[0,0,Q])
  // Spring towers, damper hoops, body mounts, brackets for the arms, bump stops.
  for(const [z,d] of [[Z,1],[-Z,-1]]){k.on('frame');k.box(.20,.012,.15,[s*.52,-.040,z],.005);k.lathe([[.066,-.050],[.070,-.042],[.070,-.002],[.040,.004]],16,[s*.56,-.040,z]);for(const q of [-.06,.06])k.rod([s*.43,-.17,z+q],[s*.58,-.05,z+q*.8],.011,6);k.tube(bend([[s*.425,-.18,z-d*.24],[s*.455,.035,z-d*.23],[s*.505,.045,z-d*.225]],.05),.014,8);k.on('rubber').lathe([[.022,0],[.026,-.02],[.018,-.045],[0,-.055]].reverse(),10,[s*.425,-.24,z])}
  for(const z of [.62,-.52]){k.on('frame').box(.022,.10,.08,[s*.375,-.395,z],.005);k.box(.022,.10,.08,[s*.445,-.395,z],.005);k.on('steel').rod([s*.36,-.415,z],[s*.46,-.415,z],.010,8)}
  for(const z of [.45,-.35,-.85,-1.75]){const y=z<-.8?-.150:-.268;k.on('rubber').lathe([[.035,0],[.038,.008],[.038,.020],[.032,.028]],12,[s*.475,y-.02,z]);k.on('frame').box(.10,.012,.08,[s*.455,y-.028,z],.004)}
  // Holes along the rail.
  for(let i=0;i<7;i++)k.on('black').lathe([[.017,0],[0,.0005]],10,[s*.4315,-.315,.55-i*.19],[0,0,-s*Q])
 }
 // Brake line along the left rail; panhard mounts.
 k.on('copper').tube(spline([[.436,-.255,1.45],[.436,-.27,.80],[.436,-.285,.40],[.436,-.285,-.60],[.436,-.20,-.95],[.40,-.13,-1.2]],4),.0045,5)
 for(const [s,z] of [[1,Z+.17],[-1,-Z-.17]])k.on('frame').box(.05,.12,.06,[s*.44,-.28,z],.006)
}
function engine(k){
 const f=k.far
 if(f){k.on('block').box(.50,.42,.70,[0,.03,1.12],.03);k.on('cast').box(.24,.24,1.10,[0,-.20,.20],.03);return}
 // Crankcase, sump, heads at the V, covers with fins.
 k.on('block').box(.27,.22,.62,[0,-.035,1.14],.015);k.on('frame').box(.22,.07,.56,[0,-.180,1.14],.016)
 for(const s of [-1,1])k.at([s*.145,.115,1.14],[0,0,-s*.74],()=>{
  k.on('block').box(.155,.20,.60,[0,-.02,0],.010);k.box(.165,.060,.58,[0,.105,0],.008);k.on('inchrome').panel(rect(-.066,-.275,.066,.275,.024,4),[],(u,v)=>[u,.190-.10*u*u/.0044*.18,-v],{du:[-.04,0,.04],deep:.052,r:.018,seg:3})
  for(let i=0;i<4;i++)k.box(.0045,.006,.40,[-.030+i*.020,.1895,0],.002);for(const z of [-.21,.21])bolt(k,[0,.188,z],[0,0,0],.009,.010);k.on('inblack').lathe([[.021,0],[.022,.012],[.018,.020],[0,.021]],14,[0,.186,s*.12])
  // Headers: four pipes that gather, plugs with their leads.
  for(let i=0;i<4;i++){const z=-.215+i*.143;k.on('rust').box(.012,.048,.056,[s*.086,.095,z],.004);k.tube(bend([[s*.088,.095,z],[s*.150,.075,z],[s*.158,-.055,lerp(z,-.20,.45)],[s*.120,-.20,lerp(z,-.28,.85)]],.05),.0165,8)
   k.on('clear').rod([s*.080,.128,z+.03],[s*.108,.140,z+.03],.007,7);k.on('black').tube(bend([[s*.105,.140,z+.03],[s*.135,.170,z+.02],[s*.060,.236,z*.75],[-s*.02,.236,z*.4-.12]],.03),.0042,5)}
  k.on('rust').rod([s*.120,-.20,-.27],[s*.10,-.30,-.40],.031,10,.026)
 })
 // Manifold, carburettor, round air cleaner.
 k.on('alloy').box(.17,.055,.44,[0,.165,1.14],.014);for(let i=0;i<4;i++)for(const s of [-1,1])k.tube(bend([[0,.175,1.14+(i-1.5)*.05],[s*.05,.185,1.14+(i-1.5)*.13],[s*.115,.155,1.14+(i-1.5)*.143]],.04),.017,7)
 k.box(.11,.058,.13,[0,.218,1.14],.010);k.on('inchrome').lathe([[.150,.0],[.158,.004],[.158,.012],[.150,.014]],40,[0,.250,1.14]);k.on('canvas').lathe([[.146,.012],[.146,.052]],40,[0,.250,1.14]);k.on('inchrome').lathe([[.150,.050],[.159,.054],[.159,.064],[.150,.071],[.125,.075],[.120,.072],[.060,.074],[.045,.080],[0,.081]],40,[0,.250,1.14]);k.lathe([[.010,0],[.010,.010],[0,.012]],8,[0,.331,1.14]);for(const s of [-1,1])k.box(.026,.005,.007,[s*.013,.342,1.14],.002)
 for(let i=0;i<28;i++){const a=i/28*2*PI;k.on('strap').box(.002,.038,.004,[sin(a)*.1465,.282,1.14+cos(a)*.1465],.0004,[0,a,0])}
 // Distributor at the back, oil filter, dipstick, starter.
 k.on('alloy').lathe([[.022,-.06],[.026,.03],[.040,.034]],14,[0,.20,.880]);k.on('inblack').lathe([[.041,.034],[.040,.060],[.026,.072],[0,.073]],14,[0,.20,.880]);k.on('orange').lathe([[0,-.10],[.036,-.10],[.040,-.09],[.040,-.01],[.036,0]],16,[.17,-.10,1.36],[0,0,-.6]);k.on('inchrome').tube(bend([[-.150,-.08,1.30],[-.205,.10,1.30],[-.200,.235,1.29]],.03),.0035,5)
 // Front of the engine: crank pulley, water pump with its fan, alternator, belts.
 k.on('alloy').box(.20,.22,.030,[0,-.01,1.465],.010);const W=[0,.085,1.545],C=[0,-.095,1.545],A=[-.205,.145,1.545]
 const wheel=(p,r,b,stuff)=>k.bone(b,()=>{k.on(stuff).at(p,[Q,0,0],()=>k.lathe([[.012,-.045],[.022,-.020],[r*.80,-.016],[r,-.016],[r*.88,-.008],[r,0],[r*.80,0],[r*.6,-.004],[.024,-.004],[.020,.014],[0,.015]],24));for(let i=0;i<5;i++){const a=i/5*2*PI;k.on('inblack').lathe([[r*.13,0],[0,.0005]],8,[p[0]+cos(a)*r*.52,p[1]+sin(a)*r*.52,p[2]+.0005],[Q,0,0])}})
 wheel(W,.075,'fan','steel');wheel(C,.088,'crank','iron');wheel(A,.036,'body','steel')
 k.at([A[0],A[1],1.455],[Q,0,0],()=>{k.on('alloy').lathe([[0,-.075],[.050,-.070],[.062,-.055],[.062,.040],[.050,.058],[.018,.062]],20);k.on('copper').lathe([[.0628,-.025],[.0628,.012]],20)});k.on('iron').box(.12,.018,.020,[-.15,.200,1.47],.004,[0,0,-.4])
 {const hull=[[C[0]+.080,C[1]-.030],[C[0]+.085,C[1]+.02],[W[0]+.072,W[1]+.02],[W[0]+.035,W[1]+.064],[A[0]+.01,A[1]+.036],[A[0]-.032,A[1]+.012],[A[0]-.028,A[1]-.022],[C[0]-.070,C[1]-.052],[C[0]-.02,C[1]-.084],[C[0]+.045,C[1]-.074]];const p=round(hull,.03,3);k.on('rubber').loft([[-.0,-.012],[.006,-.011],[.006,-.002],[0,-.001]].map(([d,z])=>grow(p,d).map(([x,y])=>[x,y,1.545+z])),{flip:false})}
 k.bone('fan',()=>{k.on('steel').at([W[0],W[1],1.572],[Q,0,0],()=>k.lathe([[.034,-.016],[.034,.004],[0,.006]],14));for(let i=0;i<6;i++)k.on('orange').at([W[0],W[1],1.575],[0,0,i/6*2*PI],()=>k.at([0,.115,0],[0,.55,0],()=>k.panel([[-.020,-.090],[.020,-.090],[.040,.075],[-.034,.083]],[],(u,v)=>[u,v,.004+3*u*u],{du:[-.015,0,.015],deep:.003,r:.0008,back:true})))})
 // Radiator behind the grille, its hoses and shroud.
 k.on('inblack').box(.56,.40,.045,[0,.075,1.655],.006);k.on('alloy');for(let i=0;i<13;i++)k.box(.006,.36,.004,[-.24+i*.04,.075,1.6315],.001);k.on('block').box(.58,.052,.066,[0,.290,1.655],.014);k.box(.58,.040,.062,[0,-.135,1.655],.010);k.on('inchrome').lathe([[.026,0],[.028,.006],[.028,.016],[.014,.022],[0,.023]],16,[-.10,.316,1.655]);k.on('rubber').tube(bend([[.16,.290,1.63],[.16,.285,1.56],[.05,.200,1.50],[.03,.190,1.40]],.06),.022,10);k.tube(bend([[-.18,-.120,1.62],[-.16,-.12,1.56],[-.08,.02,1.50]],.05),.022,10);k.on('steel');for(const p of [[.16,.290,1.615],[.045,.196,1.47]])k.lathe([[.0245,-.005],[.0245,.005]],14,p,[Q,0,0])
 k.on('inblack').at([W[0],W[1],1.600],[Q,0,0],()=>k.lathe([[.215,-.028],[.215,.028]],32));k.at([W[0],W[1],1.572],[-Q,0,0],()=>k.lathe([[.2135,-.030],[.2135,.028]].reverse(),32))
 // The bay: inner wings, battery, brake servo and cylinder, washer jar, coil.
 for(const s of [-1,1]){k.on('inpaint');const x=s*.480;k.grid(6,3,(a,b)=>{const z=lerp(.612,1.74,a),t=b;return [s*lerp(.480,.748,smooth(.5,.97,t)),lerp(-.20,top(z)-.010,t),z]},{flip:s<0})}
 k.on('inpaint').panel(rect(-.76,-.10,.76,.482),[],(u,v)=>[u,v,.612],{r:0,deep:0});k.quad([-.76,.482,.612],[.76,.482,.612],[.76,.484,.535],[-.76,.484,.535]);for(const y of [.10,.22])k.box(1.2,.012,.008,[0,y,.614],.003)
 k.on('inblack').box(.165,.150,.235,[-.585,.235,1.42],.008);k.box(.168,.020,.240,[-.585,.318,1.42],.005);for(let i=0;i<6;i++)k.on('mark').lathe([[.010,0],[.009,.005],[0,.006]],10,[-.545,.328,1.325+i*.037]);for(const [z,c] of [[1.335,'red'],[1.505,'black']]){k.on('steel').lathe([[.009,0],[.008,.014],[0,.015]],10,[-.625,.328,z]);k.on(c).box(.026,.013,.030,[-.625,.341,z],.004);k.tube(bend([[-.625,.341,z],[-.67,.36,z-.02],[-.60,.33,1.18],[-.42,.10,1.05]],.05),.0065,6)}k.on('iron').box(.185,.010,.030,[-.585,.334,1.42],.003)
 k.at([.40,.235,.640],[Q,0,0],()=>{k.on('inblack').lathe([[.100,-.02],[.108,.0],[.108,.030],[.096,.052],[.050,.066],[0,.067]],24);k.on('alloy').lathe([[.024,.060],[.024,.150],[.018,.155],[0,.156]],14)});k.on('alloy').box(.052,.034,.10,[.40,.276,.755],.007);k.on('inblack').box(.054,.012,.104,[.40,.298,.755],.004)
 k.on('clear').box(.095,.150,.13,[.605,.225,1.10],.018);k.on('red').lathe([[.024,0],[.024,.014],[0,.016]],12,[.605,.300,1.10]);k.on('inblack').lathe([[.027,-.07],[.027,.05],[.012,.060],[.010,.075],[0,.076]],14,[-.30,.33,.660]);k.on('incream').box(.075,.055,.030,[-.46,.30,.635],.005)
 for(const [a,b,c] of [[[-.36,.38,.62],[-.20,.33,.75],[-.05,.27,.90]],[[.28,.34,.62],[.20,.33,.78],[.10,.21,.95]]])k.on('rubber').tube(spline([a,b,c],5),.010,7)
 // Bell housing, gearbox, transfer case, handbrake drum.
 k.on('cast').at([0,-.055,.80],[-Q,0,0],()=>k.lathe([[.165,0],[.165,.014],[.155,.018],[.120,.13],[.095,.145]],20));k.box(.17,.19,.36,[0,-.185,.48],.030);for(let i=0;i<5;i++)k.box(.182,.010,.010,[0,-.145,.35+i*.065],.003);k.box(.19,.028,.20,[0,-.285,.46],.008);k.on('alloy').box(.19,.17,.20,[0,-.200,.22],.025);k.on('cast').box(.25,.17,.17,[-.045,-.220,.03],.028);k.box(.15,.10,.15,[-.205,-.312,.03],.024);k.at([-.215,-.312,.10],[Q,0,0],()=>k.lathe([[.052,0],[.050,.03],[.030,.04],[.030,.055],[0,.056]],14));k.at([0,-.200,-.055],[-Q,0,0],()=>k.lathe([[.075,0],[.078,.01],[.078,.055],[.045,.062],[.032,.075],[0,.076]],18))
 for(let i=0;i<8;i++){const a=i/8*2*PI;bolt(k,[sin(a)*.158,-.055+cos(a)*.158,.786],[-Q,0,0],.007,.007)}
}
function exhaust(k){
 const f=k.far;k.on('rust')
 for(const s of [-1,1])if(!f)k.tube(bend([[s*.285,-.235,.76],[s*.27,-.31,.60],[s*-.0+(s>0?-.05:-.24),-.375,.34],[-.24,-.375,.20]],.08),.024,8)
 k.tube(bend([[-.24,-.375,.24],[-.24,-.375,-.20],[-.26,-.365,-.32]],.05),.027,f?5:9);k.on('steel').at([-.26,-.355,-.56],[Q,0,0],()=>k.lathe([[0,-.235],[.055,-.235],[.080,-.215],[.080,.215],[.055,.235],[0,.235]],f?8:20));if(!f){for(const q of [-.14,.14])k.on('iron').at([-.26,-.355,-.56+q],[Q,0,0],()=>k.lathe([[.0815,-.012],[.0835,-.012],[.0835,.012],[.0815,.012]],20))}
 k.on('rust').tube(bend([[-.26,-.355,-.79],[-.27,-.340,-.92],[-.29,-.175,-1.10],[-.30,-.150,-1.30],[-.33,-.200,-1.62],[-.58,-.310,-1.80],[-.58,-.332,-2.02]],.09),.025,f?5:9);k.on('chrome').tube([[-.58,-.331,-2.00],[-.58,-.336,-2.185]],.029,f?6:14,{cap:false});if(f)return;k.on('black').lathe([[.0275,0],[0,.0005]],14,[-.58,-.3355,-2.17],[-Q,0,0])
 // Tank in front of the rear cross member, under the load floor on the driver's side.
 k.on('iron').box(.42,.13,.36,[.06,-.215,-1.80],.030);for(const x of [-.06,.18])k.on('frame').box(.026,.138,.368,[x,-.215,-1.80],.030)
}
function axle(k,j){
 const f=k.far,z=j?-Z:Z,d=j?-1:1,b=j?'axleR':'axleF',link=j?'linkR':'linkF',D=j?0:-.20,n=f?6:14
 k.bone(b,()=>{
  k.on('frame').at([0,Y,z],[0,0,-Q],()=>{const T=.62;k.lathe([[0,-T],[.062,-T],[.062,-T+.02],[.043,-T+.03],[.045,D-.17],[.075,D-.115]],n);k.lathe([[.075,D+.115],[.045,D+.17],[.043,T-.03],[.062,T-.02],[.062,T],[0,T]],n)})
  k.on('cast').at([D,Y,z],[0,0,0],()=>{k.loft(Array.from({length:f?5:11},(_,i)=>{const t=i/(f?4:10),a=(t-.5)*PI,x=sin(a)*.128,r=.055+.090*cos(a)**.8;return Array.from({length:n+4},(_,q)=>{const w=q/(n+4)*2*PI;return [x,sin(w)*r,cos(w)*r]})}),{caps:true});if(f)return
   k.at([0,0,-d*.02],[d>0?-Q:Q,0,0],()=>k.lathe([[.105,.0],[.100,.07],[.062,.110],[.040,.150],[.044,.158],[.044,.176],[0,.177]],16))
   k.on('steel').at([0,0,d*.080],[d>0?Q:-Q,0,0],()=>{k.lathe([[.122,-.01],[.122,.004],[.110,.012],[.085,.040],[0,.052]],18);for(let i=0;i<10;i++){const a=i/10*2*PI;k.lathe([[.008,0],[.008,.007],[0,.008]],6,[cos(a)*.113,.004,sin(a)*.113])}k.on('iron').lathe([[.013,0],[.012,.008],[0,.009]],6,[.0,.044,.03])})})
  if(f)return
  for(const s of [-1,1]){
   k.on('frame');k.lathe([[.066,0],[.070,.010],[.058,.014],[0,.014]],16,[s*.56,Y+.045,z]);k.box(.05,.06,.05,[s*.56,Y+.035,z],.006);k.box(.045,.085,.13,[s*.445,Y-.035,z],.008);k.box(.05,.05,.07,[s*.505,Y+.015,z-d*.10],.006);for(const q of [-.045,.045]){k.on('steel').tube(bend([[s*.445,Y-.075,z+q],[s*.445,Y+.040,z+q]],.01),.006,6);bolt(k,[s*.445,Y+.040,z+q],[0,0,0])}
   if(j){k.on('iron').box(.055,.10,.075,[s*.640,Y+.13,z-.02],.012)}
  }
  k.on('copper').tube(spline([[-.60,Y+.055,z-d*.03],[-.35,Y+.062,z-d*.04],[D,Y+.150,z-d*.02],[.35,Y+.062,z-d*.04],[.60,Y+.055,z-d*.03]],5),.0045,5)
 })
 // Between frame and axle.
 const bar=(a,c,r,stuff='frame',eye=true)=>k.link(link,a,c,()=>{k.on(stuff).tube(Array.from({length:4},(_,i)=>[0,1,2].map(q=>lerp(a[q],c[q],i/3))),r,f?5:10);if(eye&&!f)for(const p of [a,c]){const e=[1,0,0],l=hypot(c[0]-a[0],c[2]-a[2])||1,x=abs(c[0]-a[0])/l>.7;k.on(stuff).at(p,x?[Q,0,0]:[0,0,Q],()=>k.lathe([[r*1.55,-.026],[r*1.7,-.022],[r*1.7,.022],[r*1.55,.026]],12));k.on('rubber').at(p,x?[Q,0,0]:[0,0,Q],()=>k.lathe([[0,-.028],[r*1.35,-.028],[r*1.35,.028],[0,.028]],10))}})
 for(const s of [-1,1]){bar([s*.41,-.415,j?-.52:.62],[s*.445,Y-.075,z-d*.05],.023);
  // Coil: seven turns of thick wire; damper beside it.
  const lo=[s*.56,Y+.060,z],hi=[s*.56,-.045,z];k.link(link,hi,lo,()=>{const N=f?20:91,T=7;k.on('steel',0x5b6163).tube(Array.from({length:N+1},(_,i)=>{const t=i/N,a=t*T*2*PI,y=lerp(lo[1],hi[1],clamp((t-.05)/.9,0,1)*.96+.02);return [lo[0]+cos(a)*.0545,y,z+sin(a)*.0545]}),.0088,f?3:6)})
  const u=[s*.505,.030,z-d*.225],v=[s*.505,Y+.020,z-d*.100],m=q=>[0,1,2].map(i=>lerp(v[i],u[i],q));k.link(link,u,v,()=>{k.on('chrome').rod(m(.4),m(.97),.0095,f?4:9);k.on('orange',0xb8761f).rod(m(.04),m(.52),.0255,f?6:14);if(!f){k.on('inblack').rod(m(.62),m(.93),.030,14);for(const q of [0,1])k.on('rubber').at(m(q),[0,0,Q],()=>k.lathe([[0,-.022],[.021,-.022],[.021,.022],[0,.022]],10))}})
 }
 bar(j?[-.42,-.31,z-.17]:[.42,-.31,z+.17],j?[.52,Y+.045,z-.11]:[-.52,Y+.045,z+.12],.017)
 // Prop shaft with its joints.
 const a=j?[0,-.200,-.135]:[-.215,-.312,.160],c=[D,Y,z-d*.215];k.link(link,a,c,()=>{const m=q=>[0,1,2].map(i=>lerp(a[i],c[i],q));k.on('iron').tube([m(.10),m(.5),m(.90)],.031,f?5:14);if(!f)for(const q of [.03,.97]){k.on('steel').along(m(q),m(q>.5?q-.1:q+.1),()=>{k.lathe([[0,-.03],[.042,-.03],[.042,-.018],[.024,-.012],[.024,.02],[.031,.05]],12);k.box(.075,.018,.018,[0,0,0],.004);k.box(.018,.018,.075,[0,0,0],.004)})}})
 if(!j){k.bone('tie',()=>{const y=Y-.005,q=z+.185;k.on('steel').rod([-.60,y,q],[.60,y,q],.0145,f?5:10);if(f)return;for(const s of [-1,1]){k.lathe([[.012,-.03],[.024,-.016],[.024,.012],[.014,.022],[0,.023]],10,[s*.60,y,q]);k.on('iron').rod([s*.50,y,q],[s*.42,y,q],.019,8);k.on('steel')}});if(!f){const p=[.36,-.225,1.52],e=[.42,Y+.005,z+.185];k.on('cast').box(.10,.13,.13,[.36,-.18,1.50],.02);k.link(link,p,e,()=>k.on('steel').rod(p,e,.013,9))}}
 // Steering knuckles with their calipers; behind, the brakes are on the axle.
 if(!f)for(const s of [1])k.both(()=>{if(j){k.bone('axleR',()=>caliper(k,-Z));return}k.bone('knuckle1',()=>{k.on('cast').at([.655,Y,Z],[0,0,-Q],()=>k.lathe([[.064,-.020],[.080,-.004],[.080,.012],[.055,.020],[.045,.045],[0,.046]],16));for(const y of [-.092,.092])k.box(.075,.030,.065,[.625,Y+y,Z],.010);k.box(.030,.19,.07,[.655,Y,Z],.012);k.box(.030,.024,.19,[.628,Y-.005,Z+.10],.006);caliper(k,Z)})})
}
function caliper(k,z){k.on('orange',0x9a3a22).box(.090,.115,.080,[.722,Y+.092,z-.105],.016,[.75,0,0]);k.on('iron').box(.096,.050,.040,[.722,Y+.105,z-.120],.008,[.75,0,0]);k.on('rubber').tube(bend([[.690,Y+.13,z-.12],[.62,Y+.19,z-.14],[.55,Y+.20,z-.10]],.04),.006,6)}

const R=.43,W=.150 // half the width of the tyre
/** The wheel on the driver's side, its outside to +X. cap: 0 free hub, 1 chromed cap, 2 bare, as the spare is. */
function wheel(k,[x,y,z],cap){
 const f=k.far
 k.at([x,y,z],[0,0,-Q],()=>{ // its own axis is Y here, +Y outside
  // Carcass: bead, wall with its ribs, shoulder, the belt under the tread.
  const wall=[[.228,.098],[.236,.112],[.250,.122],[.275,.1330],[.278,.1365],[.300,.1395],[.303,.1370],[.330,.1385],[.352,.1385],[.356,.1415],[.374,.1385],[.392,.1290],[.408,.1140],[.4135,.0930]],in_=wall.map(([r,a])=>[r,-a])
  k.on('tyre').lathe(f?[[.228,-.10],[.30,-.138],[.38,-.138],[.428,-.112],[.428,.112],[.38,.138],[.30,.138],[.228,.10]]:[...in_,[.4145,-.045],[.4145,.045],...[...wall].reverse()],f?28:48)
  if(!f){
   // Tread: three rows of blocks bent like a Z that lock into one another, each with a cut across its arms; shoulder blocks that run down the wall.
   const N=38,P=2*PI*R/N,G=.0050,A=P*.20,H=G/2
   const lug=(line,a,cuts,top=R,h=.0145)=>{const at=(u,v,r)=>{const w=a+v/R;return [sin(w)*r,u,cos(w)*r]};this_(k,line,grow(line,-.0022),at,top,h);k.faint(()=>{k.on('black');for(const [u0,v0,u1,v1] of cuts){const o=.0009,L=hypot(u1-u0,v1-v0),x=-(v1-v0)/L*o,y=(u1-u0)/L*o;k.quad(at(u0-x,v0-y,top+.0007),at(u1-x,v1-y,top+.0007),at(u1+x,v1+y,top+.0007),at(u0+x,v0+y,top+.0007))}})}
   const zed=(u0,w,lean,turn)=>{const f_=([u,v])=>[u0+u*turn,v+lean*u*turn],l=[[-w,A+G-P],[-H,A+G-P],[-H,-A],[w,-A],[w,P-A-G],[H,P-A-G],[H,A],[-w,A]].map(f_);if(turn<0)l.reverse();const c=(a,b)=>[...f_(a),...f_(b)];return [l,[c([-w+.004,-P*.30],[-H-.003,-P*.38]),c([H+.003,P*.38],[w-.004,P*.30])]]}
   const mid=zed(0,.0230,.35,1),side=zed(.0505,.0225,.45,-1),flip=([l,c])=>[l.map(([u,v])=>[-u,v]).reverse(),c.map(([a,b,x,y])=>[-a,b,-x,y])],other=flip(side)
   for(let n=0;n<N;n++){const a=n/N*2*PI;lug(mid[0],a,mid[1]);lug(side[0],a+.31*P/R,side[1]);lug(other[0],a+.77*P/R,other[1])
    for(const s of [-1,1]){
     // Shoulder block: over the edge, every other one longer.
     const e=a+(s>0?.06:.52)*P/R,b=n%2?.0:.009,wv=P*.375,U=[[.0785,R-.0004],[.106,R-.003],[.1235,R-.013],[.1345-b*.2,.399+b*.6],[.1395,.384+b]],B=[[.0785,.4140],[.106,.4140],[.115,.406],[.128,.392],[.1365,.380+b]],pt=([u,r],v)=>{const w=e+v/R;return [sin(w)*r,s*u,cos(w)*r]}
     for(let i=0;i+1<U.length;i++){k.g++;const c=.0025,A0=pt(U[i],-wv+c),A1=pt(U[i],wv-c),B0=pt(U[i+1],-wv+c),B1=pt(U[i+1],wv-c),q=(a,b,c,d)=>s>0?k.quad(a,b,c,d):k.quad(d,c,b,a);q(A0,A1,B1,B0);q(pt(B[i],-wv),A0,B0,pt(B[i+1],-wv));q(A1,pt(B[i],wv),pt(B[i+1],wv),B1);if(!i)q(pt(B[0],-wv),pt(B[0],wv),A1,A0);if(i===U.length-2)q(B0,B1,pt(B[i+1],wv),pt(B[i+1],-wv))}
     k.faint(()=>{k.on('black');const up=([u,r],v)=>pt([u+.0004,r+.0007],v),q=(a,b,c,d)=>s>0?k.quad(a,b,c,d):k.quad(d,c,b,a);for(let i=1;i<3;i++)q(up(U[i],-.0010),up(U[i],.0010),up(U[i+1],.0010),up(U[i+1],-.0010))})
    }}
   // Between its name on the wall (names).
   for(const h of [Q,-Q])for(let i=0;i<9;i++){const a=h+(i-4)*.055;k.on('tyre',0x34363a).box(.004,.0022,.016,[sin(a)*.326,.1392,cos(a)*.326],.0006,[0,a,0])}
  }
  // Rim: outer lip, well, dished face with slots.
  k.on('rim');const lip=[[.205,-.105],[.236,-.108],[.243,-.104],[.243,-.098],[.232,-.094]],o=[[.232,.094],[.243,.098],[.2445,.105],[.238,.1105],[.228,.108],[.222,.098],[.214,.066],[.206,.050]]
  k.lathe(f?[[.243,.09],[.243,.108],[.225,.104],[.206,.05]]:o,f?26:44);k.lathe(lip,f?22:36);k.lathe([[.205,-.105],[.198,-.06],[.198,.050]].reverse(),f?20:36)
  const H=r=>.050-.018*smooth(.206,.185,r)+.030*smooth(.178,.140,r)-.014*smooth(.105,.085,r)
  if(f)k.lathe([[.206,.05],[.17,.036],[.13,.062],[.05,.05],[0,.05]],22);else{
   const r=[.206,.200,.186,.178,.168,.158,.146,.136,.106,.098,.090,.084,.050],N=48,at=(q,i,d=0)=>{const a=i/N*2*PI;return [sin(a)*r[q],H(r[q])-d,cos(a)*r[q]]};k.g++
   for(let q=0;q+1<r.length;q++)for(let i=0;i<N;i++)if(q!==1||i%6<2)k.quad(at(q,i),at(q,i+1),at(q+1,i+1),at(q+1,i))
   for(let i=0;i<N;i+=6){k.g++;const a=i+2,b=i+6;for(let j=a;j<b;j++){k.quad(at(1,j),at(1,j,.008),at(1,j+1,.008),at(1,j+1));k.quad(at(2,j+1),at(2,j+1,.008),at(2,j,.008),at(2,j))}k.quad(at(2,a),at(2,a,.008),at(1,a,.008),at(1,a));k.quad(at(1,b),at(1,b,.008),at(2,b,.008),at(2,b))}
   k.lathe([[.050,.042],[.106,.044],[.140,.070],[.172,.028]],24);k.on('black').lathe([[.168,.020],[.206,.034]],24)
  }
  if(f){k.on(cap===1?'chrome':'iron').lathe([[.075,.05],[.07,.08],[0,.095]],14);return}
  const lugs=(n,r,Y0)=>{for(let i=0;i<n;i++){const a=i/n*2*PI;k.on('iron',0x4b4e50).lathe([[.017,-.002],[.0165,.003],[.0125,.004],[.0120,.020],[.008,.026],[0,.0265]],6,[sin(a)*r,Y0,cos(a)*r])}}
  if(cap===1)k.on('chrome').lathe([[.098,.046],[.102,.052],[.100,.060],[.094,.064],[.091,.078],[.080,.098],[.060,.110],[.046,.1145],[.044,.1185],[.040,.1205],[.037,.1190]],40);if(!f&&cap===1){k.on('rim').lathe([[.0375,.1185],[.036,.1205],[.020,.1225],[0,.123]],28);k.on('chrome');k.at([0,.1232,0],[-Q,0,0],()=>{const w=[[-.021,.012],[-.0105,-.012],[0,.006],[.0105,-.012],[.021,.012]];for(let i=0;i<4;i++)k.rod([...w[i],0],[...w[i+1],0],.0021,5)})}
  else if(cap===0){lugs(6,.074,.050);k.on('iron',0x2b2d2f).lathe([[.060,.046],[.060,.060],[.056,.066],[.0475,.068],[.0465,.104],[.043,.110]],28);k.on('steel').lathe([[.0435,.108],[.042,.117],[.034,.1195],[.031,.1165],[.026,.1165],[0,.117]],24);for(let i=0;i<6;i++){const a=i/6*2*PI+.5;k.on('steel').lathe([[.0055,0],[.005,.005],[0,.0055]],6,[sin(a)*.0535,.064,cos(a)*.0535])}k.on('iron',0x2b2d2f).box(.009,.006,.048,[0,.1185,0],.0015)}
  else{lugs(5,.074,.050);k.on('black').lathe([[.050,.048],[.048,.050],[0,.0505]],20)}
  if(cap===2){return}
  // Disc brake behind it.
  k.on('steel').lathe([[.070,-.060],[.158,-.060],[.160,-.057],[.160,-.040],[.158,-.037],[.070,-.037]],36);for(let i=0;i<36;i++){const a=i/36*2*PI;k.on('black').box(.0035,.012,.010,[sin(a)*.1595,-.0485,cos(a)*.1595],.0005,[0,a,0])}k.on('iron').lathe([[.074,-.07],[.074,-.03],[.060,-.02],[.055,.045]],20)
 })
}
/** The tyre's name on the wall, twice round, on whichever side the wheel is. */
function names(k,p,rot){if(!k.far)k.at(p,rot,()=>{for(const h of [0,PI])word(k,'WILDTER',h,.326,.030,.1385)})}
function this_(k,L,I,at,top,h){k.g++;const n=L.length;for(let i=0;i<n;i++){const j=(i+1)%n;k.quad(at(...L[j],top-h),at(...L[i],top-h),at(...I[i],top),at(...I[j],top))}k.panel(I,[],(u,v)=>at(u,v,top),{r:0,deep:0})}
function word(k,s,a0,r,h,y){[...s].forEach((c,i)=>{const a=a0-(i-3)*.092;k.at([sin(a)*r,y,cos(a)*r],[0,a,0],()=>k.at([0,0,0],[-Q,PI,0],()=>text(k,c,[0,0,.0018],h,.1,'tyre',.0024)))})}
export function under(k){frame(k);engine(k);exhaust(k);axle(k,0);axle(k,1)}
export function wheels(k,spare){
 k.both(()=>{k.bone('hub1',()=>wheel(k,HUB,0));k.bone('hub3',()=>wheel(k,[HUB[0],HUB[1],-HUB[2]],1))})
 for(let i=0;i<4;i++)k.bone('hub'+i,()=>names(k,[i%2?HUB[0]:-HUB[0],HUB[1],i<2?HUB[2]:-HUB[2]],[0,0,i%2?-Q:Q]))
 // The fifth stands on the tailgate, its outside to the back.
 k.bone('spare',()=>k.at(spare,[0,Q,0],()=>{wheel(k,[0,0,0],2);names(k,[0,0,0],[0,0,-Q])}))
}
