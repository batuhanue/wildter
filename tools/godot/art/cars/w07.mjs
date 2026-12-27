import * as K from './kin.mjs'
import {boxer,lampM} from './w04.mjs'
const {rect,round,lerp}=K
/** The older raised estate; 29 and 38 are of the same shape. */
export const estate={brand:'Nordvik',wb:2.67,hw:.875,R:.335,tw:.215,rr:.215,track:.765,
 nose:2.108,faceIn:-.48,rear:[[.45,-2.36],[.8,-2.37],[1.053,-2.32],[1.605,-1.815]],sill:.33,lowF:.31,lowB:.38,
 edge:[[2.075,.8],[1.657,.909],[.857,1.026],[.379,1.044],[-.957,1.076],[-2.3,1.097]],rail:[[.29,1.5],[-.359,1.542],[-1.157,1.546],[-1.855,1.504]],
 sec:[[.33,.045],[.48,.012],[.64,0],[.80,.004],[.95,.026],[1.05,.045]],roll:[.10,.055,.016,.02],lines:[[.945,.006,.05]],bulge:[{w:.12,h:.016,flat:.3},{w:.12,h:.014,flat:.3}],hl:[[.52,.012,.12,{ridge:1}]],
 A:[[.875,1.015],[.24,1.496]],C:null,cr:.24,tr:.10,bow:.15,sb:.11,bowT:.05,lip:.13,lipY:.08,N:1.798,tf:.08,tb:.05,tum:0.163,post:.02,postU:.015,ledge:.006,rake:[[.31,-.05],[.58,0],[.76,-.02],[.90,-.05]],
 archF:[.40,.21,.70,.32],archB:[.40,.21,.70,.32],tone:[[0,.49,'clad']],
 doors:[{a:.78,a1:.82,b:-.37,b1:-.41,b2:-.43,sill:.41,hy:.935},{a:-.37,a1:-.41,a2:-.43,b:-1.24,b1:-1.28,b2:-1.15,sill:.41,hy:.945}],side:[[[-1.31,1.111,.02],[-1.17,1.482,.03],[-1.69,1.475,.07],[-1.98,1.142,.03]]],filler:{side:-1,z:-1.715,y:.935,w:.165,h:.135,r:.02},
 dome:.03,edgeH:.025,crown:.04,apil:.045,m:.03,
 mouth:[round([[-.33,.60,.03],[.33,.60,.03],[.36,.68,.03],[.32,.745,.03],[-.32,.745,.03],[-.36,.68,.03]],0,3),round([[-.42,.38,.03],[.42,.38,.03],[.40,.47,.03],[-.40,.47,.03]],0,2)]}
/** Its face and tail. grid: how the grille is filled; lamps: what stands under the clear covers. */
export function estateBody(k,s,o={}){
 const M=K.front(k,s),T=M.tail
 K.grille(k,s,M,{line:round([[-.32,.61,.03],[.32,.61,.03],[.35,.68,.03],[.31,.735,.03],[-.31,.735,.03],[-.35,.68,.03]],0,4),x0:-.35,x1:.35,y0:.61,y1:.735,n:3,t:.012,d:.018,stuff:'grille',frame:'chrome',badge:.045,bo:.02,fat:.008,...o.grille});K.grille(k,s,M,{line:round([[-.41,.39,.03],[.41,.39,.03],[.39,.46,.03],[-.39,.46,.03]],0,3),x0:-.41,x1:.41,y0:.39,y1:.46,n:3,t:.011,d:.03,stuff:'black'})
 lampM(k,s,M,o.lamp??[[.41,.62,.03],[.70,.625,.05],[.95,.68,.03],[1.02,.765,.02],[.75,.745,.05],[.43,.725,.02]],o.things??[{x:.55,y:.675,r:.045},{x:.71,y:.690,r:.036},{x:.88,y:.715,w:.10,h:.035,lens:'amber'}],o.lampO)
 K.lens(k,M.nose,[[.53,.375],[.77,.40],[.74,.50],[.56,.485]],'black',{o:.006,r:.03});for(const q of [1,-1]){const p=M.nose(.65*q,.44);K.lamps(k,[[p[0],p[1],p[2]+.012]],{r:.040,ring:'black',cage:0})}
 K.plate(k,s,[0,.525,s.nose+.012],0,0,.40,.09)
 estateTail(k,s,M,o.tail)
 K.strip(k,s,.82,-1.02,[[0,.52],[.014,.515],[.018,.46],[.012,.37],[-.02,.345]],'clad');K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.002,.010],[.006,.018],[.030,.021],[.080,.018],[.104,.010],[.110,-.004]]})
 K.fit(k,s,{mirror:{kind:'mod',stuff:'paint',w:.21,h:.125,out:.145},handles:{kind:'mod',stuff:'paint'},...o.fit});K.rails(k,s,.10,-1.70,{solid:1,stuff:o.rail??'trim'});return M}
/** Its tail: glass from corner to corner, lamps that run on over the edge of the gate, the plate in a hollow, a clad bumper with a bright lip and two pipes. */
export function estateTail(k,s,M,{hitch=1,low='clad',words=[],wiper=1,wing=['amber','red']}={}){
 const T=M.tail,f=k.far,W=[[-.300,.748,.03],[.300,.748,.03],[.385,.956,.02],[-.385,.956,.02]],z=(x,y)=>s.dish(x,y)
 K.lid(k,s,{y0:.648,y1:s.yTop-.006,win:[[-.630,1.128,.04],[.630,1.128,.04],[.530,1.466,.06],[-.530,1.466,.06]],holes:[W]})
 k.bone('hatch',()=>{const L=.655;K.sheet(k,T,W,'paint',{o:-.030});K.lens(k,T,[[.352,.896],[L,.896],[L,.966],[.400,.966]],'clear',{o:.010,rib:.018,frame:'black'});K.lens(k,T,[[.405,.973],[L,.973],[L,1.054],[.505,1.054,.04]],'red',{o:.011,rib:.020,frame:'black'})
  k.on('black').box(.30,.018,.022,[0,.948,z(0,.948)+.006],.005);K.emblem(k,s,0,1.022,.036);for(const [t,x,y,h] of words)K.script(k,s,t,x,y,h??.026)
  if(wiper&&!f){const P=(x,y,o)=>[x,y,z(x,y)-o];k.on('black').at(P(-.02,1.142,.004),[Math.PI/2,0,0],()=>k.lathe([[0,-.030],[.012,-.028],[.017,-.016],[.018,.006]].reverse(),12));k.tube([P(-.02,1.142,.024),P(.10,1.150,.026),P(.20,1.158,.020)],.0058,6);k.tube([P(-.05,1.152,.010),P(.17,1.163,.013),P(.40,1.166,.010)],.0055,6)}})
 K.plate(k,s,[0,.862,z(0,.862)+.016],Math.PI,0,.50,.112)
 K.lens(k,T,[[.685,.896],[.97,.900,.02],[1.05,.974,.02],[.685,.974]],wing[0],{o:.010,rib:.020,frame:'black'});K.lens(k,T,[[.685,.981],[1.055,.981,.02],[.99,1.046,.03],[.88,1.082,.02],[.685,1.060]],wing[1],{o:.011,rib:.022,frame:'black'})
 K.sweep(k,T,1.30,[[-.02,.660],[.034,.656],[.050,.640],[.056,.60],[.056,.50],[.044,.45],[.02,.40],[-.03,.38]],low,{y:.58});for(const q of [1,-1])K.sheet(k,T,[[.575*q,.648],[1.30*q,.648],[1.30*q,.712],[.80*q,.745,.03],[.67*q,.740,.03]].sort((a,b)=>0),low,{o:.012})
 K.sweep(k,T,.70,[[0,.476],[.060,.470],[.068,.448],[.050,.408],[0,.402]],'alloy',{y:.55});k.on('black').box(1.10,.10,.10,[0,.365,-2.28],.02)
 if(hitch){k.on('iron',0x8a7d66).box(.13,.085,.05,[0,.405,-2.445],.012);if(!f){k.box(.05,.10,.06,[0,.375,-2.475],.010);k.on('steel').at([0,.430,-2.495],null,()=>k.lathe([[.014,-.03],[.012,.0],[.022,.012],[.025,.028],[.017,.044],[0,.050]],14))}}
}
/** The cabin of that maker in those years. */
export const cabin=(leather,side,o={})=>({sz:-0.239,rear:[{z:-.95,heads:[-.42,.42]}],card:'soft',cardHex:0x35363a,door:{mod:1,trim:'hard2',stuff:'leather',hex:leather,arm:'leather',armHex:leather},tunnel:[.13,.16],
 seat:{stuff:'leather',hex:leather,side:'leather',sideHex:side,seam:o.seam,fold:o.fold,pipes:1,w:.52,back:.64,bolster:.09},
 dash:{h:.30,bow:.05,topHex:0x333436,stuff:'hard',hex:0x2f3032,cluster:{w:.38,h:.14,hood:.045,out:.04,kind:'wide',max:240,r:.05},vents:[[-.68,.03,.09,.06],[.70,.04,.10,.06]],
  stack:{w:.25,x:.03,y:.125,panel:'hard',hex:0x28292b,gap:.006,list:[{t:'vents',h:.055,hazard:1},{t:'heater',h:.050,dials:1},{t:'radio',h:.055},{t:'cubby',h:.05}]},...o.dash},
 wheel:{kind:'t4',spokes:4,hub:'pad',r:.19,stuff:'soft',...o.wheel},mid:{w:.125,h:.23,hex:0x2f3032,gear:{boot:'soft',h:.19,x:.03,...o.gear},transfer:null,arm:'leather',armHex:side,brake:{x:.055},...o.mid},...o.in})
export default {...estate,tone:[[0,.655,'clad']],id:'07',name:'Crestline',colours:{paint:0x9c2f2f,cloth:0x8c3a34,soft:0x2c2c2e,hard:0x323335,liner:0x9b9a96,clad:0x5d5b56},
 wheel:{tread:'road',rim:'spoke',stuff:'alloy',hex:0xc2c5c6,n:5,hub:'cap',dish:.72,sw:.34},under:{...boxer,box:{auto:0,L:.55},pan:'pan',pipe:{...boxer.pipe,tail:[.575,.402,-2.43]},tank:{at:[0,.35,-.90],size:[.78,.16,.38]},well:[0,-1.92,.25],out:undefined},
 in:cabin(0x8e3630,0x7a2c28,{seam:0xc08078,fold:0x5e201c}),
 body(k,s){estateBody(k,s,{tail:{words:[['CRESTLINE',.60,.830,.022],['AWD',-.52,.828,.028]]},rail:'trim'});K.strip(k,s,.80,-.98,[[0,.668],[.010,.664],[.013,.650],[.013,.625],[.004,.615],[0,.612]],'clad');K.strip(k,s,.80,-.96,[[.002,.405],[.022,.398],[.026,.345],[-.02,.318]],'clad',0x716e66);const Y=K.bars(k,s,[-.15,-1.15],{});K.skis(k,s,Y,{x:.24,z:-.60,hex:[0xb23a2c,0xb23a2c]});for(const [x,z,w,h,d] of [[-.22,-.95,.52,.23,.44],[-.22,-.50,.52,.23,.42]])K.box(k,[x,Y+.015,z],[w,h,d],{hex:0x7d5d42,stuff:'canvas',kind:'bag',strap:'black'})}}
