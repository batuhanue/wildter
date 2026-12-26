import * as K from './kin.mjs'
const {rect,round,lerp}=K
export default {
 id:'08',brand:'Taro',name:'Piko',wb:2.175,hw:.70,R:.265,tw:.150,rr:.160,track:.605,colours:{paint:0x4fa79d,cloth:0x69b8ae,soft:0x3a3b3d,hard:0x55575a,liner:0xb3b1a8},
 nose:1.66,rear:[[.30,-1.56],[.78,-1.555],[.90,-1.53],[1.38,-1.30]],sill:.25,lowF:.27,lowB:.29,
 edge:[[1.64,.745],[1.2,.81],[.75,.86],[0,.87],[-1.5,.90]],rail:[[.30,1.355],[0,1.375],[-.7,1.37],[-1.3,1.345]],
 sec:[[.25,.035],[.38,.008],[.54,0],[.70,.004],[.88,.024]],roll:[.04,.04,.010,.016],
 A:[[.80,.86],[.27,1.345]],C:null,cr:.10,tr:.07,bow:.03,sb:.05,lip:.05,lipY:.04,tf:.04,tb:.03,tum:.105,post:.045,postU:.035,
 archF:[.30,.16,.565,.24],archB:[.30,.16,.555,.24],
 doors:[{a:.74,b:-.34,b2:-.32,sill:.31}],side:[[[-.40,.905,.025],[-.375,1.315,.035],[-1.06,1.305,.06],[-1.18,.93,.04]]],
 dome:.03,edgeH:.03,crown:.018,swell:(x,z)=>.008*K.smooth(.30,.27,Math.abs(x)),cowl:6,mouth:[rect(-.545,.575,.545,.705,.012,1)],dv:[.45],
 wheel:{tread:'road',rim:'slots',stuff:'alloy',hex:0x9a9d9e,hub:'cap',dish:.25,n:4,lugN:4,pcd:.05},
 under:{kind:'uni',way:'trans',awd:0,pan:'pan',engine:{n:3,cover:'cover',air:'round',airR:.11,y:.325},front:{kind:'strut',drive:1,ix:.24},rear:{kind:'solid',spring:'coil',drive:0,r:.026},pipe:{x:.06,muffler:-.05,rear:-1.38,tail:[.42,.24,-1.55]},tank:{at:[-.02,.28,-.62],size:[.68,.15,.30]}},
 in:{sz:-.02,dx:.31,rear:[{z:-.72,heads:0}],card:'vinyl',cardHex:0x55a89e,pillar:'inpaint',tunnel:[.09,.10],door:{stuff:'vinyl',hex:0x4b9a90},
  seat:{stuff:'vinyl',hex:0x67b5ab,side:'vinyl',sideHex:0x55a398,seam:0xa8dcd4,fold:0x3f867c,pipes:1,w:.45,back:.56,head:0},
  dash:{h:.24,topHex:0x5a5c5f,stuff:'hard',hex:0x606266,cluster:{w:.26,h:.135,hood:.035,out:.05,kind:'one',max:140},vents:[[-.52,.03,.06,.045]],list:[{t:'knobs',x:-.03,y:.0,w:.17,h:.035,n:3},{t:'radio',x:.02,y:-.06,w:.17,h:.045},{t:'plate',x:-.02,y:.075,w:.10,h:.04}],shelf:1,glove:0},
  wheel:{kind:'y3',hub:'round',hr:.042,r:.182,t:.0125,stuff:'soft'},mid:{box:0,gear:{ribs:4,h:.24,x:.0,z:.06},transfer:null,brake:{x:.0}}},
 body(k,s){
  const M=K.front(k,s),T=M.tail;K.grille(k,s,M,{x0:-.335,x1:.335,y0:.583,y1:.697,n:0,stuff:'paint',t:.01});k.on('paint').panel(rect(-.33,.583,.33,.697,.008,2),[rect(-.29,.595,.29,.640,.015,2)],K.raised(M.nose,-.006),{r:.002,deep:.012,du:[-.2,0,.2]});K.grille(k,s,M,{x0:-.29,x1:.29,y0:.595,y1:.640,n:3,t:.007,d:.012,stuff:'grille'});const e=M.nose(0,.668);K.badge(k,s.brand,[0,.668,e[2]-.004],.022)
  K.lamp(k,M,{kind:'box',x:.440,y:.640,w:.185,h:.118,o:-.012,ribs:6,ring:'black',yaw:.08})
  K.sweep(k,M.nose,.80,K.lip(.39,.53,.075,.015),'trim',{y:.50});K.sweep(k,M.nose,.60,[[.0,.39],[.05,.385],[.03,.30],[0,.29]],'paint',{y:.45});K.plate(k,s,[0,.425,s.nose+.083],0,0,.36,.085);for(const q of [1,-1]){const p=M.nose(.46*q,.475);k.on('amber').box(.12,.042,.012,[p[0],p[1],p[2]+.076],.004,[0,q*.08,0])}
  K.lid(k,s,{y0:.53,y1:1.335,win:{y0:.945,y1:1.285,r:.05,m:.055}});K.rearlamp(k,M,.50,.635,[[.72,.82,'red'],[.665,.715,'amber'],[.625,.66,'clear']],{rib:.025});K.sweep(k,T,.78,K.lip(.38,.51,.075,.015),'trim',{y:.50});K.plate(k,s,[0,.68,s.dish(0,.68)-.008],Math.PI,0,.40,.095);k.bone('hatch',()=>{K.emblem(k,s,-.02,.85,.028);K.script(k,s,'PIKO',.42,.85,.026);k.on('black').box(.10,.026,.02,[0,.775,s.dish(0,.775)-.008],.005)})
  K.strip(k,s,.66,-.68,[[0,.500],[.010,.496],[.010,.474],[0,.47]],'trim');K.side(k,s,1.10,.58,()=>k.on('amber').box(.05,.03,.012,[0,0,.002],.004))
  K.fit(k,s,{wipers:{x:[.42,-.06],len:.40},mirror:{kind:'square',w:.14,h:.095,out:.11},handles:{kind:'flap'}});K.bars(k,s,[.05,-.80],{r:.013})
 }}
