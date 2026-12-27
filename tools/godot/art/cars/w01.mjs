import * as K from './kin.mjs'
const {rect,round,lerp}=K
export default {
 id:'01',brand:'Kuroda',name:'Atlas 80',wb:2.85,hw:.90,R:.405,tw:.265,rr:.212,track:.80,colours:{paint:0xa59a7c,cloth:0x8d8672,soft:0x5b584f,hard:0x6f6a5c,liner:0xb3a992},
 nose:2.20,rear:[[.5,-2.50],[1.18,-2.49],[1.40,-2.44],[1.90,-2.28]],sill:.56,lowF:.66,lowB:.66,
 edge:[[2.18,1.145],[1.5,1.20],[.8,1.245],[0,1.25],[-1.2,1.26],[-2.45,1.27]],rail:[[.3,1.88],[-.6,1.905],[-1.6,1.90],[-2.3,1.87]],
 sec:[[.56,.03],[.72,.008],[.95,0],[1.10,.006],[1.25,.03]],roll:[.05,.045,.012,.022],
 A:[[.74,1.24],[.16,1.87]],C:null,cr:.12,tr:.09,bow:.04,sb:.06,lip:.05,lipY:.05,tf:.05,tb:.03,tum:.10,post:.06,postU:.045,dv:[.80,.93],
 archF:[.52,.30,1.045,.36,],archB:[.52,.28,1.03,.34],
 mouth:[rect(-.80,.88,.80,1.075,.012,1)],
 doors:[{a:.70,b:-.36,sill:.60},{a:-.36,b:-1.14,b2:-1.10,sill:.60,bars:[]}],side:[[[-1.20,1.29,.03],[-1.16,1.82,.04],[-2.02,1.81,.09],[-2.20,1.30,.05]]],
 dome:.03,edgeH:.03,crown:.025,swell:(x,z)=>.022*Math.exp(-((x/.34)**4))*K.smooth(2.1,1.7,z),cowl:7,
 wheel:{tread:'mud',rim:'steel',stuff:'black',hub:'lock',dish:.36,n:6,lugN:6,pcd:.070},
 under:{kind:'ladder',transfer:1,rail:.43,engine:{n:6,cover:'alloy',coverHex:0x8c9294,air:'box'},box:{auto:1,L:.50},front:{kind:'solid',spring:'coil',off:-.20,drive:1},rear:{kind:'solid',spring:'coil'},pipe:{x:-.26,cat:.35,muffler:-.75,tail:[-.52,.52,-2.42],two:1},tank:{at:[0,.46,-1.98],size:[.72,.20,.40]},
  more(k,s,g){K.shield(k,[.10,.05,.34,-.75],g.mid-.10,{holes:4});K.shield(k,[-.30,1.95,.30,1.60],.60,{stuff:'frame'})}},
 in:{sz:-.12,rear:[{z:-.92,heads:[-.42,.42]}],card:'hard',cloth:'leather',tunnel:[.15,.15],auto:1,pod:1,door:{mod:1,trim:'hard2',stuff:'cloth'},
  seat:{stuff:'leather',hex:0x8b8470,side:'leather',sideHex:0x807966,seam:0xb8ae92,fold:0x5f5a4c,pipes:1,w:.54},
  dash:{h:.34,topHex:0x5d594f,stuff:'hard',hex:0x5b574c,cluster:{w:.40,h:.14,hood:.045,out:.06,max:200,ring:'inblack'},vents:[[-.66,.03,.09,.06],[-.10,.055,.085,.055],[.70,.06,.10,.055]],grab:1,
   stack:{w:.26,x:.07,y:.145,panel:'hard',hex:0x4b483f,gap:.007,list:[{t:'vents',h:.055,hazard:1},{t:'screen',h:.105,sw:.72},{t:'switches',h:.028,n:7,lit:[0,2]},{t:'switches',h:.028,n:7,lit:[1]},{t:'heater',h:.05,dials:1,ring:'hard2'}]}},
  wheel:{kind:'air',hub:'round',hr:.062,r:.190,hubStuff:'soft',grips:1},mid:{w:.13,h:.22,gear:{kind:'auto',x:.04,h:.20},transfer:{x:-.06,h:.17},arm:'leather',armHex:0x8b8470,brake:{x:.115}}},
 body(k,s){
  const M=K.front(k,s);s.M=M
  K.grille(k,s,M,{x0:-.42,x1:.42,y0:.885,y1:1.07,n:5,t:.012,badge:.05,by:.98,d:.025,stuff:'grille'})
  K.lamp(k,M,{kind:'box',x:.575,y:.978,w:.25,h:.165,o:-.016,ribs:7,ring:'black',yaw:.10});K.lens(k,M.nose,[[.71,.895],[.815,.895],[.815,1.062],[.71,1.062]],'amber',{o:.002,rib:.03})
  K.bull(k,s,{y0:.62,y1:.86,out:.16,w:.84,reach:.99,hoop:1.20,hw:.36,tubes:2,back:.34});K.winch(k,[0,.87,s.nose+.055]);K.lamps(k,[[-.24,1.02,s.nose+.145],[.24,1.02,s.nose+.145]],{r:.098,ring:'chrome'});K.plate(k,s,[0,.643,s.nose+.166])
  // Scoop on the bonnet, snorkel, wing lamps.
  k.bone('hood',()=>{const z=1.32,y=s.hoodY(0,z);k.on('paint').loft([[.15,.0],[.13,.030],[.05,.046],[-.10,.040],[-.22,.0]].map(([dz,h])=>[-.30,-.27,0,.27,.30].map((x,i)=>[x*(h?1:1.02),s.hoodY(x,z+dz)+(i===0||i===4?-.004:h),z+dz])),{closed:false,flip:false});k.on('black').box(.46,.026,.02,[0,y+.026,z+.142],.004)})
  K.snorkel(k,s,{side:-1});K.side(k,s,1.02,.98,()=>k.on('amber').box(.075,.035,.012,[0,0,.002],.004))
  // Behind: the tailgate in two, lamps standing beside it, the bumper.
  K.lid(k,s,{y0:1.225,y1:1.865,win:{y0:1.31,y1:1.79}});K.lid(k,s,{y0:.70,y1:1.218,bone:'gate',hinge:'bottom',swing:1.5})
  const T=M.tail;K.rearlamp(k,M,.735,.885,[[1.00,1.19,'red'],[.93,.995,'amber'],[.87,.925,'clear']],{rib:.03});K.sweep(k,T,1.12,K.lip(.56,.71,.13,.02),'trim',{y:.80});K.flood(k,[[-.70,.64,-2.665],[.70,.64,-2.665]],{w:.10,h:.05,lens:'red',dir:-1})
  K.plate(k,s,[0,.93,s.dish(0,.93)-.008],Math.PI);k.bone('gate',()=>{K.emblem(k,s,0,1.13,.045);K.script(k,s,'ATLAS 80',.60,1.12,.032);k.on('black').box(.16,.035,.02,[0,1.045,s.dish(0,1.045)-.008],.006)});K.hitch(k,-2.68,.56)
  K.strip(k,s,.98,-.94,[[0,.90],[.018,.892],[.018,.83],[0,.822]],'clad',0x5a564b);K.flares(k,s,{prof:[[0,-.03],[-.004,.050],[.006,.066],[.040,.064],[.078,.030],[.086,-.004]],bolts:3,stuff:'clad'});K.steps(k,s,{y:.50,out:.07,r:.030});K.flaps(k,s,[0,1],{y0:.40,y1:.68})
  K.fit(k,s,{mirror:{kind:'square',w:.19,h:.13,out:.15},handles:{kind:'flap'}})
  // On the roof: platform, the closed tent in its shell, the awning along the driver's side.
  const Y=K.rack(k,s,{a:.02,b:-2.05,w:.66,h:0,n:8,feet:3});k.on('trim');k.both(()=>k.box(.045,.05,2.10,[.66,Y+.008,-1.02],.008))
  {const y=Y+.02,za=.10,zb=-1.96,f=k.far,sec=(z,h,g)=>[[-.66+g,y],[-.68+g,y+.03],[-.68+g,y+h*.62],[-.62+g,y+h*.9],[-.35,y+h],[.35,y+h],[.62-g,y+h*.9],[.68-g,y+h*.62],[.68-g,y+.03],[.66-g,y]].map(([x,q])=>[x,q,z]);k.on('cover').loft([[za,.10,.05],[za-.05,.16,.02],[za-.6,.21,0],[zb+.4,.235,0],[zb+.05,.21,.01],[zb,.15,.05]].map(q=>sec(...q)),{caps:true,flip:false});if(!f){k.on('iron');k.both(()=>{k.box(.012,.016,2.0,[.683,y+.105,-.93],.003);for(const z of [-.25,-.95,-1.62]){k.on('steel').box(.010,.085,.045,[.688,y+.10,z],.003);k.box(.016,.03,.055,[.690,y+.135,z],.004)}k.on('cover')});for(const x of [-.4,-.13,.13,.4])k.box(.05,.014,1.0,[x,y+.226,-1.10],.006,[.014,0,0])}}
  K.awning(k,[.79,Y+.045,-.10],[.79,Y+.045,-1.98],{r:.052,hex:0x5a5c5b})
 }
}
