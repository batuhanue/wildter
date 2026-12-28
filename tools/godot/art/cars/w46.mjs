import * as K from './kin.mjs'
import {xj,xjunder,xjin} from './w17.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2,STEEL=0x57504a
/** The ranger's own: lifted on long springs, a steel bar before it, the whole yard on its roof. */
export default {...xj,id:'46',gateInner:'inpaint',name:'Ranger XJ',R:.391,tw:.265,track:.782,hw:.852,age:[.38,.5,.15],fit:.05,
 nose:1.790,rear:[[.5,-2.02],[1.10,-2.03],[1.25,-1.985],[1.78,-1.832]],sill:.52,lowF:.52,lowB:.60,filler:{side:1,z:-1.62,y:1.065,w:.16,h:.13,r:.02},
 edge:[[1.80,1.100],[1.45,1.135],[1.0,1.175],[.60,1.215],[-.4,1.237],[-2.05,1.240]],rail:[[.12,1.715],[-.5,1.750],[-1.2,1.760],[-1.86,1.752]],
 sec:[[.50,.062],[.575,.030],[.70,.012],[.735,0],[.92,.003],[1.08,.018],[1.13,.030],[1.23,.044]],lines:[],
 A:[[.567,1.222],[.140,1.715]],yt:1.060,tum:.125,
 doors:[{a:.660,a1:.650,b:-.385,b1:-.380,b2:-.385,sill:.572,hy:1.130,hz:.098,mt:.040,mb:.040,rt:.03,r:.018,bars:[[.20,.12]]},{a:-.385,a1:-.380,a2:-.385,b:-1.172,b1:-1.167,b2:-1.080,sill:.572,hy:1.130,hz:.115,mt:.040,mb:.040,rt:.03,r:.018,bars:[[-.930,-.910]]}],side:[[[-1.275,1.280,.02],[-1.185,1.700,.03],[-1.710,1.697,.04],[-1.865,1.280,.03]]],
 colours:{paint:0x355248,cloth:0x3f5f48,soft:0x222a25,hard:0x2d302d,hard2:0x36503f,liner:0x54624f,carpet:0x20291f,clad:0x303336,inpaint:0x395345,bumper:0x4a4540},
 trap:1,archF:[.47,.245,.925,.055],archB:[.46,.225,.905,.055],mouth:[rect(-.735,.796,.735,1.012,.012,1)],hl:[[.09,.005,.018,{z1:1.52}]],swell:(x,z)=>.013*K.smooth(.545,.500,Math.abs(x)-.06*(1.2-z)*.6)*K.smooth(1.76,1.66,z),
 wheel:{tread:'mud',rim:'slots',stuff:'alloy',hex:0x4c4f4d,N:8,n:5,dish:.34,hub:'cap',capStuff:'black'},
 under:{...xjunder,box:{auto:0,L:.50},pipe:{x:.20,cat:.45,muffler:-.52,tail:[.44,.46,-2.0],two:1},tank:[{at:[-.24,.425,-.46],size:[.23,.16,.56]},{at:[0,.55,-1.72],size:[.66,.19,.34],stuff:'rust'}],
  more(k,s,g){const f=k.far;k.on('frame').at([0,g.mid-.085,-.02],[Math.PI/2,0,0],()=>k.panel(round([[-.40,-.24,.03],[.02,-.24,.03],[.08,-.17,.03],[.40,-.17,.03],[.40,.20,.03],[-.40,.20,.03]],0,3),f?[]:[-.24,-.08,.10,.26].map(x=>rect(x-.02,-.09,x+.02,.08,.018,3)),(u,v)=>[u,v,0],{deep:.014,r:.004,back:1}));K.shield(k,[-.30,1.90,.30,1.62],.52,{stuff:'frame',holes:2})}},
 in:xjin({auto:0,sz:-.262,rear:[{z:-.98,heads:0}],card:'hard',cardHex:0x2f4a39,pillar:'hard2',visorHex:0x4c5a47,door:{stuff:'leather',hex:0x36523f,arm:'leather',armHex:0x2c4434},pod:1,
  seat:{stuff:'leather',hex:0x476650,side:'leather',sideHex:0x3a5643,seam:0x8ba590,fold:0x293d2f,pipes:2,w:.54,back:.62},
  dash:{h:.31,stuff:'hard',hex:0x29352c,topHex:0x2c3f32,cluster:{w:.42,h:.15,hood:.02,out:.03,kind:'wide',max:200,stuff:'inblack'},vents:[[-.66,.02,.05,.11],[.66,.04,.05,.10]],stack:{w:.32,x:.02,y:.115,panel:'hard',hex:0x262a27,list:[{t:'radio',h:.056},{t:'heater',h:.042},{t:'switches',h:.026,n:5,lit:[2]},{t:'vents',h:.052}]}},
  wheel:{kind:'y3',hub:'round',hr:.058,r:.195,t:.0140,stuff:'hard',rim:'hard',hubStuff:'hard'},mid:{w:.170,h:.28,stuff:'hard',hex:0x2a322c,gear:{ribs:6,x:.01,h:.17,s:1.2},transfer:{x:-.070,h:.13},arm:'leather',armHex:0x3a5643,cups:1,brake:{x:.03,z:-.20}}}),
 within(k,s,r){const f=k.far,z=s.A[0][0]-.30,y=s.edge(z)+.012,X=-.16
  // Compass on the board, the wireless between the visors.
  k.on('black').lathe([[.046,0],[.046,.014],[.036,.020],[0,.022]],f?10:20,[X,y,z]);k.on('dial',0x1a1e20).lathe([[.028,.018],[.040,.032],[.042,.048],[.034,.068],[.018,.080],[0,.082]],f?10:20,[X,y,z]);if(!f)k.on('plate').lathe([[.0425,.042],[.0432,.047],[.0425,.052]],24,[X,y,z])
  const Z=s.A[1][0]-.17,Y=s.roof(0,Z)[1]-.080;k.on('black').box(.30,.070,.19,[0,Y,Z],.012);if(!f){k.on('inblack').box(.27,.052,.008,[0,Y-.004,Z-.097],.003);k.on('screenlit',0xc9862f).box(.075,.024,.002,[.02,Y,Z-.1015],.001);k.on('hard2');for(let i=0;i<4;i++)k.box(.016,.012,.005,[-.10+i*.024,Y-.012,Z-.102],.002);k.on('inchrome');for(const x of [.085,.115])k.at([x,Y,Z-.100],[-Math.PI/2,0,0],()=>k.lathe([[.011,0],[.010,.012],[0,.013]],14));}},
 body(k,s){const f=k.far,M=front(k,s);back(k,s,M)
  // The flares: flat plastic boards bent round the wheel, a sharp crease, the lip turned in.
  K.flares(k,s,{stuff:'clad',bolts:3,prof:[[0,-.03],[-.003,.050],[.005,.060],[.044,.060],[.090,.016],[.095,-.004]]});K.flaps(k,s,[0,1],{y0:.30,y1:.56})
  K.strip(k,s,.70,-.92,[[0,.570],[.016,.564],[.022,.530],[.016,.482],[-.012,.466]],'clad')
  // The shoulder's facet runs the whole length, a worn moulding between the wheels.
  {const Y=(z,o)=>(z>.55?lerp(1.114,1.062,(z-.55)/1.22):1.114)+o;K.strip(k,s,1.735,-1.955,[[-.002,z=>Y(z,.016)],[.0075,z=>Y(z,.007)],[.0065,z=>Y(z,-.013)],[-.002,z=>Y(z,-.024)]],'paint');K.strip(k,s,.815,-.905,[[-.002,.764],[.010,.753],[.0095,.733],[-.002,.722]],'paint',0x4b5d55)}
  // A tube that turns in at both ends, a tread of cross bars behind it.
  k.both(()=>{k.on('clad').tube(bend([[.66,.500,.735],[.872,.500,.700],[.872,.500,-.700],[.66,.500,-.830]],.07),.027,f?6:11);k.on('frame').box(.030,.014,1.36,[.715,.498,-.01],.003);if(f){k.box(.13,.012,1.34,[.79,.498,-.01],.003);return}for(let i=0;i<27;i++)k.box(.140,.012,.020,[.790,.500,.650-i*.0505],.003);for(const z of [.52,-.02,-.56])k.box(.20,.030,.040,[.69,.482,z],.004)})
  K.fit(k,s,{mirror:{kind:'square',w:.212,h:.138,out:.172,z:.600,y:1.322,yaw:.34},handles:{kind:'flap'}})
  // The lock and the amber eye of the wing.
  k.both(()=>{if(f)return;const P=(z,y,o=0)=>{const p=s.skin(...s.at(z,y));return [p[0]+o,p[1],p[2]]};k.at(P(.955,1.015),[0,Q,0],()=>{k.on('black').box(.074,.038,.008,[0,0,.001],.004);k.on('amber').box(.062,.027,.012,[0,0,.004],.005)});k.at(P(-.292,1.040),[0,Q,0],()=>k.at([0,0,0],[Q,0,0],()=>{k.on('steel').lathe([[.016,-.002],[.015,.004],[.010,.005],[0,.004]],14)}))})
  K.sideword(k,s,'RANGER',-1.560,1.150,.030,'silver');if(!f)K.hoodslots(k,s,.470,.120,.480,17,{len:.060,w:.0105})
  tray(k,s)
 }}
/** A sheet of steel folded along a line on the ground: at each station x, z, its upper and lower edge. */
function folded(k,S,back=1){k.loft(S.map(([x,z,y1,y0,d=.17])=>[[y1,-d],[y1+.001,-.010],[y1-.010,0],[y0+.010,-.004],[y0,-.014],[y0-.012,-d*.62]].map(([y,o])=>[x,y,z+o*back])),{closed:false,flip:back>0})}
/** Black face with eight slots, square lamps with an amber angle round their corner; before it the folded beam with winch, hoop and two straps. */
function front(k,s){
 const f=k.far,M=K.front(k,s),N=M.nose,box=(a,b,c,d,r)=>[[a,b,r],[c,b,r],[c,d,r],[a,d,r]],n=8,w=.80/n,E=Array.from({length:n},(_,i)=>-.40+(i+.5)*w)
 K.sheet(k,N,box(-.735,.794,.735,1.014,.004),'black',{o:-.044,deep:0});K.sheet(k,N,box(-.462,.797,.462,1.010,.008),'grille',{o:-.006,deep:.036,edge:.004,holes:E.map(c=>box(c-w/2+.010,.814,c+w/2-.010,.996,.006))})
 if(!f){k.on('grille');for(const c of E)for(const q of [-.013,.013])k.box(.0065,.182,.020,[c+q,.905,N(c,.905)[2]-.024],.0015)}
 // Lamp boxes: a dark frame sunk behind the skin, the lamp in it, amber round the corner and in under the lamp.
 for(const q of [1,-1]){K.sheet(k,N,box(.464*q,.797,.716*q,1.010,.010),'grille',{o:-.012,deep:.030,hex:0x33363a,holes:[box(.478*q,.852,.664*q,1.000,.018)]});K.lens(k,N,[[.672*q,.812,.008],[.760*q,.812,.010],[.760*q,1.004,.012],[.672*q,1.004,.006]],'amber',{o:.003,rib:.020,both:false});K.lens(k,N,box(.560*q,.812,.676*q,.844,.004),'amber',{o:.002,both:false})}
 K.lamp(k,M,{kind:'box',x:.571,y:.926,w:.184,h:.146,o:-.012,ribs:7,ring:'black',yaw:.05,cr:.024,bez:.004})
 if(!f)k.bone('hood',()=>{const p=s.hood(0,1.690),q=s.hood(0,1.655);K.badge(k,'Timberline',[p[0],p[1]+.003,p[2]],.052,{metal:'silver',rot:[-(Q-Math.atan2(q[1]-p[1],p[2]-q[2])),0,0]})})
 // The beam: straight across the middle, swept to the corners, its ends rising to the flares.
 const L=[[.890,1.640,.742,.690,.10],[.858,1.702,.734,.662,.12],[.800,1.830,.708,.598],[.60,1.914,.706,.566],[.44,1.978,.706,.536],[.392,1.996,.706,.526],[.360,2.004,.706,.522],[.300,2.010,.706,.520]]
 k.on('steel',STEEL);folded(k,[...(f?[L[0],L[2],L[5]]:L),...(f?[]:[[0,2.012,.706,.520]]),...(f?[L[0],L[2],L[5]]:L).map(([x,...r])=>[-x,...r]).reverse()])
 k.both(()=>k.panel([[1.640,.742,0],[1.640,.690,0],[1.56,.690,0],[1.56,.742,0]],[],(z,y)=>[.889,y,z],{deep:.004,r:0,back:true}))
 // The guard under it, four slanting mouths.
 {const P=(u,v)=>[u*lerp(1,.86,v),lerp(.512,.398,v),lerp(1.955,1.775,v)];k.on('steel',0x4d463f).panel([[-.42,0,0],[.42,0,0],[.42,1,0],[-.42,1,0]],f?[]:[-.255,-.085,.085,.255].map(x=>[[x-.030,.74,.004],[x+.022,.74,.004],[x+.050,.26,.004],[x-.002,.26,.004]]),P,{deep:.010,r:.002,back:true,dv:[0]});if(!f)k.on('inblack').panel([[-.32,.18,0],[.32,.18,0],[.32,.82,0],[-.32,.82,0]],[],(u,v)=>{const p=P(u,v);return [p[0],p[1]+.009,p[2]-.003]},{deep:0,r:0,back:true,dv:[0]})}
 // Hoop and middle rail follow the beam's bend.
 const Y=1.066,m=.812;k.on('trim',0x3b3937);k.tube(bend([[-.754,.706,1.822],[-.754,Y,1.846],[-.36,Y,1.888],[0,Y,1.898],[.36,Y,1.888],[.754,Y,1.846],[.754,.706,1.822]],.080),.0235,f?6:12);k.tube([[-.754,m,1.830],[-.60,m,1.880],[-.36,m,1.938],[0,m,1.950],[.36,m,1.938],[.60,m,1.880],[.754,m,1.830]],.0215,f?6:11)
 k.both(()=>{const P=[[1.040,1.858],[1.078,1.862],[1.096,1.880],[1.096,1.900],[1.074,1.922],[.98,1.936],[.83,1.962],[.72,2.006],[.700,2.014],[.600,2.017],[.572,2.012]],T=.012;k.loft([[-.027,0],[-.025,T],[.025,T],[.027,0]].map(([x,o])=>P.map(([y,z],i)=>{const a=P[Math.max(0,i-1)],b=P[Math.min(P.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),ny=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l;return [.360+x,y-ny*o,z-nz*o]})),{closed:true,caps:true,flip:true});if(!f){k.on('steel');for(const y of [.660,.980])k.at([.360,y,y<.8?2.028:1.948],[Q,0,0],()=>k.lathe([[.012,0],[.011,.006],[0,.007]],6))}K.shackle(k,[.360,.618,2.046])})
 // The winch lies on the beam under its cover, the box of its relays beside it; before it the rollers.
 k.on('black').box(.300,.058,.120,[-.040,.738,1.915],.012);k.box(.074,.074,.100,[.162,.744,1.905],.008);if(!f){k.on('trim').box(.270,.006,.090,[-.040,.769,1.915],.002);k.rod([-.215,.738,1.915],[-.190,.738,1.915],.028,12)}
 if(!f){k.on('inblack').box(.176,.050,.004,[0,.618,2.016],.001);k.on('steel',0x8b867c);for(const x of [-.108,.108])k.box(.024,.104,.052,[x,.618,2.034],.004);for(const y of [.650,.586])k.rod([-.098,y,2.040],[.098,y,2.040],.0115,12);k.on('iron').tube([[-.02,.618,2.02],[-.03,.612,2.05],[.05,.600,2.06],[.20,.585,2.045],[.330,.590,2.050]],.004,5)}
 K.flood(k,[[-.210,.898,1.985],[.210,.898,1.985]],{w:.164,h:.104});if(!f)k.both(()=>k.on('trim').box(.030,.044,.014,[.210,.836,1.958],.003))
 return M}
/** The tail of the family, but for the woods: folded beam with a step cut in, the lamps in guards, a wheel on its own swinging arm, a ladder. */
function back(k,s,M){
 const f=k.far,T=M.tail,P=(x,y,o=0)=>[x,y,s.dish(x,y)-o],box=(a,b,c,d,r)=>[[a,b,r],[c,b,r],[c,d,r],[a,d,r]]
 K.lid(k,s,{y0:.800,y1:1.735,win:[[-.665,1.288,.035],[.665,1.288,.035],[.606,1.700,.035],[-.606,1.700,.035]]})
 for(const [a,b,c,d,st] of [[.676,.985,.880,1.104,'red'],[.676,.930,.880,.980,'amber'],[.676,.872,.880,.925,'clear']])K.lens(k,T,box(a,b,c,d,.006),st,{o:.012,r:.006,rib:.02});for(const q of [1,-1])K.bezel(k,T,box(.666*q,.862,.890*q,1.114,.012),'black',{w:.007,h:.013,deep:.008})
 // Beam: a step sunk in the middle, corners swept up to the flares.
 const Z=s.dish(0,.70)-.150,L=[[.905,-1.775,.812,.660,.08],[.897,-1.960,.812,.640,.10],[.872,-2.060,.810,.606,.12],[.846,-2.100,.808,.596],[.780,-2.124,.780,.590],[.700,-2.136,.752,.580],[.36,Z+.004,.742,.560],[.340,Z,.742,.558]]
 k.on('steel',STEEL);folded(k,[...L,...L.map(([x,...r])=>[-x,...r]).reverse()].map(([x,z,...r])=>[x,z,...r]),-1)
 if(!f){k.on('black').box(.600,.010,.080,[0,.747,Z+.060],.003);k.on('steel',STEEL);for(let i=0;i<11;i++)k.box(.030,.004,.060,[-.25+i*.05,.754,Z+.060],.001);k.both(()=>{k.on('inblack').box(.110,.050,.004,[.560,.665,Z+.006],.002);k.on('clear').box(.098,.040,.010,[.560,.665,Z],.004);K.shackle(k,[.420,.600,Z-.020]);k.on('red').at([.800,.700,-2.119],[0,Math.PI-.36,0],()=>k.box(.070,.030,.010,[0,0,.004],.003))})
  k.on('frame').box(.090,.090,.16,[0,.560,Z+.07],.006);k.on('inblack').box(.056,.056,.006,[0,.560,Z-.012],.002);K.sheet(k,T,box(.40,.640,.41,.641,.001),'black',{o:.0,deep:0})}
 k.bone('hatch',()=>{ // On the sheet: handle, letters, two pressed lines.
  if(f)return;k.on('black').loft([[.022,.010],[.034,.022],[.034,.036],[.024,.048],[-.020,.048],[-.028,.026],[-.028,.004]].map(([y,o])=>[.330,.342,.470,.480].map((x,i)=>{const e=i===0||i===3?.6:1;return [x,1.180+y*e,s.dish(x,1.180)-o*e]})),{closed:true});K.script(k,s,'RANGER',-.560,1.196,.034,'silver');K.script(k,s,'XJ',.560,1.196,.030,'silver')
  for(const [y,h] of [[1.128,.006],[.900,.005]])k.faint(()=>k.on('paint').loft([[-.016,0],[-.004,h],[.006,h],[.012,0]].map(([d,o])=>Array.from({length:21},(_,i)=>{const x=lerp(-.650,.650,i/20),e=Math.min(1,(1-Math.abs(i-10)/10)*8);return [x,y+d,s.dish(x,y+d)-o*e+.0006*(1-e)]})),{closed:false,flip:true}))
  k.at(P(0,1.262,.004),[0,Math.PI,0],()=>{k.on('trim').at([0,0,0],[Q,0,0],()=>k.lathe([[.018,0],[.016,.012],[0,.014]],14));k.on('black').box(.42,.012,.012,[-.19,.012,.018],.004)})})
 // The wheel's arm: hinged at the beam's right end, latched on the left; plate and lamp ride on it.
 {const x0=.62,z=Z-.030;k.on('trim').rod([x0,.700,z+.040],[x0,.900,z+.040],.026,f?6:12);k.tube(bend([[x0,.845,z+.040],[-.40,.845,z+.020],[-.40,.760,z+.020]],.04),.022,f?5:10);k.tube(bend([[x0-.02,.760,z+.040],[.10,.780,z+.020],[.10,1.100,z+.020],[-.18,1.100,z+.020],[-.18,.845,z+.020]],.05),.019,f?5:9);k.box(.22,.20,.012,[-.04,.985,z+.006],.004);if(!f){k.on('steel');k.box(.060,.050,.050,[-.40,.758,z+.020],.006);k.rod([-.44,.780,z-.010],[-.33,.795,z-.010],.007,7);k.on('iron').at([-.04,.985,z-.002],[-Q,0,0],()=>k.lathe([[.080,-.01],[.080,.010],[0,.012]],18))}
  K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[-.040,.985,z-.120],[0,0,-1],{own:1,stays:1});K.plate(k,s,[.430,.905,z-.004],Math.PI,0,.300,.150);if(!f){k.on('trim').box(.32,.170,.006,[.430,.905,z+.004],.004);k.box(.030,.070,.012,[.430,.850,z+.018],.002);k.on('black').box(.100,.022,.034,[.430,.992,z-.004],.005);k.on('lamp').box(.080,.004,.022,[.430,.980,z-.006],.001)}}
 }
/** The tray: two rings of tube, close slats, three straps a side down to the gutters; the wheel, four cans, a wooden chest. */
function tray(k,s){
 const f=k.far,W=.628,a=-.060,b=-1.790,y=1.836,h=.118,bow=x=>.075*(1-(x/W)**2),N=f?5:9,ring=(Y,g,r)=>k.tube(round([[W+g,a+g],...(f?[]:[.42,.21,0,-.21,-.42].map(x=>[x,a+g+bow(x),.3])),[-W-g,a+g],[-W-g,b-g],[W+g,b-g]].map(([p,q,R])=>[p,q,R??.080]),.08,f?1:5).map(([p,q])=>[p,Y,q]),r,N,{closed:true});k.on('trim',0x272a2f);ring(y,.006,.0185);ring(y+h,0,.0165)
 const n=f?6:21;for(let i=0;i<n;i++){const z=lerp(a+.012,b+.045,i/(n-1));k.box(2*W-.02,.010,f?.10:.034,[0,y+.002,z],.003)}if(!f)for(const x of [-.36,0,.36])k.box(.026,.016,a-b-.02,[x,y-.012,(a+b)/2+.03],.003)
 k.both(()=>{for(const z of [-.190,-.930,-1.690])k.rod([W+.004,y,z],[W,y+h,z],.0115,f?4:8);for(const x of [.170,.470]){k.rod([x,y,b-.006],[x,y+h,b],.0105,f?4:7);k.rod([x,y,a+bow(x)+.006],[x,y+h,a+bow(x)],.0105,f?4:7)}
  for(const z of [-.200,-.770,-1.480]){const g=s.cabin(z,s.T1),R=[[W-.02,y-.006],[W+.040,y-.012],[g[0]-.004,g[1]+.070],[g[0]+.014,g[1]+.016],[g[0]+.014,g[1]-.034]];k.on('trim').loft([[-.030,0],[-.030,.012],[.030,.012],[.030,0]].map(([q,o])=>R.map(([X,Y],j)=>{const [A,B]=[R[Math.max(0,j-1)],R[Math.min(4,j+1)]],l=Math.hypot(B[0]-A[0],B[1]-A[1]);return [X-(B[1]-A[1])/l*o,Y+(B[0]-A[0])/l*o,z+q]})),{closed:true,caps:true,flip:true});if(!f){k.on('steel').at([g[0]+.026,g[1]-.006,z],[0,0,-Q],()=>k.lathe([[.011,-.004],[.011,.004],[0,.008]],8));k.on('trim')}}
  k.on('trim').box(.050,.050,.036,[.330,s.roof(.33,s.A[1][0]-.17)[1]+.022,s.A[1][0]-.17],.005)})
 K.flood(k,[[-.342,1.892,a+bow(.342)+.082],[.342,1.892,a+bow(.342)+.082]],{w:.160,h:.112})
 const Y=y+.007;K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[.050,Y+s.tw/2,-.505],[0,1,0])
 for(const [i,x,z,q] of [[0,-.388,-1.420,.02],[1,-.176,-1.440,-.03],[2,-.392,-1.655,-.02],[3,-.180,-1.670,.02]])K.jerry(k,[x,Y,z],{hex:[0x4a583c,0x435239,0x465437,0x4b5a3f][i],yaw:q,sc:.80,w:.222,d:.262})
 // The chest: boards with a lid, three webbing straps over it.
 k.at([.290,Y,-1.500],[0,.03,0],()=>{const w=.440,h=.196,d=.440;k.on('canvas',0x6b4232).box(w,h*.72,d,[0,h*.36,0],.006);k.on('canvas',0x94694c).box(w+.012,h*.27,d+.012,[0,h*.865,0],.010);if(f)return;k.on('strap',0x24211f);for(const x of [-.196,0,.196]){k.box(.030,h+.010,d+.020,[x,h/2,0],.003);k.on('steel').box(.036,.026,.006,[x,h*.55,d/2+.012],.002);k.on('strap',0x24211f)}k.on('iron').box(.052,.036,.010,[-.098,h*.72,d/2+.008],.003);k.box(.052,.036,.010,[.098,h*.72,d/2+.008],.003);for(const e of [1,-1])k.on('strap',0x24211f).tube(bend([[e*(w/2+.002),h*.42,-.058],[e*(w/2+.024),h*.42,-.052],[e*(w/2+.024),h*.42,.052],[e*(w/2+.002),h*.42,.058]],.014),.008,7)})
 if(!f){k.on('steel');k.rod([.050,Y,-.505],[.050,Y+s.tw*.80,-.505],.010,8);k.on('iron').box(.150,.020,.036,[.050,Y+s.tw*.70,-.505],.004);k.on('steel').rod([-.010,Y+s.tw*.80,-.535],[.110,Y+s.tw*.80,-.475],.009,8)}
}
