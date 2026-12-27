import * as K from './kin.mjs'
const {rect,round,lerp}=K
/** A plain small saloon of its years: three boxes, plastic and chrome. */
export default {
 id:'28',brand:'Solis',name:'Corso 84',wb:2.40,hw:.812,R:.288,tw:.170,rr:.170,track:.700,colours:{paint:0x5d8c96,cloth:0x4f7a92,soft:0x37424a,hard:0x43606f,liner:0x7e99a3,carpet:0x26333c,rim:0x9da3a3,inpaint:0x4f7d8c,clad:0x34383a},
 nose:1.875,rear:[[.33,-2.06],[.8,-2.075],[.93,-2.05]],sill:.30,lowF:.30,lowB:.33,deck:'boot',
 edge:[[1.854,.727],[1.384,.816],[.701,.902],[.015,.935],[-1.205,.965],[-2.05,.959]],rail:[[.23,1.346],[-.274,1.399],[-.85,1.4]],
 sec:[[.30,.045],[.42,.014],[.58,0],[.74,.002],[.92,.022]],roll:[.038,.035,.012,.018],
 A:[[.7,.894],[.21,1.341]],C:[[-1.287,.976],[-.84,1.388]],cr:.075,tr:.065,bow:.03,sb:.055,cb:.035,lip:.045,lipY:.035,tf:.03,tb:.03,tum:.135,
 archF:[.345,.195,.600,.18],archB:[.345,.195,.590,.18],doors:[{a:.635,b:-.19,b2:-.15,sill:.355},{a:-.19,a2:-.15,b:-.96,b1:-1,b2:-.78,sill:.355,bars:[]}],side:[],
 dome:.030,edgeH:.03,crown:.022,cm:.055,swell:(x,z)=>.012*K.smooth(.40,.34,Math.abs(x))*K.smooth(1.9,1.6,z),drip:'chrome',mouth:[rect(-.68,.595,.68,.745,.012,1)],
 wheel:{tread:'road',rim:'cap',stuff:'rim',hub:'cap',capStuff:'alloy',dish:.16,n:12},
 under:{kind:'uni',way:'trans',engine:{n:4,cover:'cover',air:'round',airR:.12,y:.36},front:{kind:'strut',drive:1,ix:.28},rear:{kind:'twist',spring:'coil',drive:0},pipe:{x:-.10,cat:.50,muffler:-.18,rear:-1.72,tail:[-.44,.27,-2.04]},tank:[{at:[.23,.32,-.78],size:[.36,.15,.32]},{at:[-.23,.32,-.78],size:[.36,.15,.32]}],well:[0,-1.68,.24]},
 in:{lip:0.575,sz:-0.195,rear:[{z:-.84,heads:0}],card:'vinyl',cardHex:0x44697e,tunnel:[.11,.11],pillar:'liner',door:{stuff:'cloth',hex:0x4d7b95,arm:'vinyl',armHex:0x3a5b6e},visorHex:0x7f9ca8,
  seat:{stuff:'cloth',hex:0x5682a0,side:'vinyl',sideHex:0x48718c,pipes:4,seam:0x8fb4c8,fold:0x365a70,w:.50,back:.62,bolster:.07},
  dash:{h:.28,topHex:0x43687c,stuff:'hard',hex:0x40647a,cluster:{w:.42,h:.145,hood:.035,out:.045,kind:'wide',stuff:'inblack',max:200,r:.050},vents:[[-.62,.045,.07,.045],[.66,.035,.075,.055]],
   stack:{w:.23,x:.0,y:.115,panel:'hard',hex:0x3a5a6d,gap:.007,list:[{t:'vents',h:.052},{t:'heater',h:.046},{t:'cubby',h:.040},{t:'radio',h:.050}]}},
  wheel:{kind:'two',hub:'pad',r:.188,t:.012,trim:'inwood',trimHex:0x6b5a4a,badge:.018},mid:{w:.105,h:.15,hex:0x34434d,gear:{boot:'soft',ribs:0,h:.23,x:.0,z:.20},transfer:null,arm:'vinyl',armHex:0x48718c,brake:{x:.05},cups:0}},
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail
  K.grille(k,s,M,{x0:-.345,x1:.345,y0:.606,y1:.735,n:7,t:.007,d:.018,stuff:'grille',frame:'silver',badge:.040,bo:.016});K.lamp(k,M,{kind:'box',x:.475,y:.670,w:.215,h:.128,o:-.010,ribs:8,ring:'chrome',yaw:.05});K.lens(k,M.nose,[[.592,.606],[.725,.606],[.725,.735],[.592,.735]],'amber',{o:.006,rib:.026,frame:'chrome'})
  K.sweep(k,M.nose,1.06,[[0,.565],[.070,.565],[.098,.550],[.104,.500],[.098,.440],[.070,.420],[0,.420]],'clad',{y:.55});K.sweep(k,M.nose,1.05,[[.088,.556],[.106,.548],[.108,.532],[.100,.526]],'chrome',{y:.55});for(const q of [1,-1]){const p=M.nose(.47*q,.49);k.on('amber').box(.15,.036,.012,[p[0],p[1],p[2]+.104],.004,[0,q*.06,0]);const g=M.nose(.255*q,.49);k.on('rubber').box(.045,.150,.040,[g[0],.492,g[2]+.108],.010)}K.plate(k,s,[0,.492,s.nose+.110],0,0,.36,.09);K.skirt(k,s,M.nose,.92,.42,.30)
  if(!f)k.bone('hood',()=>{k.on('black');for(const q of [1,-1])for(let i=0;i<8;i++){const x=q*(.14+i*.034);k.box(.020,.005,.055,[x,s.hood(x,.90)[1]+.001,.90],.002)}})
  K.lid(k,s,{y0:.575,y1:s.edge(-2.05)-.022,bone:'gate',hinge:'top',swing:-1.1,x0:-.50,x1:.50});K.boot(k,s);K.rearlamp(k,M,.42,.735,[[.735,.840,'red'],[.665,.728,'amber'],[.605,.658,'clear']],{rib:.018,frame:'black'});K.sweep(k,T,1.08,[[0,.575],[.070,.575],[.098,.560],[.102,.500],[.095,.450],[.070,.430],[0,.430]],'clad',{y:.55});K.sweep(k,T,1.07,[[.088,.566],[.106,.558],[.108,.542],[.100,.536]],'chrome',{y:.55});K.skirt(k,s,T,.86,.46,.33);k.bone('gate',()=>{K.plate(k,s,[0,.685,s.dish(0,.685)-.008],Math.PI);K.script(k,s,'CORSO 84',.28,.835,.026,'silver');K.emblem(k,s,0,.835,.026)})
  // One dark strip along the flank with its bright edge, side lamps, chrome under the glass.
  K.strip(k,s,1.80,-1.98,[[0,.585],[.012,.580],[.015,.560],[.012,.538],[0,.532]],'rubber');K.strip(k,s,1.80,-1.98,[[.010,.584],[.0155,.580],[.0155,.574],[.012,.571]],'chrome');K.side(k,s,.92,.72,()=>k.on('amber').box(.050,.024,.012,[0,0,.002],.004));K.sideword(k,s,'1.5 GL',.86,.66,.020,'silver')
  K.fit(k,s,{panes:{chrome:'chrome'},mirror:{kind:'mod',stuff:'trim',w:.165,h:.100,out:.12},handles:{kind:'bar'}});K.flaps(k,s,[0,1],{y0:.16,y1:.36,w:.18})
  const Y=K.rack(k,s,{a:.02,b:-.80,w:.50,h:.095,n:7,feet:2,stuff:'chrome',r:.009,taper:-.02});K.box(k,[-.27,Y,-.38],[.40,.20,.56],{hex:0x5e3a28,stuff:'leather',kind:'suit'});K.box(k,[.10,Y,-.20],[.33,.17,.30],{hex:0x68694a,kind:'case'});K.box(k,[.27,Y,-.55],[.36,.21,.34],{hex:0x9a5c30,stuff:'leather',kind:'suit'});K.box(k,[-.04,Y,-.60],[.24,.15,.28],{hex:0x5c5f45,kind:'case'})
 }}
