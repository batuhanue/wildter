import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K
export default {
 id:'09',brand:'Kuroda',name:'Summit Dual',wb:2.85,hw:.845,R:.385,tw:.250,rr:.195,track:.735,colours:{paint:0x474c55,cloth:0x6d6f74,soft:0x3e4044,hard:0x3a3c40,liner:0x9c9b97,rim:0x5c4c3c},
 nose:2.14,rear:[[.5,-2.50],[1.2,-2.50]],sill:.50,lowF:.62,lowB:.62,cab:[-.98],deck:'bed',
 edge:[[2.12,1.05],[1.5,1.10],[.8,1.14],[0,1.15],[-1.0,1.155],[-2.45,1.155]],rail:[[.35,1.735],[-.2,1.765],[-.95,1.745]],
 sec:[[.50,.035],[.66,.008],[.88,0],[1.0,.004],[1.15,.022]],roll:[.05,.045,.010,.014],
 A:[[.84,1.14],[.30,1.73]],C:[[-.98,1.165],[-.84,1.715]],cr:.12,tr:.04,bow:.05,sb:.06,cb:.02,lip:.07,lipY:.05,tf:.04,tb:.0,tum:.115,
 archF:[.50,.27,.955,.30],archB:[.50,.27,.95,.30],
 doors:[{a:.78,b:-.18,b2:-.16,sill:.55},{a:-.18,a2:-.16,b:-.90,b1:-.90,b2:-.82,sill:.55}],side:[],
 dome:.028,edgeH:.028,crown:.025,swell:(x,z)=>.012*K.smooth(.42,.36,Math.abs(x)),cm:.07,mouth:[rect(-.72,.80,.72,.985,.012,1)],
 wheel:{tread:'mud',rim:'steel',stuff:'rim',hub:'lock',dish:.34},
 under:{kind:'ladder',transfer:1,rail:.40,engine:{n:4,cover:'alloy',air:'round'},front:{kind:'sla',drive:'4',spring:'coil',ix:.26},rear:{kind:'solid',spring:'leaf',leaf:.64},pipe:{x:.24,cat:.35,muffler:-.75,tail:[.52,.50,-2.36],two:1},tank:{at:[-.24,.40,-.55],size:[.26,.22,.85]},
  more(k,s,g){K.loose(k,{R:s.R-.03,tw:s.tw,rr:s.rr,...s.wheel},[0,.60,-2.02],[0,-1,0]);K.shield(k,[-.30,1.85,.30,1.45],.56,{stuff:'frame',holes:0})}},
 in:{sz:-.05,back:-.90,rear:[{z:-.60,heads:[-.36,.36],w:1.25,tilt:.10,d:.44}],card:'hard',cardHex:0x404247,tunnel:[.15,.16],door:{stuff:'cloth',hex:0x5c5e63},
  seat:{stuff:'cloth',hex:0x707277,side:'leather',sideHex:0x55575c,pipes:3,seam:0x9a9ca0,fold:0x4b4d51,w:.54},
  dash:{h:.30,bow:.05,stuff:'hard',hex:0x393b3f,cluster:{w:.42,h:.15,hood:.035,out:.04,kind:'wide',max:180,r:.05},vents:[[-.68,.02,.09,.07],[.68,.04,.11,.055]],stack:{w:.25,x:.02,panel:'hard',hex:0x33353a,list:[{t:'vents',h:.055,hazard:1},{t:'heater',h:.042},{t:'radio',h:.055},{t:'cubby',h:.045}]}},
  wheel:{kind:'t4',spokes:3,hub:'pad',r:.195,stuff:'soft'},mid:{w:.12,h:.17,gear:{boot:'soft',h:.21,x:.02},transfer:{x:-.055,h:.15},arm:'soft',armHex:0x4b4d53,brake:{kind:'dash'}}},
 body(k,s){
  const M=K.front(k,s),T=M.tail;K.grille(k,s,M,{x0:-.42,x1:.42,y0:.808,y1:.977,n:4,t:.014,d:.024,stuff:'grille',frame:'silver',badge:.045,bo:.018});K.lamp(k,M,{kind:'box',x:.548,y:.900,w:.225,h:.135,o:-.014,ribs:7,ring:'black',yaw:.08});K.lens(k,M.nose,[[.675,.835],[.80,.845],[.80,.965],[.675,.965]],'amber',{o:.003,rib:.03});K.lens(k,M.nose,[[.44,.812],[.655,.812],[.655,.828],[.44,.828]],'black',{o:-.010,r:.002})
  K.sweep(k,M.nose,.98,[[0,.76],[.085,.76],[.11,.74],[.115,.66],[.105,.60],[.08,.56],[0,.56]],'steel',{y:.75});k.on('black').box(.70,.055,.03,[0,.625,s.nose+.102],.006);K.plate(k,s,[0,.70,s.nose+.118],0,0,.36,.09);for(const q of [1,-1]){const p=M.nose(.60*q,.69);k.on('amber').box(.16,.05,.014,[p[0],p[1],p[2]+.108],.005,[0,q*.12,0])}
  K.cabback(k,s,{y0:.75});const B=K.tub(k,s,{y:.72,lining:'cover',cap:'trim',gate:{y0:.70}})
  k.bone('hatch',()=>{const m=(x,y)=>[x,y,s.dish(x,y)-.004];k.on('paint').bead(rect(-.56,.80,.56,1.05,.03,k.far?1:3),m,[[-.006,.002],[0,-.004],[.006,-.004],[.012,.002]],{flip:true});k.on('black').box(.18,.05,.02,[0,1.10,s.dish(0,1.10)-.006],.006);K.script(k,s,'SUMMIT DUAL',.50,.755,.030,'silver')})
  K.rearlamp(k,M,.695,.80,[[.98,1.10,'red'],[.89,.975,'amber'],[.80,.885,'red'],[.755,.795,'clear']],{rib:.03});K.sweep(k,T,.95,[[0,.70],[.14,.70],[.16,.68],[.155,.60],[.12,.575],[0,.575]],'steel',{y:.75});k.on('black').box(.62,.010,.10,[0,.705,-2.575],.003);K.plate(k,s,[0,.645,-2.665],Math.PI,0,.36,.09);K.hitch(k,-2.62,.55)
  K.flares(k,s,{stuff:'clad'});K.flaps(k,s,[0,1],{y0:.32,y1:.64});K.strip(k,s,.76,-.86,[[0,.80],[.010,.795],[.010,.765],[0,.76]],'trim')
  // Guard over the back glass.
  k.on('black');const g=(x,t)=>K.add(s.rearpane(x,t*s.rearpane.len),[0,0,-.05]);k.tube([g(-.60,.06),g(-.56,.95),g(.56,.95),g(.60,.06)].flatMap((p,i,l)=>[p]),.013,k.far?5:8);k.tube([g(-.60,.06),g(.60,.06)],.013,k.far?5:8);for(const x of [-.22,0,.22])k.rod(g(x,.06),g(x*.95,.95),.009,k.far?4:7)
  K.fit(k,s,{mirror:{kind:'square',w:.18,h:.13,out:.15},handles:{kind:'flap'}});k.on('black').tube([[-.62,s.rail(.1)+.0,.25],[-.68,2.18,.02]],.004,5)
 }}
