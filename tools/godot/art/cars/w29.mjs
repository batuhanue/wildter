import * as K from './kin.mjs'
import {estate,estateBody,cabin} from './w07.mjs'
import {boxer} from './w04.mjs'
const {round,lerp}=K
/** The raised estate in bronze, with the flat six. */
export default {...estate,id:'29',name:'Timber-Wagon',colours:{paint:0x6f5524,cloth:0x86673c,soft:0x2d2d2e,hard:0x39393a,liner:0x8c7658,clad:0x4a4d50,carpet:0x2f2a24,inpaint:0x614a20},
 tone:[[0,.56,'clad']],wheel:{tread:'at',rim:'spoke',stuff:'alloy',hex:0x9a9c9b,n:5,hub:'cap',dish:.68,sw:.34},
 under:{...boxer,engine:{type:'H',n:6,air:'cover',cover:'alloy',y:.40},box:{auto:1,L:.62},pan:'pan',pipe:{...boxer.pipe,tail:[.575,.402,-2.43]},tank:[{at:[.24,.36,-.92],size:[.34,.17,.38]},{at:[-.24,.36,-.92],size:[.34,.17,.38]}],well:[0,-1.92,.25],out:undefined},
 in:cabin(0x8a6a3c,0x74582f,{seam:0xc0a070,fold:0x5a4424,wheel:{r:.193},gear:{kind:'auto',x:.0,h:.17},in:{auto:1,pillar:'liner',cardHex:0x6e5534,visorHex:0x86704f},dash:{topHex:0x38383a,stack:{w:.25,x:.03,y:.125,panel:'hard',hex:0x2f3032,gap:.006,list:[{t:'vents',h:.055,hazard:1},{t:'heater',h:.055,dials:1},{t:'radio',h:.050},{t:'cubby',h:.040},{t:'radio',h:.045}]}},mid:{w:.125,h:.23,hex:0x38383a}}),
 body(k,s){
  const M=estateBody(k,s,{grille:{kind:'egg',nv:7,n:3,stuff:'chrome',t:.009,badge:.040},lamp:[[.40,.615,.03],[.72,.625,.05],[.97,.685,.03],[1.04,.775,.02],[.75,.755,.05],[.42,.735,.02]],things:[{x:.55,y:.680,r:.050},{x:.73,y:.700,r:.042},{x:.90,y:.735,w:.10,h:.04,lens:'amber'}],lampO:{back:'silver'},rail:'trim'})
  K.sweep(k,M.nose,.42,[[0,.352],[.050,.350],[.058,.335],[.040,.318],[0,.318]],'silver',{y:.40});K.sunroof(k,s,-.12,-.80,.38);K.side(k,s,.95,.80,()=>k.on('amber').box(.055,.024,.012,[0,0,.002],.004));K.flaps(k,s,[0,1],{y0:.18,y1:.38,w:.21})
  // Two pairs of skis in their clamps.
  const Y=K.bars(k,s,[-.20,-1.20],{});K.skis(k,s,Y+.012,{x:-.46,z:-.62,hex:[0xd8dadb,0x2a2c30],len:1.80});if(!k.far)for(const z of [-.20,-1.20]){k.on('black').box(.52,.022,.050,[-.32,Y+.062,z],.008);k.box(.52,.020,.050,[-.32,Y+.010,z],.006);k.on('steel').rod([-.07,Y+.005,z],[-.07,Y+.082,z],.006,7);k.on('black').box(.03,.022,.030,[-.07,Y+.082,z],.006)}
  if(!k.far){k.on('trim');k.rod([.10,Y+.02,-.35],[.46,Y+.02,-1.32],.008,8);k.rod([.22,Y+.02,-.32],[.52,Y+.02,-1.30],.008,8);k.on('red');for(const p of [[.10,Y+.02,-.35],[.22,Y+.02,-.32]])k.box(.030,.030,.10,[p[0]-.01,p[1],p[2]+.05],.008)}
 }}
