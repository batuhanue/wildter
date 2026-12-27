import * as K from './kin.mjs'
import {cab,cabunder,cabin} from './w12.mjs'
const {rect,round,lerp,bend,smooth}=K,Q=Math.PI/2
const hexa=(w0,w1,w2,y0,y1,y2,r)=>[[-w0,y0,r],[w0,y0,r],[w1,y1,r],[w2,y2,r],[-w2,y2,r],[-w1,y1,r]]
const flip=(L,q)=>q<0?L.map(([a,b,...r])=>[-a,b,...r]).reverse():L
const FOG=[[.555,.752,.014],[.812,.758,.014],[.790,.684,.03],[.590,.664,.03]]
/** The blue-grey double cab: a big barred mouth, lamps on the roof bar, wooden boxes in the bed. */
export default {...cab,id:'49',name:'Frontier 4x4',wb:3.224,hw:.905,R:.400,tw:.270,rr:.235,track:.845,colours:{paint:0x566779,cloth:0x4e565e,soft:0x2a2d31,hard:0x30343a,liner:0x4a4c4e,clad:0x464e57,carpet:0x222529,inpaint:0x434f5a},
 nose:2.325,sill:.52,lowF:.46,lowB:.585,cab:[-.930],gap:y=>.030*smooth(.68,.54,y)+.050*smooth(1.10,1.32,y),tub:.625,rib:null,ribs:null,rear:[[.5,-2.66],[1.30,-2.66]],yt:1.128,tum:.185,apil:.034,age:[.24,.45,.15],crust:[0x6b5a49,.70],
 edge:[[2.16,1.150],[2.0,1.202],[1.80,1.252],[1.43,1.300],[1.05,1.326],[.088,1.330],[-.95,1.325],[-2.7,1.325]],rail:[[.44,1.745],[.22,1.795],[-.10,1.820],[-.45,1.826],[-.80,1.812]],
 sec:[[.50,.045],[.66,.014],[.80,.002],[.96,.004],[1.12,.002],[1.225,0],[1.30,.024]],lines:null,bulge:[{w:.20,h:.012,flat:.4},{w:.20,h:.012,flat:.4}],roll:[.08,.075,.020,.022],
 A:[[1.05,1.330],[.44,1.745]],C:[[-.93,1.325],[-.80,1.79]],cr:.24,tr:.10,bow:.12,lip:.10,lipY:.04,rake:[[.48,-.10],[.68,-.02],[.84,0],[1.0,-.02],[1.06,-.04]],
 dome:.016,edgeH:.022,
 archF:[.430,.32,1.000,.30,undefined,undefined,.010],archB:[.480,.345,1.003,.32,undefined,undefined,.070],
 doors:[{a:.965,a1:1.000,r:.06,b:-.036,b1:.010,b2:-.010,sill:.53,hy:1.148,hz:.135},{a:-.036,a1:.010,a2:-.010,b:-.885,b1:-.800,b2:-.715,sill:.53,hy:1.157,hz:.115,r:.09}],
 filler:{side:1,z:-1.18,y:1.10,w:.19,h:.17,r:.05},
 swell:(x,z)=>.030*smooth(.62,.36,Math.abs(x))*smooth(1.80,2.28,z)-.008*smooth(.24,.05,Math.abs(x))*smooth(2.2,1.7,z)*smooth(1.05,1.3,z),hl:[[.600,.030,.046,{t1:.375,z1:2.02,s:.16}]],
 mouth:[round(hexa(.40,.475,.392,.848,.985,1.100,.04),0,3),...[1,-1].map(q=>round(flip(FOG,q),0,2)),rect(-.46,.645,.46,.752,.02,2)],
 wheel:{tread:'mud',rim:'spoke',stuff:'steel',hex:0x5c5f60,N:6,n:6,lugN:6,dish:.44,hub:'cap',capStuff:'black',sw:.42,even:1},
 under:{...cabunder,rail:.42,engine:{type:'I',n:5,diesel:1,cover:'cover',air:'cover'},box:{auto:1,L:.62},pipe:{x:-.27,cat:.60,muffler:-.62,tail:[-.60,.50,-2.40],two:1},tank:{at:[.26,.44,-.62],size:[.28,.20,.86]},more(k,s,g){K.loose(k,{R:s.R-.02,tw:s.tw,rr:.205,tread:'at',rim:'steel',stuff:'steel'},[0,.62,-2.20],[0,-1,0]);K.shield(k,[-.40,2.10,.40,1.52],.48,{stuff:'steel',holes:4})}},
 in:cabin({sz:-.150,back:-.865,rear:[{z:-.585,heads:[-.42,.42],w:1.36,tilt:.07}],card:'soft',cardHex:0x2c3034,visorHex:0x4b4c4d,seat:{stuff:'leather',hex:0x596069,side:'leather',sideHex:0x434a52,seam:0x9aa3ab,fold:0x363c43,pipes:2,w:.54,back:.65,bolster:.10},door:{mod:1,trim:'insilver',stuff:'leather',hex:0x3f464d},
  dash:{h:.35,bow:.05,topHex:0x4a4f55,stuff:'hard',hex:0x383c42,cluster:{w:.40,h:.160,hood:.055,out:.045,kind:'mod',max:220,rev:6,ring:'inchrome',r:.058},vents:[[-.72,.03,.060,.13],[-.105,.050,.056,.14],[.262,.050,.056,.14],[.78,.03,.060,.12]],trim:'insilver',trimHex:0x6b7076,trimY:-.055,trimH:.014,stack:{w:.28,x:.075,y:.165,panel:'hard',hex:0x24272b,list:[{t:'screen',h:.135,sw:.92},{t:'heater',h:.054,dials:1},{t:'switches',h:.026,n:6,lit:[2]},{t:'switches',h:.026,n:5}]}},
  wheel:{kind:'x4',hub:'pad',r:.198,trim:'hard',grips:1,badge:.026,t:.0165},mid:{w:.155,h:.28,hex:0x2f3338,gear:{kind:'auto',x:.03,h:.18,rim:'inchrome'},transfer:null,cups:1,arm:'leather',armHex:0x46536a,brake:{x:.055}}}),
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail,N=M.nose,H=K.level(N,s.yt-.014),sg=[1,-1],S1=s.FU+s.FX-(s.F+.425),R1=M.sOfB(-2.60)
  const flank=(L,stuff,{o=.004,deep=.004,edge=.003,hex,holes=[]}={})=>k.both(()=>k.on(stuff,hex).panel(round(L,0,f?1:4),holes.map(h=>round(h,0,f?1:4)),(u,v)=>{const p=s.skin(...s.at(u,v));return [p[0]+o,p[1],p[2]]},{flip:true,r:edge,deep}))
  // The mouth: a broad dull frame that stands before the face and rises into the bonnet; behind it two thin blades and the double bar that carries the oval.
  K.sheet(k,H,hexa(.41,.485,.400,.840,.985,1.108,.03),'ink',{o:-.050,deep:0});if(!f)for(let i=-4;i<=4;i++)K.sheet(k,H,[[i*.106-.005,.850],[i*.106+.005,.850],[i*.106+.005,1.100],[i*.106-.005,1.100]],'black',{o:-.022,deep:.022})
  const w=y=>lerp(.485,y>.985?.400:.410,Math.abs(y-.985)/.13)
  for(const [y,h] of [[1.058,.008],[.898,.008]])K.sheet(k,H,[[-w(y),y-h],[w(y),y-h],[w(y),y+h],[-w(y),y+h]],'grille',{o:.004,deep:.035,edge:.004,hex:0x55524d})
  for(const [y,h,o] of [[1.000,.014,.014],[.962,.017,.012]])K.sheet(k,H,[[-w(y),y-h],[w(y),y-h],[w(y),y+h],[-w(y),y+h]],'grille',{o,deep:.045,edge:.008,hex:0x5b5852})
  K.sheet(k,H,hexa(.468,.558,.420,.792,.982,1.176,.045),'grille',{o:.034,deep:.075,edge:.018,hex:0x4a4845,holes:[hexa(.402,.478,.392,.848,.985,1.100,.035)]})
  {const p=N(0,.984);k.at([0,.984,p[2]+.040],[-.05,0,0],()=>{const E=(a,b,n)=>Array.from({length:n},(_,i)=>[a*Math.cos(i/n*2*Math.PI),b*Math.sin(i/n*2*Math.PI)]),n=f?12:36;k.on('grille',0x55524d).plate(E(.132,.054,n),[],{deep:.040,r:.007});k.on('grille',0x393b3c).plate(E(.116,.042,n),[],{deep:.004,r:.002,at:[0,0,.004]})});K.badge(k,s.brand,[0,.984,p[2]+.048],.036)}
  // Lamps: one round eye and a square one under a bright brow, amber on the corner.
  {const m=K.led(k,s,M,[[.546,.940,.012],[.812,.974,.04],[.905,1.018,.05],[.976,1.122,.014],[.930,1.136,.03],[.780,1.131,.03],[.462,1.098,.010],[.536,1.010,.012]],{bowl:'lampbowl',nx:14,ny:6,eyes:[[.809,1.061,.040]],amber:[[.892,1.012],[.955,1.108],[.908,1.114],[.862,1.012]]}),L=(P,st,hex,o=.010)=>{for(const q of sg)K.sheet(k,m,flip(P,q),st,{o,deep:.004,edge:.0015,hex})}
   // In it: a dark field for each eye, bright ribs that part them, a square mirror, a clear strip along the foot.
   L([[.722,.986,.01],[.846,1.000,.01],[.852,1.104,.01],[.712,1.098,.01],[.676,1.030,.01]],'grille',0x4b535c,.0085);L([[.548,1.020,.01],[.652,1.022,.01],[.690,1.092,.01],[.482,1.088,.008]],'grille',0x4b535c,.0085);L([[.556,.965,.006],[.700,.978,.006],[.664,1.012,.006],[.552,1.008,.006]],'grille',0x565f67,.0085)
   L([[.572,1.028,.008],[.664,1.030,.008],[.668,1.086,.008],[.526,1.082,.008]],'chrome',undefined,.0095);L([[.590,1.038,.008],[.650,1.039,.008],[.652,1.078,.008],[.558,1.075,.008]],'lamp',undefined,.0125);L([[.552,.944,.004],[.812,.978,.012],[.858,1.000,.012],[.852,1.004,.008],[.808,.986,.010],[.552,.956,.004]],'lamp',undefined,.011);L([[.470,1.091,.003],[.780,1.122,.01],[.928,1.128,.01],[.928,1.121,.008],[.780,1.113,.01],[.474,1.083,.003]],'chrome',undefined,.011)}
  // The bumper: a rail across the whole width, cheeks with a slanting inner edge and a pocket each, the middle open.
  const half=[[S1,.788,.012],[S1,.640,.03],[.905,.600,.05],[.800,.566,.04],[.600,.526,.03],[.545,.560,.03],[.500,.660,.03],[.478,.756,.02]]
  K.sheet(k,N,[...half.slice().reverse(),...half.map(([x,y,r])=>[-x,y,r])],'clad',{o:u=>lerp(.068,.030,smooth(.70,.93,Math.abs(u))),deep:.12,edge:.014,step:.05,holes:sg.map(q=>flip(FOG,q))});K.sweep(k,N,S1,[[-.01,.800],[.012,.799],[.012,.786],[-.01,.786]],'ink',{y:.79})
  for(const q of sg){K.sheet(k,N,flip([[.530,.640],[.840,.650],[.840,.780],[.530,.770]],q),'black',{o:-.006,deep:0});K.sheet(k,N,flip([[.572,.672,.02],[.775,.690,.02],[.795,.750,.01],[.572,.744,.01]],q),'ink',{o:.010,deep:.01,edge:.004})
   const x=.690,y=.716,p=N(x*q,y),e=.02,g=(N(x*q+e,y)[2]-N(x*q-e,y)[2])/(N(x*q+e,y)[0]-N(x*q-e,y)[0]);k.at([p[0],p[1],p[2]],[0,-Math.atan(g),0],()=>k.at([0,0,.012],[Q,0,0],()=>{k.on('chrome').lathe([[.028,0],[.027,.008],[.022,.006]],f?8:22);k.on('lamp').lathe([[.023,.003],[.017,.009],[.008,.011],[0,.012]],f?8:22)}))}
  const W=K.wall(N,.70);K.sheet(k,W,[[-.56,.55],[.56,.55],[.50,.775],[-.50,.775]],'black',{o:-.010,deep:0});for(const q of sg)K.sheet(k,W,flip([[.225,.640,.006],[.330,.660,.006],[.335,.755,.006],[.225,.755,.006]],q),'trim',{o:.034,deep:.05,edge:.006});for(let i=0;i<4;i++)K.sheet(k,W,[[-.235,.662+i*.027],[.235,.662+i*.027],[.235,.672+i*.027],[-.235,.672+i*.027]],'trim',{o:.026,deep:.03,edge:.004});for(const q of sg)K.sheet(k,W,flip([[.335,.665],[.470,.665],[.500,.745],[.335,.755]],q),'clad',{o:.012,deep:.02,edge:.006})
  // The silver guard: a bright brow that steps up on both sides, a hole for each hook, then the plate that runs back under the engine.
  const hook=q=>flip([[.300,.600,.012],[.425,.596,.012],[.445,.538,.014],[.330,.534,.014]].reverse(),q)
  const V=K.wall(N,.70),up=(x,y)=>lerp(-.040,.074,smooth(.488,.600,y)),low=[[-.518,.612,.01],[-.250,.594,.01],[.250,.594,.01],[.518,.612,.01],[.590,.520,.03],[.560,.486,.02],[-.560,.486,.02],[-.590,.520,.03]].reverse()
  K.sheet(k,V,[[-.484,.674,.008],[-.300,.670,.02],[-.240,.646,.02],[.240,.646,.02],[.300,.670,.02],[.484,.674,.008],[.520,.606,.01],[.250,.588,.01],[-.250,.588,.01],[-.520,.606,.01]].reverse(),'steel',{o:.080,deep:.09,edge:.010,step:.05,hex:0xc2bfb6});K.sheet(k,V,low,'steel',{o:up,deep:.03,edge:.006,step:.03,hex:0x9b917f,holes:sg.map(hook)});K.sheet(k,W,[[-.46,.50],[.46,.50],[.46,.61],[-.46,.61]],'black',{o:-.050,deep:0})
  for(const q of sg){const p=W(.375*q,.565);k.on('steel',0x8d8a80).tube(bend([[p[0]-.040,.572,p[2]+.0],[p[0]-.040,.572,p[2]+.070],[p[0]+.040,.572,p[2]+.070],[p[0]+.040,.572,p[2]+.0]],.028,f?2:6),.011,f?4:8)}
  if(!f)for(const x of [-.17,.0,.17])K.sheet(k,K.wall(N,.70),[[x-.060,.494,.006],[x+.010,.494,.006],[x+.060,.588,.006],[x-.010,.588,.006]],'steel',{o:(a,y)=>up(a,y)+.004,deep:.006,edge:.004,hex:0x6f6353})
  // The bed: lined tub, a gate with its name pressed in, a dark handle.
  K.cabback(k,s,{y0:.76});K.tub(k,s,{y:.76,lining:'cover',cap:'trim',gate:{y0:.785,y1:1.282}})
  const g=(x,y,o=0)=>[x,y,s.dish(x,y)-o];k.bone('hatch',()=>{
   K.fold(k,T,[[-.690,1.235],[0,1.233],[.690,1.235]],[[-.690,1.280],[0,1.278],[.690,1.280]],{h:.010,n:10,ends:[.03,.03],both:false,lip:.05});K.fold(k,T,[[-.660,.930],[0,.930],[.660,.930]],[[-.660,.845],[0,.843],[.660,.845]],{h:.012,n:16,ends:[.02,.02],both:false,lip:.012})
   k.on('trim');k.box(.262,.100,.016,g(0,1.150,.004),.010);k.on('black').box(.160,.056,.010,g(-.015,1.143,.009),.006);k.on('trim').box(.160,.020,.016,g(-.015,1.165,.014),.005);if(!f){k.on('steel').box(.016,.016,.006,g(.095,1.150,.013),.003);k.on('trim').box(1.36,.014,.060,[0,1.288,s.dish(0,1.28)+.020],.005);K.word(k,'FRONTIER',g(0,.888,.012),.062,'clad',{rot:[0,Math.PI,0],w:1.25,gap:1.1,deep:.004});K.script(k,s,'4x4',-.60,1.10,.036,'silver')}})
  const la=M.sOfB(-2.560),lb=M.sOfB(-2.585);K.lens(k,T,[[.716,.830,.012],[lb,.838,.014],[la,1.205,.02],[.716,1.218,.012]],'smoke',{o:.006,frame:'black',deep:.03});K.lens(k,T,[[.728,1.045,.006],[lerp(lb,la,.55)-.012,1.050,.006],[la-.012,1.194,.014],[.728,1.206,.010]],'red',{o:.014,rib:.034,deep:.012});K.lens(k,T,[[.728,.982,.004],[lerp(lb,la,.40)-.012,.986,.004],[lerp(lb,la,.54)-.012,1.038,.004],[.728,1.033,.004]],'lampbowl',{o:.013,rib:.02,deep:.012});K.lens(k,T,[[.728,.843,.006],[lb-.012,.850,.010],[lerp(lb,la,.38)-.012,.974,.004],[.728,.970,.004]],'red',{o:.014,rib:.034,deep:.012})
  // Behind: a dark step from corner to corner, lower in the middle for the plate.
  for(const q of sg)K.sheet(k,T,flip([[.432,.556,.012],[.70,.572,.03],[.82,.590,.04],[R1,.640,.02],[R1,.782,.018],[.740,.786,.02],[.440,.780,.01]],q),'clad',{o:u=>lerp(.110,.040,smooth(.78,.98,Math.abs(u))),deep:.14,edge:.018,step:.03})
  const Wt=K.wall(T,.70);K.sheet(k,Wt,[[-.45,.545,.02],[.45,.545,.02],[.45,.745,.02],[-.45,.745,.02]].reverse(),'cover',{o:.070,deep:.10,edge:.012,hex:0x34373b});if(!f){for(const q of sg)for(let i=0;i<7;i++){const x=(.462+i*.042)*q,p=Wt(x,.71);k.on('rubber').box(.022,.004,.100,[x,.7885,p[2]-.058],.001)}for(let i=0;i<9;i++){const x=(i-4)*.064,p=Wt(x,.61);k.on('rubber').box(.030,.004,.060,[x,.7475,p[2]-.036],.001)}for(const q of sg){const p=Wt(.215*q,.730);k.on('black').box(.05,.018,.02,[p[0],.730,p[2]-.076],.004);k.on('clear').box(.036,.004,.012,[p[0],.720,p[2]-.078],.001)}}
  K.sheet(k,T,[[-.735,.600],[.735,.600],[.735,.800],[-.735,.800]],'black',{o:-.014,deep:0});K.plate(k,s,[0,.645,s.dish(0,.66)-.080],Math.PI,0,.34,.095);K.hitch(k,-2.68,.46)
  K.strip(k,s,-.962,-2.655,[[-.02,1.342],[.006,1.342],[.014,1.334],[.014,1.300],[.004,1.294],[-.01,1.294]],'trim')
  if(!f){k.on('ink');for(const x of [-.40,-.135,.135,.40]){const L=[];for(let i=0;i<=10;i++){const z=lerp(-.05,-.83,i/10),w=.0045*Math.min(1,i/.8,(10-i)/.8);L.push([[x-w,s.roof(x-w,z)[1]+.0012,z],[x+w,s.roof(x+w,z)[1]+.0012,z]])}k.loft(L,{closed:false,flip:false})}}
  // A ledge pressed along the foot of the doors, fading towards the wing.
  {const e=z=>smooth(.985,.70,z);K.strip(k,s,.985,-.86,[[0,z=>lerp(.832,.818,smooth(.4,-.8,z))],[z=>.004*e(z),z=>lerp(.822,.808,smooth(.4,-.8,z))],[z=>.018*e(z),z=>lerp(.772,.758,smooth(.4,-.8,z))],[z=>.020*e(z),.735],[z=>.016*e(z),.660],[z=>.006*e(z),.580],[0,.545]],'paint')}
  // The vent on the wing: a dark five-cornered shield with a bright blade.
  flank([[1.012,1.054,.012],[1.110,1.062,.012],[1.196,1.146,.014],[1.160,1.190,.014],[1.012,1.194,.008]],'black',{o:.010,deep:.014,edge:.005});flank([[1.030,1.076,.010],[1.104,1.082,.010],[1.168,1.144,.010],[1.146,1.172,.010],[1.030,1.174,.006]],'ink',{o:.0115,deep:.002});flank([[1.032,1.118,.004],[1.130,1.112,.004],[1.150,1.128,.004],[1.032,1.136,.004]],'silver',{o:.018,deep:.010})
  // The bar behind the cab: one hoop over the roof, a brace on each side that drops to the rail; two broad lamps on it.
  const yr=s.edge(-1.2)+.010,r=.036;k.on('trim');k.tube(bend([[.775,yr,-1.110],[.705,1.880,-.885],[-.705,1.880,-.885],[-.775,yr,-1.110]],.15,f?3:9),r,f?7:14);k.both(()=>{k.tube(bend([[.795,yr,-1.450],[.795,yr+.100,-1.450],[.722,1.770,-.955]],.07,f?2:6),r*.94,f?7:14);for(const [x,z] of [[.775,-1.110],[.795,-1.450]]){k.box(.110,.018,.130,[x-.006,yr+.002,z],.006);if(!f)for(const d of [-.045,.045])k.at([x-.006,yr+.011,z+d],[0,0,0],()=>k.on('steel').lathe([[.010,0],[.009,.006],[0,.007]],6));k.on('trim')}})
  for(const q of sg){const x=.340*q;K.flood(k,[[x,1.998,-.815]],{w:.262,h:.128});k.on('black').box(.250,.110,.030,[x,1.998,-.885],.010);if(!f){for(let i=0;i<6;i++)k.box(.008,.100,.020,[x+(i-2.5)*.040,1.998,-.905],.002);k.on('trim');for(const d of [-.085,.085]){k.tube(bend([[x+d,1.995,-.860],[x+d*1.1,1.920,-.855],[x+d*1.1,1.900,-.875]],.02,4),.008,6);k.box(.030,.012,.080,[x+d*1.1,1.916,-.885],.003)}}}
  if(!f){k.on('rubber').tube([[.340,1.94,-.895],[.40,1.924,-.915],[.60,1.920,-.905],[.735,1.72,-.965],[.782,1.36,-1.13]],.006,5)}
  // Two wooden boxes stand in a row along the right side; beside them a lower one, a can and a coil.
  const y=s.bedY;chest(k,[-.315,y,-2.335],[.580,1.462-y,.600]);chest(k,[-.300,y,-1.690],[.580,1.470-y,.660]);K.crate(k,[.36,y,-1.62],.46,.34,.46);K.jerry(k,[.58,y,-2.20],{hex:0x55573f});K.box(k,[.27,y,-2.28],[.36,.22,.28],{kind:'bag',hex:0x6b604a})
  // Arches in the car's colour, cut in three by fine joints; a flat step under the doors.
  K.flares(k,s,{stuff:'paint',cuts:[.30,.50,.72],prof:[[0,-.03],[-.006,.046],[-.002,.074],[.012,.084],[.050,.082],[.085,.066],[.104,.040],[.110,-.006]]})
  {const x=.965,y0=.476,ring=(z,dx)=>Array.from({length:f?6:12},(_,i)=>{const a=i/(f?6:12)*2*Math.PI;return [x+dx+Math.cos(a)*.062,y0+Math.sin(a)*.036,z]});k.both(()=>{k.on('clad').loft([[1.130,-.120],[1.100,-.030],[1.040,-.004],[.96,0],[-.72,0],[-.80,-.004],[-.855,-.030],[-.885,-.120]].map(([z,d])=>ring(z,d)),{closed:true,caps:true,flip:true});if(!f){k.on('rubber');for(const [a,b] of [[.90,.10],[-.02,-.68]])k.box(.070,.008,a-b,[x-.004,y0+.034,(a+b)/2],.003)}k.on('frame');for(const z of [.80,.02,-.62])k.tube([[.58,.50,z],[.80,.445,z],[x-.02,y0-.020,z]],.016,f?4:7)})}
  K.strip(k,s,1.10,-1.02,[[-.004,.528],[.012,.522],[.018,.505],[.012,.482],[-.02,.470]],'clad')
  K.dlo(k,s,{stuff:'black'});k.both(()=>k.bone('doorL',()=>k.on('trim').panel(round([[.930,1.345,.012],[.735,1.345,.004],[.700,1.520,.004]].map(([z,y,q])=>[...s.at(z,y),q]),0,2),[],(u,v)=>K.add(s.skin(u,v),[.006,0,0]),{flip:true,r:.003,deep:.01})))
  K.fit(k,s,{wipers:{x:[.60,-.10],len:.60},mirror:{kind:'mod',stuff:'paint',z:.840,y:1.440,w:.245,h:.178,out:.155,foot:'trim',turn:'amber'},handles:{kind:'bowl',stuff:'trim'}})
 }}
/** A stout wooden box: boards let into a frame, two battens over the lid, a hasp before. */
function chest(k,p,[w,h,d]){
 const f=k.far,tint=()=>[0x8d6f48,0x96764d,0x856741,0x9c7d55][Math.floor(k.rnd()*4)],dull=()=>[0x74634c,0x7b6a52,0x6d5c46][Math.floor(k.rnd()*3)];k.at(p,[0,0,0],()=>{
  if(f){k.on('wood',0x8d6f48).box(w,h,d,[0,h/2,0],.006);return}
  k.on('wood',0x4d3c28).box(w-.050,h-.030,d-.050,[0,h/2-.004,0],.002);const n=4,t=.055
  for(const s of [-1,1]){for(let i=0;i<n;i++){const y0=lerp(t-.01,h-t-.02,i/n)+.003,y1=lerp(t-.01,h-t-.02,(i+1)/n)-.003;for(const [W,m] of [[w,(u,v)=>[u*s,v,s*(d/2-.016)]],[d,(u,v)=>[s*(w/2-.016),v,-u*s]]])k.on('wood',dull()).panel(rect(-W/2+.02,y0,W/2-.02,y1,.002,1),[],m,{du:K.range(-W/2+.10,W/2-.08,.09),dv:[(y0+y1)/2],r:.002,deep:.006})}
   for(const y of [t/2+.002,h-.030-t/2]){k.on('wood',tint()).box(w,t,.024,[0,y,s*(d/2-.012)],.003);k.on('wood',tint()).box(.024,t,d-.048,[s*(w/2-.012),y,0],.003)}
   for(const e of [-1,1]){k.on('wood',tint()).box(t,h-.030-t*2,.022,[e*(w/2-t/2),(h-.03)/2,s*(d/2-.012)],.003);k.on('wood',tint()).box(.022,h-.030-t*2,t,[e*(w/2-.012),(h-.03)/2,s*(d/2-t/2-.024)],.003)}
   k.on('iron').box(.010,.075,.042,[s*(w/2+.002),h-.075,0],.003);k.box(.012,.030,.056,[s*(w/2+.003),h-.110,0],.004)}
  for(let i=0;i<5;i++)k.on('wood',tint()).box(w+.010,.020,d/5-.004,[0,h-.018,-d/2+(i+.5)*d/5],.003);for(const x of [-.36,.36])k.on('wood',tint()).box(t*.9,.016,d+.006,[x*w,h,0],.003)})
}
