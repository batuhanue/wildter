import {rect,disc,round,lerp} from '../wildter/kit.mjs'
import {front,grille,lamp,lens,sweep,plate,sheets,raised,sheet,bezel,hoodslots} from './face.mjs'
import {lid,panes,wipers,mirror,handles,strip,flares,gape,seam} from './tail.mjs'
import {bars,rack,skid,rackflat} from './gear.mjs'
import {badge,word} from './marks.mjs'
export const golf={
 brand:'Volkner',wb:2.48,hw:.835,R:.315,tw:.195,rr:.190,track:.725,
 nose:1.91,faceIn:-.07,rear:[[.35,-1.97],[.85,-1.965],[.964,-1.93],[1.537,-1.287]],sill:.30,lowF:.31,lowB:.33,
 edge:[[1.893,.834],[1.39,.94],[.699,1.022],[.048,1.017],[-.898,1.03],[-1.9,1.045]],rail:[[.33,1.493],[-.005,1.526],[-.648,1.538],[-1.291,1.511]],
 sec:[[.30,.045],[.42,.012],[.62,0],[.80,.004],[1.0,.026]],roll:[.045,.045,.012,.02],
 A:[[.747,1.008],[.23,1.496]],C:null,cr:.12,tr:.09,bow:.035,sb:.06,lip:.05,lipY:.045,tf:.05,tb:.04,tum:0.145,post:.05,postU:.035,
 archF:[.375,.20,.665,.30,.40,.30],archB:[.375,.20,.665,.30,.30,.42],
 doors:[{a:.76,b:-.3,b2:-.24,sill:.36}],side:[[[-.344,1.054,.03],[-.341,1.465,.04],[-.989,1.463,.08],[-1.295,1.071,.05]]],
 hl:[[.52,.010,.10],[.20,.004,.05,{ridge:1}]],bulge:[{w:.14,h:.012},{w:.14,h:.014}],lines:[[.865,.004,.03]],dome:.03,dv:[.60,.69,.33,.45],edgeH:.035,crown:.02}
export default {...golf,
 id:'03',name:'Alpinist Mk2',colours:{paint:0x4d8a62},
 wheel:{tread:'at',rim:'holes',stuff:'alloy',hex:0xb9bcbb,hub:'cap',holes:12,dish:.30},
 under:{kind:'uni',way:'trans',awd:1,engine:{n:4,coverHex:0x9a2a22},front:{kind:'strut',drive:1,ix:.28},rear:{kind:'twist'},pipe:{x:.12,muffler:-.62,rear:-1.55,tail:[.42,.24,-1.99]},tank:{at:[-.02,.30,-.82],size:[.80,.17,.34]},well:[-.05,-1.62,.25]},
 in:{sz:-0.15,rear:-.78,card:'hard',cardHex:0x45574a,cloth:'cloth',seat:{stuff:'cloth',hex:0x5f8a68,side:'soft',sideHex:0x35393a,fold:0x3f6048,pipes:1},
  dash:{h:.30,cluster:{w:.35,h:.135},stack:{w:.20,x:.0,list:[{t:'radio',h:.055},{t:'heater',h:.055},{t:'vents',h:.052},{t:'switches',h:.03,n:4}]}},wheel:{kind:'y3',hub:'round',hr:.05},mid:{w:.10,h:.14,gear:{ribs:5}}},
 body(k,s){
  const y0=.650,y1=.826,M=front(k,s,[rect(-.665,y0,.665,y1,.015,2)])
  grille(k,s,M,{x0:-.425,x1:.425,y0:y0+.012,y1:y1-.008,n:7,t:.010,badge:.050,bo:.024,d:.018,stuff:'grille'});sheet(k,M.nose,[[-.66,y0],[.66,y0],[.66,y1],[-.66,y1]],'black',{o:-.028});bezel(k,M.nose,[[-.665,y0+.004],[.665,y0+.004],[.665,y1],[-.665,y1]],'trim',{w:.007,h:.005})
  lamp(k,M,{kind:'box',x:.553,y:.744,w:.190,h:.140,o:-.008,ring:'black',yaw:.08,cr:.022,bez:.010})
  // Big black bumper with the turn lamps and yellow fogs in it.
  const P=[[-.02,.648],[.080,.645],[.096,.634],[.102,.60],[.102,.52],[.094,.505],[.066,.498],[.062,.40],[.042,.315],[-.02,.300]]
  sweep(k,M.nose,1.02,P,'trim',{y:.56});
  for(const q of [1,-1]){const at=(x,y,o)=>raised(M.nose,o)(x*q,y);k.on('black').box(.158,.058,.008,at(.535,.560,.102),.004,[0,q*.10,0]);k.on('amber').box(.142,.044,.012,at(.535,.560,.105),.004,[0,q*.10,0]);k.on('black').box(.150,.092,.04,at(.50,.432,.058),.010,[0,q*.08,0]);k.on('amber',0xd8a01c).box(.126,.070,.014,at(.50,.432,.078),.006,[0,q*.08,0]);k.on('black');for(const e of [-.03,0,.03])k.box(.003,.066,.004,at(.50+e,.432,.086),.001,[0,q*.08,0])}
  sheet(k,M.nose,[[-.30,.452],[.30,.452],[.29,.486],[-.29,.486]],'black',{o:.066})
  {const m=(a,b)=>{const p=M.nose(a,.55);return [p[0],b,p[2]+.092-(.435-b)*.55]},H=Array.from({length:5},(_,i)=>{const x=(i-2)*.115;return [[x-.036,.362,.012],[x+.018,.362,.012],[x+.036,.390,.012],[x-.018,.390,.012]]});sheet(k,m,[[-.40,.318,.02],[.40,.318,.02],[.335,.428,.02],[-.335,.428,.02]],'alloy',{o:.004,holes:H});k.on('alloy').grid(6,1,(a,b)=>{const x=lerp(-.40,.40,a),p=m(x,.32);return [x,.318+.02*b,p[2]-.22*b]},{flip:false})}
  // Behind.
  const G=lid(k,s,{y0:.62,y1:1.485,win:[[-.56,1.075,.05],[.56,1.075,.05],[.49,1.415,.05],[-.49,1.415,.05]]})
  const T=M.tail;lens(k,T,[[.50,.70],[.80,.70],[.80,.90],[.50,.90]],'red',{o:.012,rib:.022});lens(k,T,[[.505,.845],[.795,.845],[.795,.895],[.505,.895]],'amber',{o:.016});lens(k,T,[[.505,.705],[.60,.705],[.60,.745],[.505,.745]],'clear',{o:.016})
  sweep(k,T,.98,P.map(([o,y])=>[o*.95,y]),'trim',{y:.56});plate(k,s,[0,.755,s.dish(0,.755)-.008],Math.PI)
  k.bone('hatch',()=>{badge(k,s.brand,[0,.95,s.dish(0,.95)-.004],.045,{rot:[0,Math.PI,0]});word(k,'ALPINIST',[.42,.945,s.dish(.42,.945)-.003],.026,'chrome',{rot:[0,Math.PI,0]});k.on('black').box(.12,.03,.02,[0,.875,s.dish(0,.875)-.008],.006)})
  seam(k,s,Array.from({length:22},(_,i)=>{const z=lerp(1.72,-1.80,i/21);return [z,lerp(.838,.905,i/21)]}),{w:.0035});strip(k,s,s.F-.45,-s.F+.45,[[.0,.632],[.005,.629],[.005,.616],[0,.612]],'trim');strip(k,s,.80,-.80,[[0,.452],[.014,.445],[.018,.385],[-.02,.352]],'trim');hoodslots(k,s,.93,.10,.40,12,{len:.05,w:.009})
  flares(k,s,{prof:[[0,-.03],[-.002,.026],[.006,.034],[.040,.036],[.066,.022],[.074,-.004]]});k.both(()=>{const p=s.skin(...s.at(-1.20,1.0));k.at(p,[0,Math.PI/2,0],()=>{k.on('black').box(.15,.050,.006,[0,0,0],.004);k.on('trim').box(.125,.018,.010,[0,.004,.004],.003)})});panes(k,s,{trim:'seal'});wipers(k,s,{});mirror(k,s,{});handles(k,s,{})
  rackflat(k,s,{a:.02,b:-1.12,w:.54,y:s.roof(0,-.5)[1]+.050})
 }
}
const add3=(a,b)=>a.map((v,i)=>v+b[i])
