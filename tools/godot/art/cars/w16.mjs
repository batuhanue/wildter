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
export default {...hauler,id:'16',name:'Farmhand',colours:{paint:0x6b5f48,cloth:0x6f6248,soft:0x3c352a,hard:0x4b4336,liner:0x5f5644,carpet:0x4a3d2b,rim:0x8a7a5c,wood:0x7d6244,wood2:0x6b5138},
 mouth:[rect(-.705,.755,.705,.965,.012,1)],wheel:{tread:'mud',rim:'steel',stuff:'rim',hub:'lock',dish:.32,n:6,lugN:6},
 under:{...haulunder,front:{kind:'sla',drive:1,ix:.28,spring:'coil'},more(k,s,g){K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[0,.60,-2.0],[0,-1,0])}},
 in:{sz:-0.125,back:-.56,card:'vinyl',cardHex:0x6a5d44,tunnel:[.18,.16],floor:'carpet',carpetHex:0x4a3d2b,mats:1,door:{stuff:'vinyl',hex:0x5e523c},
  seat:{stuff:'leather',hex:0x776a50,side:'leather',sideHex:0x665a43,pipes:5,seam:0x9b8d6e,w:.54,back:.60},
  dash:{h:.30,topHex:0x5a503f,stuff:'hard',hex:0x51483a,cluster:{w:.42,h:.145,hood:.035,out:.05,kind:'twin',max:160},vents:[[-.66,.03,.06,.06],[.64,.04,.09,.05]],stack:{w:.27,x:.02,panel:'hard',hex:0x463e32,list:[{t:'radio',h:.055},{t:'heater',h:.050},{t:'ash',h:.045}]}},
  wheel:{kind:'pad',hub:'pad',r:.203,t:.0135},mid:{box:0,gear:{ribs:6,x:.02,h:.26,z:.14},transfer:{x:-.12,h:.18,z:.10},brake:{x:.14,z:-.18}}},
 within(k,s,r){k.bone('steering',()=>{const [x,y,z]=r.wc;k.on('inblack').lathe([[0,-.016],[.013,-.012],[.019,0],[.013,.013],[0,.017]],14,[x-.135,y+.135,z-.085])})},
 body(k,s){
  const M=K.front(k,s);K.grille(k,s,M,{x0:-.40,x1:.40,y0:.762,y1:.958,kind:'egg',n:4,nv:2,t:.017,d:.024,stuff:'silver',frame:'bumper',badge:.05,bo:.016});K.lamp(k,M,{kind:'box',x:.555,y:.872,w:.225,h:.150,o:-.014,ribs:6,ring:'silver',yaw:.06});K.lens(k,M.nose,[[.45,.768],[.665,.768],[.665,.792],[.45,.792]],'silver',{o:.004})
  K.sweep(k,M.nose,1.0,[[0,.735],[.09,.735],[.13,.715],[.135,.68],[.122,.665],[.122,.625],[.135,.61],[.13,.565],[.09,.55],[0,.55]],'bumper',{y:.77});K.plate(k,s,[0,.645,s.nose+.143],0,0,.36,.09);k.both(()=>{k.on('amber').box(.15,.038,.014,[.55,.70,s.nose+.118],.004,[0,.1,0]);k.on('rust');k.box(.14,.012,.004,[.30,.668,s.nose+.128],.001);k.box(.05,.03,.004,[.69,.60,s.nose+.095],.001,[0,.2,0])})
  K.cabback(k,s,{y0:.58});K.tray(k,s,{zf:-.74,zb:-2.42,w:.90,y:.85,h:.33,style:'wood',rack:1.72,rackBars:1,posts:4})
  // Hay, the shovel and the fork leaning on it.
  const y=.875;K.bale(k,[.30,y,-1.30],{w:.50,h:.38,d:.95});K.bale(k,[-.25,y,-1.32],{w:.50,h:.38,d:.95,yaw:.05});K.bale(k,[.12,y+.38,-1.36],{w:.50,h:.36,d:.95,yaw:.09});K.shovel(k,[-.62,1.86,-1.72],[-.55,y+.05,-1.30]);K.shovel(k,[-.70,y+.06,-2.30],[-.50,1.72,-1.05],{fork:1})
  k.both(()=>{for(const [x,c] of [[.64,'red'],[.77,'amber'],[.52,'clear']]){k.on('black').box(.115,.08,.03,[x,.735,-2.42],.005);k.on(c).box(.10,.066,.012,[x,.735,-2.438],.004)}});k.on('frame').box(1.5,.09,.06,[0,.60,-2.38],.01);K.plate(k,s,[0,.735,-2.44],Math.PI);K.hitch(k,-2.42,.60)
  K.side(k,s,1.58,.935,()=>k.on('amber').box(.085,.035,.012,[0,0,.002],.004));K.sideword(k,s,'FARMHAND',.94,.91,.026,'chrome');K.flares(k,s,{stuff:'paint',prof:[[0,-.03],[-.002,.014],[.006,.020],[.045,.016],[.06,.004],[.066,-.004]]});K.flaps(k,s,[1],{y0:.30,y1:.70});K.fit(k,s,{mirror:{kind:'arm',stuff:'trim',w:.16,h:.12,out:.17,arm:'trim'},handles:{kind:'flap'},panes:{divide:[[0,.62]]}})
 }}
