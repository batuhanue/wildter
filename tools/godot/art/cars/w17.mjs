import * as K from './kin.mjs'
const {rect,round,lerp}=K,Q=Math.PI/2
/** The square one with the upright bars; 37 and 46 are its brothers. */
export const xj={brand:'Timberline',wb:2.576,hw:.865,R:.370,tw:.235,rr:.205,track:.755,
 nose:1.996,rear:[[.45,-2.08],[.98,-2.1],[1.244,-2.06],[1.715,-1.88]],sill:.46,lowF:.50,lowB:.52,
 edge:[[1.978,1.127],[1.399,1.174],[.738,1.222],[.005,1.216],[-.98,1.201],[-2.05,1.175]],rail:[[.32,1.725],[-.46,1.747],[-1.283,1.733],[-1.9,1.7]],
 sec:[[.46,.03],[.60,.008],[.80,0],[.94,.004],[1.10,.026]],roll:[.035,.03,.010,.018],
 A:[[.675,1.213],[.24,1.72]],C:null,cr:.075,tr:.06,bow:.03,sb:.06,lip:.05,lipY:.04,tf:.03,tb:.03,tum:.115,post:.055,postU:.045,rake:[[.46,-.02],[.75,0],[1.02,-.015]],
 trap:1,archF:[.50,.30,.965,.13],archB:[.49,.29,.945,.13],doors:[{a:.695,b:-.21,b2:-.18,sill:.52},{a:-.21,a2:-.18,b:-.98,b1:-1,b2:-.9,sill:.52,bars:[[-.78]]}],side:[[[-1.042,1.231,.02],[-.955,1.659,.03],[-1.737,1.644,.04],[-1.945,1.212,.03]]],
 dome:.022,edgeH:.03,crown:.018,cm:.07,cowl:8,swell:(x,z)=>.020*K.smooth(.36,.31,Math.abs(x))*K.smooth(1.98,1.85,z),mouth:[rect(-.742,.755,.742,.952,.012,1)]}
export const xjunder={kind:'uni',transfer:1,rail:.40,engine:{n:6,cover:'black',air:'box'},box:{auto:1,L:.50},front:{kind:'solid',spring:'coil',off:-.19,drive:1},rear:{kind:'solid',spring:'coil'},pipe:{x:.24,cat:.40,muffler:-.60,tail:[.46,.46,-2.0],two:1},tank:[{at:[-.24,.405,-.40],size:[.24,.15,.66],stuff:'frame'},{at:[0,.52,-1.72],size:[.66,.18,.34]}]}
export const xjin=(o={})=>({sz:-0.174,rear:[{z:-.90,heads:0}],auto:1,tunnel:[.17,.19],pillar:'hard2',
 dash:{h:.31,stuff:'hard',cluster:{w:.42,h:.15,hood:.02,out:.03,kind:'wide',max:200},vents:[[-.66,.02,.05,.11],[.66,.04,.05,.10]],stack:{w:.30,x:.02,y:.10,panel:'hard',list:[{t:'radio',h:.058},{t:'deck',h:.045},{t:'heater',h:.055,dials:1}]}},
 wheel:{kind:'pad',hub:'pad',r:.195,t:.014},mid:{w:.165,h:.30,gear:{kind:'auto',x:.04,h:.17},transfer:{x:-.06,h:.14},arm:'leather',armHex:0x3b6050,cups:1,brake:{x:.03,z:-.20}},...o})
/** Bars, lamps over amber, bumper with its two horns. grille: the bars' own stuff. */
export function xjface(k,s,{bars='grille',frame='paint',bumper='steel',plate=1,horns=1,lamps=1,ring='black'}={}){
 const f=k.far,M=K.front(k,s),L=round([[-.425,.762,.02],[.425,.762,.02],[.425,.945,.02],[-.425,.945,.02]],0,3),n=8,w=.85/n;k.on('black').panel(L,[],K.raised(M.nose,-.045),{r:0,deep:0})
 k.on(frame).panel(L,Array.from({length:n},(_,i)=>rect(-.425+i*w+.013,.778,-.425+(i+1)*w-.013,.930,.012,3)),K.raised(M.nose,.004),{r:.006,deep:.035});if(!f){k.on(bars);for(let i=0;i<n;i++)for(let j=1;j<5;j++)k.box(w-.026,.007,.018,[-.425+(i+.5)*w,.778+j*.0304,M.nose(-.425+(i+.5)*w,.85)[2]-.022],.002)}
 if(lamps){K.lamp(k,M,{kind:'box',x:.578,y:.882,w:.225,h:.125,o:-.010,ribs:6,ring,yaw:.05});K.lens(k,M.nose,[[.468,.764],[.690,.764],[.690,.802],[.468,.802]],'amber',{o:.002,rib:.03})}
 K.lens(k,M.nose,[[.700,.768],[.80,.768],[.80,.945],[.700,.945]],'amber',{o:.003,rib:.03})
 K.sweep(k,M.nose,1.04,[[0,.695],[.10,.692],[.135,.675],[.14,.625],[.135,.565],[.10,.55],[0,.55]],bumper,{y:.72});K.sweep(k,M.nose,1.06,[[0,.58],[.115,.575],[.122,.54],[.06,.45],[0,.44]],'clad',{y:.70});if(horns)k.both(()=>k.on('trim').box(.075,.21,.09,[.40,.635,s.nose+.125],.018));k.both(()=>k.on('trim').box(.10,.15,.32,[s.hw-.01,.622,s.nose-.05],.025));if(plate)K.plate(k,s,[0,.622,s.nose+.146],0,0,.38,.095);k.bone('hood',()=>K.word(k,'TIMBERLINE',[0,s.edge(s.N)-.005+.0,M.nose(0,.98)[2]+.004],.022,'chrome'));return M}
export function xjback(k,s,M,o={}){const T=M.tail;K.lid(k,s,{y0:.62,y1:1.575,win:{y0:1.16,y1:1.53,in:.02,r:.045}});K.rearlamp(k,M,.70,.845,[[.96,1.09,'red'],[.90,.955,'amber'],[.84,.895,'clear'],[.78,.835,'red']],{rib:.03,frame:'black'});K.sweep(k,T,1.06,[[0,.68],[.10,.68],[.135,.66],[.14,.61],[.135,.555],[.10,.54],[0,.54]],o.bumper??'steel',{y:.72});k.both(()=>k.on('trim').box(.10,.15,.30,[s.hw-.01,.61,-2.12],.025));K.plate(k,s,[0,.86,s.dish(0,.86)-.008],Math.PI);k.bone('hatch',()=>{K.emblem(k,s,0,1.06,.040);k.on('black').box(.16,.04,.02,[0,.965,s.dish(0,.965)-.008],.006);K.script(k,s,o.word??'PIONEER',.58,1.04,.030,o.wordStuff??'chrome')});K.hitch(k,-2.26,.54)}
export default {...xj,id:'17',name:'Pioneer XJ',colours:{paint:0x2f5a4c,cloth:0x3f6655,soft:0x27413a,hard:0x2c4a40,hard2:0x3a5a4e,liner:0x54655c,carpet:0x23352f,clad:0x45494a},
 wheel:{tread:'at',rim:'spoke',stuff:'alloy',hex:0x8d8f8c,N:5,n:5,dish:.42,hub:'cap',capStuff:'silver',sw:.36},under:xjunder,
 in:xjin({card:'hard',cardHex:0x31544a,door:{stuff:'leather',hex:0x355a4d,arm:'leather',armHex:0x2f5246},pod:1,seat:{stuff:'leather',hex:0x47705e,side:'leather',sideHex:0x3b6050,seam:0x86a898,fold:0x2b483c,pipes:2,w:.54,back:.62},
  dash:{h:.31,stuff:'hard',hex:0x2c4a40,topHex:0x294338,cluster:{w:.42,h:.15,hood:.02,out:.03,kind:'wide',max:200},vents:[[-.66,.02,.05,.11],[.66,.04,.05,.10]],stack:{w:.30,x:.02,y:.10,panel:'hard',hex:0x2a2d2c,list:[{t:'radio',h:.058},{t:'deck',h:.045},{t:'heater',h:.055,dials:1}]}}}),
 body(k,s){const M=xjface(k,s,{frame:'grille'});xjback(k,s,M);K.flares(k,s,{stuff:'clad',prof:[[0,-.03],[-.003,.040],[.006,.054],[.045,.050],[.078,.022],[.086,-.004]]});K.strip(k,s,.70,-1.02,[[0,.565],[.022,.555],[.028,.52],[.020,.475],[-.012,.462]],'clad');K.strip(k,s,.70,-1.0,[[0,.79],[.012,.786],[.012,.752],[0,.748]],'clad');K.sideword(k,s,'PIONEER',.96,.94,.028,'silver');K.flaps(k,s,[1],{y0:.32,y1:.58})
  K.fit(k,s,{mirror:{kind:'square',w:.19,h:.125,out:.14},handles:{kind:'flap'}});K.rails(k,s,.06,-1.72);K.bars(k,s,[-.12,-1.50],{y:s.T1?undefined:undefined});if(!k.far){k.on('trim');for(let i=-2;i<=2;i++)k.tube(Array.from({length:8},(_,j)=>K.add(s.roof(i*.16,lerp(-.10,-1.62,j/7)),[0,.003,0])),.006,5)}
 }}
