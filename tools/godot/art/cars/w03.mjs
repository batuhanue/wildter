import {rect,disc,round,lerp} from '../wildter/kit.mjs'
import {front,grille,lamp,lens,sweep,plate,sheets,raised,sheet,bezel,hoodslots} from './face.mjs'
import {lid,panes,wipers,mirror,handles,strip,flares,gape,seam} from './tail.mjs'
import {bars,rack,skid,rackflat} from './gear.mjs'
import {badge,word} from './marks.mjs'
import * as K from './kin.mjs'
export const golf={
 brand:'Volkner',wb:2.48,hw:.835,R:.315,tw:.195,rr:.190,track:.725,
 nose:1.91,faceIn:-.07,rear:[[.35,-1.97],[.85,-1.965],[.964,-1.93],[1.537,-1.287]],sill:.30,lowF:.31,lowB:.33,
 edge:[[1.893,.834],[1.39,.94],[.699,1.022],[.048,1.017],[-.898,1.03],[-1.9,1.045]],rail:[[.33,1.493],[-.005,1.526],[-.648,1.538],[-1.291,1.511]],
 sec:[[.30,.045],[.42,.012],[.62,0],[.80,.004],[1.0,.026]],roll:[.045,.045,.012,.02],
 A:[[.747,1.008],[.23,1.496]],C:null,cr:.12,tr:.09,bow:.035,sb:.06,lip:.05,lipY:.045,tf:.05,tb:.04,tum:0.145,post:.05,postU:.035,
 archF:[.375,.20,.665,.30,.40,.30],archB:[.375,.20,.665,.30,.30,.42],
 doors:[{a:.76,b:-.3,b2:-.24,sill:.36}],side:[[[-.344,1.054,.03],[-.341,1.465,.04],[-.989,1.463,.08],[-1.295,1.071,.05]]],
 hl:[[.52,.010,.10],[.20,.004,.05,{ridge:1}]],bulge:[{w:.14,h:.012},{w:.14,h:.014}],lines:[[.865,.004,.03]],dome:.03,dv:[.60,.69,.33,.45],edgeH:.035,crown:.02}
const Q=Math.PI/2
export default {...golf,
 id:'03',name:'Alpinist Mk2',colours:{paint:0x4d8a62,cloth:0x5c7a62,soft:0x37393a,hard:0x343738,liner:0x6f6a5c,pan:0x46664f,trim:0x3d3b37,rim:0xa9aba9},wb:2.492,hw:.827,R:.326,rr:.198,tw:.205,track:.715,fit:.045,
 nose:1.892,cr:.042,bow:.026,tf:.125,zf:.80,tb:.060,zb:-1.02,tr:.10,lip:.052,lipY:.030,yt:.842,rake:[[.40,-.03],[.60,.006],[.68,.006],[.84,-.022]],shut:z=>.662-.014*Math.max(0,(z-.86)/.95)**1.5,peak:z=>.004,crown:.016,
 rear:[[.35,-1.745],[.80,-1.755],[.90,-1.738],[.985,-1.672],[1.09,-1.560],[1.26,-1.385],[1.48,-1.150]],sill:.36,lowF:.36,lowB:.36,
 edge:[[1.80,.876],[1.60,.917],[1.36,.959],[1.10,.989],[.93,1.005],[.77,1.013],[.07,1.007],[-.48,1.013],[-1.26,1.024],[-1.7,1.030]],rail:[[.275,1.474],[.05,1.484],[-.55,1.488],[-1.15,1.472]],
 sec:[[.36,.040],[.46,.010],[.60,0],[.86,.002],[.90,.008],[.95,.026],[1.0,.054],[1.05,.080]],roll:[.030,.012,.004,.006],A:[[.766,1.000],[.275,1.474]],sb:.045,tum:.180,ledge:.002,post:.045,postU:.045,dome:.028,edgeH:.034,
 archP:[[[1.752,.360],[1.745,.470,.10],[1.640,.655,.22],[1.490,.779,.26],[1.180,.779,.26],[1.015,.640,.20],[.925,.480,.08],[.900,.360]],[[-.545,.360],[-.600,.440,.08],[-.790,.612,.20],[-.955,.757,.24],[-1.350,.757,.26],[-1.515,.655,.20],[-1.592,.480,.10],[-1.610,.360]]],archF:[.42,.20,.777,.30,.36,.36],archB:[.45,.20,.752,.30,.36,.36],
 doors:[{a:.845,a1:.812,b:-.400,b1:-.415,b2:-.398,sill:.462,hy:.944,hz:.232,win:[[[.690,1.040,.012],[-.340,1.040,.015],[-.352,1.440,.03],[.235,1.428,.05],[.440,1.262,.20]]]}],side:[[[-.474,1.052,.03],[-.450,1.442,.03],[-.930,1.430,.07],[-1.010,1.309,0],[-1.092,1.186,0],[-1.175,1.064,.07]]],
 lines:[],hl:[[.640,.0055,.016,{ridge:1}]],bulge:null,dv:[.45,.60,.69,.78,.92],age:[.20,.50,.20],crust:[0x77624a,.62],mouth:[rect(-.665,.676,.665,.838,.014,2)],filler:{side:-1,z:-1.300,y:.945,w:.115,h:.115,r:.03},drip:'black',dripO:.001,dripR:.0045,
 wheel:{tread:'at',rim:'holes',stuff:'alloy',hex:0xa9aba9,hub:'cap',hubStuff:'steel',holes:14,hr:.078,hc:.742,dish:.26},
 under:{kind:'uni',way:'trans',awd:1,pan:'pan',engine:{n:4,coverHex:0x9a2a22},front:{kind:'strut',drive:1,ix:.28},rear:{kind:'twist'},pipe:{x:.10,cat:.55,muffler:-.30,rear:-1.45,tail:[.42,.26,-1.80],two:1},tank:{at:[-.04,.32,-.82],size:[.84,.17,.34]},well:[-.05,-1.47,.215]},
 in:{sz:-0.15,rear:-.78,card:'hard',cardHex:0x3f5c48,door:{stuff:'hard',hex:0x3f5c48},cloth:'cloth',seat:{stuff:'cloth',hex:0x567a60,side:'soft',sideHex:0x3a3c3c,fold:0x3f5a48,seam:0x35503e,pipes:1,bolster:.09},
  dash:{h:.30,topHex:0x2f3132,stuff:'hard',hex:0x343738,cluster:{w:.40,h:.140,hood:.02,out:.02,kind:'twin',max:220},vents:[[-.64,.03,.06,.06],[.60,.04,.10,.05]],stack:{w:.27,x:.03,y:.118,panel:'hard',hex:0x2d2f30,list:[{t:'radio',h:.055},{t:'heater',h:.045},{t:'vents',h:.052},{t:'cubby',h:.045}]}},
  wheel:{kind:'y3',hub:'round',hr:.05,r:.186,t:.0145},mid:{w:.115,h:.17,hex:0x2f3132,gear:{boot:'soft',h:.19},transfer:null,brake:{x:.02}}},
 body(k,s){
  const f=k.far,sg=[1,-1],M=K.front(k,s),N=M.nose,T=M.tail,sk=(z,y)=>s.skin(...s.at(z,y)),FACE=[[-.665,.677,.016],[.665,.677,.016],[.665,.837,.016],[-.665,.837,.016]],BARS=[[-.424,.684,.006],[.424,.684,.006],[.424,.830,.006],[-.424,.830,.006]]
  // One dark frame across the whole face: a square lamp at each end in its own pan, seven deep louvres between, the badge before them.
  K.sheet(k,N,[[-.660,.680],[.660,.680],[.660,.834],[-.660,.834]],'black',{o:-.034,deep:0});K.bezel(k,N,FACE,'trim',{hex:0x2b2c2c,w:.009,h:.008,deep:.034});K.grille(k,s,M,{x0:-.422,x1:.422,y0:.686,y1:.828,n:6,t:.015,d:.022,stuff:'grille',badge:.050,bo:.022})
  for(const q of sg){const L=[[.436,.681,.008],[.657,.681,.012],[.657,.833,.012],[.436,.833,.008]].map(([x,y,r])=>[x*q,y,r]);K.sheet(k,N,q>0?L:L.reverse(),'trim',{o:-.016,deep:.016,edge:.003});if(!f)k.on('trim').loft([[-.004,-.030],[-.004,.004],[.004,.004],[.004,-.030]].map(([x,o])=>[.682,.832].map(y=>{const p=N(.429*q+x,y);return [p[0],p[1],p[2]+o]})),{closed:false,flip:false})}
  K.lamp(k,M,{kind:'box',x:.549,y:.757,w:.202,h:.144,o:-.001,ring:'black',yaw:.05,cr:.036,bez:.014,ribs:8})
  // The bumper: its top falls forward, the face stands upright with an amber lamp at each end; the apron under it holds the yellow fogs and the air slot.
  const plan=[[0,1.968],[.40,1.962],[.62,1.950],[.700,1.936],[.735,1.912],[.790,1.838],[.846,1.756],[.862,1.690]],top=[[-.13,.664],[-.014,.640],[-.003,.633],[0,.622],[.001,.552],[-.004,.542],[-.030,.528],[-.036,.518]],low=[[-.040,.522],[-.036,.440],[-.044,.375],[-.066,.352],[-.16,.346]],W=K.wall(N,.56)
  K.wrap(k,plan,top,'trim');K.wrap(k,plan,low,'trim');const at=(x,y,o)=>{let i=0;while(i+2<plan.length&&plan[i+1][0]<Math.abs(x))i++;const [a,b]=[plan[i],plan[i+1]],t=(Math.abs(x)-a[0])/(b[0]-a[0]);return [x,y,lerp(a[1],b[1],t)+o]}
  for(const q of sg){const A=q*.20;k.at(at(.574*q,.584,0),[0,A,0],()=>{k.on('black').box(.158,.058,.010,[0,0,.002],.004);k.on('amber').box(.144,.044,.012,[0,0,.005],.004);if(!f)for(const e of [-.036,0,.036])k.on('amber',0xb8541c).box(.002,.040,.002,[e,0,.0116],.0005)})
   k.at(at(.508*q,.447,-.038),[0,q*.12,0],()=>{k.on('black').box(.150,.102,.030,[0,0,-.004],.006);k.on('trim').plate(rect(-.075,-.051,.075,.051,.010,2),[rect(-.066,-.042,.066,.042,.008,2)],{deep:.006,r:.002,at:[0,0,.013]});k.on('amber',0xd0a01e).box(.132,.084,.010,[0,0,.011],.005);if(!f){k.on('black');for(const e of [-.033,0,.033])k.box(.0022,.080,.002,[e,0,.0172],.0004);for(const e of [-.014,.014])k.box(.126,.0022,.002,[0,e,.0172],.0004)}})}
  {const m=(x,y)=>at(x,y,-.0385);K.sheet(k,m,[[-.300,.486,.004],[.285,.486,.004],[.285,.519,.004],[-.300,.519,.004]],'ink',{o:.0010,deep:0});if(!f){k.on('trim');for(const x of [-.18,-.06,.06,.18])k.box(.006,.032,.006,[x,.5025,at(x,.5,-.037)[2]],.001)}}
  // The pierced plate leans out under it.
  {const pl=(x,y)=>[x,y,lerp(1.905,1.978,(y-.330)/.106)],hs=f?[]:[-2,-1,0,1,2].map(i=>{const x=i*.112;return round([[x-.036,.366,.012],[x+.014,.366,.012],[x+.036,.398,.012],[x-.014,.398,.012]],0,3)});k.on('ink').grid(1,1,(a,b)=>[(a*2-1)*lerp(.40,.32,b),lerp(.334,.430,b),lerp(1.905,1.974,b)-.016],{});k.on('alloy',0x9a958c).panel(round([[-.428,.330,.012],[.428,.330,.012],[.326,.436,.020],[-.326,.436,.020]],0,f?1:4),hs,pl,{deep:.008,r:.003,back:true});for(const flip of [true,false])k.grid(1,1,(a,b)=>[(a*2-1)*lerp(.425,.40,b),lerp(.334,.318,b)-(flip?0:.005),lerp(1.905,1.66,b)],{flip});if(!f)for(const q of sg){k.on('steel').at([.355*q,.352,1.922],[Q-.6,0,0],()=>k.lathe([[.010,0],[.009,.005],[0,.007]],10))}}
  // Behind: the hatch with its glass, dark lamps that run round the corner, a lip over the glass.
  K.lid(k,s,{y0:.640,y1:1.452,win:[[-.565,1.082,.05],[.565,1.082,.05],[.480,1.392,.06],[-.480,1.392,.06]]})
  {const L=(a,b,c,d,st,o=.016)=>K.lens(k,T,[[a,c],[b,c],[b,d],[a,d]],st,{o,rib:.018,r:.006});L(.500,.905,.798,.852,'red');L(.500,.905,.742,.792,'amber');L(.500,.690,.704,.736,'clear');L(.696,.905,.704,.736,'red');for(const q of sg){const B=[[.488*q,.692,.012],[.920*q,.692,.012],[.920*q,.864,.012],[.488*q,.864,.012]];K.sheet(k,T,q>0?B:B.reverse(),'black',{o:.006,deep:.006,edge:.003})}}
  const back=[[0,1.836],[.50,1.830],[.66,1.808],[.735,1.770],[.800,1.700],[.848,1.630],[.852,1.610]].map(([x,z])=>[x,-z]);k.at([0,0,0],[0,Math.PI,0],()=>{const R=back.map(([x,z])=>[x,-z]);K.wrap(k,R,top.map(([o,y])=>[o,y]),'trim');K.wrap(k,R,low.map(([o,y])=>[o,Math.max(y,.385)]),'trim')})
  K.plate(k,s,[0,.768,s.dish(0,.768)-.008],Math.PI,0,.46,.105)
  k.bone('hatch',()=>{const D=(x,y,o)=>[x,y,s.dish(x,y)-o];if(!f){K.bezel(k,T,[[-.262,.704,.02],[.262,.704,.02],[.278,.840,.02],[-.278,.840,.02]],'paint',{w:.007,h:.004,deep:.002});k.on('black').box(.34,.022,.028,D(0,.838,.008),.006);k.both(()=>k.on('lamp').box(.045,.008,.018,D(.095,.826,.010),.002));k.at(D(0,.895,.002),[-Q,0,0],()=>k.on('black').lathe([[.020,-.002],[.018,.010],[.012,.012],[0,.010]],18));k.on('black').at(D(0,1.050,.002),[-Q+.5,0,0],()=>k.lathe([[.016,-.004],[.015,.018],[0,.020]],12));k.tube([D(0,1.050,.022),D(-.14,1.092,.028),D(-.24,1.120,.022)],.0055,6);k.tube([D(-.02,1.088,.014),D(-.20,1.114,.016),D(-.42,1.146,.014)],.0055,6);k.faint(()=>{k.on('rust',0x6b4a38);for(let i=0;i<9;i++){const y=1.115+i*.032;k.tube([-.46,-.2,.2,.46].map(x=>D(x*(1-.012*i),y,-.0035)),.0007,3)}})}K.emblem(k,s,0,.968,.042);for(const [t,x] of [['ALPINIST',.41],['MK2',-.50]]){const y=.915,h=2e-2,e=(s.dish(x+h,y)-s.dish(x-h,y))/(2*h);K.word(k,t,[x,y,s.dish(x,y)-.0085],.026,'silver',{rot:[0,Math.PI+Math.atan(-e),0]})}
   k.on('paint').loft([[.474,-.006,.1],[.462,.004,.5],[.43,.018,1],[0,.026,1],[-.43,.018,1],[-.462,.004,.5],[-.474,-.006,.1]].map(([x,d,h])=>{const y=1.450,z=s.dish(x,y);return [[x,y+.014*h,z+.014],[x,y+.013*h,z-.010*h-d*.6],[x,y+.007*h,z-.012*h-d],[x,y-.002*h,z-.010*h-d*.8],[x,y-.012*h,z+.004]]}),{closed:true,caps:true})})
  // Along the flank: the sharp fold, the lower one, the board on the sill, broad arches with a joint across them.
  if(!f)K.strip(k,s,1.84,-1.545,[[-.001,.8700],[.0010,.8695],[.0010,.8655],[-.001,.8650]],'black');K.strip(k,s,1.84,-1.545,[[-.002,.8655],[.0050,.8615],[.0046,.8580],[-.002,.8510]],'paint');K.strip(k,s,.955,-.735,[[-.002,.628],[.0042,.6235],[.0040,.6195],[-.002,.613]],'paint')
  K.strip(k,s,.895,-.545,[[-.002,.458],[.016,.452],[.034,.420],[.032,.395],[.018,.372],[-.030,.352]],'trim')
  K.flares(k,s,{stuff:'trim',prof:[[0,-.03],[-.002,.026],[.005,.042],[.030,.044],[.048,.038],[.066,.020],[.074,-.004]],cuts:[.30,.74]});K.flaps(k,s,[1],{y0:.18,y1:.38,w:.20})
  if(!f)K.side(k,s,-1.078,.974,()=>{const R=round([[-.034,-.050,.014],[.030,-.050,.014],[.036,.050,.012],[-.036,.050,.012]],0,3);k.faint(()=>{k.on('black').panel(R,[],(u,v)=>[u,v,.0016],{r:0,deep:0});k.on('paint').bead(R,(u,v)=>[u,v,0],[[-.004,.001],[-.002,.0030],[.002,.0032],[.006,.0004]],{})});k.on('trim');for(const y of [.028,.010,-.008])k.box(.058,.010,.006,[0,y,.004],.002,[-.5,0,0])})
  k.both(()=>k.on('trim').panel(round([[-.362,1.034,.004],[-.452,1.040,.004],[-.432,1.462,.004],[-.372,1.462,.004]],0,1),[],(z,y)=>{const p=sk(z,y);return [p[0]+.0016,p[1],p[2]]},{deep:.002,r:.0008,dv:[1.15,1.25,1.35],flip:true}))
  K.hoodslots(k,s,1.010,.030,.345,15,{len:.085,w:.011});K.fit(k,s,{wipers:{x:[.46,-.06],len:.52},mirror:{kind:'square',stuff:'trim',w:.190,h:.126,z:.620,y:1.096,out:.085},handles:{kind:'scoop',stuff:'trim'}})
  // The rack on the gutters: two rails, five bars, four stout legs with their clamps.
  k.faint(()=>{const y=1.620,X=z=>lerp(.497,.462,(.04-z)/1.02);k.on('trim');k.both(()=>k.tube([[X(.075),y,.075],[X(-.45),y,-.45],[X(-1.0),y,-1.0]],.0145,f?5:10,{caps:true}));for(const [z,d] of [[.040,.004],[-.204,-.018],[-.418,-.018],[-.596,-.018],[-.885,.004]]){const x=d>0?X(z)+.020:X(z);k.tube([[-x,y+d,z],[0,y+d,z],[x,y+d,z]],d>0?.0135:.0115,f?5:9,{caps:true})}
   k.both(()=>{for(const z of [-.030,-.905]){const X0=X(z)+.018,p=s.roof(X0,z),ring=([x,h,a,b])=>[[x-a,h,z-b],[x+a,h,z-b],[x+a,h,z+b],[x-a,h,z+b]];k.on('trim').loft([[X0,p[1]-.050,.036,.044],[X0,p[1]+.016,.034,.043],[X0,p[1]+.026,.029,.040],[X0-.004,p[1]+.036,.023,.031],[X0-.008,p[1]+.050,.020,.027],[X(z)+.003,y-.034,.019,.026],[X(z),y-.014,.024,.034],[X(z),y+.010,.021,.032]].map(ring),{closed:true,caps:true,flip:true});if(!f)k.on('steel').at([X0+.0335,p[1]+.004,z],[0,0,-Q],()=>k.lathe([[.009,0],[.008,.005],[0,.006]],8))}})})
 }
}
