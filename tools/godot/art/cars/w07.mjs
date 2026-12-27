import * as K from './kin.mjs'
import {boxer,lampM} from './w04.mjs'
const {rect,round,lerp}=K
/** The older raised estate; 29 and 38 are of the same shape. */
export const estate={brand:'Nordvik',wb:2.67,hw:.875,R:.335,tw:.215,rr:.215,track:.765,
 nose:2.24,rear:[[.45,-2.36],[.80,-2.37],[1.0,-2.32],[1.52,-1.86]],sill:.33,lowF:.31,lowB:.38,
 edge:[[2.2,.80],[1.7,.885],[1.0,.965],[.4,.985],[-1,1.02],[-2.3,1.045]],rail:[[.25,1.455],[-.4,1.485],[-1.2,1.475],[-1.9,1.42]],
 sec:[[.33,.045],[.48,.012],[.64,0],[.80,.004],[.95,.026],[1.05,.045]],roll:[.10,.055,.016,.02],
 A:[[1.02,.955],[.20,1.445]],C:null,cr:.24,tr:.12,bow:.15,sb:.11,bowT:.05,lip:.13,lipY:.08,N:1.93,tf:.08,tb:.05,tum:.155,post:.09,postU:.06,ledge:.006,rake:[[.31,-.05],[.58,0],[.76,-.02],[.90,-.05]],
 archF:[.40,.21,.70,.32],archB:[.40,.21,.70,.32],tone:[[0,.49,'clad']],
 doors:[{a:.80,a1:.84,b:-.24,b2:-.20,sill:.41},{a:-.24,a2:-.20,b:-1.05,b1:-1.09,b2:-.98,sill:.41}],side:[[[-1.15,1.055,.02],[-1.06,1.415,.05],[-1.55,1.40,.09],[-1.80,1.08,.03]]],
 dome:.03,edgeH:.025,crown:.04,apil:.045,m:.03,
 mouth:[round([[-.33,.60,.03],[.33,.60,.03],[.36,.68,.03],[.32,.745,.03],[-.32,.745,.03],[-.36,.68,.03]],0,3),round([[-.42,.38,.03],[.42,.38,.03],[.40,.47,.03],[-.40,.47,.03]],0,2)]}
/** Its face and tail. grid: how the grille is filled; lamps: what stands under the clear covers. */
export function estateBody(k,s,o={}){
 const M=K.front(k,s),T=M.tail
 K.grille(k,s,M,{line:round([[-.32,.61,.03],[.32,.61,.03],[.35,.68,.03],[.31,.735,.03],[-.31,.735,.03],[-.35,.68,.03]],0,4),x0:-.35,x1:.35,y0:.61,y1:.735,n:3,t:.012,d:.018,stuff:'grille',frame:'chrome',badge:.045,bo:.02,fat:.008,...o.grille});K.grille(k,s,M,{line:round([[-.41,.39,.03],[.41,.39,.03],[.39,.46,.03],[-.39,.46,.03]],0,3),x0:-.41,x1:.41,y0:.39,y1:.46,n:3,t:.011,d:.03,stuff:'black'})
 lampM(k,s,M,o.lamp??[[.41,.62,.03],[.70,.625,.05],[.95,.68,.03],[1.02,.765,.02],[.75,.745,.05],[.43,.725,.02]],o.things??[{x:.55,y:.675,r:.045},{x:.71,y:.690,r:.036},{x:.88,y:.715,w:.10,h:.035,lens:'amber'}],o.lampO)
 K.lens(k,M.nose,[[.53,.375],[.77,.40],[.74,.50],[.56,.485]],'black',{o:.006,r:.03});for(const q of [1,-1]){const p=M.nose(.65*q,.44);K.lamps(k,[[p[0],p[1],p[2]+.012]],{r:.040,ring:'black',cage:0})}
 K.plate(k,s,[0,.525,s.nose+.012],0,0,.40,.09)
 K.lid(k,s,{y0:.64,y1:1.415,win:{y0:1.085,y1:1.375,r:.07}});K.lens(k,T,[[.60,.84,.02],[.98,.88,.02],[1.0,1.00,.03],[.58,.995,.02]],'red',{o:.010});K.lens(k,T,[[.70,.885],[.94,.905],[.94,.945],[.70,.935]],'amber',{o:.013});K.lens(k,T,[[.36,.855],[.58,.84],[.565,.985],[.36,.965]],'red',{o:.010});K.lens(k,T,[[.38,.87],[.56,.86],[.555,.905],[.38,.905]],'clear',{o:.013})
 K.sweep(k,T,1.06,[[-.02,.625],[.045,.615],[.055,.58],[.055,.50],[-.02,.49]],'paint',{y:.58});K.sweep(k,T,1.06,[[-.02,.49],[.052,.488],[.050,.40],[.02,.36],[-.03,.36]],'clad',{y:.58});K.sweep(k,T,.52,[[.0,.415],[.056,.41],[.058,.375],[.02,.35],[-.02,.35]],'silver',{y:.58})
 K.plate(k,s,[0,.80,s.dish(0,.80)-.008],Math.PI);k.bone('hatch',()=>{K.emblem(k,s,0,.955,.042);k.on('chrome').box(.46,.014,.014,[0,.873,s.dish(0,.873)-.006],.004);K.script(k,s,s.name.toUpperCase(),.52,.725,.024);k.on(s.stuff??'paint').loft([[.54,0],[.48,.02],[0,.03],[-.48,.02],[-.54,0]].map(([x,d])=>[[x,1.435,-1.82],[x,1.445,-1.84-d*1.5-.05],[x,1.428,-1.84-d*1.5-.055],[x,1.412,-1.84]]),{caps:true,flip:true})})
 K.strip(k,s,.82,-1.02,[[0,.52],[.014,.515],[.018,.46],[.012,.37],[-.02,.345]],'clad');K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.002,.014],[.006,.020],[.045,.018],[.065,.006],[.070,-.004]]})
 K.fit(k,s,{mirror:{kind:'mod',stuff:'paint',w:.21,h:.125,out:.145},handles:{kind:'mod',stuff:'paint'},...o.fit});K.rails(k,s,.10,-1.70,{solid:1,stuff:o.rail??'trim'});if(o.hitch!==0)K.hitch(k,-2.42,.36);return M}
/** The cabin of that maker in those years. */
export const cabin=(leather,side,o={})=>({sz:-.13,rear:[{z:-.95,heads:[-.42,.42]}],card:'soft',cardHex:0x35363a,door:{mod:1,trim:'hard2',stuff:'leather',hex:leather,arm:'leather',armHex:leather},tunnel:[.13,.16],
 seat:{stuff:'leather',hex:leather,side:'leather',sideHex:side,seam:o.seam,fold:o.fold,pipes:1,w:.52,back:.64,bolster:.09},
 dash:{h:.30,bow:.05,topHex:0x333436,stuff:'hard',hex:0x2f3032,cluster:{w:.38,h:.14,hood:.045,out:.04,kind:'wide',max:240,r:.05},vents:[[-.68,.03,.09,.06],[.70,.04,.10,.06]],
  stack:{w:.25,x:.03,y:.125,panel:'hard',hex:0x28292b,gap:.006,list:[{t:'vents',h:.055,hazard:1},{t:'heater',h:.050,dials:1},{t:'radio',h:.055},{t:'cubby',h:.05}]},...o.dash},
 wheel:{kind:'t4',spokes:4,hub:'pad',r:.19,stuff:'soft',...o.wheel},mid:{w:.125,h:.23,hex:0x2f3032,gear:{boot:'soft',h:.19,x:.03,...o.gear},transfer:null,arm:'leather',armHex:side,brake:{x:.055},...o.mid},...o.in})
export default {...estate,id:'07',name:'Crestline',colours:{paint:0x9c2f2f,cloth:0x8c3a34,soft:0x2c2c2e,hard:0x323335,liner:0x9b9a96,clad:0x55585a},
 wheel:{tread:'road',rim:'spoke',stuff:'alloy',hex:0xc2c5c6,n:7,hub:'cap',dish:.72,sw:.24},under:{...boxer,box:{auto:0,L:.55},pan:'pan',pipe:{...boxer.pipe},tank:{at:[0,.35,-.90],size:[.78,.16,.38]},well:[0,-1.92,.25],out:undefined},
 in:cabin(0x8e3630,0x7a2c28,{seam:0xc08078,fold:0x5e201c}),
 body(k,s){estateBody(k,s);const Y=K.bars(k,s,[-.15,-1.15],{});K.skis(k,s,Y,{x:-.42,z:-.55,hex:[0xb8342a,0xb8342a]});K.box(k,[.22,Y+.015,-.42],[.62,.24,.42],{hex:0x7a5c3c,stuff:'leather',kind:'suit'});K.box(k,[.22,Y+.015,-.90],[.62,.24,.42],{hex:0x866642,stuff:'leather',kind:'suit'})}}
