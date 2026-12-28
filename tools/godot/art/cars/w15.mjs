import * as K from './kin.mjs'
import {curve} from '../wildter/kit.mjs'
const {rect,round,lerp}=K,Q=Math.PI/2
const crease=curve([[2.10,.884],[1.895,.898],[1.41,.908],[.746,.929],[.314,.945],[-.15,.950],[-1.0,.948],[-1.56,.941],[-2.14,.927],[-2.4,.916]].reverse()),shut=curve([[2.05,.822],[1.986,.832],[1.893,.853],[1.713,.886],[1.367,.927],[1.03,.949],[.797,.959],[.60,.960],[.08,.960],[-.29,.965],[-1.1,.968],[-1.40,.974],[-1.565,.977],[-2.186,.944],[-2.34,.918]].reverse())
// Two hot pipes down from the six, joined in a flat box; one pipe on over the axle to the silencer on the right, two short tails out of that.
const hot=(k,s,g)=>{const f=k.far,y=Math.min(g.mid,g.r.fl-.02)-.05,F=s.F,ya=g.over(1)-.03,ex=-.50,ye=Math.min(ya-.02,g.r.deckY-.115),tube=(p,r=.022)=>k.on('rust').tube(K.bend(p,.08),r,f?5:9),pot=(x,yy,z,L,a,b)=>k.on('steel').loft([[-L/2-.03,.35],[-L/2,.94],[-L/2+.015,1],[L/2-.015,1],[L/2,.94],[L/2+.03,.35]].map(([d,q])=>rect(x-a*q,yy-b*q,x+a*q,yy+b*q,Math.min(a,b)*q*.6,f?1:4).map(([u,v])=>[u,v,z+d])),{caps:true,flip:true})
 for(const q of [-1,1]){tube([[q*.12,g.eng[1]-.10,g.eng[2]+.06],[q*.19,y+.03,g.eng[2]-.12],[q*.19,y,.22],[q*.19,y,-.02],[q*.035,y,-.26],[q*.035,y,-.42]]);if(!f)k.on('iron').at([q*.19,y,.18],[Q,0,0],()=>k.lathe([[.022,-.02],[.036,-.02],[.036,-.006],[.026,0],[.036,.006],[.036,.02],[.022,.02]],16))}
 pot(0,y,-.52,.26,.085,.042);tube([[0,y,-.64],[0,y,-.72],[-.10,y+.01,-.92],[-.13,ya,-F+.22],[-.16,ya,-F-.12],[ex*.75,ye,-F-.30],[ex,ye,-1.80]]);pot(ex,ye,-1.96,.28,.100,.060)
 for(const x of [ex-.045,ex+.045]){k.on('steel').tube(K.bend([[x,ye,-2.08],[x,ye-.01,-2.20],[x,.300,-2.40],[x,.292,-2.46]],.06),.019,f?6:12,{cap:false});if(!f)k.on('black').lathe([[.0175,0],[0,.0005]],12,[x,.293,-2.450],[-Q,0,0])}s.tip=[ex,.29,-2.48]}
export default {
 id:'15',brand:'Kronberg',name:'280E Touring',wb:2.80,hw:.892,R:.321,tw:.200,rr:.196,track:.744,colours:{paint:0x74313b,cloth:0x5e2029,cloth2:0x4e1a23,soft:0x26262a,hard:0x2c2c2f,liner:0xa88f78,carpet:0x4a1c22,rim:0x8d867c,pan:0x5c2029},
 nose:2.066,bow:.066,cr:.165,tf:.015,zf:1.2,tb:.03,tr:.10,cb:.05,sb:.07,yt:.800,N:1.86,shut:()=>.711,lipX:x=>K.smooth(.27,.345,x),
 rear:[[.38,-2.35],[.55,-2.365],[.74,-2.385],[.86,-2.350],[.94,-2.31]],sill:.285,lowF:.285,lowB:.385,deck:'boot',
 edge:Array.from({length:23},(_,i)=>{const z=2.05-i*.2;return [z,shut(Math.max(z,-2.34))]}),rail:[[.21,1.362],[-.05,1.374],[-.40,1.390],[-.80,1.398],[-1.10,1.388]],
 sec:[[.285,.075],[.355,.024],[.45,.010],[.62,.002],[.77,0],[.87,.003],[.96,.006]],roll:[.085,z=>shut(z)-crease(z),.055,.014],ledge:.004,mix:.09,
 peakP:1,peak:curve([[-3,0],[1.0,0],[1.15,0],[1.33,.004],[1.58,.021],[1.75,.036],[1.85,.041],[2.0,.030],[2.3,0]]),
 A:[[.668,.950],[.228,1.362]],C:[[-1.545,.985],[-1.10,1.388]],tum:.165,
 archF:[.415,.21,.750,.30],archB:[.405,.21,.690,.30,,,.01],
 doors:[{a:.752,b:-.312,b1:-.292,b2:-.318,sill:.368,hy:.865,hz:.13,mt:.030,mb:.020,r:.02},{a:-.312,a1:-.292,a2:-.318,b:-.945,b1:-1.300,b2:-1.005,turn:.52,sill:.368,hy:.875,hz:.17,mt:.030,mb:.020,r:.02,bars:[[-.880,-.903]]}],side:[],
 dome:.035,edgeH:.030,crown:.010,swell:(x,z)=>.018*(1-Math.min(1,Math.abs(x)/.40)**2)*K.smooth(.9,1.9,z),cm:.06,mouth:[rect(-.730,.596,.730,.788,.015,2)],lines:[],bulge:[{w:.13,h:.010},{w:.13,h:.010}],hl:[[.775,.020,.036,{t1:.505,z0:.75,s:.10}]],
 age:[.10,.35,.12],crust:[0x6b5a4c,.52],
 wheel:{tread:'road',rim:'cap',stuff:'rim',hub:'cap',capStuff:'rim',capHex:0x8f8a80,capN:18,dish:.20,n:0},
 under:{kind:'uni',awd:0,engine:{n:6,cover:'alloy',air:'box'},box:{auto:1,L:.55},front:{kind:'sla',drive:0,ix:.30},rear:{kind:'semi',drive:1},pipe:null,more:hot,tank:[{at:[.22,.36,-.95],size:[.34,.17,.34]},{at:[-.22,.36,-.95],size:[.34,.17,.34]}],well:[0,-1.95,.26]},
 in:{lip:.585,sz:-.297,rear:[{z:-1.0,heads:0}],cloth:'leather',cardHex:0x5c1e27,card:'leather',auto:1,tunnel:[.13,.16],pillar:'liner',visorHex:0x9a7f66,
  door:{stuff:'leather',hex:0x64222b,arm:'leather',armHex:0x5c1e27,seam:0x8d4a50},
  seat:{stuff:'leather',hex:0x6c2731,side:'leather',sideHex:0x62222b,pipes:6,seam:0xa0626a,fold:0x561c24,w:.56,back:.60,bolster:.095},benchR:{hex:0x6c2731,sideHex:0x62222b,pipes:9},
  dash:{h:.31,topHex:0x2b2b2f,stuff:'hard',hex:0x2e2e32,cluster:{w:.40,h:.150,r:.045,hood:.050,out:.055,kind:'three',R:.052,gap:.120,max:220,rev:7},jets:{},vents:[[-.735,.060,.08,.078],[-.052,.060,.08,.078],[.066,.060,.08,.078],[.735,.060,.08,.078]],trim:'inwood',trimHex:0x7d4a28,trimY:-.012,trimH:.030,
   stack:{w:.20,x:.007,y:-.034,top:-.026,panel:'inwood',hex:0x7d4a28,list:[{t:'switches',h:.034,n:4,w:.15},{t:'heater',h:.036,w:.16},{t:'radio',h:.044,w:.18}]}},
  wheel:{kind:'safe',hub:'broad',horn:1,r:.205,t:.0150,badge:.024,stuff:'soft'},mid:{w:.105,h:.215,stuff:'hard',hex:0x2a2a2d,cups:0,gear:{kind:'auto',x:0,z:.075,h:.15},transfer:null,arm:'leather',armHex:0x642430,brake:0}},
  // Walnut over the console, with the window switches and the red one of the hazard lights; the bright strip in the dash.
  within(k,s,r){if(k.far)return;const Y=z=>r.fl+.217+.015*K.clamp((z-(r.sz-.14))/(r.dz-.18-r.sz+.14),0,1),z1=r.sz-.02,z0=r.dz-.19;k.on('inwood',0x7d4a28).panel(K.rect(-.078,z1,.078,z0,.012,3),[],(x,z)=>[x,Y(z),z],{r:.001,deep:.002,flip:true});k.on('inblack');for(const [x,z] of [[-.052,-.035],[-.052,-.075],[.052,-.035],[.052,-.075]])k.box(.030,.012,.032,[x,Y(z-.06)+.003,z-.06],.003);k.on('red').box(.034,.012,.040,[0,Y(-.115)+.003,-.115],.004)},
 body(k,s){
  const M=K.front(k,s),T=M.tail,f=k.far
  // The upright radiator standing before the bonnet: a thick chromed shell, sloped back all round, in it a cross of bright bars over fine mesh.
  {const V=x=>-.040*(Math.abs(x)/.33)**1.6,ln=y=>-(y-.55)*.075,at=(x,y,o=0)=>[x,y,2.153+V(x)+ln(y)+o]
   // One outline: foot half as wide as w0, head w1 with its corner at y1, the middle risen by `top`; as many places in each.
   const X=(w0,w1,y0,y1,top,r=.02,rt=.03,p=4,n=f?3:11)=>round([[w0,y0,r],...Array.from({length:n+1},(_,i)=>{const t=1-2*i/n;return [w1*t,y1+top*(1-Math.abs(t)**p),i===0||i===n?rt:0]}),[-w0,y0,r]],0,f?1:4),I=X(.322,.322,.551,.800,.004,.008,.010)
   // Shell: from the inner frame out over the sloping forehead and cheeks, then straight back to the wings.
   const R=[[I,-.030],[I,-.002],[X(.326,.326,.547,.804,.005,.009,.011),.003],[X(.336,.337,.538,.812,.007,.012,.014),.000],[X(.341,.349,.533,.832,.034,.018,.025),-.022],[X(.345,.357,.530,.838,.052,.02,.04,3),-.050,.004],[X(.345,.357,.530,.838,.052,.02,.04,3),-.058,.003],[X(.345,.357,.530,.838,.052,.02,.04,3),-.066,-.03],[X(.345,.357,.530,.838,.052,.02,.04,3),-.17,-.05]].map(([L,o,d])=>L.map(([x,y])=>{const p=at(x,y,o);if(d!==undefined&&y>.75){const h=s.hood(x,p[2])[1];p[1]=d>0?Math.max(p[1],h+d):Math.min(p[1],h+d)}return p}))
   k.on('chrome').loft(R,{closed:true,flip:true})
   k.on('inblack').panel(K.grow(I,.004),[],(x,y)=>at(x,y,-.032),{r:0,deep:0,du:[-.3,-.2,-.1,0,.1,.2,.3],flip:false})
   if(!f){const du=Array.from({length:13},(_,i)=>lerp(-.322,.322,i/12));k.on('chrome');for(let i=1;i<4;i++){const y=lerp(.551,.803,i/4);k.loft([[-.0060,-.012],[-.0045,.000],[.0045,.000],[.0060,-.012]].map(([h,o])=>du.map(x=>at(x,y+h,o))),{closed:false})}k.loft([[-.0070,-.012],[-.005,.005],[.005,.005],[.0070,-.012]].map(([x,o])=>[.551,.64,.72,.805].map(y=>at(x,y,o))),{closed:false})
    k.on('grille',0x33363a);for(let i=1;i<54;i++){const x=lerp(-.320,.320,i/54);k.box(.0024,.250,.005,[x,.677,at(x,.677,-.024)[2]],.0007,[-.075,0,0])}for(let i=1;i<28;i++){const y=.551+.009*i;for(const q of [-1,1])k.box(.322,.0022,.004,[q*.161,y,at(.161,y,-.022)[2]],.0005,[0,q*.13,0])}
    // The maker's crown upright on its little foot.
    k.on('chrome').lathe([[.018,0],[.014,.006],[.006,.010],[.0045,.026]],12,[0,.893,2.085]);K.badge(k,'Kronberg',[0,.952,2.085],.034,{metal:'chrome'})}}
  // Either lamp: one broad glass in a bright edge, behind it a deep and a small reflector; an amber lamp wraps the corner beyond a painted post.
  const G=K.glass(M.nose,.34,.74,.56,.82,6,4),L0=[[.374,.602],[.716,.602],[.716,.782],[.374,.782]]
  K.twin(k,G,[[.366,.594,.016],[.724,.594,.016],[.724,.790,.016],[.366,.790,.016]],'black',{o:-.0275,deep:0});K.twin(k,G,L0.map(p=>[...p,.012]),'silver',{o:-.026,deep:0,hex:0x9a9a94})
  if(!f)for(const q of [1,-1]){for(const [x,w,h] of [[.608,.088,.076],[.446,.056,.066]]){const ring=(e,o)=>rect(-w*e,-h*e,w*e,h*e,Math.min(w,h)*e*.55,5).map(([a,b])=>{const p=G(q*(x+a),.692+b);return [p[0],p[1],p[2]+o]});k.on('silver',0xc9cbc6).loft([ring(1,-.010),ring(.96,-.016),ring(.80,-.024),ring(.5,-.0255)],{closed:true,flip:q<0});const p=G(q*x,.692);k.on('lamp').at([p[0],p[1],p[2]-.026],[Q,0,0],()=>k.lathe([[h*.26,-.006],[h*.25,.004],[h*.18,.010],[0,.012]],16))}
   const p=G(q*.516,.692);k.on('silver',0x8f918c).box(.007,.176,.022,[p[0],.692,p[2]-.014],.002)}
  K.lens(k,G,L0,'glass',{o:.002,r:.014,deep:.004,frame:'chrome'})
  K.lens(k,M.nose,[[.7365,.600,.010],[.830,.606,.045],[.880,.640,.050],[.880,.735,.055],[.820,.780,.045],[.7365,.784,.010]],'amber',{o:.005,rib:.030,deep:.010,frame:'black'})
  // Chromed bumper: a bright shelf, a black band let into its face, a bright foot; black caps wrap the corners as far as the wheels.
  {const P=[[0,2.196],[.12,2.193],[.244,2.182],[.40,2.164],[.55,2.139],[.68,2.107],[.775,2.066],[.800,2.050]],E=[[.788,2.058],[.826,2.022],[.862,1.968],[.886,1.905],[.900,1.838]]
   K.wrap(k,P,[[-.09,.556],[-.030,.556],[-.006,.545],[0,.530],[.001,.500],[0,.462],[-.004,.440],[-.018,.430],[-.09,.430]],'chrome');K.wrap(k,P,[[-.004,.501],[.006,.499],[.008,.493],[.008,.469],[.006,.463],[-.004,.461]],'rubber')
   const cap=(o)=>[[-.06,.552-o],[-.012,.556-o],[.002,.548],[.006,.530],[.006,.505],[.0085,.500],[.0085,.468],[.006,.462],[.004,.442],[-.010,.432],[-.06,.432]];k.both(()=>k.on('rubber').loft(E.map(([x,z],i)=>{const a=E[Math.max(0,i-1)],b=E[Math.min(E.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l,(b[0]-a[0])/l];return cap(0).map(([o,y])=>[x+n[0]*o,y,z+n[1]*o])}),{closed:true,caps:true}))
   K.plate(k,s,[0,.436,2.212],0,0,.488,.108);if(!f){k.both(()=>k.on('rubber').box(.030,.048,.022,[.292,.480,2.182],.006))}}
  // Apron under it, its slot dark behind fine bars.
  K.sweep(k,M.nose,.905,[[-.02,.440],[.018,.440],[.020,.400],[.016,.345],[.004,.308],[-.012,.290],[-.04,.288]],'paint',{y:.42,slim:.6});K.sheet(k,K.wall(M.nose,.42),[[-.52,.322,.016],[.52,.322,.016],[.60,.384,.016],[-.60,.384,.016]],'black',{o:.021,deep:.004});if(!f)for(const y of [.340,.360])K.sweep(k,M.nose,.55,[[.022,y+.003],[.028,y+.001],[.028,y-.001],[.022,y-.003]],'trim',{y:.42})
  // Boot: its lid, broad ribbed lamps in three fields, a chromed grip over the plate.
  K.lid(k,s,{y0:.585,y1:s.edge(-2.34)-.022,bone:'gate',hinge:'top',swing:-1.1,x0:-.60,x1:.60});K.boot(k,s);{const L=(a,b,c,d,st)=>K.lens(k,T,[[a,c],[b,c],[b,d],[a,d]],st,{o:.014,rib:.0135,r:.006});L(.530,.930,.804,.856,'amber');L(.530,.930,.722,.798,'red');L(.530,.700,.660,.716,'clear');L(.706,.930,.660,.716,'red');for(const q of [1,-1])K.bezel(k,T,[[.522*q,.652,.012],[.938*q,.652,.012],[.938*q,.864,.012],[.522*q,.864,.012]],'chrome',{w:.005,h:.012,deep:.006})}
  {const P=[[0,-2.488],[.30,-2.484],[.55,-2.470],[.72,-2.446],[.790,-2.418]],E=[[.780,-2.424],[.832,-2.386],[.872,-2.330],[.894,-2.262],[.902,-2.060]]
   K.wrap(k,P,[[-.10,.566],[-.030,.566],[-.006,.555],[0,.540],[.001,.510],[0,.472],[-.004,.450],[-.018,.440],[-.10,.440]],'chrome');K.wrap(k,P,[[-.004,.511],[.006,.509],[.008,.503],[.008,.479],[.006,.473],[-.004,.471]],'rubber')
   k.both(()=>k.on('rubber').loft(E.map(([x,z],i)=>{const a=E[Math.max(0,i-1)],b=E[Math.min(E.length-1,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l,(b[0]-a[0])/l];return [[-.05,.562],[-.012,.566],[.002,.558],[.006,.540],[.006,.515],[.0085,.510],[.0085,.478],[.006,.472],[.004,.452],[-.010,.442],[-.05,.442]].map(([o,y])=>[x-n[0]*o,y,z-n[1]*o])}),{closed:true,caps:true,flip:true}))}
  K.skirt(k,s,T,.86,.50,.37);k.bone('gate',()=>{K.plate(k,s,[0,.700,s.dish(0,.70)-.010],Math.PI,0,.46,.108);if(!f){k.on('chrome').box(.50,.022,.032,[0,.772,s.dish(0,.772)-.012],.007);k.both(()=>k.on('lamp').box(.045,.007,.016,[.12,.760,s.dish(0,.76)-.014],.002));k.on('chrome').at([.0,.822,s.dish(0,.822)-.002],[-Q,0,0],()=>k.lathe([[.016,-.002],[.015,.008],[0,.010]],16))}K.script(k,s,'280 E',.40,.842,.034);K.emblem(k,s,0,.868,.024)})
  // Bright lines along the flank and over the black sill, chromed frames about every pane; the wheel openings only a rolled painted lip.
  const ys=curve([[-2.3,.804],[-1.223,.788],[-.304,.775],[.742,.772],[1.841,.762],[2.03,.752]]),rib=(o,d)=>[o,z=>ys(z)+d];K.strip(k,s,1.925,-2.27,[rib(0,.0115),rib(.0085,.010),rib(.0125,.004),rib(.0125,-.002),rib(.0085,-.003),rib(0,-.003)],'chrome');K.strip(k,s,1.925,-2.27,[rib(0,-.002),rib(.0090,-.003),rib(.0105,-.007),rib(.0085,-.0125),rib(0,-.014)],'black')
  K.dlo(k,s,{chrome:'chrome'});K.fit(k,s,{panes:{chrome:'chrome'},mirror:{kind:'mod',stuff:'chrome',w:.19,h:.110,out:.13},handles:{kind:'bar'}})
  k.both(()=>{const n=f?2:12,z=i=>lerp(.985,-.93,i/n);k.on('chrome').tube(Array.from({length:n+1},(_,i)=>{const p=s.flank(...s.at(z(i),.358));return [p[0]+.003,.358,z(i)]}),.0055,f?4:6)})
  K.strip(k,s,1.0,-.94,[[-.002,.353],[.004,.350],[.004,.322],[.000,.290],[-.012,.284]],'trim',0x2c2b2b);K.flares(k,s,{stuff:'paint',prof:[[0,-.028],[-.002,.004],[.003,.0095],[.012,.0105],[.030,.008],[.042,.0035],[.048,-.002]]})
  // The rain gutter in chrome; the flat rack on four splayed clamps with three old cases, straps round them.
  if(!f)k.both(()=>k.on('chrome').tube(Array.from({length:13},(_,i)=>{const z=lerp(s.A[1][0]-.02,s.C[1][0]+.02,i/12),p=s.cabin(z,s.T1);return [p[0]+.004,p[1]+.002,p[2]]}),.0050,6))
  const Y=K.rack(k,s,{a:-.03,b:-.97,w:.525,y:1.508,h:.100,n:6,feet:0,taper:0,stuff:'chrome',r:.0085});k.both(()=>{for(const [z,d] of [[-.05,.09],[-.86,.05]]){const p=s.cabin(z+d,s.T1);k.on('black').loft([[.500,1.506,z,.016],[.540,1.494,z+d*.15,.018],[lerp(.54,p[0],.75),lerp(1.494,p[1],.72),z+d*.75,.018],[p[0]+.012,p[1]+.004,z+d,.020],[p[0]+.010,p[1]-.022,z+d,.020]].map(([x,y,q,w])=>[[x-.007,y-.004,q-w],[x+.007,y+.004,q-w],[x+.007,y+.004,q+w],[x-.007,y-.004,q+w]]),{caps:true});if(!f)k.on('chrome').box(.020,.030,.050,[p[0]+.010,p[1]-.004,z+d],.004)}})
  K.box(k,[-.22,Y,-.24],[.56,.25,.36],{hex:0x553c2d,stuff:'leather',kind:'trunk'});K.box(k,[-.20,Y,-.68],[.60,.24,.44],{hex:0x5e4231,stuff:'leather',kind:'trunk'});K.box(k,[.30,Y,-.34],[.40,.20,.52],{hex:0x64452f,stuff:'leather',kind:'trunk',yaw:.03})
 }}
