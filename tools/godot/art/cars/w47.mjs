import * as K from './kin.mjs'
import {brick,brickunder} from './w19.mjs'
const {rect,round,lerp}=K,Q=Math.PI/2
/** The longer brick that followed: every edge ruled, a long shell on its bars. */
export default {...brick,id:'47',gateInner:'liner',name:'740 Touring',wb:2.77,hw:.862,R:.323,track:.735,colours:{paint:0x914339,cloth:0x9a453a,vinyl:0x87382f,soft:0x2a2827,hard:0x343130,hard2:0x7d332b,liner:0x8a5a50,carpet:0x3a1f1b,rim:0x6f6d69,inpaint:0x7d3e37,clad:0x47423f,trim:0x3f3c3a},
 nose:2.175,rear:[[.35,-2.44],[.74,-2.47],[.96,-2.45],[1.375,-2.06]],age:[.22,.45,.25],crust:[0x5e4c3d,.555],
 edge:[[2.13,.845],[1.4,.915],[.72,.956],[.3,.970],[-.4,.978],[-2.46,.978]],rail:[[.18,1.372],[-.3,1.412],[-1.1,1.410],[-2.02,1.378]],
 sec:[[.32,.045],[.46,.012],[.60,0],[.78,.003],[.905,.012],[.945,.026],[.972,.040]],roll:[.026,.028,.010,.016],A:[[.72,.940],[.18,1.372]],apil:.045,yt:.812,cr:.15,tr:.07,bow:.035,sb:.05,lip:.090,lipY:.028,tf:.035,tb:.03,tum:.175,dome:.030,edgeH:.040,crown:.008,rake:[[.32,-.04],[.52,0],[.80,-.045]],shut:z=>lerp(.672,.708,(2.13-z)/1.4),
 archF:[.405,.24,.700,.24],archB:[.405,.24,.690,.24],doors:[{a:.770,a1:.745,b:-.315,b1:-.205,b2:-.245,turn:.925,sill:.375,hy:.878,hz:.053,mt:.034,mb:.040,rt:.02,r:.018},{a:-.315,a1:-.205,a2:-.245,b:-1.280,b1:-1.165,b2:-1.030,turn:.925,sill:.375,hy:.884,hz:.045,mt:.034,mb:.040,rt:.02,r:.018,bars:[[-.833,-.809]]}],side:[[[-1.205,1.035,.02],[-1.085,1.362,.03],[-1.880,1.340,.04],[-2.100,1.038,.03]]],
 hl:[[.720,.006,.014,{t1:.535}]],swell:(x,z)=>.005*K.smooth(.05,-.05,Math.abs(x)-lerp(.36,.51,(2.13-z)/1.4))*K.smooth(2.15,1.95,z),drip:'chrome',mouth:[rect(-.815,.602,.815,.798,.012,1)],filler:{side:-1,z:-1.900,y:.866,w:.145,h:.125,r:.035},
 wheel:{tread:'road',rim:'cap',stuff:'rim',hex:0x8d8472,hub:'cap',capStuff:'alloy',capHex:0x8b8578,capN:10,dish:.22,n:14},
 under:{...brickunder,pan:'pan',engine:{n:4,cover:'red',air:'box'},pipe:{x:-.10,cat:.60,muffler:-.30,rear:-2.06,tail:[-.50,.28,-2.46],two:1},tank:[{at:[.25,.315,-.90],size:[.36,.14,.34]},{at:[-.25,.315,-.90],size:[.36,.14,.34]},{at:[.46,.36,-2.12],size:[.22,.18,.32]}],well:[0,-2.06,.27]},
 in:{sz:-0.283,rear:[{z:-1.0,heads:[-.38,.38]}],card:'vinyl',cardHex:0x87382f,tunnel:[.15,.19],pillar:'liner',visorHex:0x84564c,door:{stuff:'leather',hex:0x91413a,arm:'vinyl',armHex:0x6f2d26},
  seat:{stuff:'leather',hex:0xa24a3e,side:'leather',sideHex:0x8f3f35,pipes:4,seam:0xcf8b7a,fold:0x6b2c25,w:.54,back:.62},
  dash:{h:.32,topHex:0x353231,stuff:'hard2',hex:0x7d332b,cluster:{w:.44,h:.150,hood:.05,out:.05,kind:'wide',max:220,stuff:'hard',hex:0x2c2a29},vents:[[-.66,.045,.09,.06],[.66,.055,.09,.06]],glove:[.26,-.150,.74,-.005],
   list:[{t:'vents',x:.10,y:.105,w:.23,h:.062}],stack:{w:.26,x:.02,y:.055,panel:'hard',hex:0x2b2928,list:[{t:'heater',h:.052,dials:1},{t:'radio',h:.050},{t:'deck',h:.044},{t:'cubby',h:.036}]}},
  wheel:{kind:'t4',spokes:4,hub:'pad',r:.198,t:.0145},mid:{w:.120,h:.22,stuff:'hard',hex:0x322f2e,gear:{boot:'leather',x:.01,h:.17},transfer:null,arm:'leather',armHex:0x9a453a,brake:{x:.045},cups:0}},
 body(k,s){
  const f=k.far,M=K.front(k,s),T=M.tail,N=M.nose,sg=[1,-1],z1=N(0,.70)[2]+.030,G=(x,y,o=0)=>[x,y,z1+(.70-y)*.20+o]
  // The grille leans back in its bright frame: a comb of upright bars, the slanting band, the square shield.
  const L=rect(-.348,.598,.348,.806,.008,f?1:3),I=rect(-.318,.611,.318,.792,.004,f?1:2),P=(o=0)=>(x,y)=>G(x,y,o)
  k.on('black').panel(I,[],P(-.034),{r:0,deep:0});k.on('chrome').panel(L,[I],P(),{r:.005,deep:.05})
  if(!f){k.on('silver',0x8f8c84);for(let i=0;i<33;i++){const x=lerp(-.311,.311,i/32);k.loft([[-.0030,-.024],[-.0020,-.004],[.0020,-.004],[.0030,-.024]].map(([d,o])=>[G(x+d,.612,o),G(x+d,.791,o)]),{closed:false,flip:true})}k.on('iron').box(.632,.006,.006,G(0,.700,-.016),.001)}
  for(const [a,b] of [[-.198,-.056],[.056,.198]]){const y=x=>.700+x*.425;k.on('silver').loft([[-.0095,-.012],[-.0095,.001],[-.004,.004],[.004,.004],[.0095,.001],[.0095,-.012]].map(([d,o])=>[a,b].map(x=>G(x-d*.39,y(x)+d*.92,o))),{closed:false,flip:false})}
  k.on('silver',0x9a978c).at(G(0,.700,-.006),[-.196,0,0],()=>k.plate(rect(-.045,-.043,.045,.043,.007,f?1:3),[],{deep:.012,r:.003}));K.badge(k,'Haldor',G(0,.700,.008),.034)
  // One broad square lamp a side, the turn lamp clear over amber round the corner.
  K.lamp(k,M,{kind:'box',x:.508,y:.708,w:.306,h:.170,o:-.002,ribs:9,ring:'silver',yaw:.05,cr:.012,bez:.006});if(!f)for(const q of sg){const p=N(.508*q,.708);k.at([p[0],p[1],p[2]+.006],[0,.05*q,0],()=>{k.on('silver',0xb9b7b0).panel(rect(-.150,-.082,.150,.082,.01,3),[rect(-.122,-.060,.122,.060,.012,3)],(u,v)=>[u,v,.002+.010*(1-(u/.153)**2)*(1-(v/.085)**2)],{r:.002,deep:.004,du:[-.09,0,.09]})})}
  for(const [a,b,st] of [[.712,.796,'clear'],[.620,.709,'amber']])K.lens(k,N,[[.676,a,.006],[.864,a,.010],[.856,b,.014],[.676,b,.006]],st,{o:.005,rib:.022,frame:'black'})
  // The bumper in two bands with a groove between, worn pale along its top; the apron below with its slot.
  const B=[[-.12,.608],[-.050,.607],[-.016,.598],[0,.580],[0,.558],[-.009,.552],[-.009,.544],[0,.538],[-.002,.506],[-.014,.492],[-.12,.490]],A=[[-.12,.498],[-.026,.492],[-.016,.474],[-.020,.410],[-.042,.350],[-.076,.326],[-.14,.322]],FB=[[0,2.330],[.30,2.320],[.56,2.290],[.704,2.250],[.800,2.150],[.850,1.940],[.872,1.735]],W=x=>{const a=Math.abs(x),i=Math.max(1,FB.findIndex(p=>p[0]>=a)),[p,q]=[FB[i-1],FB[i]];return lerp(p[1],q[1],(a-p[0])/(q[0]-p[0]))}
  K.wrap(k,FB,B,'trim');K.wrap(k,FB,A,'paint')
  if(!f){const m=(x,y)=>[x,y,W(x)],sl=[[-.490,.415,.018],[.490,.415,.018],[.500,.456,.012],[-.500,.456,.012]];K.sheet(k,m,sl,'black',{o:-.0165,deep:.001});K.bezel(k,m,sl,'paint',{w:.007,h:-.010,deep:.022});k.on('trim');for(const x of [-.25,.25])k.box(.010,.036,.012,[x,.435,W(x)-.016],.002);for(const q of sg)for(const x of [.300,.660])k.on('ink').box(.0035,.112,.004,[x*q,.549,W(x)-.0005],.001)}
  K.plate(k,s,[0,.503,W(0)+.008],0,0,.454,.106)
  // The tail: tall lamps in five fields up to the belt, the wide gate, the same bumper.
  K.lid(k,s,{y0:.605,y1:1.352,win:{y0:.998,y1:1.312,in:.030,r:.045}});for(const [a,b,st] of [[.905,.968,'red'],[.846,.901,'amber'],[.787,.842,'clear'],[.700,.783,'red']])K.lens(k,T,[[.655,a],[.852,a],[.852,b],[.655,b]],st,{o:.012,rib:.024,r:.006});for(const q of sg)K.bezel(k,T,[[.648*q,.692,.010],[.858*q,.692,.010],[.858*q,.976,.010],[.648*q,.976,.010]],'black',{w:.006,h:.012,deep:.006})
  const RB=[[0,-2.570],[.32,-2.564],[.62,-2.546],[.780,-2.522],[.858,-2.450],[.876,-2.370],[.880,-2.310]];K.wrap(k,RB,B,'trim');K.wrap(k,RB,A.map(([o,y])=>[o,y+.030]),'paint');K.skirt(k,s,T,.80,.42,.35)
  k.bone('hatch',()=>{const D=(x,y,o=0)=>[x,y,s.dish(x,y)-o];K.plate(k,s,D(0,.745,.010),Math.PI,0,.46,.105);K.script(k,s,'740',.50,.912,.032);K.script(k,s,'HALDOR',-.47,.912,.026,'chrome');if(f)return
   K.bezel(k,T,[[-.300,.672,.02],[.300,.672,.02],[.300,.836,.02],[-.300,.836,.02]],'paint',{w:.008,h:.004,deep:.002});k.on('chrome').box(.520,.022,.020,D(0,.848,.008),.006);k.both(()=>k.on('lamp').box(.05,.008,.016,D(.12,.830,.012),.002));k.on('black').box(.150,.034,.016,D(0,.883,.004),.006)
   k.on('black').at(D(0,.972,.002),[-Q,0,0],()=>k.lathe([[.018,-.002],[.017,.022],[0,.025]],14));k.tube([D(0,.972,.026),D(-.16,1.030,.030),D(-.28,1.068,.026)],.006,6);k.tube([D(-.03,1.030,.016),D(-.25,1.056,.018),D(-.44,1.082,.016)],.0055,6);k.on('red').box(.20,.018,.018,D(0,1.333,.010),.005)})
  // Along the side: the rubber moulding with its groove, the sill's lip, dull arches, one faint crease ahead of the wheel.
  const U=[[-.002,.605],[.011,.602],[.017,.592],[.017,.579],[.012,.576],[.012,.571],[.017,.568],[.016,.551],[.010,.543],[-.002,.541]];K.strip(k,s,.955,-.950,U,'trim',0x474946);K.strip(k,s,-1.815,-2.330,U,'trim',0x474946);K.strip(k,s,.955,-.955,[[-.002,.392],[.012,.386],[.017,.368],[.010,.350],[-.02,.340]],'paint');K.strip(k,s,2.020,1.800,[[-.002,.733],[.0045,.728],[.004,.722],[-.002,.717]],'paint')
  K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.003,.022],[.006,.032],[.068,.034],[.098,.024],[.108,.010],[.111,-.004]]});K.flaps(k,s,[0,1],{y0:.15,y1:.36,w:.20})
  K.dlo(k,s,{});K.fit(k,s,{panes:{chrome:'chrome',fat:1.9},wipers:{x:[.62,.09],len:.60},mirror:{kind:'mod',stuff:'paint',w:.215,h:.128,out:.142,z:.650,y:1.052},handles:null});K.hoodslots(k,s,.805,.115,.365,13,{len:.062,w:.010})
  s.doors.forEach((d,i)=>K.side(k,s,i?-1.120:-.150,i?.884:.868,()=>{const p=()=>{k.on('ink').box(.205,.036,.006,[0,-.003,.000],.008);k.on('chrome').box(.196,.020,.020,[0,.007,.010],.007);k.on('black').box(.190,.012,.012,[0,-.012,.006],.003);if(!i&&!f)k.on('steel').at([-.050,-.062,.001],[Q,0,0],()=>k.lathe([[.012,-.001],[.011,.004],[.004,.005],[0,.003]],14))};i?p():k.bone('doorL',p)}))
  // Two flat rails that run down into the roof at both ends, a foot between, bars across, the long shell on them.
  const x0=.505,H=z=>s.roof(x0,z)[1],zs=[-.225,-.265,-.420,-.470,-.90,-1.36,-1.740,-1.790,-1.905,-1.945],up=[-.004,.012,.062,.074,.078,.078,.074,.062,.012,-.004]
  k.both(()=>{k.on('alloy',0x9b9d9e).loft(zs.map((z,i)=>[[-.021,-.013],[-.021,.008],[-.014,.014],[.014,.014],[.021,.008],[.021,-.013]].map(([d,o])=>{const y=H(z)+up[i],E=i<2||i>7;return [x0+d,y+(E?Math.max(o,0):o),z+(E?0:o*(i<4?.8:i>5?-.8:0))]})),{closed:true,caps:true,flip:false});k.box(.030,.076,.070,[x0,H(-1.12)+.030,-1.12],.010);if(!f)k.on('black').box(.050,.008,.090,[x0,H(-1.12)+.002,-1.12],.003)})
  for(const z of [-.90,-1.72])k.on('alloy',0xa3a4a3).box(2*x0+.02,.020,.040,[0,H(z)+.086,z],.007)
  shell(k,[.05,H(-1)+.048,.025])
 }}
/** The box on the roof, cut like a stone: a dark tray, the flange all round, a lid of flat facets with two grooves over it. */
export function shell(k,p,{hex=0x857a68,low=0x463a31}={}){
 const f=k.far,[X,Y,Z]=p,R=[[.165,-.505],[.362,-.640],[.402,-1.250],[.402,-1.960],[.345,-2.160],[.165,-2.235]],C=[[.165,-.965],[.300,-1.030],[.325,-1.300],[.325,-1.900],[.290,-2.030],[.165,-2.075]],top=x=>Y+.317+.008*(1-Math.max(0,(Math.abs(x-X)-.165)/.16)),mix=(t,b=0)=>R.map(([x,z],i)=>[lerp(x,C[i][0],t)+b,lerp(z,C[i][1],t)])
 const full=(L,y,g=0)=>[...L.map(([x,z])=>[X+x-g,z>-1.3?z-g:z+g]),...L.map(([x,z])=>[X-x+g,z>-1.3?z-g:z+g]).reverse()].map(([x,z])=>[x,typeof y==='function'?y(x):y,z+Z])
 // Every facet by itself: no light runs over an edge.
 const cut=(...L)=>{for(let i=0;i+1<L.length;i++)L[i].forEach((a,j)=>{const m=(j+1)%L[i].length;k.g++;k.quad(a,L[i][m],L[i+1][m],L[i+1][j])})}
 k.on('plate',low);cut(full(R,Y,.085),full(R,Y+.020,.050),full(R,Y+.127,.020));k.panel(full(R,Y,.085).map(q=>[q[0],q[2]]),[],(x,z)=>[x,Y,z],{r:0,deep:0,flip:true})
 k.on('plate',0x92866f);cut(full(R,Y+.123,.022),full(R,Y+.125,-.004),full(R,Y+.133,-.010),full(R,Y+.166,-.010),full(R,Y+.178,-.002),full(R,Y+.183,.010))
 k.on('plate',hex);cut(full(R,Y+.181,.010),full(mix(.28,.006),Y+.247),full(C,top));for(let i=0;i+1<C.length;i++){const w=j=>[C[j][0]+.004,.165,.128,-.128,-.165,-C[j][0]-.004].map(x=>[X+x,top(X+x),C[j][1]+Z]),a=w(i),b=w(i+1);for(let j=0;j<5;j++){k.g++;k.quad(a[j],b[j],b[j+1],a[j+1])}}if(f)return
 // Grooves with their dark seal, latches with a pressed hollow, hinges behind.
 for(const q of [1,-1]){const x=X+.147*q;k.on('ink',0x2a2622).tube([[x,.185,-.515],[x,.248,-.636],[x,.326,-.965],[x,.326,-1.5],[x,.326,-2.075],[x,.248,-2.190],[x,.185,-2.226]].map(([a,b,c])=>[a,Y+b,c+Z]),.0052,5)
  for(const z of [-1.060,-1.700]){const u=z>-1.25?lerp(.362,.402,(-.640-z)/.61):.402;k.on('ink',0x2f2b27);const V=[[u-.016,.095],[u+.014,.127],[u+.014,.172],[u-.008,.190],[u-.018,.249],[u-.076,.319]];k.loft([[-.013,0],[-.010,.005],[.010,.005],[.013,0]].map(([d,o])=>V.map(([a,b])=>[X+(a+o)*q,Y+b+o*.5,z+d+Z])),{closed:false,flip:q<0});k.on('black').box(.016,.040,.050,[X+(u+.014)*q,Y+.150,z+Z],.005)}}
 k.on('black').box(.090,.024,.014,[X,Y+.150,-.497+Z],.005)
}
