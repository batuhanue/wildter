import * as K from './kin.mjs'
const {rect,round,lerp}=K
/** The new double cab; 49 is its brother. */
export const cab={brand:'Ironwood',wb:3.27,hw:.965,R:.415,tw:.270,rr:.225,track:.82,
 nose:2.52,rear:[[.5,-2.84],[1.32,-2.84]],sill:.54,lowF:.52,lowB:.66,cab:[-1.16],deck:'bed',
 edge:[[2.45,1.19],[1.9,1.225],[1.0,1.26],[0,1.275],[-1.2,1.295],[-2.8,1.30]],rail:[[.28,1.80],[-.35,1.835],[-1.08,1.81]],
 sec:[[.54,.045],[.72,.012],[.94,0],[1.10,.004],[1.30,.026]],roll:[.08,.075,.014,.018],
 A:[[1.12,1.255],[.26,1.80]],C:[[-1.16,1.305],[-.98,1.785]],cr:.20,tr:.05,bow:.09,sb:.10,cb:.03,lip:.10,lipY:.08,tf:.05,tb:.0,tum:.16,ledge:.008,rake:[[.52,-.10],[.72,-.02],[.90,0],[1.10,-.02],[1.2,-.05]],
 archF:[.54,.32,1.02,.34],archB:[.54,.32,1.01,.34],
 doors:[{a:.94,a1:.98,b:-.16,b2:-.13,sill:.60,hy:1.10},{a:-.16,a2:-.13,b:-1.06,b1:-1.08,b2:-1.0,sill:.60,hy:1.12}],side:[],apil:.045,m:.03,
 dome:.03,edgeH:.025,crown:.03,swell:(x,z)=>.026*K.smooth(.62,.52,Math.abs(x))*K.smooth(2.4,2.2,z),cm:.09,cr2:.04}
export const cabunder={kind:'ladder',transfer:1,rail:.43,engine:{type:'V',n:6,diesel:1,cover:'cover',air:'cover'},box:{auto:1,L:.62},front:{kind:'sla',drive:'4',spring:'coil',ix:.28},rear:{kind:'solid',spring:'leaf',leaf:.72},pipe:{x:.27,cat:.60,muffler:-.70,tail:[.55,.52,-2.62],two:1},tank:{at:[-.26,.44,-.62],size:[.28,.22,.90]},
 more(k,s,g){K.loose(k,{R:s.R-.02,tw:s.tw,rr:s.rr,...s.wheel,stuff:'steel',rim:'steel'},[0,.66,-2.30],[0,-1,0]);K.shield(k,[-.36,2.22,.36,1.72],.56,{stuff:'steel',holes:0});K.shield(k,[-.40,-.15,-.12,-1.05],.47,{holes:4})}}
export const cabin=(o={})=>({sz:.03,back:-1.08,rear:[{z:-.72,heads:[-.42,.42],w:1.44,tilt:.14}],auto:1,card:'soft',cardHex:0x33363b,pod:1,tunnel:[.16,.18],door:{mod:1,trim:'insilver',stuff:'cloth'},
 dash:{h:.34,bow:.05,topHex:0x35383c,stuff:'hard',hex:0x2e3034,cluster:{w:.38,h:.155,hood:.05,out:.04,kind:'mod',max:240,rev:6,ring:'inchrome',r:.05},vents:[[-.72,.03,.08,.10],[.78,.03,.08,.10]],trim:'insilver',trimY:-.03,trimH:.016,stack:{w:.29,x:.02,y:.165,panel:'hard',hex:0x25272a,list:[{t:'screen',h:.145,sw:.78},{t:'heater',h:.055,dials:1},{t:'switches',h:.030,n:7,lit:[2]}]}},
 wheel:{kind:'air',hub:'round',hr:.062,r:.195,trim:'insilver'},mid:{w:.145,h:.27,hex:0x2e3034,gear:{kind:'auto',x:.03,h:.18},transfer:null,cups:1,arm:'leather',brake:0},...o})
export default {...cab,id:'12',name:'Ridge Sport',colours:{paint:0x5a7488,cloth:0x4d6a80,soft:0x2d3034,hard:0x34373b,liner:0x5f7384,clad:0x35383b},
 wheel:{tread:'mud',rim:'split',stuff:'black',hex:0x26282a,N:6,n:6,dish:.40,hub:'cap',capStuff:'black',sw:.30},under:cabunder,
 in:cabin({seat:{stuff:'leather',hex:0x4d6a80,side:'leather',sideHex:0x3d5668,seam:0xa9bccb,fold:0x32485a,pipes:1,w:.54,back:.66,bolster:.10}}),
 body(k,s){
  const M=K.front(k,s),T=M.tail,m=K.raised(M.nose,0)
  // A closed face in the car's colour, its frame dark, a slot for the winch line in the middle.
  k.on('clad').panel(round([[-.60,.80,.05],[.60,.80,.05],[.66,.95,.05],[.62,1.10,.04],[-.62,1.10,.04],[-.66,.95,.05]],0,k.far?1:4),[round([[-.56,.83,.04],[.56,.83,.04],[.615,.95,.05],[.58,1.07,.03],[-.58,1.07,.03],[-.615,.95,.05]],0,k.far?1:4)],K.raised(M.nose,.016),{du:K.range(-.7,.7,.1),r:.004,deep:.018});k.on('paint').panel(round([[-.56,.83,.04],[.56,.83,.04],[.615,.95,.05],[.58,1.07,.03],[-.58,1.07,.03],[-.615,.95,.05]],0,k.far?1:4),[],K.raised(M.nose,.008),{du:K.range(-.7,.7,.1),r:.004,deep:.010})
  k.on('black').panel(rect(-.115,1.0,.115,1.045,.012,3),[],K.raised(M.nose,.012),{r:.003,deep:.004});K.word(k,'IRONWOOD',K.add(M.nose(0,.945),[0,0,.010]),.05,'silver',{deep:.004,gap:.6})
  const L=[[.70,.86,.04],[.98,.89,.04],[1.10,1.02,.03],[1.12,1.13,.02],[.90,1.115,.04],[.69,1.09,.03]];K.cover(k,s,M,L,{back:'black',things:[{x:.93,y:1.02,w:.02,h:.02,lens:'black',strip:[[.96,.90],[.735,.885],[.725,1.065],[.90,1.092],[1.05,1.10]],sr:.012},{x:.82,y:.985,r:.036},{x:.92,y:1.005,r:.032}]})
  K.sweep(k,M.nose,1.12,[[-.02,.80],[.05,.79],[.075,.75],[.07,.62],[.03,.54],[-.04,.53]],'clad',{y:.70});K.sweep(k,M.nose,.62,[[.05,.745],[.095,.735],[.10,.62],[.07,.545],[.02,.545]],'steel',{y:.70});k.on('black').box(.62,.075,.02,[0,.685,s.nose+.098],.008);K.plate(k,s,[0,.70,s.nose+.112],0,0,.42,.10);for(const q of [1,-1]){const p=M.nose(.80*q,.68);K.lamps(k,[[p[0],p[1],p[2]+.075]],{r:.035,cage:0})}
  K.cabback(k,s,{y0:.80});K.tub(k,s,{y:.80,lining:'cover',cap:'trim',gate:{y0:.77,y1:1.295}});k.on('cover').box(1.62,.022,1.52,[0,1.322,-2.03],.008);if(!k.far)for(const z of [-1.55,-2.05,-2.55])k.box(1.60,.012,.03,[0,1.335,z],.004)
  k.bone('hatch',()=>{k.on('black').box(.20,.055,.02,[0,1.18,s.dish(0,1.18)-.006],.008);K.word(k,'RIDGE SPORT',[0,.98,s.dish(0,.98)-.004],.075,'clad',{rot:[0,Math.PI,0],deep:.005})});K.rearlamp(k,M,.775,.90,[[1.10,1.26,'red'],[1.04,1.095,'clear'],[.95,1.035,'red']],{frame:'black'})
  K.sweep(k,T,1.02,[[0,.79],[.14,.78],[.16,.75],[.155,.65],[.12,.61],[0,.61]],'clad',{y:.78});K.plate(k,s,[0,.70,-3.01],Math.PI,0,.36,.09);K.hitch(k,-2.95,.56)
  K.hoop(k,s,{z:-1.27,x:.80,y0:1.31,y1:1.93,back:.95,r:.036,stuff:'clad',lean:.06});K.hoop(k,s,{z:-1.36,x:.76,y0:1.31,y1:1.89,back:0,r:.026,stuff:'clad',lean:.06});K.flood(k,[[-.32,2.005,-1.31],[.32,2.005,-1.31]],{w:.13,h:.085})
  K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.004,.032],[.006,.046],[.055,.042],[.085,.018],[.092,-.004]]});K.steps(k,s,{kind:'board',y:.50,out:.02,a:.90,b:-1.02,stuff:'clad'});K.strip(k,s,.94,-1.08,[[0,.70],[.012,.695],[.012,.625],[-.01,.61]],'clad');K.sideword(k,s,'V6 TD',1.02,1.06,.035,'silver')
  K.fit(k,s,{wipers:{x:[.60,-.10],len:.56},mirror:{kind:'mod',stuff:'paint',w:.23,h:.16,out:.17},handles:{kind:'mod',stuff:'paint'}});K.rails(k,s,.05,-.85,{solid:1})
 }}
