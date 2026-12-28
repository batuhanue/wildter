import * as K from './kin.mjs'
const {rect,round,lerp}=K
export const wagon={
 brand:'Nordvik',wb:2.745,hw:.90,R:.355,tw:.225,rr:.225,track:.785,
 nose:2.147,faceIn:-.50,rear:[[.45,-2.36],[.8,-2.37],[1.029,-2.33],[1.66,-1.82]],sill:.36,lowF:.33,lowB:.40,
 edge:[[2.111,.872],[1.90,.940],[1.672,.992],[1.27,1.036],[.871,1.062],[.344,1.082],[-.998,1.114],[-2.3,1.137]],rail:[[.26,1.525],[-.364,1.583],[-1.132,1.597],[-1.852,1.559]],
 sec:[[.36,.045],[.50,.012],[.68,.0],[.86,.004],[1.0,.028],[1.1,.05]],roll:[.11,.06,.016,.02],
 A:[[.96,1.037],[.23,1.521]],C:null,cr:.26,tr:.13,bow:.16,sb:.11,bowT:.05,lip:.14,lipY:.09,N:1.826,tf:.09,tb:.06,tum:.17,post:.10,postU:.07,ledge:.006,
 rake:[[.33,-.05],[.62,.0],[.80,-.02],[.95,-.05]],
 archF:[.42,.22,.735,.34],archB:[.42,.22,.735,.34],tone:[[0,.50,'clad']],
 doors:[{a:.805,a1:.845,b:-.2,b2:-.16,sill:.44},{a:-.2,a2:-.16,b:-1.06,b1:-1.1,b2:-.98,sill:.44}],side:[[[-1.168,1.148,.02],[-1.016,1.528,.05],[-1.452,1.522,.1],[-1.805,1.177,.03]]],
 lines:[[1.005,.013,.13],[.60,.010,.10]],bulge:[{w:.26,h:.024},{w:.28,h:.030}],hl:[[.80,.030,.13,{t1:.62}],[.42,.004,.05,{ridge:1,t1:.30}]],dome:.035,edgeH:.025,crown:.050,apil:.045,m:.03,
}
/** What the raised estates of this maker have in common under the skin. */
export const boxer={kind:'uni',transfer:0,awd:1,engine:{type:'H',n:4,air:'cover',cover:'alloy',y:.40},box:{auto:1,L:.62},front:{kind:'strut',ix:.30,drive:1,dy:-.0},rear:{kind:'multi',drive:1,ix:.25},pipe:{x:-.12,cat:.62,muffler:-.35,rear:-1.95,tail:[.50,.30,-2.36],two:1,stuff:'steel'},tank:{at:[0,.36,-.92],size:[.80,.17,.40]},well:[0,-1.98,.26],out:[[0,.34,.35],[0,.36,-.05]]}
export const lampM=(k,s,M,L,things,o={})=>K.cover(k,s,M,L,{things,...o,ring:'black',bulge:.006})
export default {...wagon,id:'04',name:'Ridgeback',colours:{paint:0x304873,cloth:0x3c5a86,soft:0x2c3038,hard:0x33363c,liner:0x9b9a96},
 wheel:{tread:'at',rim:'spoke',stuff:'alloy',hex:0xa4a8a8,face:'black',N:6,n:5,dish:.62,hub:'cap',sw:.36},under:{...boxer},
 in:{sz:-0.205,rear:[{z:-.92,heads:[-.42,.42]}],auto:1,card:'soft',cardHex:0x2f3f5c,pod:1,door:{mod:1,trim:'insilver',stuff:'leather',hex:0x35507c,arm:'leather',armHex:0x35507c},tunnel:[.13,.16],
  seat:{stuff:'leather',hex:0x3b5883,side:'leather',sideHex:0x334e76,seam:0x8fa6c8,fold:0x24385a,pipes:1,w:.52,back:.64,bolster:.10},
  dash:{h:.32,bow:.05,topHex:0x33363d,stuff:'hard',hex:0x30333a,cluster:{w:.36,h:.15,hood:.045,out:.04,kind:'mod',max:240,rev:8,ring:'inchrome',r:.05},vents:[[-.66,.03,.09,.065],[.70,.05,.10,.065]],seam:0x5a6a86,
   stack:{w:.25,x:.03,y:.135,panel:'insilver',hex:0x8d9194,gap:.008,list:[{t:'vents',h:.052,hazard:1},{t:'screen',h:.125,sw:.72},{t:'heater',h:.055,dials:1}]},trim:'insilver',trimY:-.03,trimH:.014},
  wheel:{kind:'air',hub:'round',hr:.060,trim:'insilver',stuff:'soft',badge:.026},mid:{w:.125,h:.25,hex:0x33363c,gear:{kind:'auto',x:.03,h:.17,rim:'inchrome'},transfer:null,arm:'leather',armHex:0x3b5883,brake:0,cups:1}},
 body(k,s){
  const M=K.front(k,s,s.mouth=[round([[-.29,.650,.03],[.29,.650,.03],[.415,.79,.05],[.29,.880,.03],[-.29,.880,.03],[-.415,.79,.05]],0,3),round([[-.46,.405,.03],[.46,.405,.03],[.37,.525,.04],[-.37,.525,.04]],0,2)])
  K.grille(k,s,M,{line:round([[-.285,.655,.03],[.285,.655,.03],[.405,.79,.05],[.285,.875,.03],[-.285,.875,.03],[-.405,.79,.05]],0,4),x0:-.405,x1:.405,y0:.655,y1:.875,n:5,t:.013,d:.014,stuff:'silver',frame:'silver',badge:.062,by:.795,bo:.028,fat:.016});K.grille(k,s,M,{line:round([[-.45,.41,.03],[.45,.41,.03],[.365,.52,.04],[-.365,.52,.04]],0,3),x0:-.45,x1:.45,y0:.41,y1:.52,n:4,t:.010,d:.03,stuff:'grille'})
  lampM(k,s,M,[[.425,.752,.02],[.62,.762,.05],[.84,.808,.05],[1.03,.885,.03],[1.075,.962,.015],[.88,.945,.05],[.66,.905,.05],[.485,.850,.03]],[{x:.700,y:.842,r:.050,d:.010},{x:.560,y:.805,w:.105,h:.048,lens:'lamp'},{strip:[[.46,.772],[.62,.784],[.82,.830],[.90,.862]],x:.7,y:.8,w:.001,h:.001,sr:.010,lens:'lamp'}],{back:'silver'});K.lens(k,M.nose,[[.845,.838],[.985,.888],[1.045,.948],[.86,.932]],'amber',{o:.0085,rib:.02,r:.012})
  k.both(()=>{});for(const q of [1,-1]){K.lens(k,M.nose,[[q>0?.58:.58,.41],[.80,.43],[.78,.55],[.60,.53]],'black',{o:.004,both:false});}
  for(const q of [1,-1]){K.sheet(k,M.nose,[[.40*q,.335,.02],[.405*q,.44,.04],[.50*q,.555,.05],[.74*q,.598,.06],[.93*q,.555,.06],[1.06*q,.43,.03],[1.08*q,.335,.02]],'clad',{o:.008});K.sheet(k,M.nose,Array.from({length:18},(_,i)=>[(.665+.112*Math.cos(i/18*2*Math.PI))*q,.435+.095*Math.sin(i/18*2*Math.PI),0]),'black',{o:.0105,r:0});K.bezel(k,M.nose,Array.from({length:22},(_,i)=>[(.665+.112*Math.cos(i/22*2*Math.PI))*q,.435+.095*Math.sin(i/22*2*Math.PI)]),'clad',{w:.012,h:.020,r:null});const p=M.nose(.665*q,.435);K.lamps(k,[[p[0],p[1],p[2]+.018]],{r:.060,ring:'chrome',cage:0})}
  K.sweep(k,M.nose,1.06,[[-.02,.400],[.010,.398],[.020,.365],[.010,.315],[-.04,.290]],'clad',{y:.40});K.guard(k,M.nose,.40,.52,.43,.318,.402,{w:.062})
  K.lid(k,s,{y0:.68,y1:1.515,win:{y0:1.16,y1:1.475,r:.07}});const T=M.tail
  K.lens(k,T,[[.62,.90,.02],[1.00,.96,.02],[1.02,1.06,.03],[.60,1.05,.02]],'red',{o:.010});K.lens(k,T,[[.63,.905],[.88,.935],[.88,.965],[.63,.94]],'clear',{o:.014});K.lens(k,T,[[.40,.92],[.60,.90],[.585,1.045],[.40,1.03]],'red',{o:.010})
  const re=M.sOfB(-1.775);K.sweep(k,T,re,[[-.02,.685],[.030,.678],[.047,.655],[.053,.620],[.050,.545],[.036,.515],[-.02,.508]],'paint',{y:.60,slim:.30});K.sweep(k,T,re,[[-.02,.522],[.040,.518],[.050,.500],[.046,.425],[.02,.375],[-.03,.37]],'clad',{y:.60,slim:.34});{const B=K.wall(T,.60);K.sheet(k,B,[[-.40,.392,.02],[.40,.392,.02],[.34,.478,.03],[-.34,.478,.03]],'silver',{o:.056,deep:.02,edge:.006});if(!k.far)for(const q of [1,-1])K.lens(k,B,[[.54*q,.448],[.76*q,.454],[.75*q,.482],[.54*q,.478]],'red',{o:.0535,both:false,frame:'black'})}K.plate(k,s,[0,.80,s.dish(0,.80)-.008],Math.PI);k.bone('hatch',()=>{K.emblem(k,s,0,1.00,.05);k.on('chrome').box(.50,.016,.014,[0,.885,s.dish(0,.885)-.006],.004);K.script(k,s,'RIDGEBACK',.56,1.09,.024);k.on('paint').loft([[.56,0],[.5,.02],[0,.03],[-.5,.02],[-.56,0]].map(([x,d])=>[[x,1.535,-1.88],[x,1.545,-1.90-d*1.5-.05],[x,1.528,-1.90-d*1.5-.055],[x,1.512,-1.90]]),{caps:true,flip:true})})
  K.strip(k,s,.88,-1.02,[[0,.52],[.014,.515],[.020,.47],[.012,.40],[-.02,.375]],'clad');K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.002,.016],[.006,.022],[.060,.021],[.088,.010],[.094,-.004]]})
  K.dlo(k,s,{chrome:'chrome'});K.fit(k,s,{mirror:{kind:'mod',stuff:'paint',w:.23,h:.14,out:.16},handles:{kind:'mod',stuff:'silver'}})
  K.rails(k,s,.10,-1.75,{solid:1});const Y=K.rack(k,s,{a:-.10,b:-1.30,w:.52,h:.09,n:7,feet:2,taper:.02});K.sunroof(k,s,.12,-.08)
  K.box(k,[-.24,Y,-.40],[.50,.24,.42],{hex:0x3f5a3c});K.box(k,[.27,Y,-.35],[.44,.17,.34],{hex:0x5b6a34});K.box(k,[-.26,Y,-.95],[.44,.20,.50],{hex:0x8a5a38,stuff:'leather',kind:'suit'});K.box(k,[.26,Y,-.95],[.46,.22,.56],{hex:0x6b5a34,kind:'case'})
 }}
