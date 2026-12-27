import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
/** The small square one on a ladder frame. */
export default {
 id:'21',brand:'Taro',name:'Ibex 4x4',wb:2.25,hw:.755,R:.352,tw:.225,rr:.195,track:.690,colours:{paint:0x3f6b4c,cloth:0x3c3e40,soft:0x2b2d2e,hard:0x34373a,liner:0x6b7466,carpet:0x26282a,clad:0x2f3234,inpaint:0x36593f},
 nose:1.634,rear:[[.55,-1.66],[1.182,-1.662],[1.54,-1.57]],sill:.50,lowF:.54,lowB:.54,
 edge:[[1.612,1.044],[1.1,1.092],[.58,1.156],[-.037,1.163],[-1.66,1.162]],rail:[[.41,1.655],[-.205,1.661],[-1.488,1.598]],
 sec:[[.50,.03],[.64,.008],[.84,0],[.96,.003],[1.06,.020]],roll:[.040,.035,.018,.020],
 A:[[.58,1.148],[.35,1.649]],C:null,cr:.075,tr:.055,bow:.02,sb:.045,lip:.04,lipY:.03,tf:.02,tb:.015,tum:.085,post:.055,postU:.05,ledge:.006,dome:.022,edgeH:.035,crown:.010,drip:'paint',cowl:5,
 swell:(x,z)=>.012*K.smooth(.46,.42,Math.abs(x))*K.smooth(1.56,1.46,z),
 trap:1,archF:[.47,.29,.935,.14],archB:[.47,.29,.935,.14],doors:[{a:.59,b:-.49,b2:-.47,sill:.57,hy:1.076}],side:[[[-.564,1.209,.03],[-.449,1.585,.04],[-1.416,1.54,.05],[-1.52,1.202,.04]]],dv:[.72],
 wheel:{tread:'mud',rim:'holes',holes:8,hr:.050,stuff:'black',hex:0x2b2e30,hub:'cap',capStuff:'black',dish:.30},spare:{at:[.06,1.02,-1.735]},
 under:{kind:'ladder',transfer:1,rail:.36,engine:{n:4,cover:'cover',air:'cover'},box:{auto:0,L:.42},front:{kind:'solid',spring:'coil',off:-.18,drive:1},rear:{kind:'solid',spring:'coil'},pipe:{x:-.22,cat:.42,muffler:-.50,L:.34,rear:-1.45,tail:[-.46,.44,-1.62]},tank:{at:[.22,.455,-.55],size:[.26,.18,.46]},more(k,s,g){if(!k.far)k.on('steel').at([0,.50,-1.44],[0,0,Q],()=>k.lathe([[0,-.20],[.04,-.20],[.055,-.18],[.055,.18],[.04,.20],[0,.20]],18));K.shield(k,[-.30,1.52,.30,1.20],.50,{holes:4})}},
 in:{sz:-0.315,back:-1.55,rear:[{z:-.99,heads:[-.34,.34],w:1.16}],card:'hard',cardHex:0x303336,pillar:'liner',tunnel:[.15,.17],door:{stuff:'cloth',hex:0x3f4244},pod:1,
  seat:{stuff:'cloth',hex:0x47494a,side:'cloth',sideHex:0x35373a,pipes:3,seam:0x5a5d5e,fold:0x2c2e30,w:.50,back:.62,bolster:.07},
  dash:{h:.29,stuff:'hard',hex:0x35383b,topHex:0x33363a,cluster:{w:.40,h:.145,hood:.02,out:.05,kind:'mod',max:180,rev:8,ring:'orange',r:.052},vents:[[-.60,.03,.055,.055],[.63,.03,.055,.055]],grab:1,trim:'hard2',trimHex:0x4b4f52,trimY:-.02,trimH:.03,
   stack:{w:.27,x:.03,y:.10,panel:'hard',hex:0x2a2c2e,gap:.008,list:[{t:'screen',h:.110,sw:.74},{t:'vents',h:.052,hazard:1},{t:'heater',h:.055,dials:1},{t:'switches',h:.034,n:5,lit:[1]}]}},
  wheel:{kind:'air',hub:'round',hr:.062,r:.192,trim:'hard2',badge:.026},mid:{w:.13,h:.17,gear:{ribs:6,h:.26,x:.02,z:.24},transfer:{x:-.05,h:.17,z:.05},brake:{x:.05},cups:1}},
 body(k,s){
  const f=k.far,M=K.front(k,s,s.mouth=[rect(-.60,.775,.60,.965,.02,2)]),T=M.tail
  // One black mask: five tall slots round the badge, round lamps, small amber ones beside them.
  const w=.62/6;k.on('black').panel(rect(-.33,.79,.33,.95),[],K.raised(M.nose,-.05),{r:0,deep:0});k.on('clad').panel(rect(-.598,.777,.598,.963,.02,3),[...Array.from({length:6},(_,i)=>rect(-.31+i*w+.013,.805,-.31+(i+1)*w-.013,.935,.012,3)),...[1,-1].map(q=>K.disc(.455*q,.870,.082,f?10:28))],K.raised(M.nose,.004),{r:.006,deep:.04,du:K.range(-.6,.6,.15)})
  if(!f){k.on('grille');for(let i=0;i<6;i++)for(const y of [.838,.870,.902])k.box(w-.026,.007,.014,[-.31+(i+.5)*w,y,M.nose(-.31+(i+.5)*w,y)[2]-.022],.002)}k.on('clad').box(.105,.075,.02,[0,.87,M.nose(0,.87)[2]+.004],.008);K.badge(k,s.brand,[0,.870,M.nose(0,.87)[2]+.015],.034)
  K.lamp(k,M,{kind:'round',x:.455,y:.870,r:.076,o:.0,ring:'chrome'});for(const q of [1,-1]){const p=M.nose(.655*q,.905);K.lamps(k,[[p[0]-.012*q,p[1],p[2]+.012]],{r:.028,lens:'amber',cage:0})}
  // Stout black bumper, plate with slots under it, the tube with its two lamps.
  K.sweep(k,M.nose,1.10,[[0,.750],[.095,.745],[.140,.722],[.145,.63],[.125,.565],[.05,.53],[0,.53]],'clad',{y:.70});K.grille(k,s,{nose:K.raised(M.nose,.158)},{x0:-.27,x1:.27,y0:.635,y1:.700,n:3,t:.008,d:.004,stuff:'black'});for(const q of [1,-1]){const p=M.nose(.60*q,.65);K.lamps(k,[[p[0],p[1],p[2]+.150]],{r:.036,cage:0})}
  const Z=s.nose+.20;k.at([0,.455,Z-.075],[.42,0,0],()=>k.on('silver').panel(round([[-.30,0,.02],[.30,0,.02],[.37,.135,.02],[-.37,.135,.02]],0,3),f?[]:Array.from({length:6},(_,i)=>rect(-.27+i*.0935,.045,-.27+i*.0935+.055,.085,.012,3)),(x,y)=>[x,y,0],{deep:.012,r:.004,back:true}));k.on('trim').tube(bend([[-.40,.60,Z-.03],[-.40,.795,Z],[.40,.795,Z],[.40,.60,Z-.03]],.08),.027,f?6:12);k.both(()=>k.tube(bend([[.40,.66,Z-.02],[.60,.68,Z-.05],[.72,.70,Z-.17]],.06),.020,f?5:10));K.lamps(k,[[-.20,.885,Z+.035],[.20,.885,Z+.035]],{r:.078,ring:'black',cage:1});K.plate(k,s,[0,.650,Z-.030],0,0,.36,.085)
  // Slats before the screen, catches of the bonnet.
  if(!f)k.bone('hood',()=>{k.on('black');for(const q of [1,-1])for(let i=0;i<7;i++){const x=q*(.13+i*.045);k.box(.030,.006,.060,[x,s.hood(x,.70)[1]+.002,.70],.002)}})
  // Behind: one door hung on the left, the spare on it.
  K.lid(k,s,{y0:.60,y1:1.625,x0:-.60,x1:.60,bone:'hatch',hinge:'left',swing:1.6,win:{y0:1.13,y1:1.53,m:.075,r:.05}});K.rearlamp(k,M,.38,.60,[[.625,.685,'red']],{frame:'black'});k.both(()=>k.on('clad').box(.24,.075,.03,[.50,.655,s.dish(.5,.655)-.010],.01));K.lens(k,T,[[.42,.63],[.585,.63],[.585,.68],[.42,.68]],'red',{o:.028});K.lens(k,T,[[.335,.63],[.41,.63],[.41,.68],[.335,.68]],'amber',{o:.028})
  K.sweep(k,T,1.02,[[0,.62],[.06,.62],[.085,.60],[.085,.50],[.06,.48],[0,.48]],'clad',{y:.72});K.plate(k,s,[-.43,.80,s.dish(-.43,.8)-.012],Math.PI,0,.26,.13);k.bone('hatch',()=>{k.on('frame');k.box(.20,.20,.09,[.06,1.02,s.dish(0,1.02)-.045],.02);K.script(k,s,'IBEX',-.30,.99,.040,'silver');if(!f){k.on('black');for(const y of [.80,1.08])k.box(.12,.045,.022,[.57,y,s.dish(.57,y)-.010],.005)}});K.hitch(k,-1.74,.50)
  // Broad black wings, sill, square mirrors, basket.
  K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.004,.052],[.008,.070],[.062,.066],[.098,.030],[.106,-.004]],bolts:3});K.strip(k,s,.58,-.62,[[0,.625],[.030,.615],[.040,.575],[.030,.51],[-.02,.49]],'clad');K.strip(k,s,.58,-1.60,[[0,.985],[.008,.982],[.008,.970],[0,.966]],'paint');K.sideword(k,s,'4x4',-1.45,1.0,.040,'silver')
  K.fit(k,s,{wipers:{x:[.48,-.06],len:.46},mirror:{kind:'square',w:.17,h:.175,out:.15},handles:{kind:'flap'}});if(!f)k.both(()=>{for(const z of [-.62,-1.1]){const p=s.cabin(z,s.T1);k.on('trim').box(.02,.02,.2,[p[0]+.004,p[1]+.004,z],.004)}})
  K.rack(k,s,{a:.14,b:-1.30,w:.60,h:.15,n:9,feet:4,taper:.03,y:1.815,r:.013});K.flaps(k,s,[1],{y0:.28,y1:.52})
 }}
