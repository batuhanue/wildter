import * as K from './kin.mjs'
import {wagon,boxer} from './w04.mjs'
const {rect,round,lerp}=K
/** The newest tall estate: a big six-sided face and grey-black skirts all round. */
export default {...wagon,id:'22',name:'Wilderness',hw:.925,R:.365,track:.800,tw:.235,colours:{paint:0xb05e49,paint2:0xb05e49,cloth:0xa35a45,soft:0x2a2b2d,hard:0x323437,liner:0xa39b92,clad:0x2c2e31,pan:0x9a5241},
 nose:2.249,rear:[[.45,-2.4],[.84,-2.42],[1.119,-2.38],[1.709,-1.865]],tone:[[0,.52,'clad']],sill:.39,lowF:.37,lowB:.44,
 edge:[[2.202,.905],[1.686,1.009],[.836,1.105],[.4,1.132],[-1.038,1.168],[-2.35,1.203]],rail:[[.27,1.585],[-.343,1.64],[-1.134,1.649],[-1.906,1.603]],
 sec:[[.39,.045],[.52,.012],[.70,0],[.88,.004],[1.02,.028],[1.12,.05]],A:[[.94,1.085],[.25,1.58]],
 archF:[.425,.22,.775,.34],archB:[.425,.22,.775,.34],doors:[{a:.81,a1:.85,b:-.02,b2:.02,sill:.47},{a:-.02,a2:.02,b:-1.02,b1:-1.06,b2:-.94,sill:.47}],side:[[[-1.248,1.207,.02],[-1.043,1.581,.05],[-1.488,1.573,.1],[-1.874,1.237,.03]]],
 mouth:[round([[-.33,.62,.04],[.33,.62,.04],[.43,.745,.04],[.35,.845,.04],[-.35,.845,.04],[-.43,.745,.04]],0,3),round([[-.42,.43,.03],[.42,.43,.03],[.37,.52,.03],[-.37,.52,.03]],0,2)],
 wheel:{tread:'road',rim:'split',stuff:'alloy',hex:0xa9acad,face:'black',N:5,n:5,dish:.74,hub:'cap',sw:.34},
 under:{...boxer,pan:'pan',sub:1,pipe:{...boxer.pipe,two:1,rear:-1.98,tail:[.56,.32,-2.42]},tank:[{at:[.24,.39,-.90],size:[.38,.16,.34]},{at:[-.24,.39,-.90],size:[.38,.16,.34]}],well:[0,-2.02,.26]},
 in:{sz:-0.25,rear:[{z:-.94,heads:[-.42,.42]}],auto:1,card:'soft',cardHex:0x303235,pod:1,door:{mod:1,trim:'insilver',stuff:'leather',hex:0xa55a45,arm:'leather',armHex:0xa55a45},tunnel:[.13,.16],
  seat:{stuff:'leather',hex:0xb06248,side:'leather',sideHex:0x35363a,seam:0xe0b9a4,fold:0x7c4032,pipes:1,w:.53,back:.65,bolster:.10},
  dash:{h:.33,bow:.05,topHex:0x36383b,stuff:'hard',hex:0x303235,cluster:{w:.37,h:.15,hood:.045,out:.04,kind:'mod',max:240,rev:7,ring:'inchrome',r:.052},vents:[[-.68,.03,.075,.075],[.72,.05,.09,.06]],seam:0xc98a74,trim:'leather',trimHex:0xa55a45,trimY:-.035,trimH:.045,
   stack:{w:.27,x:.03,y:.150,panel:'insilver',hex:0x9fa3a5,gap:.007,list:[{t:'screen',h:.185,sw:.86},{t:'heater',h:.050,dials:1},{t:'switches',h:.026,n:6}]}},
  wheel:{kind:'air',hub:'round',hr:.060,trim:'insilver',stuff:'soft',badge:.026},mid:{w:.135,h:.27,stuff:'insilver',hex:0x8f9395,gear:{kind:'auto',x:.03,h:.17,rim:'inchrome'},transfer:null,arm:'leather',armHex:0xa55a45,brake:0,cups:1}},
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail
  K.grille(k,s,M,{line:round([[-.32,.63,.04],[.32,.63,.04],[.42,.745,.04],[.34,.835,.04],[-.34,.835,.04],[-.42,.745,.04]],0,5),x0:-.42,x1:.42,y0:.63,y1:.835,kind:'egg',n:5,nv:10,t:.010,d:.022,stuff:'grille',frame:'black',badge:.052,bo:.026,by:.765,fat:.016});K.grille(k,s,M,{line:round([[-.41,.44,.03],[.41,.44,.03],[.36,.51,.03],[-.36,.51,.03]],0,3),x0:-.41,x1:.41,y0:.44,y1:.51,n:3,t:.011,d:.03,stuff:'black'})
  K.cover(k,s,M,[[.48,.728,.03],[.76,.728,.05],[1.06,.83,.03],[1.14,.915,.02],[.84,.880,.05],[.50,.835,.02]],{ring:'black',back:'silver',bulge:.006,things:[{x:.61,y:.778,r:.036},{x:.74,y:.792,r:.032},{x:.93,y:.835,w:.09,h:.026,lens:'amber'}]})
  // Black cheeks with the fog lamps, the silver lip.
  K.lens(k,M.nose,[[.50,.40,.03],[1.02,.42,.03],[1.04,.66,.03],[.60,.60,.05]],'clad',{o:.010,r:.03});for(const q of [1,-1]){const p=M.nose(.74*q,.505);K.lamps(k,[[p[0],p[1],p[2]+.024]],{r:.044,ring:'black',cage:0})}
  K.sweep(k,M.nose,.62,[[-.02,.445],[.030,.440],[.042,.41],[.030,.365],[-.02,.355]],'silver',{y:.42});K.plate(k,s,[0,.572,s.nose+.014],0,0,.40,.09)
  K.lid(k,s,{y0:.72,y1:1.535,win:{y0:1.19,y1:1.495,r:.07}});K.lens(k,T,[[.62,.94,.02],[1.02,1.0,.02],[1.04,1.11,.03],[.60,1.095,.02]],'red',{o:.010});K.lens(k,T,[[.63,.945],[.90,.985],[.90,1.012],[.63,.98]],'clear',{o:.014});K.lens(k,T,[[.38,.965],[.60,.94],[.585,1.09],[.38,1.075]],'red',{o:.010})
  K.sweep(k,T,1.10,[[-.02,.71],[.045,.70],[.055,.66],[.055,.60],[-.02,.59]],'paint',{y:.62});K.sweep(k,T,1.10,[[-.02,.60],[.060,.598],[.056,.46],[.02,.41],[-.03,.41]],'clad',{y:.62});K.sweep(k,T,.60,[[.0,.475],[.064,.47],[.066,.43],[.02,.40],[-.02,.40]],'silver',{y:.62});K.plate(k,s,[0,.83,s.dish(0,.83)-.008],Math.PI);k.bone('hatch',()=>{K.emblem(k,s,0,1.045,.05);k.on('chrome').box(.50,.016,.014,[0,.925,s.dish(0,.925)-.006],.004);K.script(k,s,'WILDERNESS',.54,1.125,.024);k.on('paint').loft([[.56,0],[.5,.02],[0,.03],[-.5,.02],[-.56,0]].map(([x,d])=>[[x,1.555,-1.90],[x,1.565,-1.92-d*1.5-.06],[x,1.546,-1.92-d*1.5-.065],[x,1.53,-1.92]]),{caps:true,flip:true})})
  K.strip(k,s,.90,-1.04,[[0,.545],[.018,.540],[.026,.49],[.018,.42],[-.02,.39]],'clad');K.strip(k,s,.86,-1.0,[[.012,.500],[.030,.497],[.030,.480],[.012,.477]],'silver');K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.002,.030],[.006,.040],[.045,.036],[.068,.012],[.074,-.004]]})
  K.fit(k,s,{panes:{chrome:'chrome'},mirror:{kind:'mod',stuff:'paint',w:.23,h:.14,out:.155},handles:{kind:'mod',stuff:'paint'}});K.rails(k,s,.12,-1.80,{solid:1,h:.075});K.sunroof(k,s,.10,-.34,.40)
  const Y=K.bars(k,s,[-.42,-1.42],{y:s.roof(0,-.9)[1]+.075,flat:1,stuff:'silver'})
  // Two boards and the olive roll beside them.
  if(1){const board=(X,hex,q)=>{k.on('plate',hex);k.m={...k.m,kind:1};const n=f?6:22,L=2.05,m=f?6:12;k.loft(Array.from({length:n+1},(_,j)=>{const t=j/n,z=.12-t*L,w=.235*Math.sin(Math.PI*Math.min(1,.04+t*.93))**.55,h=Y+.030+q+.10*Math.max(0,(.16-t)/.16)**2;return Array.from({length:m},(_,i)=>{const a=i/m*2*Math.PI;return [X+Math.cos(a)*w,h+Math.sin(a)*.024,z]})}),{caps:true,flip:true});if(!f){k.on('wood').box(.006,.003,L*.9,[X,Y+.0545+q,.12-L/2],.001)}};board(-.40,0xe9e0c8,0);board(-.17,0xd9cdb0,.052)}
  k.on('canvas',0x4a5238).at([.36,Y+.13,-.72],[Math.PI/2,0,0],()=>k.lathe([[0,-.52],[.115,-.52],[.13,-.49],[.13,.49],[.115,.52],[0,.52]],f?10:22));if(!f){k.on('strap',0x5b4a30);for(const z of [-.38,-.72,-1.06])k.at([.36,Y+.13,z],[Math.PI/2,0,0],()=>k.lathe([[.128,-.018],[.134,-.016],[.134,.016],[.128,.018]],22))};K.box(k,[.36,Y+.01,-1.44],[.34,.17,.30],{hex:0x59512f,kind:'bag'})
 }}
