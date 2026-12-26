import * as K from './kin.mjs'
import w22 from './w22.mjs'
const {rect,round,lerp}=K
const hexa=(w0,w1,w2,y0,y1,y2,r)=>[[-w0,y0,r],[w0,y0,r],[w1,y1,r],[w2,y2,r],[-w2,y2,r],[-w1,y1,r]]
/** The generation before it: a chromed grille, long eyes, a town coat. */
export default {...w22,id:'32',name:'Touring AWD',colours:{paint:0x3b5688,cloth:0x4a5f86,soft:0x2b2c2f,hard:0x34363a,liner:0x6b6560,clad:0x34373b,carpet:0x26282b,inpaint:0x2f3136},
 R:.350,tw:.225,hw:.918,wheel:{tread:'road',rim:'multi',stuff:'alloy',hex:0xa7a9ac,N:10,n:5,dish:.42,hub:'cap',sw:.26},
 mouth:[round(hexa(.37,.46,.40,.640,.760,.835,.04),0,3),round([[-.44,.415,.03],[.44,.415,.03],[.40,.500,.03],[-.40,.500,.03]],0,2)],
 under:{...w22.under,pan:'pan',tank:[{at:[.27,.36,-.92],size:[.40,.17,.38]},{at:[-.27,.36,-.92],size:[.40,.17,.38]}],pipe:{x:-.12,cat:.42,muffler:-.28,rear:-2.02,tail:[.56,.30,-2.33],two:1,stuff:'steel'},more(k,s,g){K.loose(k,{R:.29,tw:.17,rr:.20,tread:'road',rim:'steel',stuff:'iron',n:8},[0,.52,-2.04],[0,-1,0])}},
 in:{...w22.in,cardHex:0x33353a,door:{mod:1,trim:'insilver',stuff:'leather',hex:0x3d4c69,arm:'leather',armHex:0x31343a},visorHex:0x6b6560,
  seat:{stuff:'leather',hex:0x4d6390,side:'leather',sideHex:0x3f5278,seam:0x9fb0cf,fold:0x34435f,pipes:1,w:.53,back:.65,bolster:.10},
  dash:{h:.33,bow:.05,topHex:0x3a3c40,stuff:'hard',hex:0x34363a,cluster:{w:.38,h:.15,hood:.045,out:.04,kind:'mod',max:240,rev:7,ring:'inchrome',r:.054},vents:[[-.68,.03,.085,.075],[.72,.05,.09,.06]],trim:'inwood',trimHex:0x5a4636,trimY:-.045,trimH:.024,
   stack:{w:.26,x:.03,y:.150,panel:'insilver',hex:0x8d9093,gap:.007,list:[{t:'vents',h:.052,hazard:1},{t:'screen',h:.105,sw:.72},{t:'heater',h:.050,dials:1},{t:'cubby',h:.040}]}},
  wheel:{kind:'air',hub:'round',hr:.058,trim:'insilver',stuff:'soft',badge:.026},mid:{w:.135,h:.27,stuff:'hard',hex:0x3a3c40,gear:{kind:'auto',x:.03,h:.17,rim:'inchrome'},transfer:null,arm:'leather',armHex:0x31343a,brake:0,cups:1}},
 within(k,s,r){if(k.far)return
  // The telephone in its cradle, showing the way.
  const x=-.12,y=r.dy+.040,z=r.dz+.02;k.on('inblack').at([x,y-.030,z+.03],[0,0,0],()=>k.lathe([[.030,0],[.028,.010],[.012,.016],[.010,.035]],16));k.at([x,y+.045,z],[-.16,Math.PI+.10,0],()=>{k.on('inblack').box(.158,.080,.012,[0,0,0],.006);k.on('screenlit',0xcfd8c4).box(.146,.070,.002,[0,0,.0065],.001);k.on('screenlit',0x7fae7a).box(.052,.026,.0012,[-.040,.016,.0078],.0004);k.box(.040,.022,.0012,[.045,-.020,.0078],.0004);k.on('screenlit',0x3f7ad0);const P=[[-.068,-.022],[-.020,-.018],[.006,.006],[.044,.012],[.068,.030]];for(let i=0;i<4;i++){const [a,b]=P[i],[c,d]=P[i+1];k.box(Math.hypot(c-a,d-b)+.004,.005,.0012,[(a+c)/2,(b+d)/2,.0084],.0003,[0,0,Math.atan2(d-b,c-a)])}k.on('red').box(.006,.006,.0014,[.044,.012,.0092],.0004)})},
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail
  K.grille(k,s,M,{line:round(hexa(.355,.445,.385,.652,.760,.823,.04),0,5),x0:-.445,x1:.445,y0:.652,y1:.823,n:5,t:.012,d:.018,stuff:'silver',frame:'chrome',badge:.050,bo:.026,by:.742,fat:.012});K.grille(k,s,M,{line:round([[-.43,.425,.03],[.43,.425,.03],[.39,.490,.03],[-.39,.490,.03]],0,3),x0:-.43,x1:.43,y0:.425,y1:.49,n:3,t:.010,d:.03,stuff:'black'})
  // Long eyes drawn back into the wing, clear with silver behind.
  K.cover(k,s,M,[[.485,.700,.03],[.74,.690,.05],[1.10,.800,.03],[1.24,.905,.02],[.86,.880,.05],[.52,.812,.02]],{ring:'black',back:'silver',bulge:.006,things:[{x:.63,y:.752,r:.042},{x:.79,y:.780,r:.040},{x:1.0,y:.835,w:.10,h:.028,lens:'amber'}]})
  // The dark lower band, fog lamps in chrome rings, a silver lip.
  K.sweep(k,M.nose,1.08,[[-.02,.560],[.020,.555],[.030,.52],[.030,.40],[.012,.365],[-.03,.365]],'clad',{y:.50});K.grille(k,s,{nose:K.raised(M.nose,.034)},{x0:-.42,x1:.42,y0:.425,y1:.495,n:3,t:.010,d:.003,stuff:'black'});for(const q of [1,-1]){const p=M.nose(.74*q,.480);K.lamps(k,[[p[0],p[1],p[2]+.032]],{r:.044,ring:'chrome',cage:0})}
  K.sweep(k,M.nose,.55,[[.02,.405],[.040,.400],[.050,.380],[.036,.345],[-.02,.340]],'silver',{y:.42});K.plate(k,s,[0,.588,s.nose+.020],0,0,.42,.092)
  K.lid(k,s,{y0:.72,y1:1.535,win:{y0:1.19,y1:1.495,r:.07}});K.lens(k,T,[[.64,.93,.02],[1.02,.98,.02],[1.05,1.12,.03],[.62,1.095,.02]],'red',{o:.010});K.lens(k,T,[[.65,.985],[.92,1.015],[.92,1.045],[.65,1.022]],'clear',{o:.014});K.lens(k,T,[[.40,.965],[.62,.935],[.605,1.09],[.42,1.070]],'red',{o:.010})
  K.sweep(k,T,1.10,[[-.02,.71],[.045,.70],[.055,.66],[.055,.56],[-.02,.55]],'paint',{y:.62});K.sweep(k,T,1.10,[[-.02,.56],[.060,.558],[.056,.44],[.02,.40],[-.03,.40]],'clad',{y:.62});K.plate(k,s,[0,.83,s.dish(0,.83)-.008],Math.PI);k.bone('hatch',()=>{K.emblem(k,s,0,1.045,.045);k.on('chrome').box(.62,.020,.014,[0,.935,s.dish(0,.935)-.006],.005);K.script(k,s,'TOURING',.54,1.125,.024);K.script(k,s,'AWD',-.42,.84,.024);k.on('paint').loft([[.56,0],[.5,.02],[0,.03],[-.5,.02],[-.56,0]].map(([x,d])=>[[x,1.555,-1.90],[x,1.565,-1.92-d*1.5-.06],[x,1.546,-1.92-d*1.5-.065],[x,1.53,-1.92]]),{caps:true,flip:true})})
  K.strip(k,s,.90,-1.04,[[0,.535],[.016,.530],[.024,.49],[.016,.42],[-.02,.39]],'clad');K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.002,.024],[.005,.032],[.030,.028],[.044,.012],[.048,-.004]]})
  K.fit(k,s,{panes:{},mirror:{kind:'mod',stuff:'paint',w:.23,h:.14,out:.155},handles:{kind:'mod',stuff:'paint'}});K.rails(k,s,.12,-1.80,{solid:1,h:.075});K.sunroof(k,s,.10,-.34,.40)
  // Cross bars, and the bicycle standing in its rail.
  const Y=K.bars(k,s,[-.40,-1.36],{y:s.roof(0,-.9)[1]+.075,flat:1,stuff:'black'}),X=.16;K.bike(k,[X,Y+.375,-.80],{hex:0x3a3d42});k.on('black').box(.055,.026,1.46,[X,Y+.022,-.74],.008);if(!f){for(const z of [-.20,-1.23]){k.box(.095,.050,.11,[X,Y+.045,z],.012);k.on('strap',0x2d2f33).box(.052,.10,.022,[X,Y+.085,z],.006);k.on('black')}k.tube(K.bend([[X-.16,Y+.02,-.62],[X-.13,Y+.30,-.66],[X-.02,Y+.52,-.72]],.06),.011,8);k.box(.06,.05,.05,[X-.01,Y+.53,-.72],.010)}
 }}
