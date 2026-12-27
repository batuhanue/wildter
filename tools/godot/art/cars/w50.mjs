import * as K from './kin.mjs'
import {t3,t3under,t3in,berth,t3back} from './w25.mjs'
const {rect,round,lerp,bend,smooth,clamp}=K,PI=Math.PI,Q=PI/2,CREAM=0xcfc09b,STRIPE=0x9a6c48,FOOT=0x93694c
const PANEL=round([[-.777,.949,.016],[.777,.949,.016],[.777,1.172,.016],[-.777,1.172,.016]],0,3),LOW=round([[-.545,.729,.008],[.545,.729,.008],[.525,.863,.008],[-.525,.863,.008]],0,2)
/** The one with driven front wheels and heavy tyres, its roof raised for the night. */
export default {fifth:[0,.44,1.55],...t3,id:'50',name:'Syncro-T3',wb:2.474,hw:.914,R:.362,tw:.225,rr:.200,track:.752,fit:.05,
 nose:2.190,cr:.040,tf:.080,zf:2.010,shut:z=>.779,hz:2.008,bow:.035,lipY:.02,tr:.12,rear:[[.5,-1.99],[1.28,-2.0],[1.66,-1.885],[1.93,-1.735]],ys:1.120,sill:.508,lowF:.535,lowB:.52,yt:1.178,lip:.028,crown:.012,
 edge:[[2.16,1.180],[2.11,1.232],[1.985,1.392],[1.2,1.412],[-2,1.426]],rail:[[1.60,1.895],[.9,1.915],[-1,1.915],[-1.72,1.900]],
 sec:[[.50,.045],[.62,.012],[.80,0],[1.10,.002],[1.26,.010],[1.39,.016]],roll:[.045,.045,.010,.016],ledge:.008,tum:.125,A:[[2.005,1.365],[1.595,1.915]],sb:.050,apil:.030,rake:[[.50,-.025],[.72,0],[1.17,-.012]],
 archF:[.372,.24,.850,.24,undefined,undefined,.040],archB:[.405,.27,.890,.26,undefined,undefined,.030],
 doors:[{a:2.010,a1:2.010,b:.857,b1:.862,b2:.862,sill:.575,r:.05,hy:1.203,hz:.115,win:[[[1.880,1.434,.04],[1.000,1.442,.06],[.962,1.843,.07],[1.606,1.830,.05]]],bars:[[1.722,1.632]]}],
 side:[[[.642,1.452,.055],[.662,1.843,.055],[-.312,1.846,.055],[-.352,1.466,.055]]],mouth:[PANEL,LOW],drip:'paint',dripO:.008,dripR:.010,
 colours:{paint:CREAM,cloth:0xa8916a,soft:0x2e2c2a,hard:0x35332f,liner:0xb7a98a,clad:0x3a3a39,carpet:0x3b332a,rim:0x6b5b48,inpaint:0xc2b392,pan:0x8a7a58,trim:0x3d3f43},
 age:[.42,.55,.20],crust:[0x7d5638,.60],tone:[[0,.752,'paint',FOOT]],filler:{side:-1,z:.882,y:.854,w:.100,h:.118,round:1,stuff:'black'},
 wheel:{tread:'at',rim:'holes',holes:10,hr:.062,hc:.755,stuff:'rim',hub:'cap',capStuff:'black',dish:.30},
 under:{...t3under,kind:'ladder',rail:.435,rh:.10,mid:.470,over:[.530,.535],cross:[2.03,.47,0,-.82,-1.86],engine:{...t3under.engine,at:[0,.585,-1.50]},out:[[0,.405,.900],[0,.430,.440]],front:{kind:'sla',drive:'4',ix:.30,sub:1},rear:{kind:'solid',spring:'leaf',leaf:.60,big:.125},
  pipe:{path:[[.20,.46,1.02],[.24,.420,.80],[.255,.415,.42],[.155,.410,.02],[.265,.410,-.34],[.270,.410,-.62],[.300,.530,-1.06],[.340,.535,-1.46],[.420,.430,-1.86],[.430,.385,-2.05]]},tank:[.02,-.255,-.53].map((z,i)=>({at:[-.255,.440-i*.004,z-.24],size:[.275,.185,.262],stuff:'steel',hex:[0xb3bcc0,0xa9b3b8,0xb0b8bb][i],ribs:0})),more:belly},
 in:t3in({sz:.960,back:-1.88,fl:.610,deckZ:-1.02,deckY:.945,card:'vinyl',cardHex:0x9c7a50,floor:'mat',door:{stuff:'cloth',hex:0xa8916a},seat:{stuff:'cloth',hex:0xb19a72,side:'cloth',sideHex:0x9b855f,seam:0xd3c29d,fold:0x7a684a,pipes:1,w:.54,back:.68},
  dash:{h:.28,topHex:0x3f3c38,stuff:'hard',hex:0x3a3733,cluster:{w:.46,h:.150,hood:.035,out:.04,kind:'wide',max:180,rev:6,r:.054},vents:[[-.72,.02,.06,.05],[.62,.045,.10,.045]],list:[{t:'deck',x:.13,y:.045,w:.22,h:.040},{t:'radio',x:.13,y:-.010,w:.22,h:.050},{t:'switches',x:.13,y:-.062,w:.20,h:.028,n:5,lit:[0]},{t:'cubby',x:.08,y:-.115,w:.26,h:.048}],shelf:1,grab:1},
  wheel:{kind:'two',hub:'bar',r:.222,t:.0140,badge:.022},mid:{box:0,gear:{ribs:6,h:.28,x:.0,z:1.10,s:1.2},transfer:null,brake:{x:.02,z:1.08,kind:'dash'}}}),
 within(k,s,r){berth(k,s,r,{wood:0x7d5c3a,cloth:0xa8916a,top:0xc9bfa6});if(k.far)return
  // A board with a sheet clipped to it, leaning on the shelf; the tray between the seats.
  const z=s.A[0][0]-.30,y=s.edge(z)+.030;k.at([-.10,y,z],[Q+.22,0,.10],()=>{k.on('inwood',0x6a4a2c).box(.215,.295,.006,[0,0,0],.004);k.on('mark',0xe9e4d6).box(.195,.262,.002,[0,-.010,-.004],.001);k.on('inchrome').box(.085,.026,.010,[0,.132,-.006],.003);k.on('ink',0x5a5a58);for(let i=0;i<8;i++)k.box(.150-(i%3)*.03,.0025,.0008,[-(i%3)*.013,.075-i*.022,-.0055],.0002)});k.on('hard',0x2f2d2a).box(.17,.09,.40,[0,r.fl+.045,r.sz-.02],.018);k.on('inblack');for(const q of [.09,-.09])k.box(.13,.012,.15,[0,r.fl+.088,r.sz-.02+q],.006)
  k.both(()=>{const p=s.cabin(1.52,1.78);K.curtain(k,[p[0]-.075,1.87,1.55],1.24,{hex:0xb59f78,w:.13})})},
 body(k,s){
  const f=k.far,sg=[1,-1],M=K.front(k,s,s.mouth),N=M.nose,sk=(z,y)=>s.skin(...s.at(z,y)),flip=(L,q)=>q>0?L:L.map(([x,...r])=>[-x,...r]).reverse()
  // Face: one black field, slats in its middle, a round lamp sunk in a flat plate on either side.
  K.sheet(k,N,[[-.770,.955],[.770,.955],[.770,1.166],[-.770,1.166]],'black',{o:-.034,deep:0});for(const q of sg)K.sheet(k,N,flip([[.512,.953,.005],[.773,.953,.014],[.773,1.168,.014],[.512,1.168,.005]],q),'black',{o:-.012,deep:.022,edge:.004});K.lamp(k,M,{kind:'round',x:.657,y:1.060,r:.092,o:-.002,ring:'black'})
  K.grille(k,s,M,{x0:-.505,x1:.505,y0:.960,y1:1.162,n:9,t:.0085,d:.014,stuff:'grille',badge:.056,bo:.022});K.bezel(k,N,PANEL,'black',{w:.007,h:.006,deep:.03,r:null})
  K.grille(k,s,M,{line:LOW,x0:-.54,x1:.54,y0:.729,y1:.863,n:7,t:.0085,d:.012,stuff:'grille',frame:'black',fat:.011});K.sheet(k,N,[[-.33,.704,.004],[.33,.704,.004],[.34,.722,.004],[-.34,.722,.004]],'black',{o:.003,deep:.02,edge:.002})
  for(const q of sg)K.lens(k,N,flip([[.745,.738,.010],[.905,.738,.010],[.905,.872,.010],[.745,.872,.010]],q),'amber',{o:.014,rib:.022,frame:'black',both:false})
  // Bumper: a square beam, a chamfered cap of its own at either end, two lashing eyes, a painted apron behind.
  const plan=[[0,2.318],[.42,2.302],[.790,2.246]],cap=[[.796,2.2445],[.934,2.112],[.934,2.060]],P=[[-.12,.700],[-.014,.700],[0,.688],[0,.564],[-.014,.552],[-.12,.552]]
  K.wrap(k,plan,P,'trim',{hex:0x4b4640});for(const q of sg)k.on('trim',0x3e4145).loft(cap.map(([x,z],i)=>P.map(([o,y])=>{const n=[[.40,.917],[.93,.37],[1,0]][i];return [q*(x+n[0]*(o+.003)),y+(y>.6?.003:-.003),z+n[1]*(o+.003)]})),{closed:true,caps:true,flip:q<0})
  if(!f)for(const x of [-.660,.660]){k.at([x,.622,2.268],[0,x*.22,0],()=>{k.on('black').box(.062,.058,.006,[0,0,0],.010);k.on('steel').tube(bend([[-.018,.020,.004],[-.018,-.016,.016],[.018,-.016,.016],[.018,.020,.004]],.012),.0055,7)})}
  K.plate(k,s,[0,.584,2.322],0,0,.446,.115)
  t3back(k,s,M,'SYNCRO-T3',.085);K.sheet(k,M.tail,[[-.70,.500],[.70,.500],[.70,.690],[-.70,.690]],'inblack',{o:-.018,deep:0})
  // The brown line round the waist and the ledge under it.
  K.strip(k,s,2.020,-1.955,[[0,1.2565],[.0016,1.2555],[.0016,1.1965],[0,1.1955]],'paint',STRIPE,[.757,-.462]);K.strip(k,s,2.020,-1.955,[[0,1.1965],[.0085,1.187],[.0095,1.176],[.006,1.120],[0,1.040]],'paint',undefined,[.757,-.462])
  // Sliding door, its rail; seams of the panels; the louvres behind.
  K.slide(k,s,-.470,-1.560,1.259,{h:.012});if(!f){k.other(()=>{k.on('black');for(const L of [[[.784,.575],[.742,.80],[.740,.90],[.752,1.18],[.765,1.40],[.757,1.45],[.757,1.885]],[[-.455,.575],[-.456,.78],[-.466,1.20],[-.448,1.400],[-.462,1.445],[-.462,1.885]]])k.tube(L.map(([z,y])=>{const p=sk(z,y);return [p[0]+.0004,p[1],p[2]]}),.0032,5)})
   k.both(()=>{const lean=y=>lerp(0,.112,(y-1.470)/.375),R=round([[-1.812,1.470,.020],[-1.632,1.476,.020],[-1.520,1.845,.020],[-1.700,1.845,.020]],0,3);k.on('black').grid(7,9,(i,j)=>{const y=lerp(1.476,1.840,j),p=sk(lerp(-1.806,-1.640,i)+lean(y),y);return [p[0]+.004,p[1],p[2]]},{flip:true});k.on('paint').bead(R,sk,[[-.012,.0005],[-.007,.005],[.001,.006],[.004,.001]],{flip:true});k.on('grille');for(let i=0;i<10;i++){const y=1.494+i*.0365,z=-1.722+lean(y),p=sk(z,y);k.at([p[0]+.006,y,z],[0,0,-.42],()=>k.box(.016,.021,.146,[0,0,0],.003))}})
   // The dimple of the slot for fingers under the door's pull; the pull; the pressed frame of the rear panel.
   k.other(()=>{const q=(z,y)=>{const p=sk(z,y);return [p[0]+.0095,p[1],p[2]]},A=Array.from({length:15},(_,i)=>{const a=Math.PI*(1+i/14);return [.580+.105*Math.cos(a),1.186+.120*Math.sin(a)]});k.on('paint',0xdcd0b0).panel(A,[],q,{flip:true,r:0,deep:0})})}
  if(!f)k.other(()=>{const p=sk(.575,1.200);k.at([p[0]+.004,p[1],p[2]],[0,Q,0],()=>pull(k))});k.both(()=>k.bone('doorL',()=>{const p=sk(.972,1.200);k.at([p[0]+.004,p[1],p[2]],[0,Q,0],()=>pull(k))}))
  K.flares(k,s,{stuff:'paint',tone:1,prof:[[0,-.03],[-.002,.030],[.006,.040],[.026,.038],[.040,.018],[.046,-.004]]});K.flaps(k,s,[1],{y0:.28,y1:.50})
  s.sideBars=[[.165,1.462,1.840]];K.fit(k,s,{wipers:{x:[.68,.03],len:.66},mirror:{kind:'arm',arm:'trim',low:.165,w:.180,h:.215,out:.165,y:1.545,z:1.690},handles:null})
  if(!f)k.both(()=>{const W=round(s.side[0],0,5);k.on('alloy').bead(W,sk,[[-.026,.001],[-.024,.007],[-.012,.007],[-.010,.001]],{flip:true})})
  roof(k,s);ladder(k,s)
 }}
/** A black pull: a plate, a thick thumb end, a tapering grip. */
function pull(k){k.on('black').box(.205,.040,.006,[0,0,-.002],.004);k.on('trim',0x26272a);k.loft([[-.105,.011,.006,.006],[-.088,.020,.013,.012],[-.045,.021,.014,.015],[-.030,.015,.011,.018],[.050,.013,.010,.020],[.090,.011,.009,.015],[.104,.006,.005,.006]].map(([x,a,b,o])=>Array.from({length:10},(_,j)=>{const t=j/10*2*Math.PI;return [x,a*Math.cos(t),o+b*Math.sin(t)]})),{caps:true,flip:false})}
/** The ladder on the right behind the door: two tubes that hook into the gutter, rungs, four stays. */
function ladder(k,s){const f=k.far,L=[[1.000,.895],[1.004,1.42],[.952,1.80],[.905,1.945],[.850,1.992],[.790,1.955]],x=y=>{for(let i=0;i<3;i++)if(y<=L[i+1][1])return lerp(L[i][0],L[i+1][0],(y-L[i][1])/(L[i+1][1]-L[i][1]));return .9};k.other(()=>{k.on('trim',0x3a3e44);for(const z of [-.955,-1.268])k.tube(bend(L.map(([a,y])=>[a,y,z]),.05),.0185,f?6:12,{caps:true});for(const y of [1.812,1.645,1.478,1.311,1.144,.977])k.rod([x(y),y,-.955],[x(y),y,-1.268],.0145,f?5:9);if(f)return;for(const y of [1.02])for(const z of [-.955,-1.268]){const p=s.skin(...s.at(z,y));k.rod([p[0]-.004,y,z],[x(y),y,z],.010,8);k.at([p[0],y,z],[0,0,-Q],()=>k.lathe([[.026,-.004],[.024,.006],[0,.008]],12))}})}
/** Tray over the cab, the base with its canvas, the raised lid with its rack, the sail in its case. */
function roof(k,s){
 const f=k.far,CASE=0x565b62,SHELL=0xd4c8a8,Y=2.075,zb=-1.275,zf=.800,w=.560,a=.2491
 // Tray: walls that lean in, a broad rim, the floor deep inside.
 {const ring=(x0,x1,z0,z1,y,r=.05)=>round([[x1,z1,r],[-x1,z1,r],[-x0,z0,r*.6],[x0,z0,r*.6]],0,f?1:4).map(([x,z])=>[x,y(x,z),z]),yb=(x,z)=>1.925-.012*(x/.7)**2,yt=(x,z)=>lerp(2.082,2.103,(z-.85)/.55),A=[[.722,.672,.842,1.576,yb],[.720,.670,.843,1.573,(x,z)=>yb(x,z)+.022],[.650,.632,.846,1.420,(x,z)=>yt(x,z)-.014],[.643,.625,.850,1.406,yt],[.622,.604,.874,1.376,yt],[.612,.594,.886,1.362,(x,z)=>yt(x,z)-.014],[.590,.570,.905,1.330,(x,z)=>1.990]].map(q=>ring(...q));k.on('plate',SHELL).loft(A,{closed:true,flip:true});k.panel(A.at(-1).map(p=>[p[0],p[2]]),[],(x,z)=>[x,1.990,z],{flip:true,r:0,deep:0});k.on('black').loft([ring(.730,.682,.834,1.588,(x,z)=>yb(x,z)-.045),ring(.734,.686,.830,1.592,(x,z)=>yb(x,z)-.006),ring(.716,.666,.850,1.570,(x,z)=>yb(x,z)+.004)],{closed:true,flip:true});if(!f){for(const x of [-.36,-.18,0,.18,.36])k.on('plate',SHELL).box(.03,.012,.38,[x,1.993,1.115],.004);k.on('iron');for(const [x,y] of [[-.36,.35],[.36,.35]])k.at([x,1.988,1.505],[.95,0,0],()=>k.lathe([[.011,0],[.009,.005],[0,.006]],8))}}
 // The raised base the canvas stands on, and the seam it is held by.
 {const R=(g,y,q=0)=>round([[w+g,zf+.03+q,.05],[-w-g,zf+.03+q,.05],[-w-g,zb-.10-g*.9,.10],[w+g,zb-.10-g*.9,.10]],0,f?1:4).map(([x,z])=>[x,y,z]);k.on('plate',SHELL).loft([R(.160,1.905),R(.150,1.955),R(.085,2.050),R(.060,2.066),R(-.02,Y+.004)],{closed:true,flip:true});if(!f)k.on('black').tube(round([[w+.006,zf,.02],[-w-.006,zf,.02],[-w-.006,zb+.06,.04],[w+.006,zb+.06,.04]],0,3).map(([x,z])=>[x,Y+.008,z]),.006,6,{closed:true})}
 s.camp={...s.camp,top:[0,Y,zb],angle:a,base:Y}
 const T=.178,D=2.205,up=x=>.022+.074*smooth(.632,.578,Math.abs(x)),lid=z=>Y+(z-zb)*Math.tan(a)
 // Lid: long flat flanks, a back that slopes, a brim before that is cut out over the canvas; it hinges behind.
 k.bone('poptop',()=>k.at([0,Y,zb],[-a,0,0],()=>{
  const ring=(t,g=0,q=0,low=0)=>{const X=lerp(.660,.606,t)-g,d0=lerp(.008,.160,t)+g,d1=D-g,F=f?[.55,-.55]:[.632,.612,.594,.578,.40,.20,0,-.20,-.40,-.578,-.594,-.612,-.632],C=round([[X,d0,.05],[X,d1,.022],[-X,d1,.022],[-X,d0,.05]],0,f?1:3),n=C.length/4,o=[];C.forEach((p,i)=>{o.push([...p,p[1]>d1-.03?1:0]);if(i===n*2-1)for(const x of F)o.push([Math.min(X-.024,Math.max(-X+.024,x*X/.66)),d1,1]);else if(!f&&(i===n-1||i===n*3-1)){const b=C[(i+1)%C.length];for(let j=1;j<6;j++)o.push([lerp(p[0],b[0],j/6),lerp(p[1],b[1],j/6),0])}});return o.map(([x,d,e])=>[x,lerp(e?up(x*.66/X):.022,T,t)+q+low,d])}
  const S=(x,h=0)=>T+.012+.020*(1-(x/.58)**2)+h;k.on('plate',SHELL).loft([ring(0),ring(.5),ring(.93),ring(1,.008,.006),ring(1,.022,.011)],{closed:true,flip:true});const top=ring(1,.022,.011);k.panel(top.map(p=>[p[0],p[2]]),[],(x,d)=>[x,T+.011+.020*(1-(x/.584)**2)*smooth(0,.12,Math.min(d-.18,D-.02-d)),d],{flip:true,du:f?[0]:[-.45,-.30,-.15,0,.15,.30,.45],dv:f?[]:[.24,.32,.9,1.5,2.05,2.13],r:0,deep:0})
  k.on('black').loft([ring(0,.024,0,.004),ring(0,-.002,0,-.010),ring(0,-.009,0,-.004),ring(0,-.009,0,.012),ring(.04,-.002,0,.012)],{closed:true,flip:true});const U=ring(.55,.020);k.on('liner',0xb99c70).loft([ring(0,.022),U],{closed:true,flip:false});k.panel(U.map(p=>[p[0],p[2]]),[],(x,d)=>[x,.105,d],{r:0,deep:0,du:f?[]:[-.3,0,.3]})
  // Rack: rails on short posts, a bar behind, the pole of the sail across the front in its clips.
  k.on('trim',0x35383d);for(const x of [-.5,.5]){k.tube([[x,.225,.105],[x,.258,.150],[x,.261,1.0],[x,.261,1.905]],.0175,f?5:10,{caps:true});for(const d of [.365,1.140,1.80])k.box(.036,.090,.040,[x,.222,d],.005)}k.rod([-.5,.258,.170],[.5,.258,.170],.013,f?5:8);k.on('alloy',0x8f8378).rod([-.525,.270,1.885],[.500,.270,1.885],.024,f?6:14);if(!f){k.on('black');for(const x of [-.47,.38]){k.box(.030,.056,.058,[x,.268,1.885],.008);k.rod([x,.24,1.885],[x+.02,.19,1.93],.008,6)}k.on('plate',SHELL);for(const x of [-.30,0,.30])k.loft([[-.030,0],[-.022,.009],[.022,.009],[.030,0]].map(([e,q])=>[.32,1.0,1.70].map(d=>[x+e,S(x+e,q-.002),d])),{closed:false,flip:true})}
 }))
 // Canvas: tall before with its window, running to nothing behind; it creases from its corners.
 const cloth=0xab9778,net=0x5b544b,L=zf-zb-.06,fold=(u,v)=>{const e=Math.sin(Math.PI*clamp(u,0,1))*Math.sin(Math.PI*clamp(v,0,1));let o=-.012*e;for(const [a,b] of [[0,0],[1,0],[0,1],[1,1]]){const x=Math.abs(u-a),y=Math.abs(v-b),d=Math.hypot(x,y);o+=.0085*Math.exp(-d/.34)*Math.cos(Math.atan2(y,x)*10)*smooth(0,.12,d)*smooth(0,.05,Math.min(x,y))}return o}
 k.bone('tent',()=>{const hem=(R,m,o)=>k.on('canvas',0x4a4238).bead(R,m,[[-.009,0],[-.006,.0035],[.005,.0035],[.008,0]],o)
  k.both(()=>{const P=(i,j)=>{const z=lerp(zb+.06,zf,i),h=lid(z)+.045*smooth(0,.12,i)-Y;return [w+fold(i,j)*(1-i*0),Y+h*j,z]};k.on('canvas',cloth).grid(f?3:20,f?2:9,P,{flip:true});k.grid(f?3:20,f?2:9,(i,j)=>{const p=P(i,j);return [p[0]-.006,p[1],p[2]]});if(f)return
   const q=(z,y)=>{const i=(z-zb-.06)/L,p=P(i,clamp((y-Y)/(lid(z)+.045-Y),0,1));return [p[0]+.004,p[1],p[2]]},W=round([[-.262,2.196,.022],[.506,2.180,.018],[.496,2.432,.030],[.458,2.476,.030],[-.190,2.298,.030]],0,3);k.on('canvas',net).panel(W,[],q,{flip:true,du:[-.1,.05,.2,.35],dv:[2.25,2.32,2.40],r:0,deep:0});hem(W,q,{flip:true})
   k.on('canvas',0x988568).tube([.0,.2,.4,.6,.8,1].map(j=>P(.86,j)).map(p=>[p[0]+.001,p[1],p[2]]),.0045,5);k.on('iron');k.rod([w+.008,Y+.012,-1.02],[w+.012,lid(-.90)+.01,-.90],.008,6);k.rod([w+.014,Y+.012,-.86],[w+.014,lid(-.92)+.01,-.92],.007,6)})
  const H=.640,P=(x,y)=>{const u=(x+w)/(2*w),v=(y-Y)/H;return [x,y,zf+fold(u,v)*1.3]},ks=(a,b,n)=>Array.from({length:n-1},(_,i)=>lerp(a,b,(i+1)/n));k.on('canvas',cloth).panel([[-w,Y],[w,Y],[w,Y+H],[-w,Y+H]],[],P,{du:f?[0]:ks(-w,w,12),dv:f?[]:ks(Y,Y+H,8),r:0,deep:.006,back:true});if(f)return
  const F=(x,y)=>{const p=P(x,y);return [p[0],p[1],p[2]+.004]},W=round([[-.345,2.200,.014],[.345,2.200,.014],[.336,2.500,.022],[.268,2.536,.022],[-.268,2.536,.022],[-.336,2.500,.022]],0,3);k.on('canvas',net).panel(W,[],F,{r:0,deep:0,du:ks(-w,w,12),dv:ks(Y,Y+H,8)});hem(W,F,{du:ks(-w,w,12),dv:ks(Y,Y+H,8)});k.on('canvas',0x988568);k.both(()=>k.tube([0,.25,.5,.75,1].map(v=>P(w-.004,Y+H*v)).map(p=>[p[0],p[1],p[2]+.002]),.007,5))})
 // The sail in its case along the gutter, on brackets; a cap at either end.
 k.other(()=>{const x=.865,y=2.045,sec=(g=0)=>round([[-.062-g,-.070-g,.045],[.050+g,-.078-g,.055],[.074+g,.010,.05],[.050+g,.076+g,.030],[-.056-g,.078+g,.026]],0,f?1:5),run=(z0,z1,g,st,hex,caps=true)=>k.on(st,hex).loft((z0-z1>1?[z0,z0-.05,z0-.5,z0-1,z1+.7,z1+.05,z1]:[z0,z1]).map(z=>sec(g).map(([a,b])=>[x+a,y+b,z])),{closed:true,caps,flip:true});run(.905,-1.405,0,'clad',CASE);run(.975,.905,.004,'plate',0x8c8d86);run(-1.405,-1.470,.004,'clad',0x44484e);if(f)return;run(.912,.898,.007,'black');run(-1.398,-1.412,.007,'black');k.on('clad',0x6b7178).box(.004,.010,2.28,[x+.071,y+.034,-.25],.001)
  k.on('trim');for(const z of [.62,-.30,-1.20]){k.box(.085,.022,.060,[x-.040,y-.082,z],.004);k.box(.016,.075,.060,[x-.078,y-.062,z],.004)}
})
 if(!f)K.word(k,'ALPIN',[-.9365,2.047,.690],.036,'mark',{rot:[0,-Q,0]})
}

/** What hangs between its rails, seen from the pit: radiator and fan, the gear case, silencers, the tank at the back. */
function belly(k,s,g){
 const f=k.far,rz=[Q,0,0];K.shield(k,[-.34,-1.50,.34,-1.98],.375,{stuff:'inblack',holes:0});k.on('inblack').box(.66,.155,.46,[0,.455,-1.74],f?0:.045)
 k.on('rust').at([.255,.415,.42],rz,()=>k.lathe([[.026,-.17],[.050,-.135],[.066,-.10],[.066,.10],[.050,.135],[.026,.17]],f?7:18));k.on('rust').box(.205,.120,.40,[.268,.405,-.58],f?0:.042);k.on('inblack').box(.60,.055,.30,[0,.500,1.720],f?0:.012)
 k.on('cast').at([0,.440,.95],[-Q,0,0],()=>k.lathe([[.060,0],[.105,.010],[.108,.055],[.092,.075],[.088,.25],[.075,.30],[.052,.36],[.045,.47],[.036,.49],[0,.49]],f?8:20));k.box(.215,.120,.150,[-.02,.420,.80],f?0:.022);if(f)return
 // Fan behind its ring, hoses to the back along the rail, cores of the radiator.
 k.at([0,.4715,1.720],[PI,0,0],()=>{k.on('hard2').lathe([[.128,0],[.134,.012],[.126,.014],[.120,.002]],28);k.on('hard').lathe([[.030,0],[.030,.012],[0,.014]],14);for(let i=0;i<7;i++)k.at([0,.004,0],[0,i/7*2*PI,0],()=>k.panel([[-.014,.026],[.016,.026],[.040,.112],[-.030,.116]],[],(u,v)=>[u,.004+u*.25,v],{deep:.002,r:.0006,back:true}));k.on('iron');for(let i=0;i<4;i++)k.at([0,.013,0],[0,i*Q+.4,0],()=>k.box(.007,.004,.125,[0,0,.064],.001))});k.on('alloy');for(let i=0;i<9;i++)for(const q of [-.218,.218])k.box(.10,.003,.006,[q,.4712,1.60+i*.030],.001)
 for(const x of [.318,.350])k.on('rubber').tube(K.spline([[x*.5,.50,1.62],[x,.465,1.36],[x,.505,.95],[x,.540,.2],[x,.540,-.7],[x*.8,.56,-1.40]],5),.015,8);k.on('copper');for(const x of [-.085,-.110,-.135])k.tube(K.spline([[x*2,.52,1.40],[x*1.5,.565,.90],[x,.578,.40],[x,.578,-.7],[x*1.8,.56,-1.05]],5),.0045,5)
 // Bearing of the shaft on the pierced beam; ribs and bolts of the gear case; clamps and hangers of the pipe.
 k.on('rubber').at([0,.410,0],rz,()=>k.lathe([[.034,-.022],[.060,-.018],[.060,.018],[.034,.022]],18));k.on('frame').box(.165,.022,.045,[0,.470,0],.005);for(const q of [-1,1])k.box(.022,.055,.040,[q*.062,.440,0],.004);k.on('cast');for(let i=0;i<4;i++)k.at([0,.440,.86-i*.045],rz,()=>k.lathe([[.0885,-.004],[.0955,-.003],[.0955,.003],[.0885,.004]],20));k.on('steel');for(let i=0;i<8;i++){const a=i/8*2*PI;k.lathe([[.008,0],[.007,.008],[0,.009]],6,[Math.cos(a)*.094,.440+Math.sin(a)*.094,.946],rz)}
 k.on('iron');for(const [x,y,z] of [[.250,.417,.64],[.205,.412,.20],[.268,.410,-.32]])k.at([x,y,z],rz,()=>k.lathe([[.026,-.014],[.031,-.012],[.031,.012],[.026,.014]],14));for(const z of [-.44,-.72]){k.box(.214,.128,.018,[.268,.405,z],.044);k.box(.010,.12,.018,[.345,.510,z],.003)}for(const z of [-1.60,-1.88])k.box(.672,.166,.024,[0,.455,z],.047)
 K.shield(k,[-.30,1.52,.30,1.38],.445,{stuff:'frame',holes:1})
}
