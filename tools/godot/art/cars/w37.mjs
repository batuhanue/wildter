import * as K from './kin.mjs'
import {xj,xjunder,xjin} from './w17.mjs'
const {lerp,bend,rect,round}=K,Q=Math.PI/2
/** The square one made for the trail: raised, breathing above the roof, its spare wheel behind. */
export default {...xj,id:'37',name:'Trail-XJ',R:.385,tw:.25,track:.765,hw:.875,age:[.30,.55,.30],fit:.05,colours:{paint:0x855a26,cloth:0x9a6432,soft:0x3a2c20,hard:0x3b3a38,hard2:0x9a6a36,liner:0x7a5838,carpet:0x3a2b1e,clad:0x5a5b59,inpaint:0x895f31,bumper:0x55534f},
 nose:1.790,rear:[[.5,-2.02],[1.10,-2.03],[1.25,-1.985],[1.78,-1.832]],sill:.52,lowF:.52,lowB:.60,filler:{side:1,z:-1.62,y:1.065,w:.16,h:.13,r:.02},
 edge:[[1.80,1.142],[1.45,1.162],[1.0,1.190],[.5,1.222],[-.4,1.237],[-2.05,1.240]],rail:[[.09,1.745],[-.5,1.770],[-1.2,1.773],[-1.86,1.762]],
 sec:[[.50,.062],[.575,.030],[.70,.014],[.735,0],[1.10,0],[1.14,.012],[1.23,.026]],lines:[[1.112,.007,.030],[.737,.008,.024]],
 A:[[.500,1.222],[.090,1.745]],yt:1.092,mouth:[rect(-.735,.795,.735,1.084,.012,1)],tum:.125,trap:1,archF:[.47,.240,1.000,.14],archB:[.47,.240,1.000,.14],tone:[[.575,.728,'paint',0x6d5637,.86,-.90],[.40,.572,'paint',0x58452b,.86,-.90]],
 doors:[{a:.550,a1:.540,b:-.390,b1:-.385,b2:-.390,sill:.572,hy:1.168,hz:.098,mt:.040,mb:.040,rt:.03,r:.018,bars:[[.085,.035]]},{a:-.390,a1:-.385,a2:-.390,b:-1.150,b1:-1.145,b2:-1.060,sill:.572,hy:1.180,hz:.115,mt:.040,mb:.040,rt:.03,r:.018,bars:[[-.930,-.910]]}],side:[[[-1.255,1.280,.02],[-1.165,1.716,.03],[-1.710,1.712,.04],[-1.865,1.280,.03]]],
 wheel:{tread:'mud',rim:'holes',stuff:'alloy',hex:0x867e6e,hub:'cap',hubStuff:'black',dish:.10,holes:6,hr:.125,hc:.58,n:6},spare:{at:[-.150,1.125,-2.150],out:[0,0,-1]},
 under:{...xjunder,box:{auto:0,L:.50},pipe:{...xjunder.pipe,two:0},more(k,s,g){const f=k.far;K.loose(k,{R:s.R*.86,tw:s.tw*.80,rr:s.rr,...s.wheel},[0,.55,-1.675],[0,-1,0])
   // The skid plate under the transfer case.
   k.on('steel',0x8a7c6b).at([0,g.mid-.075,-.02],[Math.PI/2,0,0],()=>k.panel(K.round([[-.40,-.24,.03],[-.10,-.24,.03],[-.04,-.17,.03],[.40,-.17,.03],[.40,.20,.03],[-.40,.20,.03]],0,3),f?[]:[-.16,.0,.12].flatMap(x=>[K.rect(x-.02,-.10,x+.02,.0,.018,3),K.rect(x-.02,.05,x+.02,.12,.018,3)]),(u,v)=>[u,v,0],{deep:.014,r:.004,back:1}))}},
 in:xjin({auto:0,sz:-.325,rear:[{z:-1.04,heads:0}],card:'hard2',cardHex:0x94602e,pillar:'hard2',visorHex:0x82592f,door:{stuff:'leather',hex:0x8f5b2b,arm:'leather',armHex:0x7a4c24},pod:1,
  seat:{stuff:'leather',hex:0xa06a34,side:'leather',sideHex:0x8a5828,seam:0xd2a266,fold:0x5e3a1c,pipes:2,w:.54,back:.62},
  dash:{h:.31,stuff:'hard2',hex:0x7c5128,topHex:0x6a4524,cluster:{w:.42,h:.15,hood:.02,out:.03,kind:'wide',max:200,stuff:'hard',hex:0x35342f},vents:[[-.66,.03,.05,.12],[.66,.04,.05,.10]],stack:{w:.34,x:.03,y:.115,panel:'hard',hex:0x32312e,list:[{t:'heater',h:.070,dials:1},{t:'radio',h:.048},{t:'heater',h:.042},{t:'vents',h:.050}]}},
  wheel:{kind:'y3',hub:'round',hr:.062,r:.195,t:.0145,stuff:'hard',rim:'hard',hubStuff:'hard'},mid:{w:.175,h:.30,stuff:'hard',hex:0x3a3937,gear:{ribs:6,x:.0,h:.17,s:1.2},transfer:{x:-.075,h:.13},arm:'leather',armHex:0x4c4a47,cups:1,brake:{x:.03,z:-.20}}}),
 within(k,s,r){const f=k.far
  // A ball compass on the board; the switch box between the visors.
  const z=s.A[0][0]-.30,y=s.edge(z)+.012;k.on('black').lathe([[.040,0],[.040,.012],[.032,.018],[0,.020]],f?10:20,[.02,y,z]);k.on('dial',0x15181a).lathe([[.026,.016],[.036,.030],[.038,.046],[.030,.066],[.016,.076],[0,.078]],f?10:20,[.02,y,z]);if(!f){k.on('plate').lathe([[.0385,.040],[.0392,.044],[.0385,.048]],24,[.02,y,z]);k.on('orange').box(.004,.010,.002,[.02,y+.053,z-.037],.0005)}
  const Z=s.A[1][0]-.17,Y=s.roof(0,Z)[1]-.085;k.on('black').box(.24,.075,.19,[0,Y,Z],.014);if(!f)k.at([0,Y-.037,Z],[Math.PI/2,0,0],()=>{for(const x of [-.055,.055]){k.on('hard').box(.082,.070,.006,[x,.04,.002],.004);k.on('clear').box(.066,.052,.006,[x,.04,.005],.003);k.on('inblack').box(.082,.055,.006,[x,-.045,.002],.004);k.on('dial').box(.036,.030,.006,[x,-.045,.006],.003)}})},
 body(k,s){const f=k.far,M=front(k,s);back(k,s,M)
  // The flares: broad plastic, flat on top, turned in at the lip.
  K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.003,.096],[.006,.106],[.034,.106],[.054,.094],[.066,.050],[.067,.006],[.056,-.008]]});K.flaps(k,s,[0,1],{y0:.30,y1:.56})
  K.fit(k,s,{mirror:{kind:'square',w:.170,h:.135,out:.165,z:.300,y:1.335},handles:{kind:'flap'}});pipe(k,s)
  k.other(()=>{const P=(z,y,o=0)=>{const p=s.skin(...s.at(z,y));return [p[0]+o,p[1],p[2]]};if(f)return;k.at(P(.690,.985),[0,Q,0],()=>k.at([0,0,0],[Q,0,0],()=>{k.on('chrome').lathe([[.024,-.002],[.024,.004],[.021,.006]],18);k.on('red').lathe([[.021,.0045],[.012,.006],[0,.006]],18);k.on('plate').lathe([[.010,.0055],[.009,.0075],[0,.008]],12)}));k.at(P(-.305,1.058),[0,Q,0],()=>k.at([0,0,0],[Q,0,0],()=>{k.on('steel').lathe([[.019,-.002],[.018,.004],[.012,.006],[0,.005]],16);k.on('black').box(.003,.002,.014,[0,.006,0],0)}))})
  K.sideword(k,s,'4X4',-1.900,1.190,.034,'silver')
  // Five pressed ribs of the roof.
  if(!f)for(let i=-3;i<=3;i++)k.faint(()=>k.on('paint').loft([[-.014,0],[-.008,.008],[.008,.008],[.014,0]].map(([x,h])=>Array.from({length:12},(_,j)=>K.add(s.roof(i*.155+x,lerp(-.12,-1.68,j/11)),[0,h-.0005,0]))),{closed:false,flip:true}))
  tray(k,s)
  k.both(()=>{const z=s.nose;k.on('red',0xa02a20).tube(bend([[.66,.60,z+.05],[.66,.60,z+.15],[.66,.54,z+.15],[.66,.54,z+.05]],.02),.011,f?4:8)})
 }}
/** Eight upright bars between square lamps; on the beam a low hoop with two round lamps, the rope's mouth in the middle. */
function front(k,s){
 const f=k.far,M=K.front(k,s),N=M.nose,box=(a,b,c,d,r)=>[[a,b,r],[c,b,r],[c,d,r],[a,d,r]],n=8,w=.86/n,E=Array.from({length:n},(_,i)=>-.43+(i+.5)*w)
 K.sheet(k,N,box(-.735,.792,.735,1.088,.004),'black',{o:-.040,deep:0});K.sheet(k,N,box(-.733,.794,.733,1.086,.012),'paint',{o:-.004,deep:.034,edge:.005,holes:[...E.map(c=>box(c-w/2+.015,.832,c+w/2-.015,1.058,.012)),...[1,-1].map(q=>box(.452*q,.832,.712*q,1.066,.018))]})
 if(!f){k.on('grille');for(const c of E)for(let j=0;j<7;j++)k.box(w-.028,.008,.014,[c,.850+j*.031,N(c,.95)[2]-.026],.002)}
 K.lamp(k,M,{kind:'box',x:.582,y:.973,w:.225,h:.158,o:-.020,ribs:8,ring:'black',yaw:.05,cr:.022,bez:.012});K.lens(k,N,box(.462,.838,.702,.880,.008),'amber',{o:-.006,rib:.02,frame:'black'});K.lens(k,N,box(.735,.905,.835,1.045,.012),'amber',{o:.004,rib:.024,frame:'black'})
 if(!f)k.bone('hood',()=>K.badge(k,'Timberline',[0,1.126,s.nose-.012],.030,{metal:'chrome'}))
 const S=s.FU+s.FX-1.690,B=[[0,.768],[.095,.766],[.124,.752],[.138,.726],[.138,.692],[.131,.684],[.131,.676],[.138,.668],[.136,.622],[.116,.604],[.080,.594],[0,.594]];K.sweep(k,N,.70,B,'steel',{y:.70,hex:0x6d6152});for(const q of [1,-1])K.sweep(k,N,S*q,B.map(([o,y])=>[o?o+.010:o,y>.68?y+.012:y-.004]),'clad',{y:.70,s0:.665*q})
 const z=s.nose,Z=z+.105;k.both(()=>k.on('clad',0x4b4d4d).loft([[-.056,-.004],[-.048,.010],[.048,.010],[.056,-.004]].map(([x,o])=>[[.470+x,.786,z-.01],[.470+x,.786,z+.095+o],[.470+x,.768,z+.132+o],[.470+x,.730,z+.148+o],[.470+x,.620,z+.146+o],[.470+x,.590,z+.124+o],[.470+x,.582,z-.01]]),{caps:true}))
 k.on('trim').tube(bend([[-.345,.755,Z-.03],[-.345,.985,Z],[.345,.985,Z],[.345,.755,Z-.03]],.075),.021,f?5:10);if(!f)k.both(()=>{k.box(.075,.010,.080,[.345,.772,Z-.03],.003);k.on('steel');for(const x of [-.024,.024])k.at([.345+x,.777,Z-.03],[0,0,0],()=>k.lathe([[.008,0],[.007,.006],[0,.007]],6))})
 K.lamps(k,[[-.205,.905,Z+.022],[.205,.905,Z+.022]],{r:.078,ring:'steel'});k.on('trim').rod([-.345,.800,Z-.024],[.345,.800,Z-.024],.014,f?5:8);if(!f)k.both(()=>k.box(.030,.050,.014,[.205,.822,Z-.012],.003));K.fairlead(k,[0,.682,z+.142]);K.sweep(k,N,.42,[[0,.600],[.092,.598],[.086,.535],[.030,.500],[0,.498]],'clad',{y:.72});return M}
/** The hatch: one broad pane, the plate on the left under its own lamp, the arm of the spare wheel; below it the weathered beam. */
function back(k,s,M){
 const f=k.far,T=M.tail,P=(x,y,o=0)=>[x,y,s.dish(x,y)-o],box=(a,b,c,d,r)=>[[a,b,r],[c,b,r],[c,d,r],[a,d,r]]
 K.lid(k,s,{y0:.785,y1:1.768,win:[[-.672,1.288,.035],[.672,1.288,.035],[.612,1.730,.035],[-.612,1.730,.035]]})
 for(const [a,b,c,d,st,o] of [[.672,.938,.878,1.098,'red',.012],[.672,.868,.878,.932,'amber',.012],[.796,.802,.878,.863,'amber',.012],[.672,.802,.792,.863,'clear',.012]])K.lens(k,T,box(a,b,c,d,.006),st,{o,r:.006});if(!f){for(const q of [1,-1])K.sheet(k,T,box(.684*q,.946,.790*q,.996,.006),'red',{o:.0145,hex:0x9c6a66,deep:.003})}for(const q of [1,-1])K.bezel(k,T,box(.662*q,.792,.888*q,1.108,.012),'black',{w:.007,h:.013,deep:.008})
 // The beam between two rubber horns; its ends run round the corner to the flare.
 const S=-1.735-s.RU+M.HX,B=[[0,.768],[.085,.766],[.112,.754],[.126,.730],[.126,.690],[.119,.682],[.119,.674],[.126,.666],[.124,.622],[.106,.604],[.070,.596],[0,.596]];K.sweep(k,T,.70,B,'steel',{y:.70,hex:0x6d6152});k.g++
 for(const q of [1,-1])K.sweep(k,T,S*q,B.map(([o,y])=>[o?o+.010:o,y>.68?y+.018:y-.004]),'clad',{y:.70,s0:.665*q})
 k.both(()=>k.on('clad',0x4b4d4d).loft([[-.064,-.004],[-.056,.010],[.056,.010],[.064,-.004]].map(([x,o])=>{const X=.470+x,z=s.dish(X,.70);return [[X,.784,z+.01],[X,.784,z-.090-o],[X,.768,z-.124-o],[X,.735,z-.140-o],[X,.622,z-.138-o],[X,.592,z-.118-o],[X,.584,z+.01]]}),{caps:true,flip:true}))
 // What hangs under it: the cross tube with the square receiver.
 if(!f){k.on('frame').box(.98,.060,.050,[0,.560,-2.045],.006);k.box(.075,.075,.20,[0,.545,-2.10],.006);k.on('inblack').box(.050,.050,.006,[0,.545,-2.199],.002);k.on('frame').panel(rect(-.045,.500,.045,.590,.008,2),[rect(-.026,.519,.026,.571,.004,2)],(x,y)=>[x,y,-2.203],{deep:.02,r:.003,flip:true});k.both(()=>k.box(.10,.09,.012,[.36,.565,-2.075],.004))}
 k.bone('hatch',()=>{K.plate(k,s,P(.490,.920,.012),Math.PI,0,.275,.165);if(f){k.on('iron').box(.18,.18,.10,[-.150,1.125,-2.075],.012);return}
  k.on('black').loft([[.028,.012],[.040,.026],[.040,.040],[.030,.056],[0,.064],[-.030,.056],[-.034,.030],[-.034,.006]].map(([y,o])=>[.345,.355,.500,.640,.655].map((x,i)=>{const e=i===0||i===4?.6:1;return [x,1.058+y*e,s.dish(x,1.058)-o*e]})),{closed:true});for(const x of [.350,.650])k.box(.012,.060,.050,[x,1.056,s.dish(x,1.05)-.024],.008);for(const x of [.43,.56])k.on('lamp').box(.05,.006,.018,[x,1.022,s.dish(x,1.02)-.036],.002)
  for(const x of [.374,.606])k.on('steel').at(P(x,.985,.014),[-Q,0,0],()=>k.lathe([[.008,0],[.007,.003],[0,.004]],8))
  // Creases of the sheet: the line of the flanks runs on across it, a flat field under the pane.
  for(const [y,h] of [[1.128,.006],[1.248,.005]])k.faint(()=>k.on('paint').loft([[-.016,0],[-.004,h],[.006,h],[.012,0]].map(([d,o])=>Array.from({length:21},(_,i)=>{const x=lerp(-.700,.700,i/20),e=Math.min(1,(1-Math.abs(i-10)/10)*8);return [x,y+d,s.dish(x,y+d)-o*e+.0006*(1-e)]})),{closed:false,flip:true}))
  K.emblem(k,s,.560,1.190,.030);K.script(k,s,'TRAIL',-.505,.845,.034,'silver');K.script(k,s,'XJ',.40,1.190,.026,'silver')
  // The wheel's arm: a plate on the sheet, a square tube, the round flange with its studs.
  k.on('iron').box(.24,.20,.014,[-.150,1.125,s.dish(-.15,1.12)-.006],.004);k.box(.10,.10,.10,[-.150,1.125,s.dish(-.15,1.12)-.055],.010);k.at([-.150,1.125,s.dish(-.15,1.12)-.100],[-Q,0,0],()=>k.lathe([[.085,-.01],[.085,.006],[0,.008]],20));k.on('black').tube([P(.100,1.262,.012),P(-.12,1.300,.040),P(-.40,1.312,.034)],.007,6)
 })
}
/** The snorkel: a flat pod on the wing, a fat pipe up the post, the head over the roof looking forward. */
function pipe(k,s){
 const f=k.far,X=(z,y)=>s.skin(...s.at(z,y))[0],W=z=>s.flank(...s.at(z,1.10))[0],p=[[W(1.24)+.004,1.108,1.235,.012,.040],[W(1.18)+.024,1.112,1.18,.028,.052],[W(1.0)+.034,1.115,1.00,.036,.052],[W(.86)+.040,1.122,.86,.040,.050],[W(.72)+.050,1.170,.735,.042,.046],[W(.56)+.046,1.275,.565,.042,.044],[X(.28,1.42)+.066,1.430,.350,.042,.044],[X(.10,1.62)+.070,1.600,.170,.042,.044],[X(.02,1.70)+.080,1.660,.115,.043,.045],[X(-.05,1.72)+.085,1.715,.085,.044,.045]]
 k.other(()=>{k.on('trim');const C=K.spline(p.map(q=>q.slice(0,3)),f?1:4),n=C.length-1;const R=C.map((c,i)=>{const a=C[Math.max(0,i-1)],b=C[Math.min(n,i+1)],d=Math.hypot(0,b[1]-a[1],b[2]-a[2])||1,ny=-(b[2]-a[2])/d,nz=(b[1]-a[1])/d,u=i/n*(p.length-1),j=Math.min(p.length-2,Math.floor(u)),t=u-j,hw=lerp(p[j][3],p[j+1][3],t),hh=lerp(p[j][4],p[j+1][4],t);return Array.from({length:f?6:14},(_,q)=>{const A=q/(f?6:14)*2*Math.PI,e=v=>Math.abs(v)**.72*Math.sign(v);return [c[0]+e(Math.cos(A))*hw,c[1]+ny*e(Math.sin(A))*hh,c[2]+nz*e(Math.sin(A))*hh]})});k.loft(R,{caps:true,flip:true})
  const h=C[n];k.at([h[0],h[1],h[2]],[0,0,0],()=>{if(!f)k.on('black').lathe([[.047,-.012],[.049,-.006],[.049,.010],[.047,.016]],18);k.on('trim').loft([[0,.042,.044,0],[.05,.043,.050,.004],[.075,.045,.062,.012],[.150,.045,.064,.014],[.168,.038,.056,.012]].map(([y,a,b,o])=>Array.from({length:f?6:16},(_,q)=>{const A=q/(f?6:16)*2*Math.PI,e=v=>Math.abs(v)**.55*Math.sign(v);return [e(Math.cos(A))*a,y,o+e(Math.sin(A))*b]})),{caps:true,flip:true});if(!f){k.on('inblack').box(.066,.070,.006,[0,.112,.076],.002);k.on('trim');for(let i=0;i<4;i++)k.box(.070,.006,.008,[0,.086+i*.017,.079],.001)}})
  if(!f){k.on('iron');for(const [z,y] of [[.33,1.45],[.12,1.65]]){const x=X(z-.07,y);k.box(.060,.016,.036,[x+.024,y,z-.012],.004)}k.on('steel');for(const z of [1.18,.90])k.at([W(z)+.060,1.115,z],[0,0,-Q],()=>k.lathe([[.009,-.004],[.008,.004],[0,.005]],8))}})
}
/** The tray: two rings of tube, flat posts, slats, six plates down to the gutters; a chest, the red tool box, two bags under black sheet. */
function tray(k,s){
 const f=k.far,W=.640,a=-.250,b=-1.900,y=1.900,h=.114,N=f?5:9,ring=(Y,g,r)=>k.tube(round([[W+g,a+g],[-W-g,a+g],[-W-g,b-g],[W+g,b-g]],.07,f?1:5).map(([p,q])=>[p,Y,q]),r,N,{closed:true});k.on('trim');ring(y,0,.0165);ring(y+h,.010,.0155)
 for(let i=0;i<(f?4:9);i++){const z=lerp(a-.10,b+.10,i/(f?3:8));k.box(2*W-.02,.012,.052,[0,y-.006,z],.004)}
 k.both(()=>{for(const z of [-.31,-.80,-1.33,-1.84])k.box(.010,h,.036,[W+.004,y+h/2,z],.003);for(const [i,z] of [-.46,-1.08,-1.69].entries()){const g=s.cabin(z,s.T1),R=[[W-.03,y-.004],[W+.045,y-.010],[g[0]-.012,g[1]+.060],[g[0]+.010,g[1]+.014],[g[0]+.012,g[1]-.030]];k.loft([[-.036,0],[-.036,.011],[.036,.011],[.036,0]].map(([q,o])=>R.map(([X,Y],j)=>{const [A,B]=[R[Math.max(0,j-1)],R[Math.min(4,j+1)]],l=Math.hypot(B[0]-A[0],B[1]-A[1]),t=j/4,w=lerp(1,.72,t);return [X-(B[1]-A[1])/l*o,Y+(B[0]-A[0])/l*o,z+q*w]})),{closed:true,caps:true,flip:true});if(!f){k.on('steel').at([g[0]+.020,g[1]-.004,z],[0,0,-Q],()=>k.lathe([[.012,-.004],[.012,.004],[.007,.010],[0,.010]],8));k.on('trim')}}});for(const x of f?[]:[-.4,-.13,.13,.4])for(const [z,g] of [[a,1],[b,-1]])k.box(.034,h,.010,[x,y+h/2,z+g*.004],.003)
 const Y=y+.004
 k.bone('cargo',()=>{ // the chest: khaki, ribbed lid, sunk grips, latches
  k.at([.185,Y,-1.500],[0,.03,0],()=>{const w=.41,H=.232,d=.40,c=0x9c8560;k.on('canvas',c).box(w,H*.70,d,[0,H*.35,0],.012);k.box(w+.012,H*.30,d+.012,[0,H*.86,0],.014);if(f)return;k.box(w+.020,.012,d+.020,[0,H*.715,0],.004);for(const e of [1,-1]){for(const x of [-.17,-.085,.085,.17])k.box(.016,H*.62,.010,[x,H*.35,e*(d/2+.002)],.003);k.on('black').box(.10,.040,.006,[0,H*.52,e*(d/2+.002)],.003);k.on('canvas',c).box(.086,.012,.012,[0,H*.55,e*(d/2+.006)],.004);k.on('iron');for(const x of [-.13,.13])k.box(.030,.052,.010,[x,H*.72,e*(d/2+.012)],.003);k.on('canvas',c)}for(const x of [-.12,0,.12])k.box(.040,.008,d*.84,[x,H*1.012,0],.003);for(const e of [1,-1])for(const z of [-.13,0,.13])k.box(.010,H*.62,.016,[e*(w/2+.002),H*.35,z],.003)})
  k.at([-.060,Y,-.800],[0,.06,0],()=>{const w=.20,H=.125,d=.36;k.on('red',0x8f2f20).box(w,H*.62,d,[0,H*.31,0],.008);k.box(w+.006,H*.36,d+.006,[0,H*.82,0],.016);if(f)return;k.on('black').box(w+.010,.008,d+.010,[0,H*.635,0],.002);k.tube(bend([[0,H-.004,-.07],[0,H+.034,-.07],[0,H+.034,.07],[0,H-.004,.07]],.018),.008,7);k.on('steel');for(const z of [-.11,.11])k.box(.010,.036,.026,[w/2+.004,H*.62,z],.002)})
  // Two bags under black sheet, folds pulled in by their straps.
  for(const [x,z,w,d,h_,sd] of [[-.310,-.560,.40,.44,.172,1],[.130,-.550,.42,.50,.182,2]])k.at([x,Y,z],[0,sd*.03,0],()=>{const n=f?6:22,m=f?4:14,P=(u,v)=>{const X=(u-.5)*w,Z=(v-.5)*d,e=Math.max(0,1-Math.abs(2*u-1)**7)*Math.max(0,1-Math.abs(2*v-1)**7),t=1-.18*(Math.exp(-(((v-.28)/.035)**2))+Math.exp(-(((v-.72)/.035)**2))),w_=.010*Math.sin(v*47+sd)*Math.sin(u*9+sd*2)+.008*Math.sin(v*23+u*14);return [X,Math.max(0,h_*e**.35*t+(e>.05?w_*e:0)),Z]};k.on('cover',0x26282a).grid(m,n,P,{flip:true});if(f)return;k.on('strap',0x3a3a38);for(const v of [.28,.72])k.loft([[-.014,.002],[-.012,.005],[.012,.005],[.014,.002]].map(([q,o])=>Array.from({length:15},(_,i)=>{const p=P(i/14,v);return [p[0],p[1]+o,p[2]+q]})),{closed:false,flip:true})})
  if(!f){k.on('iron').rod([.02,Y+.02,-1.23],[.205,Y+.30,-1.00],.006,6);k.rod([.205,Y+.30,-1.00],[.25,Y+.42,-.94],.003,5)}
 })
}
