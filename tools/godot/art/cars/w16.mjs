import * as K from './kin.mjs'
const {rect,round,lerp}=K,Q=Math.PI/2
/** The old single cab of this maker; 34 is its younger face. */
export const hauler={brand:'Kuroda',wb:2.845,hw:.845,R:.375,tw:.225,rr:.205,track:.735,
 nose:2.092,rear:[[.5,-2.35],[1.2,-2.35]],sill:.50,lowF:.62,lowB:.58,cab:[-.62],deck:'bed',noquarter:1,
 edge:[[2.074,1.069],[1.5,1.13],[.819,1.188],[.145,1.208],[-.45,1.221],[-2.35,1.231]],rail:[[.505,1.73],[.086,1.764],[-.41,1.765]],
 sec:[[.50,.035],[.64,.010],[.84,0],[.96,.002],[1.14,.024]],roll:[.045,.04,.012,.018],
 A:[[.76,1.182],[.405,1.731]],C:[[-.45,1.233],[-.31,1.753]],cr:.10,tr:.05,bow:.04,sb:.06,cb:.02,lip:.05,lipY:.04,tf:.035,tb:0,tum:.105,
 archF:[.49,.29,.945,.32],archB:[.50,.30,.95,.30],nowell:[0,1],doors:[{a:.8,b:-.13,b2:-.1,sill:.55}],side:[],
 dome:.025,edgeH:.03,crown:.022,cm:.08,swell:(x,z)=>.016*K.smooth(.50,.44,Math.abs(x))*K.smooth(2.08,1.9,z)}
export const haulunder={kind:'ladder',transfer:1,rail:.40,bedpan:0,engine:{n:4,cover:'alloy',air:'round',airR:.13},front:{kind:'solid',spring:'leaf',off:-.20,drive:1},rear:{kind:'solid',spring:'leaf',leaf:.64},pipe:{x:-.24,cat:.35,muffler:-.55,tail:[-.52,.50,-2.05]},tank:{at:[.22,.41,-.45],size:[.26,.20,.62]}}
export default {id:'16',name:'Farmhand',brand:'Kuroda',wb:2.916,hw:.825,R:.384,tw:.235,rr:.226,track:.720,
 nose:2.060,cr:.115,bow:.045,tf:.017,zf:1.30,tb:0,zb:-1.2,tr:.05,lip:.100,yt:1.052,ys:.990,shut:()=>.686,crown:.026,sb:.020,cb:.02,N:1.950,
 rear:[[.5,-2.62],[1.2,-2.62]],sill:.565,lowF:.585,lowB:.60,cab:[-.225],deck:'bed',noquarter:1,
 edge:[[2.05,1.088],[1.892,1.104],[1.734,1.122],[1.517,1.149],[1.304,1.176],[1.089,1.202],[.90,1.226],[.60,1.236],[-.30,1.238]],rail:[[.545,1.722],[.36,1.742],[.16,1.758],[-.05,1.768]],
 sec:[[.555,.052],[.62,.030],[.69,.013],[.752,0],[.757,.001],[.779,.011],[.86,.009],[1.0,.008],[1.2,.008]],fold:{y:[[2.0,1.028],[.86,1.074],[-.10,1.106],[-.3,1.110]],step:.012,w:.016,top:[[2.0,.090],[1.5,.094],[1.09,.090],[.88,.066],[.70,.052],[-.3,.050]]},
 roll:[.035,.016,.012,.018],ledge:.002,tum:z=>lerp(.058,.092,Math.min(1,Math.max(0,(z+.05)/.55))),dome:.030,edgeH:.040,drip:'paint',dripO:.004,dripR:.0075,
 A:[[.905,1.226],[.560,1.720]],C:[[-.185,1.238],[-.035,1.768]],apil:.055,cm:.07,
 archP:[[[1.905,.585],...K.spline([[1.878,.625],[1.822,.725],[1.735,.822],[1.620,.888],[1.470,.912],[1.310,.911],[1.185,.884],[1.092,.812],[1.045,.705],[1.030,.600]],5).map(p=>[p[0],p[1],.004]),[1.028,.565]],null],archLip:0,archF:[.43,.30,.905,.28],archB:[.50,.30,.95,.30],nowell:[0,1],
 doors:[{a:.850,a1:.852,b:-.120,b1:-.095,b2:.060,sill:.590,hy:1.150,hz:.150,win:[[[.735,1.262,.025],[.010,1.262,.030],[.130,1.690,.035],[.575,1.668,.075]]],bars:[[.580,.553]]}],side:[],
 lines:[],hl:[[.67,.018,.030,{s:.10}],[.03,.0022,.010,{ridge:1}]],bulge:null,dv:[.60,.655,.72,.90],age:[.34,.60,.42],crust:[0x6a573f,.74],
 colours:{paint:0x6e6957,cloth:0x6f6248,soft:0x3c352a,hard:0x4b4336,liner:0x5f5644,carpet:0x4a3d2b,rim:0x6e6048,wood:0x927554,wood2:0x82674a},
 rc:.006,rcb:.006,mouth:[rect(-.728,.838,.728,1.032,.02,2)],wheel:{tread:'mud',rim:'steel',stuff:'rim',hub:'lock',dish:.30,n:6,lugN:6},
 under:{...haulunder,front:{kind:'sla',drive:1,ix:.28,spring:'coil'},more(k,s,g){K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[0,.60,-2.12],[0,-1,0])}},
 in:{sz:.165,back:-.202,card:'vinyl',cardHex:0x6a5d44,tunnel:[.18,.16],floor:'carpet',carpetHex:0x4a3d2b,mats:1,door:{stuff:'vinyl',hex:0x5e523c},
  seat:{tilt:.10,head:0,d:.47,stuff:'leather',hex:0x776a50,side:'leather',sideHex:0x665a43,pipes:5,seam:0x9b8d6e,w:.54,back:.60},
  dash:{h:.30,topHex:0x5a503f,stuff:'hard',hex:0x51483a,cluster:{w:.42,h:.145,hood:.035,out:.05,kind:'twin',max:160},vents:[[-.66,.03,.06,.06],[.64,.04,.09,.05]],stack:{w:.27,x:.02,panel:'hard',hex:0x463e32,list:[{t:'radio',h:.055},{t:'heater',h:.050},{t:'ash',h:.045}]}},
  wheel:{kind:'pad',hub:'pad',r:.203,t:.0135},mid:{box:0,gear:{ribs:6,x:.02,h:.26,z:.14},transfer:{x:-.12,h:.18,z:.10},brake:{x:.14,z:-.18}}},
 within(k,s,r){k.bone('steering',()=>{const [x,y,z]=r.wc;k.on('inblack').lathe([[0,-.016],[.013,-.012],[.019,0],[.013,.013],[0,.017]],14,[x-.135,y+.135,z-.085])})},
 body(k,s){
  const f=k.far,sg=[1,-1],M=K.front(k,s),N=M.nose,IRON=0x686c61,DARK=0x2c2d26
  // One frame of the car's own colour round lamps and grille, bright along its upper edge; everything in it stands back.
  K.sheet(k,N,[[-.735,.838],[.735,.838],[.735,1.034],[-.735,1.034]],'black',{o:-.045,deep:0})
  K.sheet(k,N,[[-.772,.822,.035],[.772,.822,.035],[.772,1.048,.035],[-.772,1.048,.035]],'paint',{o:.006,deep:.040,edge:.005,holes:[[[-.446,.843,.012],[.446,.843,.012],[.446,1.022,.012],[-.446,1.022,.012]],...sg.map(q=>[[.480*q,.843,.020],[.726*q,.843,.020],[.726*q,1.024,.020],[.480*q,1.024,.020]])]})
  if(!f)k.on('bumper').loft([[1.0405,.0055],[1.0425,.0095],[1.0485,.0100],[1.0520,.0060],[1.0520,-.004]].map(([y,o])=>Array.from({length:31},(_,i)=>{const q=lerp(-.712,.712,i/30),p=N(q,1.045),b=N(q,.99);return [p[0],y,b[2]+o]})),{closed:false})
  // The grille: a stout bar through its middle, thin ones over and under it, three uprights.
  {const G=(y,t,o,d)=>{k.on('silver',0xa09786).loft([[-t/2,-d],[-t/2,-.002],[-t/2+.002,0],[t/2-.002,0],[t/2,-.002],[t/2,-d]].map(([h,q])=>Array.from({length:f?3:13},(_,i)=>{const x=lerp(-.450,.450,i/(f?2:12)),p=N(x,y);return [x,y+h,p[2]+o+q]})),{closed:false,flip:false})};for(const [y,t,o,d] of [[.980,.010,-.012,.016],[.933,.021,-.002,.022],[.886,.010,-.012,.016],[1.0195,.007,-.010,.014],[.8455,.007,-.010,.014]])G(y,t,o,d)
   k.on('silver',0xa09786);for(const x of [-.225,0,.225]){const z=N(x,.93)[2];k.box(.011,.178,.014,[x,.933,z-.016],.002)}K.emblem?.length;K.badge(k,s.brand,[0,.933,N(0,.933)[2]+.004],.040,{metal:'silver'})}
  // Square lamps in deep pans.
  for(const q of sg){const L=[[.474,.838,.016],[.732,.838,.016],[.732,1.029,.016],[.474,1.029,.016]].map(([x,y,r])=>[x*q,y,r]);K.sheet(k,N,q>0?L:L.reverse(),'trim',{o:-.028,deep:.004})}
  K.lamp(k,M,{kind:'box',x:.606,y:.934,w:.196,h:.160,o:-.022,ring:'silver',yaw:.13,cr:.024,bez:.006,ribs:7})
  // Under it amber lamps and two long slots with rounded ends.
  K.lens(k,N,[[.500,.730],[.712,.730],[.712,.794],[.500,.794]],'amber',{o:.006,rib:.024,r:.010,frame:'black'})
  for(const q of sg){const L=[[.030*q,.734,.018],[.398*q,.734,.018],[.398*q,.776,.018],[.030*q,.776,.018]];K.sheet(k,N,q>0?L:L.slice().reverse(),'black',{o:.0012,deep:.001});if(!f){K.bezel(k,N,L,'paint',{w:.006,h:.006,deep:.002});k.on('trim').box(.34,.005,.006,[.214*q,.755,N(.2,.755)[2]+.002],.001)}}
  // The old bumper: a flat faced beam, its ends cut off slantwise, on two irons; rust where stones have hit it.
  {const plan=[[0,2.112],[.40,2.098],[.62,2.082],[.752,2.062],[.774,2.052],[.834,1.986],[.846,1.962],[.848,1.880]],prof=[[-.13,.688],[-.016,.684],[-.004,.679],[0,.669],[.001,.612],[-.001,.560],[-.006,.551],[-.018,.547],[-.13,.545]],at=(x,y,o)=>{let i=0;while(i+2<plan.length&&plan[i+1][0]<Math.abs(x))i++;const [a,b]=[plan[i],plan[i+1]],t=(Math.abs(x)-a[0])/(b[0]-a[0]);return [x,y,lerp(a[1],b[1],t)+o]}
   K.wrap(k,plan,prof,'bumper',{hex:0x978f83});k.on('black').box(1.40,.10,.004,[0,.615,1.985],.001)
   K.plate(k,s,at(0,.611,.006),0,0,.355,.118);if(!f){k.faint(()=>{for(const [x,y,w,h] of [[-.48,.60,.050,.020],[-.40,.622,.026,.012],[-.535,.575,.020,.010],[.30,.625,.034,.016],[.37,.600,.022,.022],[.335,.585,.014,.008],[.60,.640,.026,.010],[-.70,.655,.016,.010]]){k.on('rust',0x6e5238).panel(round([[x-w,y-h*.4,.006],[x-w*.2,y-h,.006],[x+w*.7,y-h*.7,.006],[x+w,y+h*.3,.006],[x+w*.2,y+h,.006],[x-w*.6,y+h*.6,.006]],0,2),[],(a,b)=>at(a,b,.0018),{r:0,deep:0,fit:.02})}})
    k.both(()=>{k.on('frame');k.box(.07,.075,.22,[.42,.575,1.955],.006);K.shackle(k,[.42,.520,2.05])});k.on('frame').box(1.15,.060,.05,[0,.520,1.90],.006)}}
  // The bonnet: slots in the scuttle, the fine line where the sheet is folded.
  K.hoodslots(k,s,.945,.135,.430,13,{len:.052,w:.011});if(!f)k.faint(()=>k.bone('hood',()=>k.on('ink',0x4a4232).tube(Array.from({length:15},(_,i)=>{const p=s.hood(lerp(-.676,.676,i/14),.900+.0);return [p[0],p[1]-.0004,p[2]+.128]}).map(([x,y,z])=>{const p=s.hood(x,z);return [x,p[1]+.0002,z]}),.0011,4)))
  K.cabback(k,s,{y0:.60})
  // The bed: four planks a side between steel posts, a deep steel channel under them, straps with their hinges.
  {const zf=-.286,zb=-2.650,w=.882,Y=.968,T=1.340,L=zf-zb,zm=(zf+zb)/2;s.bedY=Y
   k.on('frame',DARK);k.both(()=>k.box(.07,.10,L-.06,[.42,.815,zm],.008));for(const z of f?[-.6,-2.3]:[-.52,-.92,-1.32,-1.72,-2.12,-2.52])k.box(w*2-.06,.06,.05,[0,.880,z],.006)
   const n=f?1:12;for(let i=0;i<n;i++)k.on(i%3===1?'wood2':'wood').box((w*2-.02)/n-.004,.028,L-.02,[lerp(-w+.01,w-.01,(i+.5)/n),Y-.014,zm],.003)
   // The channel all round.
   const ch=[[-.05,.966],[-.004,.968],[0,.964],[.0005,.915],[0,.868],[-.004,.862],[-.05,.862]];k.on('iron',IRON);k.both(()=>k.loft([zf,zb].map(z=>ch.map(([o,y])=>[w+o,y,z])),{caps:true}));for(const [z,d] of [[zf,1],[zb,-1]])k.loft([-w,w].map(x=>ch.map(([o,y])=>[x,y,z+o*d])),{caps:true,flip:d<0})
   // One side seen from outside: x along it, its foot at 0.
   const H=T-Y,side=(len,X,strap=1)=>{const b=H/4;k.on('black').box(len-.01,H-.012,.012,[0,H/2,-.012],.001);for(let i=0;i<(f?1:4);i++)k.on(i%2?'wood2':'wood').box(len,f?H:b-.0035,.030,[0,f?H/2:b*(i+.5),-.010],.0025)
    if(strap)for(const x of X){k.on('iron',IRON).box(.046,H+.030,.009,[x,H/2-.018,.0095],.002);if(!f){k.on('steel');for(const y of [.06,.15,.24,.33])k.at([x,y,.0135],[Q,0,0],()=>k.lathe([[.0075,0],[.0065,.0035],[0,.0045]],7));k.on('iron',DARK).box(.062,.044,.030,[x,-.036,.016],.004);k.rod([x-.036,-.020,.020],[x+.036,-.020,.020],.008,8)}}}
   k.both(()=>{k.at([w-.002,Y,zm],[0,Q,0],()=>side(L-.10,[-.53,-1.16,-1.845,-2.465].map(z=>-(z-zm))))
    // Corner posts, front and rear, a latch on each.
    k.on('iron',IRON);k.box(.060,H+.106,.060,[w-.030,.862+(H+.106)/2,zf-.030],.004);k.box(.060,H+.106,.050,[w-.030,.862+(H+.106)/2,zb+.025],.004)
    if(!f)for(const z of [zf-.110,zb+.105]){k.on('steel');k.box(.012,.030,.060,[w+.012,T-.085,z],.003);k.rod([w+.020,T-.110,z+.018],[w+.020,T-.050,z+.018],.005,6);k.tube(K.bend([[w+.016,T-.085,z-.02],[w+.034,T-.085,z-.035],[w+.034,T-.120,z-.040]],.01),.004,5)}})
   // The bulkhead behind the cab: a steel frame with a dark sheet in it; the guard over it leans in to the roof.
   k.on('iron',IRON);k.box(w*2-.06,.066,.050,[0,T-.030,zf-.028],.004);k.on('iron',DARK).box(w*2-.10,H-.06,.010,[0,Y+H/2-.02,zf-.040],.001);k.on('wood2').box(w*2-.10,.045,.016,[0,T-.090,zf-.030],.002)
   k.on('iron',IRON);const P=[[.842,T-.010],[.838,1.400],[.735,1.600],[.672,1.866]],Z=zf-.034;k.both(()=>{const a=(i)=>{const p=P[Math.max(0,i-1)],q=P[Math.min(P.length-1,i+1)],l=Math.hypot(q[0]-p[0],q[1]-p[1]);return [(q[1]-p[1])/l,-(q[0]-p[0])/l]};k.loft(P.map(([x,y],i)=>{const [nx,ny]=a(i),t=.017;return [[x-nx*t,y-ny*t,Z-.034],[x+nx*t,y+ny*t,Z-.034],[x+nx*t,y+ny*t,Z+.034],[x-nx*t,y-ny*t,Z+.034]]}),{caps:true})});k.box(1.33,.052,.036,[0,1.812,Z],.004);k.box(1.46,.046,.030,[0,1.588,Z],.004)
   // The gate behind lets down.
   k.bone('hatch',()=>k.at([0,Y,zb+.002],[0,Math.PI,0],()=>side(w*2-.12,[-.62,-.21,.21,.62])));(s.hinge??={}).hatch={at:[0,Y,zb],axis:[-1,0,0],open:1.55}
   // Two bales across the bed, a shovel and a hay fork behind the guard.
   const y=Y+.001;K.bale(k,[-.105,y,-1.640],{w:.665,h:.660,d:1.170,yaw:Q,ties:3,n:2900});K.bale(k,[-.120,y,-.945],{w:.565,h:.535,d:1.140,yaw:Q,ties:3,n:2500})
   const zt=-.500;k.on('wood');k.rod([.150,1.20,zt-.10],[.118,1.880,zt+.03],.0175,f?5:10);if(!f)k.both(()=>{});k.tube(K.bend([[.118,1.870,zt+.03],[.085,1.985,zt+.035],[-.030,2.120,zt+.04]],.05),.015,f?5:9);k.tube(K.bend([[.118,1.870,zt+.03],[.140,1.985,zt+.035],[.150,2.110,zt+.04]],.05),.015,f?5:9);k.rod([-.045,2.118,zt+.04],[.168,2.112,zt+.04],.014,f?5:9)
   k.on('wood2').rod([.500,1.15,zt-.10],[.474,1.880,zt+.03],.0165,f?5:10);k.on('iron',0x2c2d2b);k.rod([.475,1.850,zt+.024],[.471,1.965,zt+.045],.0185,f?5:9,.013);if(!f){const fork=[-.135,-.0675,0,.0675,.135];k.tube(K.bend([[.336,2.030,zt+.055],[.345,1.990,zt+.052],[.400,1.962,zt+.047],[.542,1.962,zt+.047],[.597,1.990,zt+.052],[.606,2.030,zt+.055]],.03),.0075,7);for(const x of fork)k.rod([.471+x,Math.abs(x)>.1?2.02:1.962,zt+.05],[.471+x*1.03,2.215,zt+.02],.0062,6,.0030)}}
  // Angular guards round the rear wheels: a plate that leans to the cab ahead, a stay and a hanging flap behind.
  k.both(()=>{const g=(L,hex,x0=.585,x1=.878)=>k.on('iron',hex).loft([x0,x1].map(x=>[...L.map(([z,y])=>[x,y,z]),...L.slice().reverse().map(([z,y],i)=>[x,y+(i===0||i===L.length-1?0:0),z+.007])]),{caps:true,flip:false});g([[-1.150,.868],[-.940,.556]],DARK);g([[-1.955,.625],[-1.750,.868]],DARK)
   k.on('iron',IRON).tube([[.884,.866,-1.152],[.884,.553,-.942]],.0095,f?4:6);k.tube([[.884,.866,-1.746],[.884,.622,-1.950]],.0095,f?4:6);k.on('rubber').box(.290,.300,.008,[.732,.480,-1.962],.002);if(!f){k.on('steel');for(const x of [.63,.83])k.at([x,.610,-1.967],[-Q,0,0],()=>k.lathe([[.008,0],[.007,.004],[0,.005]],8));k.on('frame');for(const z of [-1.17,-1.73])k.box(.05,.06,.05,[.70,.845,z],.004)}})
  // Behind: a stout board under the bed carries the lamps, a number and the hitch.
  k.on('frame',0x4a3c2c).box(1.62,.128,.030,[0,.597,-2.590],.005);k.both(()=>{k.on('frame').box(.05,.26,.05,[.42,.72,-2.560],.005);for(const [x,c,w] of [[.735,'red',.10],[.625,'amber',.10],[.515,'clear',.10]]){k.on('black').box(w+.012,.082,.020,[x,.600,-2.612],.005);k.on(c).box(w,.068,.014,[x,.600,-2.624],.006)}if(!f){k.on('steel');for(const x of [.46,.795])k.at([x,.600,-2.606],[-Q,0,0],()=>k.lathe([[.008,0],[.007,.004],[0,.005]],8))}});K.plate(k,s,[0,.600,-2.610],Math.PI,0,.36,.090);K.hitch(k,-2.60,.50)
  // Side lamps on the wings, a plate with the name, the guard over each front wheel pressed out of the sheet.
  K.side(k,s,1.868,.998,()=>{k.on('black').box(.122,.050,.006,[0,0,0],.003);k.on('amber').box(.110,.040,.012,[0,0,.003],.005)})
  if(!f){K.side(k,s,.950,1.006,()=>{k.on('silver',0xa39d90).box(.200,.036,.006,[0,0,.001],.003)});K.sideword(k,s,'FARMHAND',.950,.9995,.0165,'ink',{lift:.0042})}
  K.flares(k,s,{stuff:'paint',only:0,prof:[[0,-.03],[-.002,.016],[.003,.024],[.010,.0265],[.034,.0245],[.062,.0165],[.098,.0040],[.108,-.004]]});K.strip(k,s,.995,-.200,[[-.004,.588],[.010,.584],[.013,.576],[.008,.566],[-.010,.560]],'paint')
  K.fit(k,s,{wipers:{x:[.50,-.03],len:.50},mirror:{kind:'arm',low:.150,stuff:'trim',w:.150,h:.205,z:.700,y:1.372,out:.180,arm:'chrome'},handles:{kind:'bar'}})
 }}
