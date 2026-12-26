import * as K from './kin.mjs'
import {brick,brickunder} from './w19.mjs'
const {rect,round,lerp}=K
/** The longer brick that followed: every edge ruled, a long shell on its bars. */
export default {...brick,id:'47',gateInner:'liner',name:'740 Touring',wb:2.77,hw:.880,R:.322,track:.735,colours:{paint:0x8f3b33,cloth:0x9a453a,vinyl:0x87382f,soft:0x2a2827,hard:0x343130,hard2:0x7d332b,liner:0x8a5a50,carpet:0x3a1f1b,rim:0x6f6d69,inpaint:0x7f342c,clad:0x47423f,trim:0x3f3c3a},
 nose:2.22,rear:[[.35,-2.50],[.74,-2.52],[.95,-2.50],[1.40,-2.36]],
 edge:[[2.20,.790],[1.5,.865],[.84,.920],[0,.935],[-1.2,.945],[-2.46,.950]],rail:[[.12,1.405],[-.4,1.425],[-1.4,1.420],[-2.36,1.390]],
 sec:[[.32,.050],[.46,.014],[.62,0],[.78,.003],[.935,.024]],roll:[.026,.028,.010,.016],A:[[.90,.915],[.06,1.40]],cr:.07,tr:.05,bow:.035,sb:.05,lip:.035,lipY:.03,tf:.035,tb:.03,tum:.130,rake:[[.32,-.04],[.52,0],[.80,-.05]],
 archF:[.40,.225,.680,.24],archB:[.40,.225,.665,.24],doors:[{a:.80,b:-.24,b2:-.21,sill:.38},{a:-.24,a2:-.21,b:-1.10,b1:-1.13,b2:-1.03,sill:.38}],side:[[[-1.18,.980,.02],[-1.10,1.355,.03],[-2.20,1.345,.035],[-2.38,.985,.03]]],
 swell:(x,z)=>.016*K.smooth(.33,.27,Math.abs(x))*K.smooth(2.15,1.3,z),tone:[[0,.470,'clad']],drip:'chrome',mouth:[rect(-.800,.575,.800,.760,.012,1)],
 wheel:{tread:'road',rim:'cap',stuff:'rim',hub:'cap',capStuff:'iron',dish:.18,n:14},
 under:{...brickunder,pan:'pan',engine:{n:4,cover:'red',air:'box'},pipe:{x:-.10,cat:.60,muffler:-.30,rear:-2.06,tail:[-.50,.28,-2.46],two:1},tank:[{at:[.25,.315,-.90],size:[.36,.14,.34]},{at:[-.25,.315,-.90],size:[.36,.14,.34]},{at:[.46,.36,-2.12],size:[.22,.18,.32]}],well:[0,-2.06,.27]},
 in:{sz:-.14,rear:[{z:-1.0,heads:[-.38,.38]}],card:'vinyl',cardHex:0x87382f,tunnel:[.15,.19],pillar:'liner',visorHex:0x84564c,door:{stuff:'leather',hex:0x91413a,arm:'vinyl',armHex:0x6f2d26},
  seat:{stuff:'leather',hex:0xa24a3e,side:'leather',sideHex:0x8f3f35,pipes:4,seam:0xcf8b7a,fold:0x6b2c25,w:.54,back:.62},
  dash:{h:.32,topHex:0x353231,stuff:'hard2',hex:0x7d332b,cluster:{w:.44,h:.150,hood:.05,out:.05,kind:'wide',max:220,stuff:'hard',hex:0x2c2a29},vents:[[-.66,.045,.09,.06],[.66,.055,.09,.06]],glove:[.26,-.150,.74,-.005],
   list:[{t:'vents',x:.10,y:.105,w:.23,h:.062}],stack:{w:.26,x:.02,y:.055,panel:'hard',hex:0x2b2928,list:[{t:'heater',h:.052,dials:1},{t:'radio',h:.050},{t:'deck',h:.044},{t:'cubby',h:.036}]}},
  wheel:{kind:'t4',spokes:4,hub:'pad',r:.198,t:.0145},mid:{w:.120,h:.22,stuff:'hard',hex:0x322f2e,gear:{boot:'leather',x:.01,h:.17},transfer:null,arm:'leather',armHex:0x9a453a,brake:{x:.045},cups:0}},
 body(k,s){
  const M=K.front(k,s),T=M.tail,f=k.far,z=s.nose+.016,L=rect(-.285,.585,.285,.775,.014,3)
  k.on('black').panel(L,[],(x,y)=>[x,y,z-.032],{r:0,deep:0});k.on('chrome').panel(K.grow(L,.014),[K.grow(L,-.006)],(x,y)=>[x,y,z],{r:.004,deep:.05});k.on('silver');if(!f)for(let i=1;i<18;i++)k.box(.012,.19,.018,[-.285+i*.0317,.68,z-.018],.002);k.on('chrome').along([.250,.590,z-.001],[-.250,.770,z-.001],l=>k.box(.020,l,.010,[0,l/2,0],.003));K.badge(k,'Haldor',[0,.68,z+.010],.040)
  K.lamp(k,M,{kind:'box',x:.475,y:.672,w:.32,h:.150,o:-.010,ribs:11,ring:'black',yaw:.03});K.lens(k,M.nose,[[.645,.600],[.825,.602],[.825,.744],[.645,.745]],'amber',{o:.004,rib:.026,frame:'black'})
  // Bumper in two bands, the dam below in the colour of the car.
  K.sweep(k,M.nose,1.10,[[0,.565],[.085,.562],[.120,.545],[.125,.505],[.118,.465],[0,.462]],'trim',{y:.52});K.sweep(k,M.nose,1.10,[[0,.470],[.108,.466],[.112,.40],[.075,.32],[.04,.29],[0,.29]],'paint',{y:.50});K.sweep(k,M.nose,1.09,[[.120,.532],[.130,.529],[.130,.517],[.120,.514]],'chrome',{y:.52});K.grille(k,s,{nose:K.raised(M.nose,.112)},{x0:-.30,x1:.30,y0:.385,y1:.440,n:3,t:.008,d:.004,stuff:'black'});K.plate(k,s,[0,.515,s.nose+.134],0,0,.40,.088)
  K.lid(k,s,{y0:.60,y1:1.375,win:{y0:.985,y1:1.335,in:.03,r:.045}});K.rearlamp(k,M,.655,.845,[[1.02,1.20,'red'],[.90,1.01,'amber'],[.80,.89,'clear'],[.64,.79,'red']],{rib:.030,frame:'black'});K.sweep(k,T,1.10,[[0,.575],[.085,.572],[.118,.555],[.122,.51],[.115,.47],[0,.468]],'trim',{y:.55});K.sweep(k,T,1.10,[[0,.475],[.105,.470],[.105,.40],[.07,.36],[0,.36]],'paint',{y:.55});K.sweep(k,T,1.09,[[.117,.540],[.127,.537],[.127,.525],[.117,.522]],'chrome',{y:.55});K.skirt(k,s,T,.80,.40,.33);K.plate(k,s,[0,.72,s.dish(0,.72)-.008],Math.PI);k.bone('hatch',()=>{K.script(k,s,'740',.52,.905,.032);K.word(k,'HALDOR',[-.34,.905,s.dish(.34,.905)-.003],.028,'chrome',{rot:[0,Math.PI,0]});k.on('black').box(.62,.036,.018,[0,.845,s.dish(0,.845)-.007],.005)})
  K.strip(k,s,2.05,-2.42,[[0,.625],[.012,.620],[.018,.590],[.012,.545],[0,.540]],'clad');K.strip(k,s,2.05,-2.42,[[.014,.612],[.0195,.608],[.0195,.602],[.015,.599]],'chrome');K.sideword(k,s,'2.3',.96,.80,.026,'chrome');K.flaps(k,s,[0,1],{y0:.18,y1:.36,w:.20});K.fit(k,s,{panes:{chrome:'chrome',trim:'chrome'},mirror:{kind:'mod',stuff:'paint',w:.20,h:.13,out:.14},handles:{kind:'mod',stuff:'black'}})
  // Rails, two bars, the long shell.
  K.rails(k,s,-.02,-2.12,{stuff:'silver'});const Y=K.bars(k,s,[-.42,-1.42],{y:s.roof(0,-.9)[1]+.070,flat:1,stuff:'silver'});shell(k,[.16,Y+.012,-.92],{len:1.86,w:.40,h:.30,hex:0x857a68,low:0x6c6355})
 }}
/** A roof box: two shells that taper to the front, the seam, hinges and locks. */
export function shell(k,p,{len=1.8,w=.38,h=.30,hex=0x857a68,low=0x6c6355}={}){const f=k.far,P=(t,g)=>{const u=Math.max(0,(t-.60)/.40),v=Math.max(0,(.10-t)/.10);return {b:w*(1-.42*u**2-.10*v**2)-g,z:(t-.5)*len,h:1-.62*u**1.8-.25*v**2}},ring=(t,g,q0,q1,q,c)=>{const S=P(t,g),m=f?8:18;return Array.from({length:m+1},(_,i)=>{const a=i/m*Math.PI,x=Math.cos(a),y=Math.sin(a);return [Math.sign(x)*Math.abs(x)**c*S.b,q0+q*(y**c)*(q1-q0)*S.h,S.z]})}
 k.at(p,null,()=>{const n=f?6:24,T=Array.from({length:n+1},(_,i)=>i/n),y=h*.42;k.on('plate',hex);k.m={...k.m,kind:1};k.loft(T.map(t=>ring(t,0,y,h,1,.45)),{closed:false,flip:false});k.on('plate',low);k.m={...k.m,kind:1};k.loft(T.map(t=>ring(t,.012,y-.012,0,1,.40)),{closed:false,flip:true})
  // The blunt ends.
  for(const [t,fl] of [[0,false],[1,true]]){const a=ring(t,0,y,h,1,.45),b=ring(t,.012,y-.012,0,1,.40).reverse(),L=[...a,...b].map(q=>[q[0],q[1]]);k.on('plate',hex);k.m={...k.m,kind:1};k.panel(L,[],(x,q)=>[x,q,(t-.5)*len],{r:0,deep:0,flip:!fl})}
  if(f)return;k.on('black');for(const e of [-1,1])k.tube(T.map(t=>{const S=P(t,.004);return [e*S.b,y-.006,S.z]}),.008,6);for(const x of [-.5,0,.5])k.on('plate',low).tube(T.filter(t=>t>.06&&t<.94).map(t=>{const S=P(t,0),c=Math.max(-1,Math.min(1,x)),q=Math.sqrt(1-Math.abs(c)**(2/.45))**.45;return [x*S.b,y+q*(h-y)*S.h+.001,S.z]}),.007,5);k.on('black');for(const z of [-.52,.30])k.box(.014,.045,.075,[w+.002,y+.012,z],.004)})}
