import * as K from './kin.mjs'
import {golf} from './w03.mjs'
import {golfunder,golfin} from './w13.mjs'
const {rect,bend}=K
/** The quick one: two doors, four round lamps, a tube before the bumper. */
export default {...golf,id:'39',name:'Rallye 86',R:.312,colours:{paint:0xa52a26,cloth:0x55524e,soft:0x2c2c2d,hard:0x343536,liner:0x6b625c,rim:0x4b4c4d,pan:0x7a5f50,trim:0x2b2d2e},
 mouth:[rect(-.72,.675,.72,.815,.012,1)],wheel:{tread:'at',rim:'holes',stuff:'alloy',hex:0x55575a,hub:'cap',capStuff:'black',holes:10,hr:.020,dish:.30},
 under:{...golfunder,pipe:{x:.06,cat:.42,muffler:-.20,rear:-1.55,tail:[.42,.24,-1.99],two:1},tank:{at:[-.04,.30,-.82],size:[.86,.18,.36]}},
 in:golfin({cardHex:0x38393a,door:{stuff:'cloth',hex:0x4a4846,trim:'red'},pillar:'liner',seat:{stuff:'cloth',hex:0x5a5753,side:'cloth',sideHex:0x3f3d3b,fold:0x2f2e2d,seam:0x8a3a34,pipes:1,bolster:.09},
  dash:{h:.30,topHex:0x2f3031,stuff:'hard',hex:0x343637,cluster:{w:.38,h:.140,hood:.02,out:.02,kind:'twin',max:240,rev:8},vents:[[-.64,.03,.06,.06],[.60,.04,.10,.05]],stack:{w:.27,x:.03,y:.118,panel:'hard',hex:0x2f3132,list:[{t:'radio',h:.055},{t:'heater',h:.045},{t:'vents',h:.052},{t:'cubby',h:.045}]}},
  wheel:{kind:'pad',hub:'pad',r:.186,t:.0145},mid:{w:.115,h:.17,hex:0x303233,gear:{boot:'soft',h:.19},transfer:null,brake:{x:.02}}}),
 body(k,s){const f=k.far
  const y0=.678,y1=.812,M=K.front(k,s),T=M.tail;K.grille(k,s,M,{x0:-.705,x1:.705,y0,y1,n:7,t:.007,d:.024,stuff:'grille',badge:.050,bo:.024});if(!f)k.on('red').box(1.38,.006,.006,[0,y1-.010,M.nose(0,.80)[2]+.004],.001);K.lamp(k,M,{kind:'round',x:.605,y:.745,r:.067,o:.0,ring:'black'})
  // The bumper with its amber, the pair of driving lamps, the tube and the pierced plate below.
  K.sweep(k,M.nose,1.02,[[-.02,.655],[.085,.652],[.10,.64],[.105,.56],[.095,.545],[.085,.535],[.080,.42],[.05,.385],[-.02,.375]],'trim',{y:.56});K.sweep(k,M.nose,.86,[[-.01,.385],[.030,.38],[.032,.32],[.005,.27],[-.03,.26]],'paint',{y:.42});for(const q of [1,-1]){const p=M.nose(.55*q,.60);k.on('amber').box(.17,.045,.014,[p[0],p[1],p[2]+.103],.004,[0,q*.11,0])}
  const Z=s.nose+.165;K.lamps(k,[[-.24,.735,Z-.02],[.24,.735,Z-.02]],{r:.066,ring:'chrome',cage:0});k.on('trim');k.both(()=>{k.rod([.24,.66,Z-.045],[.24,.60,Z-.06],.012,f?5:8)})
  k.on('iron');k.tube(bend([[-.50,.30,s.nose-.06],[-.45,.36,Z-.01],[-.36,.575,Z+.005],[.36,.575,Z+.005],[.45,.36,Z-.01],[.50,.30,s.nose-.06]],.09),.024,f?6:12);k.both(()=>k.rod([.30,.575,Z],[.30,.575,s.nose+.06],.016,f?5:9));K.skid(k,s,{y0:.27,y1:.455,z0:2.03,z1:2.15,w:.40,holes:5,stuff:'iron'});K.plate(k,s,[0,.510,Z-.030],0,0,.38,.085)
  // Behind.
  K.lid(k,s,{y0:.62,y1:1.485,win:[[-.56,1.075,.05],[.56,1.075,.05],[.49,1.415,.05],[-.49,1.415,.05]]});K.rearlamp(k,M,.50,.80,[[.845,.90,'amber'],[.755,.84,'red'],[.70,.75,'clear']],{rib:.022});K.sweep(k,T,.98,[[-.02,.655],[.080,.652],[.095,.64],[.10,.56],[.090,.545],[.080,.42],[.05,.385],[-.02,.375]],'trim',{y:.56});K.plate(k,s,[0,.76,s.dish(0,.76)-.008],Math.PI)
  k.bone('hatch',()=>{K.emblem(k,s,0,.95,.044);K.script(k,s,'RALLYE',.46,.95,.028,'red');k.on('black').box(.12,.03,.02,[0,.875,s.dish(0,.875)-.008],.006);k.on('black').loft([[.50,0],[.44,.02],[0,.028],[-.44,.02],[-.50,0]].map(([x,d])=>[[x,1.470,-1.60],[x,1.478,-1.63-d*2-.05],[x,1.460,-1.63-d*2-.055],[x,1.446,-1.615]]),{caps:true,flip:true})})
  K.strip(k,s,s.F-.42,-s.F+.42,[[.0,.665],[.012,.66],[.012,.625],[0,.62]],'trim');K.strip(k,s,s.F-.42,-s.F+.42,[[.0125,.648],[.014,.646],[.014,.640],[.0125,.638]],'red');K.strip(k,s,.80,-.88,[[0,.42],[.018,.41],[.020,.33],[-.02,.30]],'trim');K.flares(k,s,{stuff:'trim',prof:[[0,-.03],[-.002,.036],[.006,.046],[.034,.043],[.058,.022],[.065,-.004]]});K.fit(k,s,{});K.flaps(k,s,[1],{y0:.17,y1:.36,w:.20})
 }}
