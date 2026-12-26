import * as K from './kin.mjs'
const {rect,round,lerp}=K
/** The brick; 47 grew out of it. */
export const brick={brand:'Haldor',wb:2.65,hw:.855,R:.322,tw:.195,rr:.190,track:.715,
 nose:2.16,rear:[[.35,-2.46],[.72,-2.48],[.92,-2.45],[1.38,-2.20]],sill:.32,lowF:.30,lowB:.34,
 edge:[[2.14,.80],[1.5,.865],[.80,.915],[0,.93],[-1.2,.94],[-2.4,.94]],rail:[[.14,1.405],[-.4,1.43],[-1.4,1.42],[-2.22,1.375]],
 sec:[[.32,.045],[.46,.012],[.62,0],[.78,.004],[.93,.028]],roll:[.035,.035,.012,.018],
 A:[[.82,.915],[.08,1.40]],C:null,cr:.09,tr:.07,bow:.05,sb:.07,lip:.05,lipY:.04,tf:.05,tb:.04,tum:.135,post:.06,postU:.045,
 archF:[.39,.22,.675,.30],archB:[.39,.22,.655,.30],doors:[{a:.76,b:-.24,b2:-.21,sill:.38},{a:-.24,a2:-.21,b:-1.08,b1:-1.11,b2:-1.0,sill:.38}],side:[[[-1.16,.975,.02],[-1.075,1.36,.03],[-2.03,1.345,.05],[-2.27,.98,.03]]],
 dome:.028,edgeH:.032,crown:.022,cm:.06,cowl:7,swell:(x,z)=>.022*K.smooth(.27,.21,Math.abs(x))*K.smooth(2.10,1.3,z)}
export const brickunder={kind:'uni',awd:0,engine:{n:4,cover:'red',air:'box'},box:{auto:0,L:.52},front:{kind:'strut',drive:0,ix:.29},rear:{kind:'solid',spring:'coil',arms:1},pipe:{x:.10,cat:.60,muffler:-.30,rear:-1.95,tail:[.50,.28,-2.42],two:1},tank:{at:[-.24,.285,-.92],size:[.34,.12,.36]},well:[0,-1.98,.26]}
export default {...brick,id:'19',name:'240 Estate',colours:{paint:0xc4a95a,cloth:0xbfa45c,vinyl:0xb0944e,soft:0x2e2d2b,hard:0x333230,liner:0xb09a5e,carpet:0x4a3222,rim:0x6e5a42,inpaint:0xb0984f},
 mouth:[rect(-.775,.585,.775,.770,.012,1)],wheel:{tread:'road',rim:'steel',stuff:'rim',hub:'cap',capStuff:'rim',dish:.24},under:brickunder,
 in:{sz:-.16,rear:[{z:-.98,heads:0}],card:'vinyl',cardHex:0xb4994f,tunnel:[.15,.19],door:{stuff:'vinyl',hex:0xa88c46,arm:'hard'},seat:{stuff:'leather',hex:0xc2a75e,side:'leather',sideHex:0xb29750,pipes:5,seam:0x8f7638,fold:0x7a6330,w:.54,back:.62},
  dash:{h:.30,stuff:'hard',topHex:0x32312f,hex:0x302f2d,cluster:{w:.40,h:.150,hood:.03,out:.04,kind:'wide',max:200},vents:[[-.66,.02,.06,.09],[.66,.04,.06,.08]],list:[{t:'clock',x:.075,y:.105,w:.055,h:.055},{t:'clock',x:.015,y:.105,w:.055,h:.055},{t:'clock',x:-.045,y:.105,w:.055,h:.055},{t:'clock',x:-.105,y:.105,w:.055,h:.055}],stack:{w:.26,x:.02,y:.045,panel:'hard',hex:0x2b2a28,list:[{t:'vents',h:.052},{t:'switches',h:.044,n:6,lit:[5]},{t:'radio',h:.052},{t:'cubby',h:.048}]}},
  wheel:{kind:'t4',spokes:4,hub:'pad',r:.200},mid:{w:.10,h:.14,stuff:'carpet',gear:{ribs:5,x:.02,h:.21},transfer:null,brake:{x:.02,z:-.18}}},
 body(k,s){
  const M=K.front(k,s),T=M.tail,f=k.far,z=s.nose+.012,L=rect(-.245,.595,.245,.785,.012,3)
  // The grille stands a little proud in its chromed frame, a bar aslant across it.
  k.on('black').panel(L,[],(x,y)=>[x,y,z-.030],{r:0,deep:0});k.on('chrome').panel(K.grow(L,.012),[K.grow(L,-.006)],(x,y)=>[x,y,z],{r:.004,deep:.05});k.on('grille');if(!f)for(let i=1;i<20;i++)k.box(.008,.19,.018,[-.245+i*.0245,.69,z-.016],.002);k.on('silver');k.along([-.215,.600,z-.002],[.215,.780,z-.002],l=>k.box(.016,l,.010,[0,l/2,0],.003));K.badge(k,'Haldor',[0,.69,z+.008],.040)
  K.lamp(k,M,{kind:'box',x:.44,y:.680,w:.30,h:.145,o:-.010,ribs:9,ring:'black',yaw:.03});K.lens(k,M.nose,[[.605,.608],[.80,.61],[.80,.752],[.605,.753]],'amber',{o:.004,rib:.026,frame:'black'})
  K.sweep(k,M.nose,1.12,[[0,.575],[.10,.572],[.145,.555],[.15,.50],[.14,.42],[.10,.40],[0,.40]],'trim',{y:.53});K.sweep(k,M.nose,1.10,[[0,.44],[.115,.435],[.120,.40],[.09,.33],[.05,.30],[0,.30]],'trim',{y:.50});K.grille(k,s,{nose:K.raised(M.nose,.148)},{x0:-.18,x1:.18,y0:.425,y1:.455,n:2,t:.008,d:.003,stuff:'black'});K.plate(k,s,[0,.50,s.nose+.156],0,0,.40,.09)
  K.lid(k,s,{y0:.60,y1:1.365,win:{y0:.985,y1:1.32,in:.03,r:.05}});K.rearlamp(k,M,.66,.83,[[.82,.90,'red'],[.755,.815,'amber'],[.695,.75,'clear'],[.63,.69,'red']],{rib:.025,frame:'black'});K.sweep(k,T,1.12,[[0,.575],[.10,.572],[.145,.555],[.15,.50],[.14,.42],[.10,.40],[0,.40]],'trim',{y:.55});K.skirt(k,s,T,.80,.42,.33);K.plate(k,s,[0,.70,s.dish(0,.70)-.008],Math.PI);k.bone('hatch',()=>{K.script(k,s,'240',.50,.90,.032);K.word(k,'HALDOR',[-.34,.90,s.dish(.34,.90)-.003],.028,'chrome',{rot:[0,Math.PI,0]});k.on('black').box(.14,.03,.02,[0,.80,s.dish(0,.8)-.008],.006)})
  K.strip(k,s,1.98,-2.36,[[0,.735],[.010,.730],[.014,.718],[.010,.706],[0,.700]],'black');K.strip(k,s,1.98,-2.36,[[.012,.722],[.017,.718],[.012,.714]],'chrome');K.sideword(k,s,'2.3',.92,.79,.026,'chrome');K.flaps(k,s,[0,1],{y0:.18,y1:.36,w:.20});K.fit(k,s,{panes:{chrome:'chrome'},mirror:{kind:'square',w:.17,h:.11,out:.13},handles:{kind:'flap'}});K.rails(k,s,-.02,-2.0,{stuff:'silver'});K.bars(k,s,[-.25,-1.05,-1.80],{stuff:'silver',r:.010});if(!f){k.on('silver');for(let i=-2;i<=2;i++)k.tube([0,.5,1].map(t=>K.add(s.roof(i*.15,lerp(-.2,-1.85,t)),[0,.05,0])),.006,5)}
 }}
