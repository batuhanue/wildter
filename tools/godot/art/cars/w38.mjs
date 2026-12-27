import * as K from './kin.mjs'
import {estate,estateBody,cabin} from './w07.mjs'
import {boxer} from './w04.mjs'
/** The raised estate in green, with the tray and the lamp bar on its roof. */
export default {...estate,id:'38',name:'Valais Estate',colours:{paint:0x436e53,cloth:0x5f8468,soft:0x2f3132,hard:0x3b3d3e,hard2:0x4a4c4d,liner:0x7a7d74,clad:0x4d5052,carpet:0x26302a,inpaint:0x3f6650,pan:0x5d7a62},
 tone:[[0,.605,'clad',undefined,1.80,3],[0,.545,'clad']],wheel:{tread:'at',rim:'spoke',stuff:'alloy',hex:0xa5a6a2,N:7,n:7,hub:'cap',dish:.68,sw:.26},
 under:{...boxer,box:{auto:1,L:.62},pan:'pan',pipe:{...boxer.pipe,tail:[.575,.402,-2.43],two:1},tank:[{at:[.24,.36,-.92],size:[.34,.17,.38]},{at:[-.24,.36,-.92],size:[.34,.17,.38]}],well:[0,-1.92,.25],out:undefined},
 in:cabin(0x5b8265,0x4b6e55,{seam:0x9ab8a0,fold:0x34503c,wheel:{r:.192},gear:{kind:'auto',x:.0,h:.17},in:{auto:1,cardHex:0x4c6c55,door:{mod:1,trim:'hard2',stuff:'leather',hex:0x537a5e,arm:'hard2',armHex:0x3d5a46}},dash:{topHex:0x55585a,hex:0x44474a,stack:{w:.27,x:.03,y:.125,panel:'hard',hex:0x33363a,gap:.006,list:[{t:'vents',h:.060,hazard:1},{t:'heater',h:.060,dials:1},{t:'deck',h:.045},{t:'radio',h:.050}]},glove:[.24,-.12,.68,.0]},mid:{w:.135,h:.23,hex:0x3b3e40,cups:1,arm:'leather',armHex:0x5b8265}}),
 body(k,s){const f=k.far
  const M=estateBody(k,s,{grille:{n:3,stuff:'black',frame:'chrome',badge:.044,t:.013},lampO:{back:'silver'},rail:'trim'})
  // Bright plate under the chin, a fold in the bumper, the roof's window.
  K.sweep(k,M.nose,.62,[[0,.372],[.052,.368],[.064,.348],[.048,.322],[0,.318]],'silver',{y:.40});K.sunroof(k,s,-.10,-.78,.38);K.side(k,s,.95,.80,()=>k.on('amber').box(.055,.024,.012,[0,0,.002],.004));K.flaps(k,s,[0,1],{y0:.18,y1:.38,w:.21})
  // The tray: a lamp bar ahead, the green and the orange bag.
  const Y=K.rack(k,s,{a:-.52,b:-1.55,w:.52,h:.10,n:8,feet:2,taper:.02,r:.012});k.on('black').box(1.02,.070,.055,[0,Y+.045,-.47],.012);for(const x of f?[]:[-.38,.38])K.flood(k,[[x,Y+.045,-.438]],{w:.18,h:.050});bag(k,[-.24,Y+.012,-1.02],[.46,.21,.80],0x46603c);bag(k,[.25,Y+.012,-1.02],[.42,.20,.74],0xb86a22)
 }}
/** A travel bag with two belts, a zip and its handle. */
function bag(k,p,[w,h,d],hex){k.bone('cargo',()=>k.at(p,[0,0,0],()=>{const n=k.far?4:10;k.on('canvas',hex).loft(Array.from({length:n+1},(_,i)=>{const t=i/n*2-1,e=(1-Math.abs(t)**5)**.35,z=t*d/2;return K.round([[-w/2*(.86+.14*e),0,.05],[w/2*(.86+.14*e),0,.05],[w/2*(.80+.20*e),h*(.72+.28*e),.08],[-w/2*(.80+.20*e),h*(.72+.28*e),.08]],0,k.far?1:4).map(([x,y])=>[x*(.90+.10*e),y,z])}),{closed:true,caps:true});if(k.far)return;for(const z of [-.24,.24]){k.on('belt').box(w+.012,.012,.045,[0,h+.003,z*d],.004);k.both(()=>k.box(.010,h*.92,.045,[w/2+.004,h*.48,z*d],.003));k.on('black').box(.055,.018,.060,[w*.18,h+.008,z*d],.004)}k.on('black').box(.012,.006,d*.80,[0,h+.003,0],.002);k.tube(K.bend([[-.06,h,-.07],[-.06,h+.035,-.07],[-.06,h+.035,.07],[-.06,h,.07]],.02),.009,6)}))}
