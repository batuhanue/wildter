import * as K from './kin.mjs'
const {rect,round,lerp}=K
export const wagon={
 brand:'Nordvik',wb:2.745,hw:.90,R:.355,tw:.225,rr:.225,track:.785,
 nose:2.24,rear:[[.45,-2.36],[.80,-2.37],[1.02,-2.33],[1.62,-1.92]],sill:.36,lowF:.33,lowB:.40,
 edge:[[2.2,.86],[1.7,.95],[1.0,1.03],[.4,1.06],[-1,1.10],[-2.3,1.13]],rail:[[.25,1.565],[-.4,1.60],[-1.2,1.585],[-1.95,1.52]],
 sec:[[.36,.045],[.50,.012],[.68,.0],[.86,.004],[1.0,.028],[1.1,.05]],roll:[.11,.06,.016,.02],
 A:[[1.10,1.02],[.22,1.555]],C:null,cr:.26,tr:.13,bow:.16,sb:.11,bowT:.05,lip:.14,lipY:.09,N:1.92,tf:.09,tb:.06,tum:.17,post:.10,postU:.07,ledge:.006,
 rake:[[.33,-.05],[.62,.0],[.80,-.02],[.95,-.05]],
 archF:[.42,.22,.735,.34],archB:[.42,.22,.735,.34],tone:[[0,.50,'clad']],
 doors:[{a:.86,a1:.90,b:-.22,b2:-.18,sill:.44},{a:-.22,a2:-.18,b:-1.06,b1:-1.10,b2:-.98,sill:.44}],side:[[[-1.17,1.135,.02],[-1.07,1.52,.05],[-1.52,1.50,.10],[-1.80,1.165,.03]]],
 dome:.035,edgeH:.025,crown:.045,swell:(x,z)=>.012*(1-K.smooth(.03,.10,Math.abs(Math.abs(x)-.42)))*K.smooth(2.0,1.7,z),apil:.045,m:.03,
}
/** What the raised estates of this maker have in common under the skin. */
export const boxer={kind:'uni',transfer:0,awd:1,engine:{type:'H',n:4,air:'cover',cover:'alloy',y:.40},box:{auto:1,L:.62},front:{kind:'strut',ix:.30,drive:1,dy:-.0},rear:{kind:'multi',drive:1,ix:.25},pipe:{x:-.12,cat:.62,muffler:-.35,rear:-1.95,tail:[.50,.30,-2.36],two:1,stuff:'steel'},tank:{at:[0,.36,-.92],size:[.80,.17,.40]},well:[0,-1.98,.26],out:[[0,.34,.35],[0,.36,-.05]]}
export const lampM=(k,s,M,L,things,o={})=>K.cover(k,s,M,L,{things,...o,ring:'black',bulge:.006})
export default {...wagon,id:'04',name:'Ridgeback',colours:{paint:0x24437c,cloth:0x3c5a86,soft:0x2c3038,hard:0x33363c,liner:0x9b9a96},
 wheel:{tread:'at',rim:'split',stuff:'alloy',hex:0x8f9394,face:'black',N:6,n:6,dish:.55,hub:'cap',sw:.30},under:{...boxer},
 in:{sz:-.10,rear:[{z:-.92,heads:[-.42,.42]}],auto:1,card:'soft',cardHex:0x2f3f5c,pod:1,door:{mod:1,trim:'insilver',stuff:'leather',hex:0x35507c,arm:'leather',armHex:0x35507c},tunnel:[.13,.16],
  seat:{stuff:'leather',hex:0x3b5883,side:'leather',sideHex:0x334e76,seam:0x8fa6c8,fold:0x24385a,pipes:1,w:.52,back:.64,bolster:.10},
  dash:{h:.32,bow:.05,topHex:0x33363d,stuff:'hard',hex:0x30333a,cluster:{w:.36,h:.15,hood:.045,out:.04,kind:'mod',max:240,rev:8,ring:'inchrome',r:.05},vents:[[-.66,.03,.09,.065],[.70,.05,.10,.065]],seam:0x5a6a86,
   stack:{w:.25,x:.03,y:.135,panel:'insilver',hex:0x8d9194,gap:.008,list:[{t:'vents',h:.052,hazard:1},{t:'screen',h:.125,sw:.72},{t:'heater',h:.055,dials:1}]},trim:'insilver',trimY:-.03,trimH:.014},
  wheel:{kind:'air',hub:'round',hr:.060,trim:'insilver',stuff:'soft',badge:.026},mid:{w:.125,h:.25,hex:0x33363c,gear:{kind:'auto',x:.03,h:.17,rim:'inchrome'},transfer:null,arm:'leather',armHex:0x3b5883,brake:0,cups:1}},
 body(k,s){
  const M=K.front(k,s,s.mouth=[round([[-.36,.60,.03],[.36,.60,.03],[.42,.71,.04],[.34,.80,.03],[-.34,.80,.03],[-.42,.71,.04]],0,3),round([[-.50,.40,.03],[.50,.40,.03],[.46,.50,.03],[-.46,.50,.03]],0,2)])
  K.grille(k,s,M,{line:round([[-.35,.61,.03],[.35,.61,.03],[.41,.71,.04],[.33,.79,.03],[-.33,.79,.03],[-.41,.71,.04]],0,4),x0:-.41,x1:.41,y0:.61,y1:.79,n:4,t:.014,d:.018,stuff:'silver',frame:'chrome',badge:.055,bo:.022,fat:.01});K.grille(k,s,M,{line:round([[-.49,.41,.03],[.49,.41,.03],[.45,.49,.03],[-.45,.49,.03]],0,3),x0:-.49,x1:.49,y0:.41,y1:.49,n:3,t:.012,d:.03,stuff:'black'})
  lampM(k,s,M,[[.47,.66,.03],[.72,.68,.05],[1.02,.76,.03],[1.10,.835,.02],[.80,.80,.05],[.50,.75,.02]],[{x:.62,y:.72,r:.042},{x:.77,y:.745,r:.034},{x:.95,y:.785,w:.10,h:.03,lens:'amber'}])
  k.both(()=>{});for(const q of [1,-1]){K.lens(k,M.nose,[[q>0?.58:.58,.41],[.80,.43],[.78,.55],[.60,.53]],'black',{o:.004,both:false});}
  K.lens(k,M.nose,[[.585,.405],[.83,.43],[.80,.555],[.61,.53]],'black',{o:.006,r:.03});for(const q of [1,-1]){const p=M.nose(.70*q,.48);K.lamps(k,[[p[0],p[1],p[2]+.012]],{r:.042,ring:'chrome',cage:0})}
  K.sweep(k,M.nose,.56,[[-.02,.405],[.022,.400],[.030,.37],[.018,.335],[-.02,.33]],'silver',{y:.40});K.plate(k,s,[0,.55,s.nose+.012],0,0,.40,.09)
  K.lid(k,s,{y0:.68,y1:1.515,win:{y0:1.16,y1:1.475,r:.07}});const T=M.tail
  K.lens(k,T,[[.62,.90,.02],[1.00,.96,.02],[1.02,1.06,.03],[.60,1.05,.02]],'red',{o:.010});K.lens(k,T,[[.63,.905],[.88,.935],[.88,.965],[.63,.94]],'clear',{o:.014});K.lens(k,T,[[.40,.92],[.60,.90],[.585,1.045],[.40,1.03]],'red',{o:.010})
  K.sweep(k,T,1.10,[[-.02,.67],[.045,.66],[.055,.62],[.055,.52],[-.02,.51]],'paint',{y:.60});K.sweep(k,T,1.10,[[-.02,.51],[.052,.508],[.050,.42],[.02,.37],[-.03,.37]],'clad',{y:.60});K.plate(k,s,[0,.80,s.dish(0,.80)-.008],Math.PI);k.bone('hatch',()=>{K.emblem(k,s,0,1.00,.05);k.on('chrome').box(.50,.016,.014,[0,.885,s.dish(0,.885)-.006],.004);K.script(k,s,'RIDGEBACK',.56,1.09,.024);k.on('paint').loft([[.56,0],[.5,.02],[0,.03],[-.5,.02],[-.56,0]].map(([x,d])=>[[x,1.535,-1.88],[x,1.545,-1.90-d*1.5-.05],[x,1.528,-1.90-d*1.5-.055],[x,1.512,-1.90]]),{caps:true,flip:true})})
  K.strip(k,s,.88,-1.02,[[0,.52],[.014,.515],[.020,.47],[.012,.40],[-.02,.375]],'clad');K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.002,.014],[.006,.020],[.045,.018],[.065,.006],[.070,-.004]]})
  K.fit(k,s,{panes:{chrome:'silver'},mirror:{kind:'mod',stuff:'paint',w:.22,h:.13,out:.15},handles:{kind:'mod',stuff:'paint'}})
  K.rails(k,s,.10,-1.75,{solid:1});const Y=K.rack(k,s,{a:-.10,b:-1.30,w:.52,h:.09,n:7,feet:2,taper:.02});K.sunroof(k,s,.12,-.08)
  K.box(k,[-.24,Y,-.40],[.50,.24,.42],{hex:0x3f5a3c});K.box(k,[.27,Y,-.35],[.44,.17,.34],{hex:0x5b6a34});K.box(k,[-.26,Y,-.95],[.44,.20,.50],{hex:0x8a5a38,stuff:'leather',kind:'suit'});K.box(k,[.26,Y,-.95],[.46,.22,.56],{hex:0x6b5a34,kind:'case'})
 }}
