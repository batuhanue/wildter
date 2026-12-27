import * as K from './kin.mjs'
import {xj,xjunder,xjin,xjface,xjback} from './w17.mjs'
const {rect,round,lerp,bend}=K
/** The ranger's own: lifted on long springs, a steel bar before it, the whole yard on its roof. */
export default {...xj,id:'46',gateInner:'inpaint',name:'Ranger XJ',R:.392,tw:.255,track:.775,colours:{paint:0x35573f,cloth:0x3f5f48,soft:0x222a25,hard:0x2a332d,hard2:0x36503f,liner:0x54624f,carpet:0x20291f,clad:0x303336,inpaint:0x33543d,bumper:0x4a4540},
 trap:1,archF:[.52,.315,.990,.13],archB:[.51,.305,.970,.13],wheel:{tread:'mud',rim:'slots',stuff:'alloy',hex:0x5b5c5a,N:8,n:5,dish:.34,hub:'cap',capStuff:'black'},
 under:{...xjunder,box:{auto:0,L:.50},pipe:{x:.20,cat:.45,muffler:-.52,tail:[.44,.46,-2.0],two:1},tank:[{at:[-.24,.425,-.46],size:[.23,.16,.56]},{at:[0,.55,-1.72],size:[.66,.19,.34],stuff:'rust'}],
  more(k,s,g){const f=k.far;k.on('frame').at([0,g.mid-.085,-.02],[Math.PI/2,0,0],()=>k.panel(round([[-.40,-.24,.03],[.02,-.24,.03],[.08,-.17,.03],[.40,-.17,.03],[.40,.20,.03],[-.40,.20,.03]],0,3),f?[]:[-.24,-.08,.10,.26].map(x=>rect(x-.02,-.09,x+.02,.08,.018,3)),(u,v)=>[u,v,0],{deep:.014,r:.004,back:1}));K.shield(k,[-.30,1.90,.30,1.62],.52,{stuff:'frame',holes:2})}},
 in:xjin({auto:0,card:'hard',cardHex:0x2f4a39,pillar:'hard2',visorHex:0x4c5a47,door:{stuff:'leather',hex:0x36523f,arm:'leather',armHex:0x2c4434},pod:1,
  seat:{stuff:'leather',hex:0x476650,side:'leather',sideHex:0x3a5643,seam:0x8ba590,fold:0x293d2f,pipes:2,w:.54,back:.62},
  dash:{h:.31,stuff:'hard',hex:0x29352c,topHex:0x2c3f32,cluster:{w:.42,h:.15,hood:.02,out:.03,kind:'wide',max:200,stuff:'inblack'},vents:[[-.66,.02,.05,.11],[.66,.04,.05,.10]],stack:{w:.32,x:.02,y:.115,panel:'hard',hex:0x262a27,list:[{t:'radio',h:.056},{t:'heater',h:.042},{t:'switches',h:.026,n:5,lit:[2]},{t:'vents',h:.052}]}},
  wheel:{kind:'y3',hub:'round',hr:.058,r:.195,t:.0140,stuff:'hard',rim:'hard',hubStuff:'hard'},mid:{w:.170,h:.28,stuff:'hard',hex:0x2a322c,gear:{ribs:6,x:.01,h:.17,s:1.2},transfer:{x:-.070,h:.13},arm:'leather',armHex:0x3a5643,cups:1,brake:{x:.03,z:-.20}}}),
 within(k,s,r){const f=k.far,z=s.A[0][0]-.30,y=s.edge(z)+.012,X=-.16
  // Compass on the board, the wireless hung between the visors.
  k.on('black').lathe([[.046,0],[.046,.014],[.036,.020],[0,.022]],f?10:20,[X,y,z]);k.on('dial',0x1a1e20).lathe([[.028,.018],[.040,.032],[.042,.048],[.034,.068],[.018,.080],[0,.082]],f?10:20,[X,y,z]);if(!f)k.on('plate').lathe([[.0425,.042],[.0432,.047],[.0425,.052]],24,[X,y,z])
  const Z=s.A[1][0]-.17,Y=s.roof(0,Z)[1]-.080;k.on('black').box(.30,.070,.19,[0,Y,Z],.012);if(!f){k.on('inblack').box(.27,.052,.008,[0,Y-.004,Z-.097],.003);k.on('screenlit',0xc9862f).box(.075,.024,.002,[.02,Y,Z-.1015],.001);k.on('hard2');for(let i=0;i<4;i++)k.box(.016,.012,.005,[-.10+i*.024,Y-.012,Z-.102],.002);k.on('inchrome');for(const x of [.085,.115])k.at([x,Y,Z-.100],[-Math.PI/2,0,0],()=>k.lathe([[.011,0],[.010,.012],[0,.013]],14));k.on('black').at([.17,Y-.075,Z-.02],[.2,0,.1],()=>{k.box(.055,.085,.032,[0,0,0],.012);for(let i=0;i<4;i++)k.box(.034,.004,.003,[0,.018-i*.010,-.017],.001)});k.on('black').tube(bend([[.17,Y-.115,Z-.02],[.16,Y-.17,Z],[.10,Y-.16,Z+.03],[.12,Y-.03,Z+.04]],.03),.004,5)}},
 body(k,s){const f=k.far
  const M=xjface(k,s,{frame:'grille',bumper:'bumper',horns:0,ring:'black',plate:0});xjback(k,s,M,{word:'RANGER XJ',bumper:'bumper'})
  // The bar: plate steel over the bumper, uprights each side of the grille, two square lamps, the winch.
  const S=s.nose+.17;K.bull(k,s,{y0:.50,y1:.70,out:.17,w:.82,reach:.98,back:.34,hoop:1.02,hw:.42,tubes:2,stuff:'trim',r:.024});k.on('trim');k.both(()=>{k.panel(round([[.0,.68,.02],[.055,.68,.02],[.055,1.00,.02],[.0,1.00,.02]],0,3),f?[]:[K.disc(.028,.76,.013,10),K.disc(.028,.92,.013,10)],(u,v)=>[.40+u*.0,v,S-.10+u*1.3],{deep:.010,r:.002,back:true})});k.rod([-.42,.80,S-.068],[.42,.80,S-.068],.014,f?5:9)
  K.winch(k,[0,.725,s.nose+.075]);K.flood(k,[[-.20,.880,S-.030],[.20,.880,S-.030]],{w:.17,h:.095});K.plate(k,s,[0,.512,S+.010],0,0,.36,.085)
  K.flares(k,s,{stuff:'clad',bolts:2,prof:[[0,-.03],[-.003,.055],[.006,.076],[.050,.072],[.090,.036],[.100,-.004]]});K.strip(k,s,.66,-.98,[[0,.565],[.024,.555],[.030,.52],[.022,.475],[-.012,.462]],'clad');K.steps(k,s,{y:.45,out:.06,r:.028});K.flaps(k,s,[0,1],{y0:.30,y1:.58});K.sideword(k,s,'RANGER',.92,.94,.028,'silver')
  K.fit(k,s,{mirror:{kind:'square',w:.19,h:.125,out:.14},handles:{kind:'flap'}})
  // Basket with two rails: wheel in front, cans to the left behind it, the brown case to the right.
  const Y=K.rack(k,s,{a:.10,b:-1.80,w:.66,h:.17,n:11,feet:4,taper:.03,r:.014,mesh:9});K.flood(k,[[-.44,Y+.10,.155],[.44,Y+.10,.155]],{w:.15,h:.075})
  K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[.10,Y+s.tw/2+.004,-.40],[0,1,0]);for(let i=0;i<3;i++)K.jerry(k,[-.42,Y,-1.05-i*.215],{hex:[0x4b5a34,0x445231,0x506038][i],yaw:Math.PI/2+.03*(i-1)});K.box(k,[.18,Y,-1.28],[.78,.24,.50],{hex:0x5e3f28,kind:'suit'});K.box(k,[-.02,Y,-1.63],[.56,.15,.22],{hex:0x4a4d3a,kind:'bag'})
  if(!f){k.on('strap',0x8a6a2c);k.tube([[-.18,Y+.05,-.40],[-.05,Y+s.tw+.012,-.40],[.25,Y+s.tw+.012,-.40],[.64,Y+.05,-.40]],.007,4)}
 }}
