import {rect,disc,round,lerp} from '../wildter/kit.mjs'
import {front,grille,lamp,lens,sweep,plate,sheets,raised} from './face.mjs'
import {lid,panes,wipers,mirror,handles,strip,flares,gape} from './tail.mjs'
import {bars,rack,skid} from './gear.mjs'
import {badge,word} from './marks.mjs'
export const golf={
 brand:'Volkner',wb:2.48,hw:.835,R:.315,tw:.195,rr:.190,track:.725,
 nose:2.02,faceIn:-.07,rear:[[.35,-1.97],[.85,-1.965],[.98,-1.93],[1.50,-1.60]],sill:.30,lowF:.31,lowB:.33,
 edge:[[2.0,.88],[1.4,.945],[.86,.99],[0,1.0],[-1.0,1.03],[-1.9,1.06]],rail:[[.40,1.50],[0,1.525],[-.8,1.52],[-1.6,1.475]],
 sec:[[.30,.045],[.42,.012],[.62,0],[.80,.004],[1.0,.026]],roll:[.045,.045,.012,.02],
 A:[[.92,.99],[.30,1.49]],C:null,cr:.12,tr:.09,bow:.035,sb:.06,lip:.05,lipY:.045,tf:.05,tb:.04,tum:.125,post:.05,postU:.035,
 archF:[.375,.20,.665,.30,.40,.30],archB:[.375,.20,.665,.30,.30,.42],
 doors:[{a:.80,b:-.42,b2:-.36,sill:.36}],side:[[[-.485,1.045,.03],[-.43,1.455,.04],[-1.20,1.44,.08],[-1.38,1.075,.05]]],
 dome:.03,dv:[.60,.69,.33,.45],edgeH:.035,crown:.02}
export default {...golf,
 id:'03',name:'Alpinist Mk2',colours:{paint:0x4d8a62},
 wheel:{tread:'at',rim:'holes',stuff:'alloy',hex:0xb9bcbb,hub:'cap',holes:12,dish:.30},
 under:{kind:'uni',way:'trans',awd:1,engine:{n:4,coverHex:0x9a2a22},front:{kind:'strut',drive:1,ix:.28},rear:{kind:'twist'},pipe:{x:.12,muffler:-.62,rear:-1.55,tail:[.42,.24,-1.99]},tank:{at:[-.02,.30,-.82],size:[.80,.17,.34]},well:[-.05,-1.62,.25]},
 in:{sz:-.02,rear:-.78,card:'hard',cardHex:0x45574a,cloth:'cloth',seat:{stuff:'cloth',hex:0x5f8a68,side:'soft',sideHex:0x35393a,fold:0x3f6048,pipes:1},
  dash:{h:.30,cluster:{w:.35,h:.135},stack:{w:.20,x:.0,list:[{t:'radio',h:.055},{t:'heater',h:.055},{t:'vents',h:.052},{t:'switches',h:.03,n:4}]}},wheel:{kind:'y3',hub:'round',hr:.05},mid:{w:.10,h:.14,gear:{ribs:5}}},
 body(k,s){
  const y0=.675,y1=.805,M=front(k,s,[rect(-.655,y0,.655,y1,.01,1)])
  grille(k,s,M,{x0:-.43,x1:.43,y0:y0+.004,y1:y1-.004,n:6,t:.007,badge:.045,bo:.018,d:.022,stuff:'grille'})
  lamp(k,M,{kind:'box',x:.545,y:.740,w:.20,h:.118,o:-.020,ribs:8,ring:'black',yaw:.10})
  // Big black bumper with the turn lamps and yellow fogs in it.
  const P=[[-.02,.655],[.085,.652],[.10,.64],[.105,.56],[.095,.545],[.085,.535],[.085,.40],[.06,.375],[-.02,.375]]
  sweep(k,M.nose,1.02,P,'trim',{y:.56});sweep(k,M.nose,.80,[[.10,.545],[.108,.542],[.108,.534],[.09,.53]],'black',{y:.56})
  for(const q of [1,-1]){const at=(x,y,o)=>raised(M.nose,o)(x*q,y);k.on('amber').box(.15,.045,.012,at(.50,.590,.106),.004,[0,q*.10,0]);k.on('black').box(.125,.082,.03,at(.44,.452,.088),.008,[0,q*.08,0]);k.on('amber',0xe8b820).box(.098,.060,.012,at(.44,.452,.105),.006,[0,q*.08,0])}
  k.on('black').box(.44,.05,.03,raised(M.nose,.075)(0,.475),.006)
  skid(k,s,{y0:.27,y1:.47,z0:2.02,z1:2.10,w:.36,holes:6});plate(k,s,add3(M.nose(0,.60),[0,0,.112]))
  // Behind.
  const G=lid(k,s,{y0:.62,y1:1.485,win:[[-.56,1.075,.05],[.56,1.075,.05],[.49,1.415,.05],[-.49,1.415,.05]]})
  const T=M.tail;lens(k,T,[[.50,.70],[.80,.70],[.80,.90],[.50,.90]],'red',{o:.012,rib:.022});lens(k,T,[[.505,.845],[.795,.845],[.795,.895],[.505,.895]],'amber',{o:.016});lens(k,T,[[.505,.705],[.60,.705],[.60,.745],[.505,.745]],'clear',{o:.016})
  sweep(k,T,.98,P.map(([o,y])=>[o*.95,y]),'trim',{y:.56});plate(k,s,[0,.755,s.dish(0,.755)-.008],Math.PI)
  k.bone('hatch',()=>{badge(k,s.brand,[0,.95,s.dish(0,.95)-.004],.045,{rot:[0,Math.PI,0]});word(k,'ALPINIST',[.42,.945,s.dish(.42,.945)-.003],.026,'chrome',{rot:[0,Math.PI,0]});k.on('black').box(.12,.03,.02,[0,.875,s.dish(0,.875)-.008],.006)})
  strip(k,s,s.F-.42,-s.F+.42,[[.0,.665],[.012,.66],[.012,.625],[0,.62]],'trim');strip(k,s,.80,-.88,[[0,.42],[.016,.41],[.018,.33],[-.02,.30]],'trim')
  flares(k,s,{});panes(k,s,{trim:'seal'});wipers(k,s,{});mirror(k,s,{});handles(k,s,{})
  rack(k,s,{a:-.02,b:-1.25,w:.52,h:.075,n:7,feet:2})
 }
}
const add3=(a,b)=>a.map((v,i)=>v+b[i])
