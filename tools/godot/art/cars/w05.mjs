import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
/** The big short-nosed van; 40 and 45 stand on it too. */
export const van={brand:'Braddock',wb:3.17,hw:.985,R:.365,tw:.225,rr:.205,track:.83,
 nose:2.249,rear:[[.4,-2.62],[1.447,-2.62],[2.065,-2.56]],sill:.42,lowF:.50,lowB:.44,
 edge:[[2.216,1.109],[1.82,1.25],[1.369,1.344],[.747,1.352],[-2.6,1.338]],rail:[[1.097,1.995],[.434,2.04],[-1.2,2.05],[-2.5,2.03]],
 sec:[[.42,.05],[.60,.015],[.85,0],[1.02,.006],[1.18,.022]],roll:[.06,.05,.010,.014],
 A:[[1.53,1.302],[1.165,1.988]],C:null,cr:.12,tr:.09,bow:.05,sb:.10,lip:.06,lipY:.05,tf:.06,tb:.02,tum:.135,post:.06,postU:.06,ledge:.004,
 archF:[.45,.27,.85,.26],archB:[.45,.27,.85,.26],zf:1.4,
 doors:[{a:1.425,a1:1.465,b:.41,sill:.46,hy:1.24}],drip:'paint',cowl:9,lines:[[1.145,.009,.07],[.665,.006,.045,1]],bulge:[{w:.13,h:.020,flat:.35},{w:.13,h:.020,flat:.35}],hl:[[.66,.012,.10],[.28,.006,.06,{ridge:1}]]}
export const vanunder={kind:'ladder',rail:.43,rh:.12,mid:.47,over:[.60,.60],engine:{type:'V',n:8,air:'round',cover:'orange',coverHex:0xb0501c,y:.60},box:{auto:1,L:.56},front:{kind:'sla',drive:0,ix:.30,sub:1},rear:{kind:'solid',spring:'leaf',leaf:.66},pipe:{x:.24,cat:.75,muffler:-.35,tail:[.62,.42,-2.52],two:0},pan:'inpaint'}
export const vanin={sz:0.608,auto:1,back:.05,tunnel:[.20,.06],mid0:1}

const CREAM=0xd8d0b3,TAN=0xbc9b6f,UMBER=0xab875c,OCHRE=0xa18059,BROWN=0x957253
/** The tall cap: a flat sloping brow, a hump over the living space, a lower deck behind. A brown band runs round its foot. */
const EDGE=[[0,1.135],[.400,.885],[.572,.05],[.560,-.95],[.488,-1.05],[.470,-2.36],[.26,-2.575],[0,-2.635]],BAND=.112
function cap(k,s,stuff,hex,bandHex){
 const f=k.far,P=bend(EDGE.map(([h,z])=>[0,h,z]),f?.02:.045).map(p=>[p[1],p[2]]),cz=z=>Math.max(s.RR,Math.min(s.RF,z)),w=z=>s.roofX(cz(z))+.012,b=z=>s.rail(cz(z))+.004
 const H=z=>{for(let i=1;i<P.length;i++)if(z>=P[i][1])return lerp(P[i][0],P[i-1][0],(z-P[i][1])/(P[i-1][1]-P[i][1]||1));return 0},X=(z,h)=>w(z)-.02-.20*h
 // One half of a cross-section, from the foot up the wall and round to the middle; cut in two where the band ends.
 const half=(z,H)=>{const r=Math.min(.080,H*.45),L=[[w(z),0],[w(z),Math.min(.014,H*.2)],[w(z)-.014,Math.min(.026,H*.3)]];for(let i=0,n=f?2:6;i<=n;i++){const a=i/n*Q;L.push([X(z,H-r)-r*(1-Math.cos(a)),H-r+r*Math.sin(a)])}const x=L.at(-1)[0];for(const t of f?[.5,0]:[.8,.55,.28,0])L.push([x*t,H+.022*(H/.57)**2*(1-t*t)]);return L}
 const cut=(L,h)=>{const i=L.findIndex(p=>p[1]>=h);if(i<1)return [L,[]];const a=L[i-1],c=L[i],t=(h-a[1])/(c[1]-a[1]||1),m=[lerp(a[0],c[0],t),h];return [[...L.slice(0,i),m],[m,...L.slice(i)]]}
 const even=(L,n)=>{const d=[0];for(let i=1;i<L.length;i++)d.push(d[i-1]+Math.hypot(L[i][0]-L[i-1][0],L[i][1]-L[i-1][1]));return Array.from({length:n+1},(_,j)=>{const t=j/n*d.at(-1);let i=1;while(i<L.length-1&&d[i]<t)i++;return [0,1].map(q=>lerp(L[i-1][q],L[i][q],(t-d[i-1])/(d[i]-d[i-1]||1)))})}
 const Zs=[];for(let i=1;i<P.length;i++){const n=Math.max(1,Math.ceil(Math.abs(P[i][1]-P[i-1][1])/(f?.6:.16)),Math.ceil(Math.abs(P[i][0]-P[i-1][0])/(f?.3:.07)));for(let j=0;j<n;j++)Zs.push([lerp(P[i-1][1],P[i][1],j/n),lerp(P[i-1][0],P[i][0],j/n)])}Zs.push([P.at(-1)[1],0])
 const at=h=>{const o=[];for(let i=1;i<P.length;i++)if((P[i][0]-h)*(P[i-1][0]-h)<0)o.push(lerp(P[i-1][1],P[i][1],(h-P[i-1][0])/(P[i][0]-P[i-1][0])));return o},[za,zb]=at(BAND)
 const put=(z,L,q)=>L.map(([x,y])=>[q*x,b(z)+y,z]),mir=(z,L)=>[...put(z,L,1),...put(z,L.slice(0,-1),-1).reverse()]
 const nose=[...Zs.filter(p=>p[0]>za+.002),[za,BAND]],mid=[[za,BAND+.0004],...Zs.filter(p=>p[0]<za-.002&&p[0]>zb+.002),[zb,BAND+.0004]],tail=[[zb,BAND],...Zs.filter(p=>p[0]<zb-.002)]
 k.on('paint',bandHex);for(const L of [nose,tail])k.loft(L.map(([z,h])=>mir(z,half(z,Math.max(h,.0015)))),{closed:false,flip:true})
 for(const q of [1,-1])k.loft(mid.map(([z,h])=>put(z,even(cut(half(z,h),BAND)[0],f?3:6),q)),{closed:false,flip:q>0})
 k.on(stuff,hex);k.loft(mid.map(([z,h])=>{const L=cut(half(z,h),BAND)[1],n=f?6:14;return mir(z,even(L,n))}),{closed:false,flip:true})
 return {top:z=>b(z)+H(z)+.022*(H(z)/.57)**2,x:(z,y)=>X(z,y-b(z)),b,H,w,line:z=>put(z,half(z,H(z)),-1)}
}
export default {...van,id:'05',name:'Nomad 250',colours:{paint:CREAM,paint2:BROWN,cloth:0xb59c74,soft:0x4a3c30,hard:0x5b4636,liner:0xcdbd98,carpet:0x4f4034,rim:0x7d644b,trim:0x24282d,inpaint:0xb5a68b},
 R:.373,rr:.226,tw:.235,track:.863,nose:2.105,cr:.155,tf:.055,zf:1.62,shut:z=>.772,lip:.085,yt:1.172,crown:.022,bow:.055,tum:.185,sb:.085,apil:.05,
 rear:[[.4,-2.60],[1.46,-2.61],[2.1,-2.54]],sill:.50,lowF:.62,lowB:.52,edge:[[2.00,1.290],[1.80,1.383],[1.60,1.452],[1.1,1.460],[-2.6,1.464]],rail:[[1.195,1.985],[.6,1.992],[-1,1.996],[-2.5,1.996]],A:[[1.595,1.432],[1.215,1.985]],
 sec:[[.50,.040],[.62,.014],[.80,0],[1.10,.003],[1.30,.010],[1.45,.018]],roll:[.050,.045,.030,.045],ledge:.008,
 archF:[.430,.27,.865,.26],archB:[.430,.27,.815,.26],doors:[{a:1.530,a1:1.595,b:.500,b1:.500,b2:.500,sill:.535,r:.05,hy:1.300,hz:.186,win:[[[1.480,1.522,.03],[.690,1.522,.05],[.672,1.945,.06],[1.185,1.945,.04]]],bars:[[1.225,1.140]]}],
 lines:[[.735,.008,.035,1]],dv:[1.258,.957],bulge:[],hl:[],cowl:9,drip:'paint',dripO:.012,dripR:.011,age:[.16,.45,.15],crust:[0x7a6248,.62],
 tone:[[.735,.957,'paint',OCHRE,-.420,1.518],[0,.957,'paint2',undefined,-9,1.518],[.957,1.258,'paint',TAN,-9,-.832]],bands:0,
 side:[[[.372,1.520,.045],[.372,1.948,.050],[-.648,1.948,.050],[-.648,1.520,.045]]],mouth:[rect(-.500,.915,.500,1.130,.012,2)],tonedNose:0,
 wheel:{tread:'at',rim:'holes',holes:12,hr:.078,hc:.750,stuff:'rim',hub:'grease',dish:.34},spare:{at:[-1.098,1.215,-2.135],out:[-1,0,0]},
 under:{...vanunder,engine:{...vanunder.engine},pipe:{...vanunder.pipe,two:0},tank:[{at:[-.20,.44,-.45],size:[.30,.20,.85],stuff:'steel',hex:0x8d9aa2},{at:[.20,.44,-.62],size:[.26,.18,.60],stuff:'rust',hex:0x7d5a44}],more(k,s,g){K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[0,.46,-2.18],[0,-1,0])}},
 in:{dog:[.22,.465,.67,1.54],sz:.62,auto:1,back:-2.45,fl:.52,hump:.14,deckZ:.13,deckY:.69,tunnel:[.19,.10],card:'vinyl',cardHex:0x9a7a54,liner:'liner',pillar:'liner',door:{stuff:'cloth',hex:0xb59c74},curtain:1,
  seat:{stuff:'cloth',hex:0xb09870,side:'leather',sideHex:0x9a7248,pipes:1,fold:0x7f6a4a,w:.56,back:.68},
  dash:{h:.36,topHex:0x5a4333,stuff:'inwood',hex:0x5d4230,cluster:{w:.46,h:.17,hood:.012,out:.0,kind:'twin',stuff:'inblack',rim:'inwood',rimHex:0x6b4c36,max:160},vents:[[-.72,.04,.08,.07],[-.14,.03,.055,.13],[.74,.05,.12,.055]],list:[{t:'switches',x:-.075,y:.09,w:.07,h:.03,n:2},{t:'radio',x:.055,y:.075,w:.19,h:.06},{t:'deck',x:.055,y:.005,w:.19,h:.055},{t:'heater',x:.055,y:-.065,w:.19,h:.055},{t:'switches',x:-.06,y:-.07,w:.10,h:.03,n:3}],glove:[.22,-.14,.80,.0]},
  wheel:{kind:'pad',hub:'pad',r:.205,t:.013},mid:{box:0,gear:{kind:'column'},transfer:null,brake:0}},
 within(k,s,r){ // the engine's cover between the seats, a map on it, curtains, the bed and cupboards behind
  k.on('hard',0x6b5038).box(.44,.44,.86,[0,r.fl+.24,1.10],.05);k.box(.40,.05,.50,[0,r.fl+.475,1.05],.02);k.at([.03,r.fl+.503,1.06],[0,.35,0],()=>K.chart(k,.30,.30))
  k.both(()=>{k.on('canvas',0xb59c74).loft(Array.from({length:9},(_,i)=>{const z=1.40+.018*(i%2),x=.79-.0*i;return [[x-.02*(i%2)-.035,1.905,1.045+i*.012],[x-.02*(i%2)-.02,1.80,1.16+i*.012],[x-.02*(i%2)+.02,1.45,1.34+i*.010],[x-.02*(i%2)+.04,1.22,1.44+i*.012]]}),{closed:false,flip:false})});k.on('inchrome').rod([-.79,1.908,1.09],[.79,1.908,1.09],.006,8)
  k.on('inwood',0x9a7347).box(.46,.80,1.15,[-.62,r.deckY+.40,-.45],.012);k.on('hard2',0xc7bfae).box(.48,.035,1.17,[-.62,r.deckY+.82,-.45],.008);k.on('steel');k.lathe([[.12,.002],[.13,.006],[.13,0]],20,[-.62,r.deckY+.838,-.70]);k.on('inblack');for(const z of [-.12,-.36])k.lathe([[.07,0],[.07,.012],[.05,.014],[0,.014]],16,[-.62,r.deckY+.838,z]);for(const z of [-.85,-.45,-.08])k.box(.006,.60,.34,[-.387,r.deckY+.38,z],.004)
  k.on('inwood',0x8a6540).box(1.12,.40,1.0,[0,r.deckY+.20,-1.90],.012);k.on('cloth',0x8d7650).box(1.62,.14,1.02,[0,r.deckY+.49,-1.90],.045);k.on('cloth',0xcab78e).box(1.50,.05,.60,[0,r.deckY+.57,-1.75],.02);k.on('liner',0xe6dcc2).box(.55,.12,.34,[-.36,r.deckY+.60,-2.22],.05);k.box(.55,.12,.34,[.36,r.deckY+.60,-2.22],.05)},
 body(k,s){
  const f=k.far,sg=[1,-1],flip=(L,q)=>q>0?L:L.map(([x,...r])=>[-x,...r]).reverse(),sk=(z,y)=>s.skin(...s.at(z,y))
  const M=K.front(k,s,s.mouth),N=M.nose,T=M.tail,FACE=[[-.812,.900,.045],[.812,.900,.045],[.812,1.146,.045],[-.812,1.146,.045]],BARS=[[-.498,.917,.012],[.498,.917,.012],[.498,1.128,.012],[-.498,1.128,.012]]
  // The dark face: bars deep between two square lamps in their own pans.
  K.sheet(k,N,BARS.map(([x,y])=>[x,y]),'black',{o:-.042,deep:0});K.sheet(k,N,FACE,'trim',{o:.006,deep:.014,edge:.005,holes:[BARS]});K.bezel(k,N,FACE,'trim',{w:.012,h:.016,deep:.004});K.grille(k,s,M,{x0:-.498,x1:.498,y0:.917,y1:1.128,n:7,nv:0,t:.013,d:.012,stuff:'grille',badge:.058,bo:.022});if(!f)K.bezel(k,N,[[-.505,.910,.014],[.505,.910,.014],[.505,1.135,.014],[-.505,1.135,.014]],'trim',{w:.008,h:.012,deep:.02})
  K.lamp(k,M,{kind:'box',x:.676,y:1.020,w:.205,h:.158,o:.016,yaw:.09,ring:'silver',bez:.010,cr:.022})
  for(const q of sg){K.lens(k,N,flip([[.584,.780],[.796,.780],[.796,.854],[.584,.854]],q),'amber',{o:.010,rib:.024,r:.010,frame:'black',both:false})
   const R=flip([[.012,.734,.012],[.424,.734,.012],[.424,.858,.012],[.012,.858,.012]],q);K.sheet(k,N,R,'paint',{o:.005,deep:.005,edge:.003});for(const y of [.768,.824])K.sheet(k,N,flip([[.034,y-.018,.005],[.402,y-.018,.005],[.402,y+.018,.005],[.034,y+.018,.005]],q),'black',{o:.0070,deep:.003,edge:.001})}
  if(!f)K.sweep(k,N,.90,[[0,.722],[.003,.720],[.003,.716],[0,.714]],'black',{y:.718})
  // The bumper: a deep dark beam with a crease along it and a blank plate field in the middle.
  {const plan=[[0,2.205],[.55,2.198],[.86,2.165],[.955,2.115],[.990,2.030],[.995,1.945]],P=[[-.12,.726],[-.020,.734],[-.004,.726],[.002,.706],[.004,.652],[-.010,.640],[-.012,.560],[-.024,.538],[-.12,.532]];K.wrap(k,plan,P,'trim');if(!f){k.on('trim').box(.392,.150,.016,[0,.633,2.204],.004);k.on('black');for(const x of [-.199,.199])k.box(.004,.186,.010,[x,.634,2.2015],.001);K.shackle(k,[.42,.505,2.02])}}
  K.side(k,s,1.752,1.055,()=>{k.on('black').box(.240,.046,.012,[0,0,.002],.004);k.on('hard2',0x8f897c).box(.224,.030,.010,[0,0,.0055],.003);if(!f){k.on('ink');for(const x of [-.075,-.045,-.015,.015,.045,.075])k.box(.018,.012,.002,[x,0,.0108],.0005)}});
  for(const q of sg)K.lens(k,(u,v)=>{const p=sk(u,v);return [p[0]*q,p[1],p[2]]},q>0?[[2.062,1.034],[1.922,1.034],[1.922,1.096],[2.062,1.096]]:[[1.922,1.034],[2.062,1.034],[2.062,1.096],[1.922,1.096]],'amber',{o:.012,rib:.024,r:.008,frame:'black',both:false})
  K.hoodslots(k,s,1.665,.085,.385,10,{len:.055,w:.013})
  if(!f)k.bone('hood',()=>k.on('black').tube(Array.from({length:21},(_,i)=>{const x=lerp(-.764,.764,i/20),z=1.752-.03*(x/.764)**2,p=s.hood(x,z);return [p[0],p[1]+.0004,p[2]]}),.0032,4));
  // Behind: two leaves with a ladder on one; the lamps, the bumper.
  const D=(x,y,o=0)=>[x,y,s.dish(x,y)-o];K.barn(k,s,{y0:.60,y1:1.93,hinges:[1.80,1.28,.70],win:q=>[[.085*q,1.480,.05],[.640*q,1.480,.05],[.605*q,1.850,.05],[.085*q,1.850,.05]]})
  for(const [a,b,st] of [[1.045,1.180,'red'],[.960,1.038,'amber'],[.870,.953,'clear']])K.lens(k,T,[[.842,a],[.945,a],[.945,b],[.842,b]],st,{o:.014,rib:.024,r:.008});for(const q of sg)K.bezel(k,T,[[.832*q,.860,.012],[.955*q,.860,.012],[.955*q,1.190,.012],[.832*q,1.190,.012]],'black',{w:.007,h:.014,deep:.006})
  K.sheet(k,T,[[-.90,.47],[.90,.47],[.90,.62],[-.90,.62]],'inblack',{o:-.016,deep:0});K.sweep(k,T,1.02,[[0,.590],[.120,.588],[.140,.574],[.146,.548],[.146,.470],[.136,.450],[.110,.440],[0,.440]],'trim',{y:.70,slim:.45});if(!f){k.on('rubber');for(let i=0;i<5;i++)k.box(.95,.006,.010,[0,.590,s.dish(0,.7)-.030-i*.020],.002);for(const q of sg)K.lens(k,K.wall(T,.70),[[.62*q,.500],[.74*q,.500],[.74*q,.540],[.62*q,.540]],'red',{o:.146,both:false,r:.008})}
  K.plate(k,s,D(.36,.745,.009),Math.PI,0,.43,.105)
  k.bone('hatch',()=>{K.script(k,s,'NOMAD 250',.52,1.10,.034,'black')});k.bone('gate',()=>{K.emblem(k,s,-.36,1.18,.050);if(f)return;k.on('black').box(.060,.150,.012,D(-.115,1.28,.004),.008);k.box(.022,.120,.030,D(-.115,1.28,.022),.006)})
  if(!f)for(const [q,b] of [[1,'hatch'],[-1,'gate']])k.bone(b,()=>{k.on('black').at(D(.34*q,1.440,.002),[-Q,0,0],()=>k.lathe([[.016,-.002],[.015,.020],[0,.023]],12));k.tube([D(.34*q,1.440,.024),D(.22*q,1.52,.026),D(.16*q,1.68,.020)],.0055,6)})
  // Painted wedges between the brown and the cream.
  const shape=(L,hex,o)=>K.decal(k,s,L,'paint',{hex,o});shape([[-1.225,1.189],[-.696,1.189],[-.400,.960],[-.880,.960]],UMBER,.0016);shape([[-.600,.954],[-.420,.954],[-.050,.735],[-.200,.735]],0x8a6244,.0022);shape([[-.420,.857],[-.200,.735],[-.420,.735]],BROWN,.0014)
  // The sliding door on the kerb side; its rail, pulls, a pressed field on the fixed wall.
  K.slide(k,s,-.690,-1.900,1.285,{h:.046,groove:1});k.other(()=>{k.faint(()=>{k.on('black');for(const z of [.448,-.832])k.tube(Array.from({length:16},(_,i)=>{const y=lerp(.505,1.975,i/15),p=sk(z,y);return [p[0]+.0004,y,z]}),.0032,4)});k.at(sk(-1.112,.800),[0,Q,0],()=>{k.on('black').box(.040,.066,.008,[0,0,.001],.004)})})
  if(!f)k.both(()=>{k.faint(()=>k.on('black').tube([1.50,1.66,1.82,1.975].map(y=>{const p=sk(-2.36,y);return [p[0]+.0004,y,-2.36]}),.0026,4));const R=rect(-1.640,1.500,-.900,1.945,.030,4);k.faint(()=>k.on('paint').bead(R,sk,[[-.026,.0],[-.016,.006],[-.004,.0085],[.006,.006],[.012,.0]],{flip:true,du:K.range(-1.64,-.90,.3)}))})
  // The cap and all it carries: long windows, the awning, panels, two vents, a low rack behind.
  const H=cap(k,s,'plate',0xdfd3b6,0x8f6a50),Y=H.top
  k.both(()=>{const m=(z,y)=>[H.x(z,y)+.004,y,z],W=rect(-.700,2.345,-.030,2.490,.060,f?2:6);k.on('trim').panel(W,[],m,{deep:.012,r:.005,flip:true});k.on('dial',0x263038).panel(rect(-.672,2.372,-.058,2.463,.040,f?2:6),[],(z,y)=>[H.x(z,y)+.0065,y,z],{deep:0,r:0,flip:true})})
  if(!f){k.on('black');k.both(()=>k.tube(H.line(.36).filter(p=>p[1]>H.b(.36)+BAND).map(([x,y,z])=>[-x+.0008,y+.0008,z]),.0022,4))}
  {const a=Math.atan2(.172,.835),tilt=(x,z)=>k.at([x,Y(z)+.020,z],[a,0,0],()=>K.solar(k,[0,0,0],.440,.500));tilt(-.080,.335);tilt(.372,.335)}
  K.vent(k,[.01,Y(-.42),-.42],.42,{stuff:'black',h:.055});K.vent(k,[.24,Y(-1.90)+.006,-1.90],.42)
  {const y=Y(-1.7),z0=-1.120,z1=-2.345,x=.600;k.on('steel',0xb9b6ae);k.tube(bend([[-x,y+.062,z0],[x,y+.062,z0],[x,y+.050,z1],[-x,y+.050,z1],[-x,y+.062,z0]],.05),.0125,f?5:9);if(!f)for(const q of sg)for(const z of [z0-.10,-1.73,z1+.10])k.rod([q*x,Y(z)-.012,z],[q*x,y+.056,z],.009,8);k.on('black',0x2e3338).box(1.12,.014,1.10,[0,y+.026,(z0+z1)/2],.004);if(!f){k.on('trim');for(let i=0;i<9;i++)k.box(1.12,.014,.050,[0,y+.038,lerp(z0-.09,z1+.09,i/8)],.004)}}
  // The awning's case along the kerb side, on three feet.
  k.other(()=>{const z0=.690,z1=-2.130,P=Array.from({length:f?8:24},(_,i,a=i/(f?8:24)*Math.PI*2)=>[Math.cos(a)*(.066+.012*Math.max(0,-Math.cos(a))),Math.sin(a)*.074]),x=.905,y=2.265,ring=(z,m)=>P.map(([a,b])=>[x+a*m,y+b*m,z]);k.on('plate',0xe9e4d8).loft([ring(z0-.030,1),ring(z0-.10,1),ring(lerp(z0,z1,.35),1),ring(lerp(z0,z1,.7),1),ring(z1+.10,1),ring(z1+.030,1)],{closed:true,flip:true});for(const [z,q] of [[z0,1],[z1,-1]])k.loft([ring(z-q*.034,1.05),ring(z-q*.006,1.05),ring(z,.97)],{closed:true,caps:true,flip:q<0});if(f)return;k.on('seal');for(const z of [z0-.034,z1+.034])k.loft([ring(z-.0015,1.052),ring(z+.0015,1.052)],{closed:true,flip:false});k.on('steel');for(const z of [z0-.08,z1+.08]){k.at([x+.064,y-.012,z],[0,0,-Q],()=>k.lathe([[.012,-.002],[.011,.007],[0,.009]],12))}k.on('black').loft([[z0-.10,1],[z1+.10,1]].map(([z])=>[[x+.052,y-.052,z],[x+.060,y-.046,z],[x+.0605,y-.044,z],[x+.0525,y-.050,z]]),{closed:true});for(const z of [.45,-.72,-1.90])k.on('trim').box(.070,.060,.050,[x-.080,y-.010,z],.008)})
  // Two ladders: one up the corner past the wheel, one on the tailgate's leaf, over the edge of the cap.
  k.other(()=>{const P=[[1.010,1.02],[1.012,1.50],[.985,1.86],[.950,2.06],[.905,2.150],[.835,2.165]],zz=[-1.830,-2.200];k.on('trim');for(const z of zz)k.tube(bend(P.map(([x,y])=>[x,y,z]),.05),.0135,f?6:11,{caps:true});const x=y=>{for(let i=0;i<P.length-1;i++)if(y<=P[i+1][1])return lerp(P[i][0],P[i+1][0],(y-P[i][1])/(P[i+1][1]-P[i][1]));return .9};for(const y of [1.10,1.33,1.57,1.84])k.rod([x(y),y,zz[0]],[x(y),y,zz[1]],.0105,f?5:9);if(!f)for(const z of zz){const p=sk(z,1.06);k.rod([p[0]-.004,1.06,z],[x(1.06),1.06,z],.009,8)}
   k.on('iron');const c=[1.098,1.215,-2.135],p=sk(-2.135,1.215);k.rod([p[0]-.004,c[1],c[2]],[c[0]-.03,c[1],c[2]],.030,14);k.on('steel');for(const [dy,dz] of [[.13,.10],[.13,-.10],[-.15,.10],[-.15,-.10]]){const q=sk(c[2]+dz,c[1]+dy);k.rod([q[0]-.004,q[1],q[2]],[c[0]-.075,c[1]+dy*.35,c[2]+dz*.35],.011,8)}})
  k.bone('gate',()=>{const X=[-.905,-.600],P=[[.86,.030],[1.60,.075],[2.02,.110],[2.26,.105],[2.395,.040],[2.420,-.080]],pt=(x,[y,o])=>[x,y,s.dish(x,Math.min(y,1.9))-o];k.on('trim');for(const x of X)k.tube(bend(P.map(q=>pt(x,q)),.06),.0135,f?6:11,{caps:true});const o=y=>{for(let i=0;i<P.length-1;i++)if(y<=P[i+1][0])return lerp(P[i][1],P[i+1][1],(y-P[i][0])/(P[i+1][0]-P[i][0]));return .1};for(const y of [.95,1.22,1.50,1.78,2.06,2.29])k.rod(pt(X[0],[y,o(y)]),pt(X[1],[y,o(y)]),.0105,f?5:9);if(!f)for(const x of X)for(const y of [.98,1.72])k.rod(pt(x,[y,-.004]),pt(x,[y,o(y)]),.009,8)})
  // The fold along the flank is a dark hair line; under each mirror hangs a small round one for the kerb.
  if(!f){K.strip(k,s,2.02,-2.45,[[-.001,1.193],[.0022,1.1905],[.0022,1.1875],[-.001,1.185]],'paint',0x7a6b51,[.448,-.832]);K.strip(k,s,1.10,-1.10,[[-.001,.961],[.0022,.9585],[.0022,.9555],[-.001,.953]],'paint2',0x56412d,[.448,-.832]);K.strip(k,s,1.10,-1.10,[[-.001,.736],[.0020,.7335],[.0020,.7310],[-.001,.728]],'paint2',0x56412d,[.448,-.832])}
  s.sideBars=[[-.150,1.520,1.950]];K.fit(k,s,{wipers:{x:[.40,-.36],len:.56},mirror:{kind:'arm',arm:'black',low:.12,w:.200,h:.215,out:.165,y:1.590,z:1.350},handles:{kind:'cup',stuff:'silver',more:[[.290,1.302]]}});if(!f)k.both(()=>k.bone('doorL',()=>{const X=sk(1.33,1.40)[0];k.on('black').rod([X+.150,1.500,1.352],[X+.118,1.425,1.340],.0065,7);k.at([X+.112,1.372,1.336],[0,-.2,0],()=>{k.on('trim').loft([[-.055,.030,.026],[-.050,.036,.032],[.020,.044,.038],[.050,.042,.036],[.056,.034,.028]].map(([y,a,b])=>round([[-a,-b],[a,-b],[a,b],[-a,b]],b*.7,3).map(([x,z])=>[x,y,z])),{closed:true,caps:true});k.on('mirror').plate(rect(-.034,-.042,.034,.042,.02,3),[],{deep:.002,r:.0005,at:[0,0,-.0385],rot:[0,Math.PI,0]})})}));
  K.flares(k,s,{stuff:'paint2',prof:[[0,-.03],[-.002,.016],[.004,.028],[.022,.032],[.048,.026],[.066,.010],[.074,-.004]]});K.flaps(k,s,[0,1],{y0:.24,y1:.50})
 }}
