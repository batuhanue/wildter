import * as K from './kin.mjs'
import {golf} from './w03.mjs'
import {golfunder,golfin} from './w13.mjs'
const {rect,lerp}=K
/** The first of the line: flat planes, round eyes, black arches. */
export default {...golf,id:'48',gateInner:'liner',name:'Scout 82',wb:2.40,hw:.812,R:.290,tw:.180,rr:.172,track:.700,colours:{paint:0xc4952c,cloth:0x625c50,soft:0x2a2a2b,hard:0x333436,liner:0x9c9280,carpet:0x232425,rim:0x7f8283,inpaint:0xb0852a,clad:0x34373a,pan:0x8a7448},
 nose:1.828,rear:[[.33,-1.82],[.78,-1.825],[.869,-1.8],[1.48,-1.14]],sill:.29,lowF:.30,lowB:.32,
 edge:[[1.811,.756],[1.384,.842],[.706,.91],[.02,.904],[-.936,.904],[-1.78,.895]],rail:[[.34,1.385],[.01,1.419],[-.589,1.442],[-1.137,1.433]],
 sec:[[.29,.040],[.41,.012],[.57,0],[.75,.003],[.92,.022]],roll:[.030,.032,.010,.018],A:[[.74,.899],[.28,1.384]],cr:.085,tr:.07,bow:.028,sb:.05,lip:.038,lipY:.032,tf:.035,tb:.03,tum:0.143,
 archF:[.345,.190,.610,.24],archB:[.345,.190,.605,.24],doors:[{a:.705,b:-.29,b2:-.24,sill:.345,hy:.777}],side:[[[-.353,.937,.03],[-.25,1.363,.035],[-.872,1.37,.07],[-1.208,.947,.045]]],dv:[.55,.63,.31,.42],
 swell:(x,z)=>.010*K.smooth(.44,.38,Math.abs(x))*K.smooth(1.86,1.5,z),mouth:[rect(-.665,.590,.665,.745,.012,1)],wheel:{tread:'road',rim:'steel',stuff:'rim',hub:'cap',capStuff:'black',dish:.24,n:12},
 under:{...golfunder,pipe:{x:.05,cat:.50,muffler:-.05,rear:-1.44,tail:[-.40,.25,-1.82]},tank:[{at:[.23,.315,-.36],size:[.34,.10,.40],stuff:'steel',hex:0x8f7d5a},{at:[.14,.32,-.80],size:[.52,.17,.32]}],well:[.10,-1.46,.24]},
 in:golfin({sz:-0.185,rear:[{z:-.74,heads:0,w:1.06}],card:'hard',cardHex:0x3a3a39,pillar:'inpaint',door:{stuff:'cloth',hex:0x55503f},seat:{stuff:'cloth',hex:0x6b6452,side:'cloth',sideHex:0x57513f,fold:0x443f32,pipes:1,seam:0x8f8770,w:.50,back:.60},
  dash:{h:.29,topHex:0x2f3031,stuff:'hard',hex:0x353638,cluster:{w:.38,h:.140,hood:.035,out:.045,kind:'twin',max:220,r:.052},vents:[[-.62,.045,.08,.045],[.60,.045,.09,.05]],stack:{w:.24,x:.015,y:.115,panel:'hard',hex:0x292a2c,list:[{t:'radio',h:.050},{t:'deck',h:.042},{t:'vents',h:.052},{t:'knobs',h:.032,n:4}]}},
  wheel:{kind:'two',hub:'pad',r:.186,t:.0140,badge:.022},mid:{w:.115,h:.17,hex:0x303133,gear:{boot:'soft',h:.19,x:.01},transfer:null,brake:{x:.04}}}),
 within(k,s,r){if(k.far)return
  // Two small dials and the ash drawer in the console's upright face.
  const z=r.dz-.035,y=r.dy-.26;k.on('hard',0x2e2f31).box(.20,.20,.10,[0,y-.02,z+.055],.010);k.on('inblack').box(.17,.060,.008,[0,y+.035,z+.004],.003);for(const q of [-.042,.042])k.at([q,y+.035,z-.001],[-Math.PI/2,0,0],()=>{k.on('inchrome').lathe([[.025,0],[.026,.004],[.023,.007]],20);k.on('dial').lathe([[.023,.003],[0,.003]],20);k.on('needle').box(.002,.0012,.018,[0,.0045,.004],.0004,[0,q>0?.8:-.5,0])});k.on('hard2').box(.16,.055,.008,[0,y-.050,z+.003],.004)},
 body(k,s){const f=k.far,M=K.front(k,s),T=M.tail
  K.grille(k,s,M,{x0:-.655,x1:.655,y0:.598,y1:.738,n:7,t:.007,badge:.046,bo:.018,d:.020,stuff:'grille',frame:'black'});K.lamp(k,M,{kind:'round',x:.545,y:.668,r:.070,o:-.006,ring:'black'})
  K.sweep(k,M.nose,1.06,[[-.02,.560],[.070,.557],[.098,.540],[.100,.455],[.078,.435],[-.02,.435]],'trim',{y:.52});K.sweep(k,M.nose,.88,[[-.01,.440],[.035,.435],[.045,.36],[.02,.285],[-.03,.275]],'paint',{y:.42});K.grille(k,s,{nose:K.raised(M.nose,.046)},{x0:-.40,x1:.40,y0:.355,y1:.415,n:3,t:.008,d:.004,stuff:'black'});K.plate(k,s,[0,.500,s.nose+.110],0,0,.40,.090);for(const q of [1,-1]){const p=M.nose(.56*q,.50);k.on('amber').box(.150,.040,.012,[p[0],p[1],p[2]+.102],.004,[0,q*.10,0])}K.side(k,s,1.52,.60,()=>k.on('amber').box(.070,.028,.010,[0,0,.002],.003))
  if(!f)k.bone('hood',()=>{k.on('black');for(let i=0;i<9;i++){const x=.12+i*.030;k.box(.018,.005,.110,[x,s.hood(x,.98)[1]+.001,.98],.002)}})
  K.lid(k,s,{y0:.585,y1:1.375,win:{y0:.985,y1:1.310,m:.06}});K.rearlamp(k,M,.50,.775,[[.785,.850,'amber'],[.690,.780,'red'],[.630,.685,'clear']],{rib:.022,frame:'black'});K.sweep(k,T,1.04,[[-.02,.565],[.070,.562],[.098,.545],[.100,.460],[.078,.440],[-.02,.440]],'trim',{y:.52});K.skirt(k,s,T,.82,.46,.31);K.plate(k,s,[0,.700,s.dish(0,.700)-.008],Math.PI);k.bone('hatch',()=>{K.emblem(k,s,0,.880,.040);K.script(k,s,'SCOUT 82',.44,.885,.024);k.on('black').box(.12,.03,.02,[0,.810,s.dish(0,.810)-.008],.006)})
  // Black arches and the black band low along the sill.
  K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.002,.030],[.006,.038],[.026,.034],[.038,.012],[.042,-.004]]});K.strip(k,s,s.F-.36,-s.F+.36,[[0,.420],[.012,.416],[.014,.385],[.010,.345],[-.01,.335]],'clad');K.strip(k,s,s.F-.38,-s.F+.38,[[0,.560],[.012,.555],[.012,.522],[0,.517]],'black');K.sideword(k,s,'SCOUT',.86,.70,.024,'black')
  K.fit(k,s,{mirror:{kind:'square',w:.15,h:.10,out:.12},handles:{kind:'flap'}});K.bars(k,s,[-.05,-.92],{y:s.roof(0,-.5)[1]+.045,flat:1,stuff:'black'})
  // The filler cap on its flank, the thin aerial.
  k.other(()=>{const p=s.skin(...s.at(-1.52,.80));k.at(p,[0,Math.PI/2,0],()=>k.on('black').at([0,0,-.004],[Math.PI/2,0,0],()=>k.lathe([[.052,0],[.050,.012],[.030,.015],[0,.015]],f?8:20)))});if(!f)k.on('black').rod(K.add(s.roof(0,-1.25),[0,-.01,0]),K.add(s.roof(0,-1.25),[0,.30,-.24]),.003,5)
 }}
