import * as K from './kin.mjs'
import {xj,xjunder,xjin,xjface,xjback} from './w17.mjs'
const {lerp,bend}=K
/** The square one made for the trail: raised, breathing above the roof, its spare wheel behind. */
export default {...xj,id:'37',name:'Trail-XJ',R:.385,tw:.25,track:.765,colours:{paint:0x7d5428,cloth:0x9a6432,soft:0x3a2c20,hard:0x3b3a38,hard2:0x9a6a36,liner:0x7a5838,carpet:0x3a2b1e,clad:0x474a4c,inpaint:0x8a5f32,bumper:0x55534f},
 trap:1,archF:[.51,.31,.985,.13],archB:[.50,.30,.965,.13],wheel:{tread:'mud',rim:'steel',stuff:'alloy',hex:0x85837c,hub:'cap',capStuff:'black',dish:.34,n:5},spare:{at:[-.12,1.10,-2.33],out:[0,0,-1]},
 under:{...xjunder,box:{auto:0,L:.50},pipe:{...xjunder.pipe,two:0},more(k,s,g){const f=k.far;K.loose(k,{R:s.R*.93,tw:s.tw*.92,rr:s.rr,...s.wheel},[0,.53,-1.74],[0,-1,0])
   // The skid plate under the transfer case.
   k.on('steel',0x8a7c6b).at([0,g.mid-.075,-.02],[Math.PI/2,0,0],()=>k.panel(K.round([[-.40,-.24,.03],[-.10,-.24,.03],[-.04,-.17,.03],[.40,-.17,.03],[.40,.20,.03],[-.40,.20,.03]],0,3),f?[]:[-.16,.0,.12].flatMap(x=>[K.rect(x-.02,-.10,x+.02,.0,.018,3),K.rect(x-.02,.05,x+.02,.12,.018,3)]),(u,v)=>[u,v,0],{deep:.014,r:.004,back:1}))}},
 in:xjin({auto:0,card:'hard2',cardHex:0x94602e,pillar:'hard2',visorHex:0x82592f,door:{stuff:'leather',hex:0x8f5b2b,arm:'leather',armHex:0x7a4c24},pod:1,
  seat:{stuff:'leather',hex:0xa06a34,side:'leather',sideHex:0x8a5828,seam:0xd2a266,fold:0x5e3a1c,pipes:2,w:.54,back:.62},
  dash:{h:.31,stuff:'hard2',hex:0x7c5128,topHex:0x6a4524,cluster:{w:.42,h:.15,hood:.02,out:.03,kind:'wide',max:200,stuff:'hard',hex:0x35342f},vents:[[-.66,.03,.05,.12],[.66,.04,.05,.10]],stack:{w:.34,x:.03,y:.115,panel:'hard',hex:0x32312e,list:[{t:'heater',h:.070,dials:1},{t:'radio',h:.048},{t:'heater',h:.042},{t:'vents',h:.050}]}},
  wheel:{kind:'y3',hub:'round',hr:.062,r:.195,t:.0145,stuff:'hard',rim:'hard',hubStuff:'hard'},mid:{w:.175,h:.30,stuff:'hard',hex:0x3a3937,gear:{ribs:6,x:.0,h:.17,s:1.2},transfer:{x:-.075,h:.13},arm:'leather',armHex:0x4c4a47,cups:1,brake:{x:.03,z:-.20}}}),
 within(k,s,r){const f=k.far
  // A ball compass on the board; the switch box between the visors.
  const z=s.A[0][0]-.30,y=s.edge(z)+.012;k.on('black').lathe([[.040,0],[.040,.012],[.032,.018],[0,.020]],f?10:20,[.02,y,z]);k.on('dial',0x15181a).lathe([[.026,.016],[.036,.030],[.038,.046],[.030,.066],[.016,.076],[0,.078]],f?10:20,[.02,y,z]);if(!f){k.on('plate').lathe([[.0385,.040],[.0392,.044],[.0385,.048]],24,[.02,y,z]);k.on('orange').box(.004,.010,.002,[.02,y+.053,z-.037],.0005)}
  const Z=s.A[1][0]-.17,Y=s.roof(0,Z)[1]-.085;k.on('black').box(.24,.075,.19,[0,Y,Z],.014);if(!f)k.at([0,Y-.037,Z],[Math.PI/2,0,0],()=>{for(const x of [-.055,.055]){k.on('hard').box(.082,.070,.006,[x,.04,.002],.004);k.on('clear').box(.066,.052,.006,[x,.04,.005],.003);k.on('inblack').box(.082,.055,.006,[x,-.045,.002],.004);k.on('dial').box(.036,.030,.006,[x,-.045,.006],.003)}})},
 body(k,s){const f=k.far
  const M=xjface(k,s,{frame:'grille',bars:'paint',bumper:'bumper',ring:'black'});xjback(k,s,M,{word:'TRAIL-XJ',bumper:'bumper'})
  K.flares(k,s,{stuff:'clad',bolts:1,prof:[[0,-.03],[-.003,.055],[.006,.074],[.050,.070],[.085,.034],[.094,-.004]]});K.strip(k,s,.66,-.98,[[0,.565],[.024,.555],[.030,.52],[.022,.475],[-.012,.462]],'clad');K.flaps(k,s,[0,1],{y0:.30,y1:.58})
  K.sideword(k,s,'TRAIL',.90,.94,.030,'silver');K.snorkel(k,s,{});K.fit(k,s,{mirror:{kind:'square',w:.19,h:.125,out:.14},handles:{kind:'flap'}});k.bone('hatch',()=>{k.on('iron').box(.16,.16,.16,[-.12,1.10,-2.13],.012);k.on('black').box(.22,.04,.05,[-.12,1.24,-2.10],.008)})
  // The tray on the roof: a wooden-looking case, the red tool box, a black one.
  const Y=K.rack(k,s,{a:.02,b:-1.72,w:.62,h:.13,n:9,feet:3,taper:.02,r:.013});K.box(k,[.30,Y,-1.30],[.46,.27,.62],{hex:0x9c7d4c});K.box(k,[-.22,Y,-1.32],[.44,.24,.56],{hex:0xa58755});tool(k,[-.10,Y,-.62],0x9a2a20,.52,.17,.30);K.box(k,[.10,Y,-.18],[.86,.16,.30],{hex:0x2c2e30,stuff:'cover'})
  // Lamps on the bar, hooks on the bumper.
  const p=M.nose(0,.70)[2];k.both(()=>{k.on('red',0xa02a20).tube(bend([[.30,.64,p+.13],[.30,.64,p+.21],[.30,.59,p+.21],[.30,.59,p+.13]],.02),.011,f?4:8)})
 }}
function tool(k,p,hex,w,h,d){k.bone('cargo',()=>k.at(p,[0,0,0],()=>{k.on('red',hex).box(w,h,d,[0,h/2+.004,0],.014);if(k.far)return;k.on('steel');for(const x of [-.32,.32])k.box(.035,.05,.012,[x*w,h*.62,-d/2-.004],.003);k.on('black').tube(bend([[-.10,h+.004,0],[-.10,h+.045,0],[.10,h+.045,0],[.10,h+.004,0]],.02),.009,7);k.on('red',hex).box(w+.008,.014,d+.008,[0,h*.70,0],.004)}))}
