import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
const GREEN=0x35563f
/** The forest lorry: a cab over the front axle, twin tyres behind, boards round the platform. */
export default {tray:1.10,filler:{p:[-1.02,.78,-.20]},
 id:'36',brand:'Kronberg',name:'Forst-LKW',wb:3.20,hw:1.02,R:.44,tw:.235,rr:.235,track:.855,trackB:.965,dual:.265,colours:{paint:GREEN,cloth:0x5f6a60,soft:0x2c2f2e,hard:0x343837,hard2:0x454a48,liner:0x6b6d64,carpet:0x26282a,rim:0x77746a,clad:0x2f3331,inpaint:0x2f5039,wood:0x9a7a52,wood2:0x876842,frame:0x3a3b38},
 nose:2.82,rear:[[.5,-2.6],[1.6,-2.6]],sill:.62,lowF:.62,lowB:.66,cab:[.96],deck:'bed',noquarter:1,
 edge:[[2.78,1.3],[2.396,1.49],[1.785,1.566],[.796,1.596],[-2.6,1.635]],rail:[[2.01,2.35],[1.477,2.395],[.966,2.385]],
 sec:[[.62,.045],[.80,.014],[1.04,0],[1.34,.004],[1.54,.022]],roll:[.07,.06,.010,.016],
 A:[[2.34,1.489],[2.06,2.343]],C:[[.796,1.608],[1.01,2.374]],cr:.15,tr:.06,bow:.06,sb:.10,cb:.02,lip:.08,lipY:.09,tf:.05,tb:0,tum:.11,post:.065,postU:.06,ledge:.005,rake:[[.62,-.03],[.95,0],[1.28,-.03]],
 archF:[.55,.32,1.02,.30],archB:[.55,.32,1.02,.30],nowell:[0,1],doors:[{a:2.18,a1:2.2,b:.92,b2:.95,sill:.8,hy:1.457}],side:[],drip:'paint',dome:.03,edgeH:.035,cowl:8,
 mouth:[rect(-.83,1.03,.83,1.205,.014,1)],
 wheel:{tread:'at',rim:'steel',stuff:'rim',hub:'grease',dish:.34,n:8,lugN:8},
 under:{kind:'ladder',transfer:1,rail:.43,rh:.17,mid:.86,over:[.98,1.00],bay:0,airbox:0,bedpan:0,engine:{n:6,cover:'iron',air:'box',diesel:1,at:[0,.80,1.36]},box:{auto:0,L:.66},front:{kind:'solid',spring:'leaf',off:-.16,drive:1,r:.056},rear:{kind:'solid',spring:'leaf',leaf:.74,r:.062,big:.17},pipe:{x:-.22,cat:.55,muffler:-.35,tail:[-.62,.62,-.95]},
  tank:[{at:[-.80,.72,-.20],size:[.42,.40,.86],stuff:'steel',hex:0x7c7d76}],
  more(k,s,g){const f=k.far;K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[0,.80,-2.22],[0,-1,0])
   // Battery box, two air bottles, the tool chest, the drain hoses.
   k.on('iron').box(.36,.36,.44,[.80,.74,.42],.02);if(!f){k.on('steel').box(.02,.05,.10,[.985,.80,.42],.004);k.on('black').box(.37,.02,.45,[.80,.925,.42],.004)}k.on('frame').box(.36,.34,.50,[.80,.74,-.12],.015);if(!f){k.on('iron').box(.012,.26,.42,[.985,.74,-.12],.006);k.on('steel').box(.02,.03,.08,[.994,.84,-.12],.003)}
   k.on('iron');for(const x of [.20,-.02])k.at([x,.70,-.62],[Q,0,0],()=>k.lathe([[0,-.24],[.07,-.235],[.092,-.20],[.092,.20],[.07,.235],[0,.24]],f?8:18));if(!f){k.on('black');k.tube(bend([[.20,.79,-.50],[.34,.86,-.40],[.38,.86,.3],[.80,.93,.36]],.06),.008,5);k.tube(bend([[-.02,.79,-.74],[.10,.90,-.95],[.40,.86,-1.5]],.06),.008,5)}
   // Straps of the tank, the steps under the doors.
   k.on('iron');for(const z of [.06,-.46])k.box(.44,.42,.035,[-.80,.72,z],.05);k.both(()=>{k.on('clad').box(.17,.035,.40,[.93,.50,2.38],.01);k.box(.17,.030,.36,[.93,.50,.98],.01);k.on('iron');for(const z of [1.13,.83])k.box(.03,.34,.03,[.90,.66,z],.004)})}},
 in:{dog:[.24,.27,1.02,2.60],dz:2.15,sz:1.5,back:1.02,fl:1.00,hump:0,tunnel:[.27,.30],card:'vinyl',cardHex:0x37503f,liner:'liner',pillar:'liner',floor:'hard',mats:1,door:{stuff:'vinyl',hex:0x3d5a47,arm:'vinyl',armHex:0x2f4637},
  seat:{stuff:'leather',hex:0x68746a,side:'leather',sideHex:0x37523f,pipes:5,seam:0x8b968c,fold:0x3d473f,w:.56,back:.68},
  dash:{h:.34,topHex:0x363a39,stuff:'hard',hex:0x343837,cluster:{w:.46,h:.18,hood:.015,out:.03,kind:'twin',max:140,rev:3.5,r:.068},vents:[[-.70,.055,.10,.045],[.42,.03,.12,.07]],
   list:[{t:'switches',x:.0,y:.095,w:.18,h:.040,n:4,lit:[0,1,3]},{t:'knobs',x:.0,y:.03,w:.17,h:.040,n:3},{t:'knobs',x:.0,y:-.02,w:.17,h:.032,n:3},{t:'radio',x:.41,y:-.055,w:.20,h:.055},{t:'clock',x:-.70,y:-.035,w:.09,h:.09},{t:'cubby',x:.70,y:-.055,w:.26,h:.06},{t:'knobs',x:-.10,y:-.115,w:.34,h:.030,n:4}]},
  wheel:{kind:'y3',hub:'round',hr:.052,r:.232,t:.0145},mid:{box:0,gear:{ribs:6,s:1.5,h:.30,x:.02,z:1.51,y:1.198},transfer:null,brake:{x:.15,z:1.24,y:1.03}}},
 within(k,s,r){const y=r.fl+.19
  k.on('hard',0x323635).box(.40,.20,.52,[-.03,r.fl+.095,1.34],.05);k.box(.34,.10,.62,[-.03,r.fl+.045,1.86],.04);k.on('hard2',0x3d4240).box(.36,.022,.30,[-.03,y+.005,1.27],.012);k.on('black').box(.30,.014,.24,[-.03,y+.014,1.27],.01);if(k.far)return
  // The hoist's little levers in the tray, papers, the red tag on the key.
  k.on('hard2').box(.14,.020,.20,[-.05,y+.026,1.25],.006);for(const [x,z] of [[-.08,1.30],[-.02,1.30],[-.05,1.20]]){k.on('steel').rod([x,y+.03,z],[x,y+.075,z+.01],.005,6);k.on('black').lathe([[0,0],[.013,.006],[.013,.018],[0,.024]],10,[x,y+.072,z+.01])}k.on('plate',0xd8d6c8).box(.10,.004,.14,[.06,y+.024,1.26],.001,[0,.3,0])
  k.bone('steering',()=>{k.on('red').box(.020,.050,.005,[r.wc[0]-.17,r.wc[1]-.115,r.wc[2]+.10],.002,[0,0,.1])})},
 body(k,s){const f=k.far
  const M=K.front(k,s);K.grille(k,s,M,{x0:-.555,x1:.555,y0:1.038,y1:1.197,n:6,t:.010,d:.026,stuff:'grille',badge:.075,bo:.020});K.lamp(k,M,{kind:'box',x:.695,y:1.118,w:.25,h:.150,o:-.010,ribs:8,ring:'black',yaw:.08})
  K.sweep(k,M.nose,1.10,[[0,.985],[.06,.982],[.095,.965],[.105,.88],[.105,.76],[.085,.68],[.04,.655],[0,.655]],'paint',{y:.85});K.sweep(k,M.nose,1.08,[[.100,.845],[.114,.840],[.114,.800],[.100,.795]],'black',{y:.85});K.sweep(k,M.nose,1.00,[[0,.655],[.06,.652],[.075,.60],[.04,.56],[-.02,.56]],'clad',{y:.85})
  K.lens(k,K.raised(M.nose,.104),[[.60,.885],[.84,.885],[.84,.940],[.60,.940]],'amber',{o:.004,rib:.03,frame:'black'});K.grille(k,s,{nose:K.raised(M.nose,.100)},{x0:-.30,x1:.30,y0:.885,y1:.945,n:3,nv:1,t:.012,d:.006,stuff:'black'});K.plate(k,s,[0,.735,s.nose+.112])
  k.both(()=>{const p=M.nose(.56,.74);k.on('black').box(.18,.085,.03,[p[0],p[1],p[2]+.106],.01,[0,.12,0]);k.on('lamp').box(.145,.058,.012,[p[0]+.002,p[1],p[2]+.122],.008,[0,.12,0])})
  K.side(k,s,2.38,1.25,()=>k.on('amber').box(.08,.035,.012,[0,0,.002],.004));K.sideword(k,s,'KRONBERG',1.66,1.16,.040,'silver');K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.002,.030],[.006,.040],[.050,.036],[.072,.016],[.080,-.004]]})
  K.cabback(k,s,{y0:.80});K.fit(k,s,{wipers:{x:[.62,-.10],len:.60},mirror:{kind:'west',w:.17,h:.32,out:.20,stuff:'trim',arm:'trim'},handles:{kind:'flap'}});k.both(()=>{if(!f)k.on('iron').tube(bend([[.90,1.62,.99],[.96,1.62,.97],[.96,2.10,.97],[.90,2.10,.99]],.03),.011,7)})
  // The platform: sleepers, a green frame, planks.
  const W=1.12,Y=1.17,zf=.78,zb=-2.60,L=zf-zb,zm=(zf+zb)/2,H=.40;k.on('frame');k.both(()=>k.box(.08,.12,L-.1,[.43,Y-.16,zm],.01));for(let z=zb+.18;z<zf;z+=.52)k.box(2*W-.05,.07,.06,[0,Y-.065,z],.008)
  const n=f?1:14;for(let i=0;i<n;i++){k.on(i%3===1?'wood2':'wood',i%3===2?0x8d7049:undefined).box(2*W/n-.006,.032,L-.02,[lerp(-W,W,(i+.5)/n),Y-.012,zm],.004)}
  k.on('paint');k.both(()=>{k.box(.045,.115,L,[W+.012,Y-.045,zm],.008)});k.box(2*W+.07,.115,.045,[0,Y-.045,zf],.008);k.box(2*W+.07,.165,.05,[0,Y-.068,zb],.008);if(!f)k.at([0,Y-.07,zb-.027],[0,Math.PI,0],()=>{K.word?.(k,'KRONBERG',[-.62,0,0],.060,'rust')})
  // Boards on both sides between green stakes; the back stands open.
  k.both(()=>{for(let i=0;i<4;i++){const y=Y+.015+(i+.5)*H/4;for(const [a,b] of f?[[zb+.03,zf-.03]]:[[zb+.03,-.93],[-.95,zf-.03]])k.on((i+(a<-1))%2?'wood2':'wood').box(.030,H/4-.010,b-a,[W-.004,y,(a+b)/2],.005)}
   k.on('paint');for(const z of [zb+.03,zf-.03])k.box(.060,H+.09,.060,[W+.004,Y+H/2+.005,z],.008);for(let i=1;i<7;i++){const z=lerp(zb+.03,zf-.03,i/7);k.box(.014,H+.05,.055,[W+.020,Y+H/2-.01,z],.003);if(!f)for(let j=0;j<4;j++)k.on('steel').at([W+.026,Y+.015+(j+.5)*H/4,z],[0,0,-Q],()=>k.lathe([[.011,0],[.010,.004],[0,.006]],8)),k.on('paint')}
   if(!f)for(const z of [-2.1,-1.0,.2]){k.on('iron').box(.012,.075,.035,[W+.040,Y-.03,z],.003);k.lathe([[.012,0],[.012,.03]],8,[W+.045,Y-.075,z])}})
  // The guard behind the cab: bars left and right, the window left free.
  const G=2.48,x=W-.02,z=zf-.02;k.on('paint');k.box(2*x,.42,.026,[0,Y+.21,z],.006);k.both(()=>{k.box(.065,G-Y+.10,.055,[x,(G+Y)/2+.05,z],.008);k.box(.045,G-Y-.40,.040,[.52,(G+Y+.40)/2,z],.006);for(let i=0;i<7;i++)k.box(x-.52,.026,.022,[(x+.52)/2,lerp(Y+.50,G-.08,i/6),z],.004)});k.box(2*x+.06,.065,.055,[0,G,z],.010);k.box(1.04,.045,.035,[0,Y+.43,z],.006)
  // On the platform: a winch and a chainsaw by the guard, a cant hook, a chain, a hook.
  const y=Y+.006;k.on('iron').box(.48,.05,.30,[.50,y+.025,.50],.01);k.on('steel',0x55595a).at([.50,y+.19,.50],[0,0,Q],()=>k.lathe([[0,-.24],[.13,-.235],[.14,-.21],[.085,-.19],[.085,.03],[.14,.05],[.145,.20],[.12,.235],[0,.24]],f?10:24));if(!f){k.on('black');for(let i=0;i<9;i++)k.at([.44+i*.024-.06+.02,y+.19,.50],[0,0,Q],()=>k.lathe([[.092,-.010],[.098,0],[.092,.010]],20))}
  saw(k,[-.02,y,.42],.25);k.at([.56,y,-1.45],[0,.72,0],()=>{k.on('amber',0xd1a02c).rod([0,.055,-.62],[0,.055,.50],.026,f?6:12);k.on('black');k.rod([0,.055,-.70],[0,.055,-.60],.028,f?6:12);k.on('iron').lathe([[.032,-.04],[.034,0],[.032,.04]],12,[0,.055,.48]);k.tube(bend([[0,.06,.44],[.12,.10,.50],[.20,.05,.62],[.13,.03,.72]],.05),.014,f?4:8);k.on('steel').rod([0,.055,.50],[0,.045,.66],.012,8)})
  K.chain(k,[[-.55,y+.02,-1.05],[-.35,y+.02,-1.25],[-.10,y+.02,-1.18],[-.05,y+.02,-1.42],[-.36,y+.02,-1.50],[-.62,y+.02,-1.36],[-.66,y+.02,-1.70],[-.30,y+.02,-1.78],[.02,y+.02,-1.70]],{hex:0x3a3b3a,r:.022});k.on('steel').tube(bend([[-.78,y+.02,-1.00],[-.62,y+.02,-1.02],[-.58,y+.02,-1.12],[-.70,y+.02,-1.16]],.03),.013,f?4:8);K.coil(k,[.72,y,-2.10],{r:.16})
  // Lamps, rubber flaps, the beam underneath, the hook.
  k.both(()=>{k.on('black').box(.36,.105,.05,[.80,.935,-2.555],.008);for(const [x,c,w] of [[.70,'red',.13],[.83,'amber',.09],[.925,'clear',.07]])k.on(c).box(w,.080,.014,[x,.935,-2.585],.004);k.on('iron').box(.05,.16,.05,[.80,1.04,-2.53],.006);k.on('rubber').box(.52,.44,.014,[.83,.66,-2.18],.004);k.on('iron').box(.54,.05,.03,[.83,.885,-2.18],.005);k.box(.06,.42,.05,[.46,.86,-2.52],.006)})
  k.on('steel',0x7d766a).box(2.10,.115,.065,[0,.735,-2.60],.01);if(!f){k.on('rust');for(const [x,w] of [[-.7,.16],[.2,.10],[.86,.12]])k.box(w,.05,.004,[x,.72,-2.634],.001)}K.plate(k,s,[0,.95,-2.60],Math.PI);K.hitch(k,-2.62,.86)
  // Mudguards over the twin tyres.
  k.both(()=>{const e=Array.from({length:f?6:14},(_,i)=>{const a=lerp(-.10,Math.PI+.10,i/(f?5:13));return [-s.F+Math.cos(a)*.52,s.R+Math.sin(a)*.525]});const g=(d,fl)=>k.loft([.555,1.095].map(x=>e.map(([z,q])=>[x,q+d,z])),{closed:false,flip:fl});k.on('rubber');g(0,false);g(-.006,true)})
 }}
/** A chainsaw set down on its foot. */
function saw(k,p,yaw){const f=k.far;k.at(p,[0,yaw,0],()=>{k.on('red',0xa52a22).box(.15,.16,.26,[0,.10,0],.035);k.on('black').box(.155,.07,.20,[0,.045,-.01],.02);k.on('iron').box(.09,.10,.09,[-.10,.08,.03],.02);if(f)return;k.on('black');k.tube(bend([[0,.13,-.10],[0,.23,-.14],[0,.23,-.26],[0,.05,-.26],[0,.05,-.12]],.04),.016,8);k.tube(bend([[-.10,.07,.06],[-.10,.28,.04],[.09,.28,.02],[.09,.08,.02]],.05),.013,8);k.on('steel').box(.010,.075,.44,[.055,.10,.34],.004);k.on('iron').box(.006,.090,.45,[.055,.10,.34],.004)})}
