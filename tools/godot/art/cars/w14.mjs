import * as K from './kin.mjs'
const {rect,round,lerp,bend}=K,Q=Math.PI/2
/** The square one of ribs and rivets; 31 is the short of it. */
export const guard={brand:'Highlander',hw:.885,R:.405,tw:.250,rr:.205,track:.765,
 sill:.60,lowF:.62,lowB:.62,sec:[[.60,.012],[.90,.004],[1.10,0],[1.20,.002],[1.33,.012]],roll:[.035,.035,.030,.028],
 cr:.055,tr:.05,bow:.0,sb:.012,lip:.045,lipY:.035,tf:.0,tb:.0,tum:.070,post:.05,postU:.05,ledge:.006,dome:.045,edgeH:.05,crown:.004,cowl:0,drip:'paint',sm:.045}
export const guardunder={kind:'ladder',transfer:1,rail:.40,mid:.60,engine:{n:4,diesel:1,cover:'cover',air:'round'},box:{auto:0,L:.46},front:{kind:'solid',spring:'coil',off:-.20,drive:1},rear:{kind:'solid',spring:'coil'}}
export const guardin=(o={})=>({sz:-0.123,card:'hard',floor:'rubber',pillar:'inpaint',tunnel:[.20,.20],mats:1,
 dash:{h:.27,stuff:'hard',hex:0x3a3c3c,topHex:0x373938,cluster:{w:.42,h:.155,hood:.03,out:.09,kind:'wide',max:160},vents:[[.62,.04,.12,.05]],shelf:1,stack:{w:.28,x:.02,panel:'hard',hex:0x333535,list:[{t:'vents',h:.052,clock:1},{t:'radio',h:.055},{t:'heater',h:.050,dials:1},{t:'switches',h:.03,n:5}]}},
 wheel:{kind:'t4',spokes:4,hub:'pad',r:.205,t:.0145},mid:{w:.17,h:.26,stuff:'inpaint',cups:1,gear:{ribs:5,x:.03,h:.27,z:.22},transfer:{x:-.06,h:.19,z:.20},arm:'leather',brake:{x:.14,z:.10}},...o})
/** Face and hung parts of it. */
export function guardBody(k,s,o={}){
 const f=k.far,M=K.front(k,s),T=M.tail,F=s.nose
 K.grille(k,s,M,{x0:-.415,x1:.415,y0:.845,y1:1.125,n:7,t:.016,d:.020,stuff:'grille',badge:.036,by:1.09,...o.grille});K.lamp(k,M,{kind:'round',x:.60,y:.985,r:.090,o:-.004,ring:'black'});for(const q of [1,-1]){K.lamps(k,[[.755*q,1.055,F+.004]],{r:.034,lens:'amber',cage:0});K.lamps(k,[[.755*q,.965,F+.004]],{r:.034,lens:'clear',cage:0})}
 // The raised middle of the bonnet, hinges and rivets, tread plate on the wings.
 if(!f){k.on('black');k.both(()=>{for(const z of [s.A[0][0]+.06])k.box(.05,.018,.09,[.42,s.hoodY(.42,z)+.010,z],.004);k.bone('hood',()=>k.box(.022,.05,.02,[.62,s.edge(F-.1)-.02,F+.002],.003))});if(o.tread!==0)k.both(()=>k.bone('hood',()=>{}));k.on('steel');k.both(()=>{for(const [z0,z1,y] of o.rivets??[])for(let z=z0;z>=z1;z-=.075){const p=s.skin(...s.at(z,y));k.at(p,[0,0,-Q],()=>k.lathe([[.0055,0],[.004,.0025],[0,.003]],6))}})}
 // Doors: outside hinges, frames.
 k.both(()=>s.doors.forEach((d,i)=>{const go=()=>{k.on('black');for(const y of [.86,1.18]){const p=s.skin(...s.at(d.a-.05,y));k.box(.022,.045,.11,[p[0]+.008,y,d.a-.03],.005);k.rod([p[0]+.016,y-.028,d.a+.004],[p[0]+.016,y+.028,d.a+.004],.010,f?4:8)}};if(!f)i===0?k.bone('doorL',go):go()}))
 // Lamps behind, round and small on the corner posts.
 for(const [y,st] of o.rear??[[1.10,'red'],[1.01,'amber'],[.92,'clear']])for(const q of [1,-1]){const x=q*(s.tailHalf(y)-.055+.05*0);k.at([x,y,s.dish(x,y)-.002],[-Q,0,0],()=>{k.on('black').lathe([[.045,0],[.044,.006],[.040,.008]],f?8:18);k.on(st).lathe([[.040,.004],[.037,.020],[.022,.027],[0,.029]],f?8:18)})}
 return M}
/** One door behind, off the middle, with the wheel on it when it is asked. */
export function guardBack(k,s,{y0=.66,y1=1.86,x0=-.50,x1=.42,win=[1.36,1.76]}={}){
 const top=s.railU(s.TAIL0)-.03,m=(x,y)=>[x,y,s.dish(x,y)],f=k.far;y1=Math.min(y1,top);s.backTop=top;const h=y=>K.gape(s,y)
 // The panel round the door.
 const L=[[h(y0-.04),y0-.04],[h(1.0),1.0],[h(1.30),1.30],[h(s.T0>0?1.36:1.36),1.36],[h(1.6),1.6],[h(top),top]],R=[...L,...L.map(([x,y])=>[-x,y]).reverse()];k.on('paint').panel(R,[rect(x0-.004,y0-.004,x1+.004,y1+.004,.03,3),...[1,-1].map(q=>{const a=q>0?x1+.055:-h(1.45)+.06,b=q>0?h(1.45)-.06:x0-.055;return b-a>.09?rect(a,win[0],b,win[1],.03,3):null}).filter(Boolean)],m,{du:f?[0]:K.range(-.9,.9,.14),flip:true,deep:.03,r:.004})
 for(const q of [1,-1]){const a=q>0?x1+.055:-h(1.45)+.06,b=q>0?h(1.45)-.06:x0-.055;if(b-a>.09){const w=rect(a,win[0],b,win[1],.03,3);k.on('seal').bead(w,m,[[-.010,-.004],[-.010,.004],[-.003,.007],[.006,.006],[.010,-.004]],{flip:true});k.on('glass').panel(w,[],(x,y)=>[x,y,s.dish(x,y)+.008],{r:0,deep:0,flip:true})}}
 K.lid(k,s,{y0,y1,x0,x1,bone:'hatch',hinge:'left',swing:1.7,win:{y0:win[0],y1:win[1],m:.06,in:.06,r:.035},r:.03});if(!f)k.bone('hatch',()=>{k.on('black');for(const y of [.86,1.25,1.62])k.box(.13,.045,.020,[x1-.04,y,s.dish(x1,y)-.008],.005);k.box(.05,.12,.03,[x0+.07,1.18,s.dish(0,1.18)-.012],.006)})
 k.on('inpaint').panel(R.map(([x,y])=>[x*.97,y]),[rect(x0,y0,x1,y1,.03,3),...[1,-1].map(q=>{const a=q>0?x1+.055:-h(1.45)+.06,b=q>0?h(1.45)-.06:x0-.055;return b-a>.09?rect(a,win[0],b,win[1],.03,3):null}).filter(Boolean)],(x,y)=>[x,y,s.dish(x,y)+.035],{r:0,deep:0})}
export default {...guard,id:'14',name:'Guard 110',wb:2.794,colours:{paint:0x2f5a3a,cloth:0x3d5c3f,soft:0x2c2e2d,hard:0x353837,liner:0x33533a,carpet:0x2d4a33},
 nose:1.94,rear:[[.6,-2.42],[1.374,-2.42],[2.017,-2.3]],edge:[[1.9,1.176],[1,1.281],[.71,1.372],[.354,1.382],[-2.4,1.414]],rail:[[.529,1.882],[.105,1.911],[-2.27,1.994]],A:[[.71,1.364],[.57,1.875]],C:null,yt:1.17,
 trap:1,archF:[.49,.30,1.045,.10],archB:[.49,.30,1.02,.10],doors:[{a:.77,b:0,sill:.68,top:0},{a:0,b:-.73,b1:-.77,sill:.68}],side:[[[-.907,1.46,.03],[-1.024,1.87,.03],[-2.165,1.905,.03],[-2.2,1.476,.03]]],dv:[.74,1.12],
 swell:(x,z)=>.030*K.smooth(.44,.36,Math.abs(x))*K.smooth(1.92,1.80,z)+.022*Math.exp(-((x/.19)**6))*K.smooth(1.75,1.2,z),mouth:[rect(-.43,.835,.43,1.135,.015,2)],
 wheel:{tread:'mud',rim:'steel',stuff:'black',hub:'grease',dish:.34,n:8,lugN:5},
 under:{...guardunder,pipe:{x:.25,cat:.30,muffler:-.80,tail:[.52,.52,-2.36]},tank:{at:[0,.50,-1.98],size:[.66,.20,.36]},more(k,s,g){K.shield(k,[-.36,-.15,-.10,-.85],g.mid-.10,{holes:4});K.shield(k,[-.34,1.86,.34,1.55],.58,{stuff:'steel',holes:5})}},
 in:guardin({rear:[{z:-.95,heads:[-.4,.4]}],cardHex:0x2f5238,seat:{stuff:'leather',hex:0x3f5f40,side:'leather',sideHex:0x34523a,pipes:1,seam:0x7d9a78,fold:0x26402b,w:.52}}),
 within(k,s,r){if(!k.far){k.on('inblack').lathe([[.045,0],[.045,.012],[.036,.02]],18,[-.02,r.dy+.02,r.dz+.06]);k.on('glass').lathe([[.036,.02],[.030,.045],[.015,.058],[0,.06]],16,[-.02,r.dy+.02,r.dz+.06])}},
 body(k,s){
  const M=guardBody(k,s,{rivets:[[-1.12,-2.36,1.34],[1.32,.66,1.20]]});guardBack(k,s,{x0:-.46,x1:.46});K.sideword(k,s,'GUARD 110',.97,1.13,.035,'silver')
  K.bull(k,s,{y0:.62,y1:.80,out:.17,w:.82,reach:.94,hoop:1.17,hw:.40,tubes:2,back:.20});K.winch(k,[0,.81,s.nose+.06]);K.lamps(k,[[-.27,.985,s.nose+.155],[.27,.985,s.nose+.155]],{r:.078,ring:'chrome',cage:0});K.plate(k,s,[0,.620,s.nose+.176],0,0,.36,.09)
  K.flares(k,s,{prof:[[0,-.03],[-.004,.045],[.006,.060],[.045,.058],[.080,.028],[.088,-.004]],bolts:2,stuff:'clad'});K.steps(k,s,{y:.53,out:.07,r:.030});K.flaps(k,s,[0,1],{y0:.36,y1:.68})
  k.on('frame').box(1.60,.10,.07,[0,.60,-2.44],.01);K.plate(k,s,[-.30,.80,s.dish(-.3,.8)-.010],Math.PI,0,.34,.09);K.hitch(k,-2.48,.58)
  // Lights let into the edge of the roof, the ladder and the loaded basket.
  K.fit(k,s,{mirror:{kind:'square',w:.17,h:.22,out:.17,y:1.42},handles:{kind:'flap'}});s.sideBars=[[-1.69,1.40,1.83]]
  const Y=K.rack(k,s,{a:.30,b:-2.20,w:.74,h:.19,n:11,feet:5,taper:.05,y:2.05});K.jerry(k,[.42,Y,-.02],{hex:0x9b2a20,yaw:Q});K.jerry(k,[.02,Y,-.02],{hex:0x3c5c3c,yaw:Q});K.jerry(k,[-.38,Y,-.02],{hex:0x3c5c3c,yaw:Q});K.loose(k,{R:s.R,tw:s.tw,rr:s.rr,...s.wheel},[-.18,Y+.13,-.80],[0,1,0]);K.box(k,[.42,Y,-.80],[.44,.24,.62],{hex:0x3b4033});K.box(k,[0,Y,-1.60],[.95,.26,.52],{hex:0x55452f,stuff:'canvas',kind:'bag'})
 }}
