import * as K from './kin.mjs'
const {rect,round,lerp}=K
/** The old single cab of this maker; 34 is its younger face. */
export const hauler={brand:'Kuroda',wb:2.845,hw:.845,R:.375,tw:.225,rr:.205,track:.735,
 nose:2.092,rear:[[.5,-2.35],[1.2,-2.35]],sill:.50,lowF:.62,lowB:.58,cab:[-.62],deck:'bed',noquarter:1,
 edge:[[2.074,1.069],[1.5,1.13],[.819,1.188],[.145,1.208],[-.45,1.221],[-2.35,1.231]],rail:[[.505,1.73],[.086,1.764],[-.41,1.765]],
 sec:[[.50,.035],[.64,.010],[.84,0],[.96,.002],[1.14,.024]],roll:[.045,.04,.012,.018],
 A:[[.76,1.182],[.405,1.731]],C:[[-.45,1.233],[-.31,1.753]],cr:.10,tr:.05,bow:.04,sb:.06,cb:.02,lip:.05,lipY:.04,tf:.035,tb:0,tum:.105,
 archF:[.49,.29,.945,.32],archB:[.50,.30,.95,.30],nowell:[0,1],doors:[{a:.8,b:-.13,b2:-.1,sill:.55}],side:[],
 dome:.025,edgeH:.03,crown:.022,cm:.08,swell:(x,z)=>.016*K.smooth(.50,.44,Math.abs(x))*K.smooth(2.08,1.9,z)}
export const haulunder={kind:'ladder',transfer:1,rail:.40,bedpan:0,engine:{n:4,cover:'alloy',air:'round',airR:.13},front:{kind:'solid',spring:'leaf',off:-.20,drive:1},rear:{kind:'solid',spring:'leaf',leaf:.64},pipe:{x:-.24,cat:.35,muffler:-.55,tail:[-.52,.50,-2.05]},tank:{at:[.22,.41,-.45],size:[.26,.20,.62]}}
export default {...hauler,id:'16',name:'Farmhand',cab:[-.30],C:[[-.235,1.222],[-.085,1.755]],edge:[[2.074,1.108],[1.5,1.148],[.819,1.196],[.145,1.212],[-.45,1.221],[-2.35,1.231]],lip:.055,lipY:.045,archF:[.47,.28,.900,.28],
 doors:[{a:.80,b:-.165,b1:-.180,b2:-.070,sill:.55,hy:1.125,hz:.10,mt:.045,mb:.030,rt:.03,bars:[[.575,.560]]}],lines:[[1.090,.008,.045],[.775,-.008,.018,1]],bulge:[{w:.085,h:.014},null],hl:[[.60,.010,.05]],
 colours:{paint:0x6b5f48,cloth:0x6f6248,soft:0x3c352a,hard:0x4b4336,liner:0x5f5644,carpet:0x4a3d2b,rim:0x8a7a5c,wood:0x7d6244,wood2:0x6b5138},
 mouth:[rect(-.745,.832,.745,1.048,.03,2)],wheel:{tread:'mud',rim:'steel',stuff:'rim',hub:'lock',dish:.32,n:6,lugN:6},
 under:{...haulunder,front:{kind:'sla',drive:1,ix:.28,spring:'coil'},more(k,s,g){K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[0,.60,-2.0],[0,-1,0])}},
 in:{sz:.050,back:-.215,card:'vinyl',cardHex:0x6a5d44,tunnel:[.18,.16],floor:'carpet',carpetHex:0x4a3d2b,mats:1,door:{stuff:'vinyl',hex:0x5e523c},
  seat:{stuff:'leather',hex:0x776a50,side:'leather',sideHex:0x665a43,pipes:5,seam:0x9b8d6e,w:.54,back:.60},
  dash:{h:.30,topHex:0x5a503f,stuff:'hard',hex:0x51483a,cluster:{w:.42,h:.145,hood:.035,out:.05,kind:'twin',max:160},vents:[[-.66,.03,.06,.06],[.64,.04,.09,.05]],stack:{w:.27,x:.02,panel:'hard',hex:0x463e32,list:[{t:'radio',h:.055},{t:'heater',h:.050},{t:'ash',h:.045}]}},
  wheel:{kind:'pad',hub:'pad',r:.203,t:.0135},mid:{box:0,gear:{ribs:6,x:.02,h:.26,z:.14},transfer:{x:-.12,h:.18,z:.10},brake:{x:.14,z:-.18}}},
 within(k,s,r){k.bone('steering',()=>{const [x,y,z]=r.wc;k.on('inblack').lathe([[0,-.016],[.013,-.012],[.019,0],[.013,.013],[0,.017]],14,[x-.135,y+.135,z-.085])})},
 body(k,s){
  const f=k.far,M=K.front(k,s),N=M.nose,Q=Math.PI/2
  // One pale steel frame round lamps and grille; between them the car's own colour, everything sunk.
  K.sheet(k,N,[[-.745,.832],[.745,.832],[.745,1.048],[-.745,1.048]],'black',{o:-.034,deep:0});K.sheet(k,N,[[-.742,.836,.03],[.742,.836,.03],[.742,1.044,.03],[-.742,1.044,.03]],'paint',{o:-.010,deep:.026,edge:.004,holes:[[[-.452,.852,.012],[.452,.852,.012],[.452,1.030,.012],[-.452,1.030,.012]],...[1,-1].map(q=>[[.488*q,.852,.02],[.728*q,.852,.02],[.728*q,1.030,.02],[.488*q,1.030,.02]])]})
  K.bezel(k,N,[[-.748,.830,.035],[.748,.830,.035],[.748,1.050,.035],[-.748,1.050,.035]],'bumper',{w:.013,h:.012,deep:.02});K.grille(k,s,M,{x0:-.452,x1:.452,y0:.852,y1:1.030,n:5,nv:3,t:.016,d:.020,stuff:'silver',badge:.052,bo:.012});K.lamp(k,M,{kind:'box',x:.608,y:.941,w:.212,h:.152,o:-.024,ribs:7,ring:'silver',yaw:.05,cr:.022,bez:.012})
  // Under it amber lamps and two long slots with rounded ends.
  K.lens(k,N,[[.488,.752],[.700,.752],[.700,.812],[.488,.812]],'amber',{o:.006,rib:.024,r:.010,frame:'black'});for(const q of [1,-1]){const L=[[.034*q,.760,.018],[.410*q,.760,.018],[.410*q,.806,.018],[.034*q,.806,.018]];K.sheet(k,N,L,'black',{o:.002,deep:.002});if(!f){K.bezel(k,N,L,'paint',{w:.007,h:.007,deep:.002});k.on('trim').box(.36,.006,.008,[.222*q,.783,N(.2,.78)[2]+.002],.001)}}
  // The old chromed bumper on its irons.
  K.sweep(k,N,.98,[[0,.706],[.090,.706],[.116,.696],[.130,.672],[.134,.632],[.130,.592],[.116,.570],[.090,.562],[0,.562]],'bumper',{y:.77,slim:.6});K.plate(k,s,[0,.630,s.nose+.136],0,0,.37,.110);if(!f)k.both(()=>{k.on('frame');k.box(.07,.075,.20,[.42,.575,s.nose-.02],.006);k.on('steel').at([.30,.668,s.nose+.131],[Q,0,0],()=>k.lathe([[.012,0],[.011,.005],[0,.007]],8));K.shackle(k,[.42,.540,s.nose+.06])})
  K.hoodslots(k,s,.93,.06,.36,12,{len:.055,w:.010});K.cabback(k,s,{y0:.58})
  // The bed: planks between steel rails, stakes on the outside, the guard of flat steel that leans to the cab.
  K.tray(k,s,{zf:-.44,zb:-2.44,w:.90,y:.86,h:.38,style:'wood',boards:4,rim:1,stakes:[-.37,-.05,.27],guards:0});K.headboard(k,s,{z:-.46,y0:.88,y1:1.86,w:.86,top:.74,lean:.10,stuff:'iron',hex:0x55585a,bars:2})
  // Angular guards before and behind the wheel, hung on stays.
  k.both(()=>{const L=[[-.99,.470],[-1.075,.800],[-1.77,.800],[-1.93,.420]];k.on('iron',0x4b4e50).loft(L.map(([z,y],i)=>{const o=i===0||i===3?0:.006;return [[.585,y+o,z],[.905,y+o,z],[.905,y-.008+o,z+(i<2?-.006:.006)],[.585,y-.008+o,z+(i<2?-.006:.006)]]}),{caps:true});if(!f){k.on('frame');for(const z of [-1.10,-1.74])k.box(.05,.09,.05,[.70,.84,z],.004)}})
  // Hay in two layers, a shovel and a fork leaning on the guard.
  const y=.895;K.bale(k,[.32,y,-1.08],{w:.50,h:.40,d:1.0});K.bale(k,[-.28,y,-1.06],{w:.50,h:.40,d:1.0,yaw:.04});K.bale(k,[.08,y+.40,-1.16],{w:.52,h:.40,d:1.02,yaw:.10});K.bale(k,[.36,y,-2.02],{w:.48,h:.38,d:.72,yaw:-.05});K.shovel(k,[-.66,2.06,-.62],[-.52,y+.03,-1.72]);K.shovel(k,[-.36,y+.05,-2.10],[-.50,2.02,-.60],{fork:1})
  // Behind: a lamp board under the gate, the hitch, a spare number.
  k.on('frame',0x3b3d3e).box(1.62,.105,.022,[0,.742,-2.425],.005);k.both(()=>{for(const [x,c,w] of [[.735,'red',.10],[.625,'amber',.10],[.515,'clear',.10]]){k.on('black').box(w+.012,.078,.020,[x,.742,-2.440],.005);k.on(c).box(w,.064,.014,[x,.742,-2.452],.006)}if(!f){k.on('steel');for(const x of [.46,.795])k.at([x,.742,-2.437],[-Q,0,0],()=>k.lathe([[.008,0],[.007,.004],[0,.005]],8));k.on('iron').tube([[.70,.80,-2.42],[.70,.84,-2.40]],.008,6)}});K.plate(k,s,[0,.742,-2.438],Math.PI,0,.36,.090);k.on('frame').box(1.10,.09,.07,[0,.600,-2.38],.01);K.hitch(k,-2.42,.59)
  K.side(k,s,1.80,.985,()=>{k.on('black').box(.125,.048,.008,[0,0,0],.004);k.on('amber').box(.110,.036,.016,[0,0,.004],.005)});if(!f){k.both(()=>{const p=s.skin(...s.at(.99,1.005));k.on('chrome').box(.008,.028,.200,[p[0]+.003,1.005,.99],.003)});K.sideword(k,s,'FARMHAND',1.082,1.0,.016,'trim',{lift:.0085})}
  K.flares(k,s,{stuff:'paint',only:0,prof:[[0,-.03],[-.002,.010],[.005,.017],[.020,.016],[.036,.006],[.044,-.004]]});K.flaps(k,s,[0],{y0:.26,y1:.58});K.fit(k,s,{mirror:{kind:'arm',stuff:'trim',w:.225,h:.165,out:.24,arm:'chrome'},handles:{kind:'bar'}})
 }}
