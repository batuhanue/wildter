import * as K from './kin.mjs'
const {rect,round,lerp}=K
export default {
 id:'01',filler:{side:-1,z:-1.9,y:1.09,w:0.2,h:0.18,r:.02},brand:'Kuroda',name:'Atlas 80',wb:2.85,hw:.90,R:.405,tw:.265,rr:.212,track:.80,colours:{paint:0x8c8670,cloth:0x8d8672,soft:0x5b584f,hard:0x6f6a5c,liner:0xb3a992},
 nose:2.047,rear:[[.5,-2.5],[1.229,-2.49],[1.436,-2.397],[1.884,-2.07]],sill:.56,lowF:.66,lowB:.66,
 edge:[[2.032,1.272],[1.5,1.314],[.658,1.344],[.038,1.335],[-1.19,1.323],[-2.45,1.311]],rail:[[.33,1.89],[-.513,1.906],[-1.44,1.888],[-2.09,1.85]],
 sec:[[.56,.03],[.72,.008],[.95,0],[1.10,.006],[1.25,.03]],roll:[.05,.045,.012,.022],
 A:[[.59,1.335],[.19,1.886]],C:null,cr:.12,tr:.09,bow:.04,sb:.06,lip:.05,lipY:.05,tf:.05,tb:.03,tum:0.128,post:.06,postU:.045,dv:[.80,.93],
 archF:[.52,.30,1.045,.36,],archB:[.52,.28,.99,.34],lines:[[1.195,.008,.07],[.865,.004,.03]],hl:[[.70,.010,.14],[.30,.006,.10,{z1:1.05}]],
 mouth:[rect(-.90,.945,.90,1.243,.02,1)],
 doors:[{a:.65,b:-.23,sill:.6},{a:-.23,b:-1.13,b2:-1.09,sill:.6,bars:[]}],side:[[[-1.185,1.35,.03],[-1.048,1.823,.04],[-1.852,1.801,.09],[-2.187,1.342,.05]]],
 dome:.03,edgeH:.03,crown:.025,swell:(x,z)=>.022*Math.exp(-((x/.34)**4))*K.smooth(2.1,1.7,z),cowl:7,
 wheel:{tread:'mud',rim:'steel',stuff:'black',hub:'lock',dish:.36,n:6,lugN:6,pcd:.070},
 under:{kind:'ladder',transfer:1,rail:.43,engine:{n:6,cover:'alloy',coverHex:0x8c9294,air:'box'},box:{auto:1,L:.50},front:{kind:'solid',spring:'coil',off:-.20,drive:1},rear:{kind:'solid',spring:'coil'},pipe:{x:-.26,cat:.35,muffler:-.75,tail:[-.52,.52,-2.42],two:1},tank:{at:[0,.46,-1.98],size:[.72,.20,.40]},
  more(k,s,g){K.shield(k,[.10,.05,.34,-.75],g.mid-.10,{holes:4});K.shield(k,[-.30,1.95,.30,1.60],.60,{stuff:'frame'})}},
 in:{sz:-0.233,rear:[{z:-.92,heads:[-.42,.42]}],card:'hard',cloth:'leather',tunnel:[.15,.15],auto:1,pod:1,door:{mod:1,trim:'hard2',stuff:'cloth'},
  seat:{stuff:'leather',hex:0x8b8470,side:'leather',sideHex:0x807966,seam:0xb8ae92,fold:0x5f5a4c,pipes:1,w:.54},
  dash:{h:.34,topHex:0x5d594f,stuff:'hard',hex:0x5b574c,cluster:{w:.40,h:.14,hood:.045,out:.06,max:200,ring:'inblack'},vents:[[-.66,.03,.09,.06],[-.10,.055,.085,.055],[.70,.06,.10,.055]],grab:1,
   stack:{w:.26,x:.07,y:.145,panel:'hard',hex:0x4b483f,gap:.007,list:[{t:'vents',h:.055,hazard:1},{t:'screen',h:.105,sw:.72},{t:'switches',h:.028,n:7,lit:[0,2]},{t:'switches',h:.028,n:7,lit:[1]},{t:'heater',h:.05,dials:1,ring:'hard2'}]}},
  wheel:{kind:'air',hub:'round',hr:.062,r:.190,hubStuff:'soft',grips:1},mid:{w:.13,h:.22,gear:{kind:'auto',x:.04,h:.20},transfer:{x:-.06,h:.17},arm:'leather',armHex:0x8b8470,brake:{x:.115}}},
 body(k,s){
  const M=K.front(k,s);s.M=M
  K.grille(k,s,M,{x0:-.375,x1:.375,y0:1.035,y1:1.225,n:6,t:.013,badge:.05,d:.028,stuff:'grille'});K.sheet(k,M.nose,[[-.87,.95],[.87,.95],[.87,1.03],[-.87,1.03]],'paint',{o:-.012,r:.006});K.bezel(k,M.nose,[[-.385,1.03],[.385,1.03],[.385,1.235],[-.385,1.235]],'black',{w:.008,h:.006})
  for(const x of [.476,.638])K.lamp(k,M,{kind:'box',x,y:1.140,w:.150,h:.160,o:-.010,ring:'chrome',yaw:.10,bez:.010});K.lens(k,M.nose,[[.735,1.055],[.925,1.060],[.925,1.222],[.735,1.226]],'amber',{o:.004,rib:.03,frame:'black',r:.012});K.lens(k,M.nose,[[.45,.955],[.73,.955],[.73,1.020],[.45,1.020]],'amber',{o:-.006,rib:.022,frame:'black'})
  K.bull(k,s,{y0:.555,y1:.905,out:.17,w:.80,reach:1.0,hoop:1.285,hw:.33,tubes:2,back:.36,r:.024,fogs:[[.70,.73,.036],[.84,.745,.030,'amber']]});k.on('trim');for(const x of [-.33,.33])k.box(.050,.30,.012,[x,1.02,s.nose+.108],.004);K.winch(k,[0,.915,s.nose+.065]);K.lamps(k,[[-.225,1.105,s.nose+.150],[.225,1.105,s.nose+.150]],{r:.102,ring:'chrome'})
  // Scoop on the bonnet, snorkel, wing lamps.
  k.bone('hood',()=>{const z=1.32,y=s.hoodY(0,z);k.on('paint').loft([[.15,.0],[.13,.030],[.05,.046],[-.10,.040],[-.22,.0]].map(([dz,h])=>[-.30,-.27,0,.27,.30].map((x,i)=>[x*(h?1:1.02),s.hoodY(x,z+dz)+(i===0||i===4?-.004:h),z+dz])),{closed:false,flip:false});k.on('black').box(.46,.026,.02,[0,y+.026,z+.142],.004)})
  K.snorkel(k,s,{side:-1});K.side(k,s,.86,1.172,()=>k.on('amber').box(.075,.035,.012,[0,0,.002],.004))
  // Behind: the tailgate in two, lamps standing beside it, the bumper.
  K.lid(k,s,{y0:1.225,y1:1.865,win:{y0:1.31,y1:1.79}});K.lid(k,s,{y0:.70,y1:1.218,bone:'gate',hinge:'bottom',swing:1.5})
  const T=M.tail;K.rearlamp(k,M,.735,.885,[[1.00,1.19,'red'],[.93,.995,'amber'],[.87,.925,'clear']],{rib:.03});K.sweep(k,T,1.12,K.lip(.56,.71,.13,.02),'trim',{y:.80});K.flood(k,[[-.70,.64,-2.665],[.70,.64,-2.665]],{w:.10,h:.05,lens:'red',dir:-1})
  K.plate(k,s,[0,.93,s.dish(0,.93)-.008],Math.PI);k.bone('gate',()=>{K.emblem(k,s,0,1.13,.045);K.script(k,s,'ATLAS 80',.60,1.12,.032);k.on('black').box(.16,.035,.02,[0,1.045,s.dish(0,1.045)-.008],.006)});K.hitch(k,-2.68,.56)
  K.strip(k,s,.86,-.90,[[0,.952],[.014,.948],[.020,.936],[.020,.884],[.014,.872],[0,.868]],'clad',0x4c4a44);K.flares(k,s,{prof:[[0,-.03],[-.004,.045],[.004,.062],[.050,.066],[.098,.052],[.120,.026],[.126,-.004]],bolts:3,stuff:'clad',hex:0x47474a});K.steps(k,s,{y:.50,out:.07,r:.030});K.flaps(k,s,[0,1],{y0:.40,y1:.68})
  K.fit(k,s,{mirror:{kind:'square',w:.21,h:.15,out:.15},handles:{kind:'flap'}})
  // On the roof: platform, the closed tent in its shell, the awning along the driver's side.
  const Y=K.rack(k,s,{a:.02,b:-2.05,w:.66,h:0,n:8,feet:3});k.on('trim');k.both(()=>k.box(.045,.05,2.10,[.66,Y+.008,-1.02],.008))
  {const y=Y+.02,za=.10,zb=-1.96,f=k.far,sec=(z,h,g)=>[[-.66+g,y],[-.68+g,y+.03],[-.68+g,y+h*.62],[-.62+g,y+h*.9],[-.35,y+h],[.35,y+h],[.62-g,y+h*.9],[.68-g,y+h*.62],[.68-g,y+.03],[.66-g,y]].map(([x,q])=>[x,q,z]);k.on('cover').loft([[za,.10,.05],[za-.05,.16,.02],[za-.6,.21,0],[zb+.4,.235,0],[zb+.05,.21,.01],[zb,.15,.05]].map(q=>sec(...q)),{caps:true,flip:false});if(!f){k.on('iron');k.both(()=>{k.box(.012,.016,2.0,[.683,y+.105,-.93],.003);for(const z of [-.25,-.95,-1.62]){k.on('steel').box(.010,.085,.045,[.688,y+.10,z],.003);k.box(.016,.03,.055,[.690,y+.135,z],.004)}k.on('cover')});for(const x of [-.4,-.13,.13,.4])k.box(.05,.014,1.0,[x,y+.226,-1.10],.006,[.014,0,0])}}
  K.awning(k,[.79,Y+.045,-.10],[.79,Y+.045,-1.98],{r:.064,stuff:'steel',hex:0x4d4f4e})
 }
}
