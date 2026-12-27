import * as K from './kin.mjs'
const {rect,round,lerp}=K
export default {
 id:'18',brand:'Solis',name:'Metro',wb:2.455,hw:.833,R:.298,tw:.185,rr:.190,track:.715,colours:{paint:0xb03a36,cloth:0x5a5654,soft:0x3a3a3c,hard:0x404143,liner:0x8a8580,clad:0x36383a,inpaint:0x9c332f},
 nose:1.976,rear:[[.35,-1.86],[.72,-1.9],[.95,-1.86],[1.46,-1.51]],sill:.30,lowF:.24,lowB:.30,
 edge:[[1.923,.728],[1.507,.857],[.955,.983],[.273,1.006],[-.884,1.023],[-1.8,1.031]],rail:[[.33,1.505],[-.27,1.547],[-.89,1.538],[-1.459,1.48]],
 sec:[[.30,.05],[.44,.014],[.62,0],[.80,.006],[.96,.036]],roll:[.09,.075,.012,.018],
 A:[[1.02,.96],[.29,1.501]],C:null,cr:.27,tr:.15,bow:.15,sb:.12,bowT:.06,lip:.18,lipY:.09,tf:.07,tb:.07,tum:.155,post:.08,postU:.07,rake:[[.26,-.05],[.48,0],[.62,-.005],[.76,-.035]],
 archF:[.36,.20,.635,.38],archB:[.36,.20,.64,.38],doors:[{a:.81,a1:.87,b:-.2,b2:-.15,sill:.36},{a:-.2,a2:-.15,b:-1.04,b1:-1.12,b2:-1.1,sill:.36}],side:[[[-1.167,1.089,.02],[-1.007,1.385,.05],[-1.146,1.375,.05],[-1.408,1.096,.03]]],
 dome:.045,edgeH:.03,crown:.04,swell:(x,z)=>.006*(1-K.smooth(.02,.16,Math.abs(Math.abs(x)-.36)))*K.smooth(1.60,1.2,z),apil:.045,m:.03,mouth:[round([[-.30,.655,.02],[.30,.655,.02],[.36,.715,.02],[-.36,.715,.02]],0,3),round([[-.40,.355,.03],[.40,.355,.03],[.36,.455,.03],[-.36,.455,.03]],0,3)],
 wheel:{tread:'road',rim:'spoke',stuff:'alloy',hex:0xa3a6a7,N:7,n:4,dish:.58,hub:'cap',capStuff:'alloy',sw:.26},
 under:{kind:'uni',way:'trans',rad:-.22,awd:0,pan:'pan',engine:{n:4,cover:'cover',air:'cover'},front:{kind:'strut',drive:1,ix:.27},rear:{kind:'twist'},pipe:{x:.08,muffler:-.30,tail:[-.44,.27,-1.82]},tank:{at:[0,.31,-.80],size:[.72,.16,.34]},well:[0,-1.52,.24]},
 in:{sz:-0.015,rear:-.70,card:'hard',cardHex:0x3e3f41,cloth:'cloth',door:{mod:1,stuff:'cloth',hex:0x8d2f2c,trim:'hard2'},seat:{stuff:'cloth',hex:0x63605e,side:'cloth',sideHex:0x4c4a49,fold:0x3f3d3c,pipes:1,back:.62},
  dash:{h:.32,bow:.07,topHex:0x4a4b4d,stuff:'hard',hex:0x3c3d3f,cluster:{w:.40,h:.145,hood:.05,out:.05,kind:'wide',max:220},vents:[[-.64,.035,.07,.05],[.64,.05,.08,.05]],stack:{w:.24,x:.02,panel:'hard',hex:0x37383a,list:[{t:'vents',h:.052},{t:'heater',h:.048,dials:1},{t:'radio',h:.052},{t:'cubby',h:.048}]}},
  wheel:{kind:'air',hub:'round',hr:.066,r:.186,t:.014,badge:.026},mid:{w:.11,h:.17,cups:1,gear:{boot:'soft',ribs:4,h:.20},transfer:null,brake:{x:.02}}},
 body(k,s){
  const M=K.front(k,s),T=M.tail;K.grille(k,s,M,{line:round([[-.29,.662,.02],[.29,.662,.02],[.345,.708,.015],[-.345,.708,.015]],0,3),x0:-.345,x1:.345,y0:.662,y1:.708,n:2,t:.010,d:.018,stuff:'grille',frame:'paint',badge:.036,by:.695,bo:.024});K.grille(k,s,M,{line:round([[-.39,.362,.03],[.39,.362,.03],[.35,.448,.03],[-.35,.448,.03]],0,3),x0:-.39,x1:.39,y0:.362,y1:.448,n:4,t:.010,d:.022,stuff:'grille'})
  K.cover(k,s,M,[[.40,.630,.03],[.66,.620,.05],[.90,.70,.03],[.95,.79,.02],[.76,.775,.05],[.50,.720,.03]],{back:'silver',things:[{x:.56,y:.675,r:.046},{x:.70,y:.70,r:.040},{x:.84,y:.745,w:.08,h:.045,lens:'amber'}]})
  K.sweep(k,M.nose,1.10,[[-.02,.602],[.030,.600],[.042,.585],[.042,.515],[.030,.50],[-.02,.498]],'clad',{y:.55});K.sweep(k,M.nose,1.10,[[-.01,.498],[.030,.496],[.036,.46],[.0,.455]],'paint',{y:.48});K.plate(k,s,[0,.55,s.nose+.052],0,0,.40,.092);for(const q of [1,-1]){const p=M.nose(.60*q,.41);K.flood(k,[[p[0],p[1],p[2]+.012]],{w:.13,h:.065})}
  K.sweep(k,M.nose,.84,[[-.03,.315],[.008,.312],[.020,.295],[.018,.262],[-.03,.255]],'clad',{y:.34})
  K.lid(k,s,{y0:.68,y1:1.40,win:{y0:1.05,y1:1.345,r:.07}});K.lens(k,T,[[.52,.80,.02],[.80,.82,.02],[.76,1.02,.03],[.60,1.06,.03]],'red',{o:.010});K.lens(k,T,[[.62,.825],[.78,.835],[.77,.885],[.62,.875]],'clear',{o:.014});K.lens(k,T,[[.62,.90],[.77,.91],[.765,.945],[.62,.935]],'amber',{o:.014})
  K.sweep(k,T,1.06,[[-.02,.66],[.045,.655],[.055,.62],[.055,.56],[-.02,.555]],'paint',{y:.58});K.sweep(k,T,1.06,[[-.02,.555],[.062,.553],[.066,.54],[.066,.48],[.062,.465],[-.02,.46]],'clad',{y:.58});K.sweep(k,T,1.02,[[-.02,.46],[.05,.458],[.045,.38],[.015,.31],[-.03,.30]],'paint',{y:.58});K.plate(k,s,[0,.80,s.dish(0,.80)-.008],Math.PI);k.bone('hatch',()=>{K.emblem(k,s,0,.96,.038);K.script(k,s,'METRO',.46,.97,.026);k.on('black').box(.14,.03,.018,[0,.89,s.dish(0,.89)-.006],.006)})
  K.strip(k,s,.86,-.98,[[0,.545],[.012,.540],[.012,.498],[0,.493]],'clad');K.side(k,s,1.02,.80,()=>k.on('amber').box(.05,.025,.010,[0,0,.002],.004));K.fit(k,s,{mirror:{kind:'mod',stuff:'paint',w:.19,h:.125,out:.13},handles:{kind:'mod',stuff:'black'}});K.bars(k,s,[-.12,-.86],{flat:1,y:s.roof(0,-.45)[1]+.035})
 }}
