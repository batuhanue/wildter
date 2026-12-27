import * as K from './kin.mjs'
import w22 from './w22.mjs'
const {rect,round,lerp}=K
const hexa=(w0,w1,w2,y0,y1,y2,r)=>[[-w0,y0,r],[w0,y0,r],[w1,y1,r],[w2,y2,r],[-w2,y2,r],[-w1,y1,r]]
/** The short raised one with narrow eyes, a kayak on its bars. */
export default {...w22,id:'42',gateInner:'liner',name:'Cross-Trekker',wb:2.67,hw:.905,R:.360,tw:.230,track:.785,colours:{paint:0x44695f,cloth:0x5e8478,soft:0x2a2c2e,hard:0x2e3134,liner:0x6f7270,clad:0x2f3235,pan:0x4c6e62,carpet:0x202326,inpaint:0x3f665c},
 nose:2.217,rear:[[.45,-2.12],[.84,-2.15],[1.144,-2.1],[1.64,-1.62]],tone:[[0,.56,'clad']],
 edge:[[2.166,.935],[1.655,1.035],[.919,1.128],[.496,1.148],[-.841,1.194],[-2.1,1.239]],rail:[[.26,1.56],[-.36,1.607],[-1.06,1.594],[-1.68,1.535]],
 sec:[[.39,.045],[.54,.012],[.72,0],[.90,.004],[1.04,.030],[1.14,.052]],A:[[1.02,1.107],[.26,1.553]],
 archF:[.420,.215,.765,.34],archB:[.420,.215,.765,.34],doors:[{a:.79,a1:.83,b:.06,b2:.1,sill:.48},{a:.06,a2:.1,b:-.87,b1:-.91,b2:-.77,sill:.48}],side:[[[-.998,1.236,.02],[-.953,1.537,.05],[-1.247,1.52,.1],[-1.523,1.265,.03]]],
 swell:(x,z)=>.014*K.smooth(.62,.42,Math.abs(x))*K.smooth(2.1,1.6,z)-.010*K.smooth(.30,.18,Math.abs(x))*K.smooth(2.1,1.6,z),
 mouth:[round(hexa(.33,.445,.37,.665,.785,.895,.03),0,3),round([[-.46,.440,.03],[.46,.440,.03],[.40,.540,.03],[-.40,.540,.03]],0,2)],
 wheel:{tread:'road',rim:'split',stuff:'alloy',hex:0xb1b4b4,face:'black',N:5,n:5,dish:.74,hub:'cap',sw:.30},
 under:{...w22.under,pan:'pan',pipe:{x:-.12,cat:.62,muffler:-.35,rear:-1.78,tail:[.54,.32,-2.14],two:1,stuff:'steel'},tank:[{at:[.24,.39,-.88],size:[.38,.16,.32]},{at:[-.24,.39,-.88],size:[.38,.16,.32]}],well:[0,-1.78,.25],more(k,s,g){K.shield(k,[-.36,1.96,.36,1.30],.33,{stuff:'cover',holes:2})}},
 in:{...w22.in,sz:-0.18,rear:[{z:-.90,heads:[-.42,.42]}],door:{mod:1,trim:'hard2',stuff:'leather',hex:0x4f7468,arm:'leather',armHex:0x4f7468},
  seat:{stuff:'leather',hex:0x5f8578,side:'leather',sideHex:0x2f3235,seam:0xa9c4ba,fold:0x3f5d53,pipes:1,w:.53,back:.65,bolster:.10},
  dash:{h:.33,bow:.05,topHex:0x33363a,stuff:'hard',hex:0x2c2f33,cluster:{w:.37,h:.15,hood:.05,out:.045,kind:'mod',max:240,rev:7,ring:'inchrome',r:.052},vents:[[-.68,.03,.075,.075],[.72,.05,.09,.06]],seam:0x7fa396,trim:'insilver',trimHex:0x6f7376,trimY:-.030,trimH:.012,
   stack:{w:.28,x:.03,y:.175,panel:'insilver',hex:0x7e8285,gap:.007,list:[{t:'screen',h:.055,sw:.80},{t:'screen',h:.150,sw:.86},{t:'heater',h:.050,dials:1},{t:'switches',h:.024,n:5}]}},
  wheel:{kind:'air',hub:'round',hr:.060,trim:'insilver',stuff:'soft',badge:.026},mid:{w:.140,h:.27,stuff:'hard',hex:0x34383b,gear:{kind:'auto',x:.03,h:.17,rim:'inchrome'},transfer:null,arm:'leather',armHex:0x5f8578,brake:0,cups:1}},
 body(k,s){const f=k.far,M=K.front(k,s),T=M.tail
  K.grille(k,s,M,{line:round(hexa(.318,.434,.360,.676,.785,.885,.03),0,5),x0:-.434,x1:.434,y0:.676,y1:.885,kind:'egg',n:6,nv:12,t:.009,d:.022,stuff:'grille',frame:'black',badge:.050,bo:.026,by:.790,fat:.020});K.grille(k,s,M,{line:round([[-.45,.450,.03],[.45,.450,.03],[.39,.530,.03],[-.39,.530,.03]],0,3),x0:-.45,x1:.45,y0:.450,y1:.530,n:3,t:.011,d:.03,stuff:'black'})
  // Narrow eyes with a bright brow, the lower lamp in a black corner.
  K.cover(k,s,M,[[.480,.775,.02],[.74,.785,.04],[1.05,.885,.03],[1.17,.965,.02],[.82,.915,.05],[.44,.868,.02]],{ring:'black',back:'black',bulge:.006,things:[{x:.60,y:.826,w:.15,h:.030},{x:.78,y:.848,r:.026},{x:.93,y:.882,w:.06,h:.016,lens:'amber'}]});K.lens(k,M.nose,[[.455,.862],[.82,.910],[.82,.921],[.45,.874]],'clear',{o:.010})
  K.lens(k,M.nose,[[.52,.470,.03],[1.04,.490,.03],[1.07,.755,.03],[.72,.725,.05]],'clad',{o:.012,r:.03});for(const q of [1,-1]){const p=M.nose(.80*q,.610);K.lamps(k,[[p[0],p[1],p[2]+.022]],{r:.036,ring:'black',cage:0})}
  K.sweep(k,M.nose,.98,[[-.02,.625],[.016,.620],[.030,.585],[.034,.42],[.012,.375],[-.03,.370]],'clad',{y:.48});K.grille(k,s,{nose:K.raised(M.nose,.038)},{x0:-.40,x1:.40,y0:.455,y1:.525,n:3,nv:4,t:.010,d:.003,stuff:'black'});K.sweep(k,M.nose,.58,[[.0,.425],[.046,.420],[.058,.395],[.044,.355],[-.02,.350]],'silver',{y:.42});K.plate(k,s,[0,.585,s.nose+.044],0,0,.40,.09)
  K.lid(k,s,{y0:.74,y1:1.515,win:{y0:1.215,y1:1.475,r:.07}});K.lens(k,T,[[.60,.98,.02],[1.0,1.02,.02],[1.02,1.13,.03],[.58,1.115,.02]],'red',{o:.010});K.lens(k,T,[[.61,.985],[.88,1.010],[.88,1.034],[.61,1.012]],'clear',{o:.014});K.lens(k,T,[[.36,.995],[.58,.98],[.565,1.112],[.36,1.095]],'red',{o:.010})
  K.sweep(k,T,1.08,[[-.02,.72],[.045,.71],[.055,.67],[.055,.61],[-.02,.60]],'paint',{y:.64});K.sweep(k,T,1.08,[[-.02,.61],[.060,.608],[.056,.46],[.02,.41],[-.03,.41]],'clad',{y:.64});K.sweep(k,T,.56,[[.0,.480],[.064,.475],[.066,.435],[.02,.405],[-.02,.405]],'silver',{y:.62});K.plate(k,s,[0,.85,s.dish(0,.85)-.008],Math.PI);k.bone('hatch',()=>{K.emblem(k,s,0,1.055,.046);k.on('black').box(.60,.018,.014,[0,.945,s.dish(0,.945)-.006],.005);K.script(k,s,'CROSS-TREKKER',.52,1.150,.022);k.on('black').loft([[.54,0],[.48,.02],[0,.03],[-.48,.02],[-.54,0]].map(([x,d])=>[[x,1.535,-1.62],[x,1.545,-1.64-d*1.5-.06],[x,1.526,-1.64-d*1.5-.065],[x,1.510,-1.64]]),{caps:true,flip:true})})
  K.strip(k,s,.88,-.98,[[0,.600],[.018,.595],[.026,.54],[.018,.44],[-.02,.40]],'clad');K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.002,.036],[.006,.048],[.045,.044],[.074,.014],[.080,-.004]]});K.fit(k,s,{mirror:{kind:'mod',stuff:'black',w:.22,h:.14,out:.155},handles:{kind:'mod',stuff:'paint'}});K.rails(k,s,.10,-1.56,{solid:1,h:.07,stuff:'black'});K.sunroof(k,s,.08,-.34,.38)
  // Bars, their cradles and the olive kayak.
  const Y=K.bars(k,s,[-.28,-1.18],{y:s.roof(0,-.7)[1]+.075,flat:1,stuff:'black'});kayak(k,[-.10,Y+.075,-.62],{len:2.45,hex:0x55614a});if(!f)for(const z of [-.28,-1.18]){k.on('black').tube(K.bend([[-.40,Y+.10,z],[-.30,Y+.02,z],[.10,Y+.02,z],[.20,Y+.10,z]],.05),.012,6);k.on('strap',0x2c2c2a).tube([[-.42,Y+.02,z],[-.40,Y+.20,z],[-.10,Y+.305,z],[.20,Y+.20,z],[.22,Y+.02,z]],.006,4)}
 }}
/** A kayak: a hull that rises at both ends, a cockpit with its rim, lids and deck lines. */
export function kayak(k,p,{len=2.6,w=.29,hex=0x55614a,yaw=0}={}){const f=k.far;k.at(p,[0,yaw,0],()=>{
 const n=f?8:30,m=f?8:18,S=t=>{const u=Math.abs(2*t-1);return {b:w*(1-u**2.3)**.75+.006,up:.17*u**2.6,h:lerp(.15,.03,u**2.4),d:lerp(.145,.03,u**2)}},P=(t,a)=>{const q=S(t),c=Math.cos(a),e=Math.sin(a);return [c*q.b*(e<0?1-.18*e*e:1),q.up+(e>0?e**1.25*q.h:-((-e)**.85)*q.d)+.06,(t-.5)*len]}
 const skin=(a0,a1,hx,mm)=>{k.on('plate',hx);k.m={...k.m,kind:1};k.grid(n,mm,(i,j)=>P(lerp(.002,.998,i),lerp(a0,a1,j)),{flip:true})};skin(0,Math.PI,hex,m);skin(Math.PI,Math.PI*2,mixd(hex,.80),m);if(f)return
 const D=(x,z,o=0)=>{const t=z/len+.5,q=S(t),c=Math.max(-1,Math.min(1,x/q.b)),e=Math.sqrt(1-c*c);return [x,q.up+e**1.25*q.h+.06+o,z]}
 // The rim round the hole, the seat's dark, two hatches, elastic cords, handles.
 const R=(a,b,z0,o)=>Array.from({length:30},(_,i)=>{const t=i/30*2*Math.PI;return D(Math.cos(t)*a,z0+Math.sin(t)*b,o)});k.on('black').tube(R(.165,.34,-.06,.016),.014,7,{closed:true});k.on('inblack').panel(R(.160,.335,-.06,0).map(q=>[q[0],q[2]]),[],(x,z)=>D(x,z,.007),{flip:true,r:0,deep:0,du:[-.08,0,.08],dv:[-.25,-.06,.13]});k.on('pad').box(.24,.10,.05,[0,D(0,-.30)[1]+.02,-.30],.018,[-.2,0,0])
 for(const z of [-.72,.62]){k.on('black').panel(Array.from({length:22},(_,i)=>{const t=i/22*2*Math.PI;return [Math.cos(t)*.105,z+Math.sin(t)*.14]}),[],(x,q)=>D(x,q,.008),{flip:true,r:.003,deep:.010,du:[-.05,0,.05],dv:[z]})}
 k.on('strap',0x26272a);for(const [a,b] of [[.86,1.02],[.38,.46],[-1.02,-.90]]){k.tube([-.13,-.06,0,.06,.13].map((x,i)=>D(x*(1-Math.abs(a)*.35),lerp(a,b,i/4),.008)),.004,4);k.tube([-.13,-.06,0,.06,.13].map((x,i)=>D(x*(1-Math.abs(a)*.35),lerp(b,a,i/4),.008)),.004,4)}for(const e of [-1,1])k.on('black').tube(K.bend([D(-.02,e*len*.455,.004),D(-.02,e*len*.455,.05),D(.02,e*len*.455,.05),D(.02,e*len*.455,.004)],.012),.006,6)})}
const mixd=(h,t)=>[16,8,0].reduce((o,q)=>o|Math.round((h>>q&255)*t)<<q,0)
