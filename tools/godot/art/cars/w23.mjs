import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
/** The rally coupe with the blistered wings. */
export default {
 id:'23',brand:'Alpenkraft',name:'Coupe GT',wb:2.524,hw:.808,R:.315,tw:.215,rr:.195,track:.735,colours:{paint:0x426b90,cloth:0x4d7ba6,soft:0x27282b,hard:0x2f3135,liner:0x3a3c40,clad:0x2b2d30,pan:0x3a3c3f,carpet:0x26282c},
 nose:2.032,rear:[[.35,-2.16],[.8,-2.17],[.95,-2.14]],sill:.27,lowF:.28,lowB:.30,deck:'boot',
 edge:[[2.014,.687],[1.578,.781],[.613,.909],[-.139,.929],[-1.426,.95],[-2.15,.94]],rail:[[.15,1.355],[-.336,1.402],[-.995,1.385]],
 sec:[[.27,.04],[.40,.012],[.58,0],[.74,.002],[.92,.020]],roll:[.035,.035,.012,.020],
 A:[[.61,.901],[.09,1.354]],C:[[-1.735,.958],[-.975,1.374]],cr:.075,tr:.07,bow:.03,sb:.07,cb:.05,lip:.045,lipY:.035,tf:.05,tb:.04,tum:.145,post:.06,postU:.05,
 archF:[.375,.21,.655,.18],archB:[.375,.21,.655,.18],doors:[{a:.62,b:-.48,b2:-.42,sill:.33,hy:.804}],side:[[[-.545,1.002,.03],[-.482,1.309,.035],[-.944,1.304,.06],[-1.293,1.003,.03]]],
 dome:.028,edgeH:.032,crown:.020,cm:.07,swell:(x,z)=>.007*K.smooth(.34,.31,Math.abs(x)),mouth:[rect(-.72,.615,.72,.735,.012,1)],
 wheel:{tread:'road',rim:'holes',holes:12,hr:.040,hc:.72,stuff:'alloy',hex:0xb3b7b9,hub:'cap',capStuff:'alloy',dish:.34},
 under:{kind:'uni',awd:1,pan:'pan',engine:{n:5,cover:'alloy',air:'box'},box:{auto:0,L:.56},front:{kind:'strut',drive:1,ix:.27,sub:1},rear:{kind:'strut',drive:1,ix:.26},pipe:null,tank:[{at:[.24,.32,-.92],size:[.28,.15,.26]},{at:[-.24,.32,-.92],size:[.28,.15,.26]},{at:[0,.36,-1.86],size:[.56,.18,.30]}],
  // Two pipes from the turbo to one box, two again over the shafts, a silencer on either side.
  more(k,s,g){const f=k.far,F=s.F,y=g.mid-.05,pot=(x,z,L,a,b,m)=>k.on(m).at([x,y,z],[Q,0,0],()=>{const n=f?8:20;k.loft([[-L/2-.05,.4],[-L/2,.92],[-L/2+.02,1],[L/2-.02,1],[L/2,.92],[L/2+.05,.4]].map(([h,q])=>Array.from({length:n},(_,i)=>{const t=i/n*2*Math.PI;return [Math.cos(t)*a*q,h,Math.sin(t)*b*q]})),{caps:true,flip:true})}),ya=g.over(1)-.035;k.both(()=>{pot(.22,.62,.22,.055,.042,'steel');k.on('rust').tube(bend([[.15,y+.14,1.08],[.21,y,.90],[.22,y,.62],[.21,y,.38],[.05,y,.10],[.05,y,-.02]],.08),.022,f?5:9);k.tube(bend([[.05,y,-.22],[.05,y,-.42],[.06,y,-.72],[.24,ya,-F],[.42,ya,-F-.24],[.44,y+.03,-F-.42]],.09),.022,f?5:9);k.on('steel').at([.45,y+.04,-F-.60],[Q,0,0],()=>k.lathe([[0,-.17],[.05,-.17],[.072,-.15],[.072,.15],[.05,.17],[0,.17]],f?8:18));k.on('rust').tube(bend([[.45,y+.04,-F-.76],[.45,.30,-F-.86],[.45,.29,-2.22]],.04),.021,f?5:9);k.on('chrome').tube([[.45,.29,-2.14],[.45,.29,-2.23]],.024,f?5:12)});pot(0,-.12,.24,.105,.052,'steel')}},
 in:{lip:0.545,sz:-0.433,rear:[{z:-.90,heads:0,w:.98,tilt:.36,back:.46}],card:'soft',cardHex:0x35383c,tunnel:[.15,.18],pillar:'liner',door:{stuff:'leather',hex:0x456f96,arm:'leather',armHex:0x3d6388},
  seat:{stuff:'leather',hex:0x4f7dA8,side:'leather',sideHex:0x436c93,seam:0x9dbbd6,fold:0x2e4c68,pipes:3,w:.53,back:.64,bolster:.13},
  dash:{h:.28,topHex:0x2e3033,stuff:'hard',hex:0x303236,cluster:{w:.44,h:.150,hood:.055,out:.07,kind:'wide',max:260,rev:8,r:.050},vents:[[-.62,.0,.10,.055],[.64,.02,.10,.055]],stack:{w:.23,x:.01,y:.085,panel:'hard',hex:0x292b2e,list:[{t:'vents',h:.050},{t:'radio',h:.048},{t:'heater',h:.046},{t:'deck',h:.046}]}},
  wheel:{kind:'drill',hub:'round',hubStuff:'inblack',hr:.044,r:.186,t:.0155,badge:.020},mid:{w:.125,h:.24,gear:{boot:'leather',h:.17,x:.02},transfer:null,arm:0,brake:{x:.05}}},
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail,F=s.nose
  K.grille(k,s,M,{x0:-.275,x1:.275,y0:.625,y1:.725,n:8,t:.0055,d:.018,stuff:'grille',badge:.028,bo:.018});k.on('black').panel(rect(-.715,.620,.715,.730,.01,2),[],K.raised(M.nose,-.052),{r:0,deep:0,du:K.range(-.7,.7,.1)});for(const x of [.392,.590])K.lamp(k,M,{kind:'box',x,y:.675,w:.178,h:.092,o:-.012,ribs:7,ring:'black',yaw:x>.5?.07:.03})
  // Bumper and dam in the colour of the car.
  const P=[[-.02,.600],[.050,.597],[.072,.582],[.078,.52],[.072,.455],[.055,.445],[-.02,.445]];K.sweep(k,M.nose,1.085,P,'paint',{y:.50});K.sweep(k,M.nose,1.085,[[-.02,.450],[.055,.446],[.064,.36],[.078,.245],[.064,.215],[-.03,.215]],'paint',{y:.50});K.sweep(k,M.nose,1.0,[[.062,.455],[.073,.452],[.073,.444],[.05,.440]],'black',{y:.50})
  const at=(x,y,o)=>K.raised(M.nose,o)(x,y);for(const q of [1,-1]){k.on('amber').box(.135,.058,.014,at(.655*q,.530,.075),.005,[0,q*.16,0]);k.on('clear').box(.120,.058,.014,at(.515*q,.530,.077),.005,[0,q*.09,0]);k.on('black').box(.165,.082,.02,at(.50*q,.350,.056),.006,[0,q*.09,0]);k.on('lamp').box(.140,.062,.012,at(.50*q,.350,.070),.005,[0,q*.09,0]);k.on('black').box(.20,.050,.012,at(.275*q,.530,.076),.005,[0,q*.04,0])}
  k.on('black').box(.62,.070,.03,[0,.350,F+.058],.008);if(!f){k.on('grille');for(const y of [.332,.350,.368])k.box(.60,.006,.012,[0,y,F+.074],.002)}K.plate(k,s,[0,.530,F+.088],0,0,.38,.085)
  // Bonnet slats, badge on its lip.
  if(!f)k.bone('hood',()=>{for(const [x0,n] of [[-.62,8],[-.17,9],[.30,8]])for(let i=0;i<n;i++){const x=x0+i*.040,z=1.06;k.on('black').box(.022,.005,.100,[x,s.hood(x,z)[1]+.0015,z],.0015,[.02,0,0])}});k.bone('hood',()=>K.badge(k,s.brand,K.add(s.hood(0,1.98),[0,.004,0]),.022,{rot:[-Q+.08,0,0]}))
  // Tail: a black field with the lamps, the lid, the wing.
  K.lid(k,s,{y0:.545,y1:s.edge(-2.1)-.022,bone:'gate',hinge:'top',swing:-1.1,x0:-.60,x1:.60});K.boot(k,s);K.lens(k,T,[[.0,.66],[.80,.66],[.80,.82],[.0,.82]],'black',{o:.006,both:true});K.rearlamp(k,M,.40,.79,[[.745,.812,'red'],[.668,.738,'red']],{rib:.018,o:.014});K.rearlamp(k,M,.66,.79,[[.668,.738,'amber']],{o:.017,rib:.018});K.rearlamp(k,M,.28,.39,[[.668,.738,'clear']],{o:.014})
  K.sweep(k,T,1.02,P.map(([o,y])=>[o*.95,y-.01]),'paint',{y:.50});K.skirt(k,s,T,.90,.45,.25);k.bone('gate',()=>{K.plate(k,s,[0,.74,s.dish(0,.74)-.018],Math.PI,0,.42,.10);K.script(k,s,'COUPE GT',.44,.865,.026,'silver');K.emblem(k,s,0,.865,.024);const y=s.edge(-2.1);k.on('paint').loft([-.70,-.66,-.4,0,.4,.66,.70].map(x=>{const b=.02*(1-(x/.7)**2);return [[x,y+.055,-1.93-b],[x,y+.095,-2.10-b],[x,y+.100,-2.21-b],[x,y+.080,-2.215-b],[x,y+.040,-1.95-b]]}),{caps:true,flip:false});k.both(()=>k.box(.035,.07,.16,[.60,y+.035,-2.04],.01))})
  // Boxed wings with a hard crease, side slats behind the window, deep sills.
  K.flares(k,s,{stuff:'paint',prof:[[0,-.03],[-.003,.078],[.004,.084],[.030,.079],[.068,.062],[.110,.037],[.150,.013],[.168,-.004]]});K.strip(k,s,s.F-.52,-s.F+.52,[[0,.375],[.030,.365],[.040,.31],[.034,.235],[-.02,.225]],'paint');K.strip(k,s,1.98,-2.08,[[0,.640],[.006,.637],[.006,.628],[0,.624]],'black')
  if(!f)k.both(()=>{k.on('black');for(let i=0;i<6;i++){const z=-1.40-i*.045,p=s.skin(...s.at(z,.955));k.at([p[0]-.004,.985-i*.006,z],[0,0,-.4],()=>k.box(.012,.06,.028,[0,0,0],.003,[.5,0,0]))}});K.sideword(k,s,'TURBO',.72,.44,.030,'silver');K.side(k,s,1.76,.56,()=>k.on('amber').box(.07,.035,.012,[0,0,.002],.004))
  K.fit(k,s,{mirror:{kind:'square',w:.185,h:.115,out:.13},handles:{kind:'flap'}})
 }}
