import * as K from './kin.mjs'
import {golf} from './w03.mjs'
const {rect,lerp}=K
export const golfunder={kind:'uni',way:'trans',awd:0,pan:'pan',engine:{n:4,cover:'cover'},front:{kind:'strut',drive:1,ix:.28},rear:{kind:'twist'},pipe:{x:.10,muffler:-.35,rear:-1.55,tail:[.42,.24,-1.99]},tank:{at:[-.02,.30,-.82],size:[.80,.17,.34]},well:[-.05,-1.62,.25]}
export const golfin=(o={})=>({sz:-0.15,rear:-.78,card:'hard',cardHex:0x37393b,cloth:'cloth',seat:{stuff:'cloth',hex:0x5a5955,side:'cloth',sideHex:0x45443f,fold:0x3a3935,pipes:1},
 dash:{h:.30,cluster:{w:.37,h:.135,kind:'twin',max:220},vents:[[-.62,.03,.07,.05],[.60,.04,.09,.05]],stack:{w:.22,x:.0,list:[{t:'radio',h:.052},{t:'heater',h:.050},{t:'vents',h:.052},{t:'cubby',h:.045}]}},wheel:{kind:'t4',spokes:4,hub:'pad',r:.186},mid:{w:.10,h:.15,gear:{boot:'soft'},transfer:null,brake:{x:.02}},...o})
export default {...golf,id:'13',name:'Compact 88',R:.295,tw:.185,colours:{paint:0xc9962c,cloth:0x5a5955,liner:0xa79c86},sill:.27,lowF:.24,lowB:.30,
 archF:[.35,.19,.625,.28],archB:[.35,.19,.625,.28],doors:[{a:.76,b:-.07,b2:-.04,sill:.33},{a:-.07,a2:-.04,b:-.94,b1:-.97,b2:-.88,sill:.33}],side:[[[-1.031,1.053,.02],[-.844,1.465,.03],[-1.027,1.458,.06],[-1.336,1.074,.03]]],mouth:[rect(-.655,.675,.655,.805,.01,1)],
 wheel:{tread:'road',rim:'cap',stuff:'alloy',hex:0x9da0a1,hub:'cap',dish:.22,n:12},under:golfunder,in:golfin(),
 body(k,s){
  const y0=.675,y1=.805,M=K.front(k,s),T=M.tail;K.grille(k,s,M,{x0:-.43,x1:.43,y0:y0+.004,y1:y1-.004,n:6,t:.007,badge:.045,bo:.018,d:.022,stuff:'grille'});K.lamp(k,M,{kind:'box',x:.545,y:.740,w:.20,h:.118,o:-.020,ribs:8,ring:'black',yaw:.10})
  K.sweep(k,M.nose,1.0,[[-.02,.640],[.075,.637],[.095,.62],[.095,.50],[.075,.48],[-.02,.48]],'trim',{y:.56});K.sweep(k,M.nose,.86,[[-.01,.48],[.045,.475],[.050,.38],[.02,.27],[-.03,.26]],'paint',{y:.42});K.grille(k,s,{nose:K.raised(M.nose,.052)},{x0:-.40,x1:.40,y0:.40,y1:.455,n:3,t:.008,d:.004,stuff:'black'});K.plate(k,s,[0,.555,s.nose+.105],0,0,.40,.095);for(const q of [1,-1]){const p=M.nose(.56*q,.56);k.on('amber').box(.15,.042,.012,[p[0],p[1],p[2]+.096],.004,[0,q*.11,0])}
  K.lid(k,s,{y0:.62,y1:1.485,win:{y0:1.075,y1:1.415,m:.06}});K.rearlamp(k,M,.50,.80,[[.845,.90,'amber'],[.755,.84,'red'],[.70,.75,'clear']],{rib:.022});K.sweep(k,T,.98,[[-.02,.625],[.075,.622],[.095,.60],[.095,.48],[.075,.46],[-.02,.46]],'trim',{y:.56});K.skirt(k,s,T,.80,.50,.29);K.plate(k,s,[0,.76,s.dish(0,.76)-.008],Math.PI)
  k.bone('hatch',()=>{K.emblem(k,s,0,.95,.042);K.script(k,s,'COMPACT 88',.46,.95,.024);k.on('black').box(.12,.03,.02,[0,.875,s.dish(0,.875)-.008],.006)});K.strip(k,s,s.F-.40,-s.F+.40,[[0,.555],[.012,.55],[.012,.505],[0,.50]],'trim')
  K.fit(k,s,{});K.bars(k,s,[-.05,-.95],{flat:1});k.on('alloy').box(.05,.022,1.30,[-.18,1.615,-.45],.006);K.bike(k,[-.18,1.98,-.52],{hex:0x3f5a46})
 }}
