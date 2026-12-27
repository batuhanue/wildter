import * as K from './kin.mjs'
const {rect,round,lerp}=K
export default {
 id:'15',brand:'Kronberg',name:'280E Touring',wb:2.795,hw:.893,R:.325,tw:.200,rr:.190,track:.745,colours:{paint:0x6e2430,cloth:0x7d2a34,soft:0x26262a,hard:0x2c2c2f,liner:0xa88f78,carpet:0x4a1c22,rim:0x6e2430},
 nose:2.127,rear:[[.35,-2.44],[.8,-2.45],[.94,-2.42]],sill:.31,lowF:.30,lowB:.34,deck:'boot',
 edge:[[2.109,.81],[1.587,.884],[.652,.956],[.05,.969],[-1.454,.967],[-2.4,.933]],rail:[[.23,1.395],[-.301,1.442],[-1.015,1.425]],
 sec:[[.31,.05],[.44,.016],[.60,0],[.76,.003],[.95,.026]],roll:[.045,.045,.014,.020],
 A:[[.65,.948],[.19,1.392]],C:[[-1.552,.975],[-1.015,1.413]],cr:.10,tr:.09,bow:.04,sb:.07,cb:.05,lip:.05,lipY:.04,tf:.05,tb:.05,tum:.155,
 archF:[.38,.21,.665,.30],archB:[.38,.21,.655,.30],doors:[{a:.69,b:-.13,b2:-.09,sill:.37},{a:-.13,a2:-.09,b:-1.18,b1:-1.2,b2:-.98,sill:.37,bars:[]}],side:[],
 dome:.035,edgeH:.035,crown:.03,swell:(x,z)=>.014*K.smooth(.30,.24,Math.abs(x))*K.smooth(.9,1.6,z),cm:.06,mouth:[rect(-.77,.605,.77,.775,.02,2)],
 wheel:{tread:'road',rim:'cap',stuff:'rim',hub:'cap',capStuff:'chrome',dish:.20,n:0},
 under:{kind:'uni',awd:0,engine:{n:6,cover:'alloy',air:'box'},box:{auto:1,L:.55},front:{kind:'sla',drive:0,ix:.30},rear:{kind:'semi',drive:1},pipe:{x:.16,cat:.55,muffler:-.35,rear:-1.95,tail:[.50,.26,-2.42]},tank:[{at:[.22,.36,-.95],size:[.34,.17,.34]},{at:[-.22,.36,-.95],size:[.34,.17,.34]}],well:[0,-2.0,.26]},
 in:{lip:0.585,sz:-0.297,rear:[{z:-1.0,heads:0}],card:'leather',cardHex:0x7a2832,auto:1,tunnel:[.13,.16],pillar:'liner',door:{stuff:'leather',hex:0x6d222c,arm:'leather',armHex:0x6d222c},
  seat:{stuff:'leather',hex:0x82303a,side:'leather',sideHex:0x702630,pipes:7,seam:0xb0606a,fold:0x561c24,w:.55,back:.62},
  dash:{h:.28,topHex:0x2a2a2d,stuff:'hard',hex:0x2d2d30,cluster:{w:.42,h:.15,hood:.045,out:.05,kind:'wide',max:220},vents:[[-.70,.03,.055,.055],[-.055,.055,.05,.05],[.065,.055,.05,.05],[.70,.04,.055,.055]],trim:'inwood',trimHex:0x7a4a2a,trimY:-.02,trimH:.022,stack:{w:.21,x:.0,y:.0,panel:'inwood',hex:0x7a4a2a,list:[{t:'switches',h:.040,n:4},{t:'heater',h:.045},{t:'radio',h:.050}]}},
  wheel:{kind:'two',hub:'pad',r:.205,t:.0135,ring:1,badge:.03},mid:{w:.115,h:.19,stuff:'inwood',hex:0x7a4a2a,gear:{kind:'auto',x:.0,h:.15},transfer:null,arm:'leather',armHex:0x702630,brake:0}},
 body(k,s){
  const M=K.front(k,s),T=M.tail
  // The upright radiator in its chromed shell, both lamps under one broad glass, amber round the corner.
  k.on('chrome');const sh=round([[-.265,.560,.02],[.265,.560,.02],[.255,.845,.02],[-.255,.845,.02]],0,k.far?1:4),z=s.nose+.045;k.panel(sh,[round([[-.235,.585,.01],[.235,.585,.01],[.226,.805,.01],[-.226,.805,.01]],0,2)],(x,y)=>[x,y,z-.02*(x/.26)**2-(y-.7)*.06],{deep:.10,r:.008,du:[-.15,0,.15]});k.on('black').panel(rect(-.235,.585,.235,.805),[],(x,y)=>[x,y,z-.05-(y-.7)*.06],{r:0,deep:0});k.on('silver');if(!k.far)for(let i=1;i<11;i++)k.box(.46,.006,.02,[0,.585+i*.02,z-.022-(i*.02-.115)*.06],.002);k.on('chrome').box(.014,.22,.024,[0,.695,z-.018],.003);if(!k.far){k.on('chrome').lathe([[.014,0],[.010,.006],[.004,.010],[.0035,.022]],10,[0,.852,z-.05]);K.badge(k,'Kronberg',[0,.905,z-.052],.030,{metal:'chrome'})}
  K.lens(k,M.noseV===undefined?M.nose:M.nose,[[.285,.620],[.70,.620],[.70,.762],[.285,.762]],'chrome',{o:-.016,r:.02,deep:.004});for(const q of [1,-1])for(const [x,r] of [[.40,.054],[.56,.062]]){const p=M.nose(x*q,.690);k.at([p[0],p[1],p[2]-.012],[Q,0,0],()=>k.on('lamp').lathe([[r,0],[r*.8,.008],[r*.4,.014],[0,.016]],k.far?8:22))}
  K.lens(k,M.nose,[[.285,.620],[.70,.620],[.70,.762],[.285,.762]],'glass',{o:.004,r:.02,deep:.004,frame:'chrome'});K.lens(k,M.nose,[[.706,.620],[.865,.622],[.865,.760],[.706,.762]],'amber',{o:.004,r:.018,rib:.028,frame:'chrome'})
  K.sweep(k,M.nose,1.06,[[0,.565],[.07,.565],[.10,.55],[.105,.525],[.105,.485],[.095,.46],[.07,.45],[0,.45]],'chrome',{y:.55});K.sweep(k,M.nose,1.04,[[.10,.522],[.114,.518],[.114,.492],[.10,.488]],'rubber',{y:.55});K.plate(k,s,[0,.50,s.nose+.118],0,0,.42,.095);K.grille(k,s,M,{x0:-.42,x1:.42,y0:.36,y1:.42,n:3,t:.008,d:.012,stuff:'black'})
  // Boot, broad ribbed lamps, chrome.
  K.lid(k,s,{y0:.585,y1:s.edge(-2.4)-.022,bone:'gate',hinge:'top',swing:-1.1,x0:-.60,x1:.60});K.boot(k,s);K.rearlamp(k,M,.52,.90,[[.80,.845,'amber'],[.715,.795,'red'],[.655,.71,'clear']],{rib:.014});K.sweep(k,T,1.10,[[0,.60],[.07,.60],[.10,.585],[.105,.56],[.105,.515],[.095,.49],[.07,.48],[0,.48]],'chrome',{y:.55});K.sweep(k,T,1.08,[[.10,.555],[.114,.550],[.114,.522],[.10,.518]],'rubber',{y:.55});K.skirt(k,s,T,.86,.52,.33);k.bone('gate',()=>{K.plate(k,s,[0,.70,s.dish(0,.70)-.008],Math.PI);K.script(k,s,'280 E',.40,.825,.034);K.emblem(k,s,0,.845,.026)})
  K.strip(k,s,1.98,-2.30,[[0,.695],[.010,.690],[.012,.678],[.010,.666],[0,.662]],'chrome');K.fit(k,s,{panes:{chrome:'chrome'},mirror:{kind:'mod',stuff:'chrome',w:.18,h:.105,out:.13},handles:{kind:'bar'}});k.both(()=>k.on('chrome').tube(Array.from({length:9},(_,i)=>{const z=lerp(.70,-1.08,i/8),p=s.flank(...s.at(z,.345));return [p[0]+.002,.345,z]}),.007,6))
  const Y=K.rack(k,s,{a:-.02,b:-.98,w:.50,h:.09,n:7,feet:2,stuff:'chrome',r:.009});K.box(k,[-.20,Y,-.30],[.52,.20,.40],{hex:0x7a4a30,stuff:'leather',kind:'suit'});K.box(k,[-.18,Y,-.72],[.54,.17,.38],{hex:0x8a5638,stuff:'leather',kind:'suit'});K.box(k,[.29,Y,-.50],[.36,.15,.58],{hex:0x6b3e2a,stuff:'leather',kind:'suit'})
 }}
const Q=Math.PI/2
