// The back of a car, its doors behind, the bed of a pickup, and what is fixed all round: rubbers, mirrors, handles, wipers, steps, racks.
import {round,rect,disc,grow,bend,spline,lerp,clamp,smooth,add,sub,unit,faint} from '../wildter/kit.mjs'
import {range,RL} from './shape.mjs'
import {toned,RUB,TRIM,doorLine,cuts} from './shell.mjs'
import {raised,sheets,plate,bar} from './face.mjs'
import {badge,word} from './marks.mjs'
import {room} from './inside.mjs'
const {sin,cos,PI,abs,min,max,hypot,sign}=Math,Q=PI/2
/** Half the width of the opening behind, at height y. */
export function gape(s,y){const e=s.edge(s.TAIL0),v=s.V(s.TAIL0,y),u=s.RU-(s.leafX?s.postAt(v):y>e?(s.postU??s.post??.05):(s.post??.05));return s.skin(u,v)[0]-.003}
/** A point d metres in from the tail, square to it: a hatch may lean far forward. */
export function within(s,x,y,d){const e=.01,z=s.dish(x,y),a=(s.dish(x+e,y)-s.dish(x-e,y))/2/e,b=(s.dish(x,y+e)-s.dish(x,y-e))/2/e,l=d/hypot(a,b,1);return [x-a*l,y-b*l,z+l]}
/** One piece of the tail between y0 and y1, x0 and x1 (none: from post to post), with its pane. bone: what it swings with. */
export function lid(k,s,{y0,y1,x0,x1,bone='hatch',win,holes=[],stuff,mould,sag=0,r=.02,frame,open=[],inner,innerHex,hinge,swing=1.2,fill=true}){
 const f=k.far,m=(x,y)=>[x,y,s.dish(x,y)],n=f?2:8,R=[],Lf=[];const lim=(y,e)=>e===undefined?gape(s,y):e
 for(let i=0;i<=n;i++){const y=lerp(y0,y1,i/n);R.push([x1===undefined?gape(s,y):min(x1,gape(s,y)),y]);Lf.push([x0===undefined?-gape(s,y):max(x0,-gape(s,y)),y])}
 if(win&&!Array.isArray(win)){const w=win,g=w.m??.07,q=w.r??.05,X=(y,e,d)=>e===undefined?d*(gape(s,y)-g):e+(-d)*(w.in??g);win=[[X(w.y0,x0,-1),w.y0,q],[X(w.y0,x1,1),w.y0,q],[X(w.y1,x1,1),w.y1,q],[X(w.y1,x0,-1),w.y1,q]]}
 // A pane never reaches over the edge of its lid.
 if(win)win=win.map(([x,y,q])=>{const Y=clamp(y,y0+.016,y1-.016),g=gape(s,Y)-.016;return [clamp(x,max(-g,(x0??-9)+.016),min(g,(x1??9)-.016)),Y,q]})
 hinge??=bone==='hatch'?'top':'left';{const xm=hinge==='left'?R[n>>1][0]:hinge==='right'?Lf[n>>1][0]:0,y=hinge==='top'?y1:hinge==='bottom'?y0:(y0+y1)/2;(s.hinge??={})[bone]={at:[xm,y,s.dish(xm,y)+.02],axis:hinge==='top'?[1,0,0]:hinge==='bottom'?[-1,0,0]:hinge==='left'?[0,-1,0]:[0,1,0],open:swing}}
 const L=[[R[0][0],R[0][1],r],...R.slice(1,-1),[R.at(-1)[0],R.at(-1)[1],r],[Lf.at(-1)[0],Lf.at(-1)[1],r],...Lf.slice(1,-1).reverse(),[Lf[0][0],Lf[0][1],r]],W=win&&round(win,0,f?1:5)
 // A lid narrower than the opening in the skin: the sheet between it and the corner stays with the body.
 if(fill)for(const [x,sg] of [[x1,1],[x0,-1]])if(x!==undefined&&x*sg>.3&&gape(s,(y0+y1)/2)-x*sg>.02){const yt=y1+.018,Y=Array.from({length:n+1},(_,i)=>lerp(y0-.02,yt,i/n)),P=[...Y.map(y=>[max(gape(s,min(y,y1))+.004,x*sg+.005)*sg,y]),[x+.004*sg,yt],[x+.004*sg,y0-.02]];k.on(stuff??s.gateStuff??s.stuff??'paint');toned(k,s,()=>k.panel(P,[],m,{du:f?[]:range(-.9,.9,.12),dv:f?[]:range(y0,yt,.1),flip:true,deep:.03,r:0}))}
 ;(s.lids??=[]).push([y0,y1]);k.bone(bone,()=>{const go=(a,b,st)=>{k.on(st)};k.on(stuff??s.gateStuff??s.stuff??'paint');toned(k,s,()=>k.panel(round(L,0,f?1:3),[...(W?[W]:[]),...holes.map(h=>round(h,0,f?1:3))],m,{du:f?[0]:range(-.9,.9,.12),dv:f?[]:[...range(y0,y1,.1),...(s.tone??[]).flatMap(t=>[t[0],t[1]]).filter(y=>y>y0&&y<y1)],flip:true,deep:.035,r:.004}))
  if(W){if(!f){k.faint(()=>k.on('seal').bead(W,m,RUB,{flip:true,du:range(-.9,.9,.12)}));if(frame)k.on(frame).bead(grow(W,.012),m,[[-.002,.001],[0,.008],[.006,.008],[.008,.001]],{flip:true,du:range(-.9,.9,.12)})}k.on('glass').panel(W,[],(x,y)=>{const p=m(x,y);return [p[0],p[1],p[2]+.008]},{du:f?[]:range(-.9,.9,.2),dv:f?[]:[(y0+y1)/2],r:0,deep:0,flip:true})}
  // Its inside.
  k.on(inner??s.gateInner??'incream',innerHex).panel(round(L.map(([x,y,q])=>[x*.985,y]),0,1),W?[grow(W,.004)]:[],(x,y)=>{return within(s,x,y,.040)},{du:f?[]:range(-.9,.9,.25),r:0,deep:0})
  // Within, the rubber goes on from the pane to the lining, and another one lies along the edge of the lid: no strip of daylight there.
  if(!f)k.faint(()=>{k.on('seal');const du=range(-.9,.9,.12);if(W)k.bead(W,m,[[.020,-.043],[.004,-.037],[-.0105,-.0085]],{flip:true,du});k.bead(round(L.map(([x,y,q])=>[x*.985,y,q]),0,3),m,[[.016,-.046],[.004,-.052],[-.012,-.043]],{flip:true,du})})})
 return {L,m}
}
/** The panes of the sides and the doors with their rubbers; the screen before and behind. */
export function panes(k,...a){return faint(k,()=>panes_(k,...a))}
function panes_(k,s,{trim='seal',chrome,fat=1,split=[],divide=[]}={}){
 const CP=[[-.002,.0005],[0,.007],[.007*fat,.006],[.002+.007*fat,.0005]]
 const f=k.far,{skin,at,V}=s,{du,dv}=cuts(s,f),B=(l,map,p=RUB,st=trim,o)=>{if(!f)k.on(st).bead(l,map,p,{flip:true,du,dv,...o})},G=(l,map,o)=>k.on('glass').panel(l,[],map,{r:0,deep:0,du:f?[]:du,dv:f?[]:dv,flip:true,...o}),inn=(m,d=.012)=>raised(m,-d),
  // Within, the rubber goes on from the pane to the lining: no strip of daylight between them.
  R=l=>{if(!f)k.faint(()=>k.on('seal').bead(l,S,[[.020,-.041],[.004,-.034],[-.0105,-.0055]],{flip:true,du,dv}))}
 const S=(u,v)=>s.skin(u,v),IN=(u,v)=>{const p=skin(u,v);return [p[0]-.012,p[1],p[2]]}
 k.both(()=>{s.doors.forEach((d,i)=>{const go=()=>{for(const w of doorLine(s,i).win){const l=round(w,0,f?1:4);if(!s.frame)B(l,S);R(l);if(chrome)B(grow(l,.012),S,CP,chrome);G(l,IN)}
    for(const [z,za] of d.bars??[]){if(f)continue;const e=s.edge(z)+(d.mb??.018),t=s.rail(za??z)-(s.top??.022)-(d.mt??.045);k.on(s.frame??trim).tube(Array.from({length:4},(_,j)=>{const y=lerp(e,t,j/3),zz=lerp(z,za??z,j/3);return add(skin(...at(zz,y)),[-.004,0,0])}),.010,6)}};i===0?k.bone('doorL',go):go()})
  for(const w of s.side??[]){const l=round(w.map(([z,y,r])=>at(z,y,r??.04)),0,f?1:5);B(l,S);R(l);if(chrome)B(grow(l,.012),S,CP,chrome);G(l,IN)}
  for(const [z,y0,y1] of s.sideBars??[])if(!f)k.on(trim).tube(Array.from({length:4},(_,j)=>add(skin(...at(z,lerp(y0,y1,j/3))),[-.004,0,0])),.009,6)})
 const xs=f?[0]:[-.6,-.45,-.3,-.15,0,.15,.3,.45,.6]
 if(!f)k.on(trim).bead(s.glassF,s.screen,RUB,{du:xs});const RI=[[.016,-.036],[.004,-.030],[-.0105,-.0045]];if(!f)k.faint(()=>k.on('seal').bead(s.glassF,s.screen,RI,{du:xs}));if(chrome&&!f)k.on(chrome).bead(grow(s.glassF,.012),s.screen,[...CP.slice(0,2),...CP.slice(2).map(([a,b])=>[a*(fat>1?1.5:1),b])],{du:xs})
 k.on('glass').panel(s.glassF,[],(u,v)=>add(s.screen(u,v),[0,0,-.008]),{du:xs,r:0,deep:0})
 if(s.C&&s.glassB&&!s.noback)for(const l of s.backs?s.backs.map(b=>round(b,0,f?1:4)):[s.glassB]){if(!f){k.on(trim).bead(l,s.rearpane,RUB,{du:xs,flip:true});k.faint(()=>k.on('seal').bead(l,s.rearpane,RI,{du:xs,flip:true}))}k.on('glass').panel(l,[],(u,v)=>add(s.rearpane(u,v),[0,0,.008]),{du:xs,r:0,deep:0,flip:true})}
}
export function wipers(k,...a){return faint(k,()=>wipers_(k,...a))}
function wipers_(k,s,{x=[.52,-.08],len=.50,lay=-1,stuff='black',y=.012}={}){
 if(k.far)return;const P=s.screen,n=[0,sin(P.tilt),cos(P.tilt)],at=(u,v,h)=>add(P(u,v),n,h);s.wiper={}
 ;['wiperL','wiperR'].forEach((b,i)=>{const X=x[i],p=P(X,y);s.wiper[b]=add(p,n,.004);k.bone(b,()=>{k.on('iron').at(add(p,n,.004),[Q-P.tilt,0,0],()=>k.lathe([[.014,-.012],[.013,.008],[.007,.015],[0,.016]],10));k.on(stuff).tube([at(X,y,.018),at(X+lay*len*.28,y+.022,.024),at(X+lay*len*.55,y+.05,.014)],.0045,6);k.tube([at(X+lay*len*.12,y+.038,.010),at(X+lay*len*.55,y+.052,.012),at(X+lay*len,y+.060,.010)],.005,6);k.tube([at(X+lay*len*.12,y+.031,.005),at(X+lay*len,y+.053,.005)],.0032,5)})})
}
/** A mirror on the door. kind: arm (chromed tubes), square (black shell), mod (painted shell on a foot), west (tall, on two arms). */
export function mirror(k,...a){return faint(k,()=>mirror_(k,...a))}
function mirror_(k,s,{z,y,kind='square',stuff='trim',hex,w=.17,h=.115,out=.13,arm,yaw=.14,foot,turn,low}={}){
 const f=k.far;if(kind==='wing')return wing(k,s,{z,y,stuff,hex,w,h,out});z??=s.lineA(s.edge(s.A[0][0])+.08)-.10;y??=s.edge(z)+.085;const X=s.skin(...s.at(z,y))[0]
 k.both(()=>k.bone('doorL',()=>{const c=[X+out,y+(kind==='west'?.02:0),z+.015]
  if(kind==='west'){k.on(arm??'chrome');k.tube(bend([[X-.01,y+.12,z-.02],[X+out*.9,y+.12,z+.005],[X+out,y+.10,z+.01]],.02),.007,7);k.tube(bend([[X-.01,y-.10,z-.02],[X+out*.9,y-.10,z+.005],[X+out,y-.08,z+.01]],.02),.007,7);k.tube([[X-.01,y-.04,z+.10],[X+out,y,z+.02]],.005,6)}
  else if(kind==='arm'&&low){const p=s.skin(...s.at(z,y-low));k.on(arm??'trim').tube(bend([[p[0]+.010,y-low+.010,z],[p[0]+.045,y-low+.030,z+.004],[X+out-.012,y-h*.46,z+.012],[X+out,y,z+.012]],.03),.0085,9);k.at([p[0]+.004,y-low,z],[0,Q,0],()=>k.panel(round([[-.030,-.036,.012],[.026,-.030,.012],[.030,.034,.012],[-.026,.034,.012]],0,3),[],(u,v)=>[u,v,.010],{deep:.018,r:.004}))}
  else if(kind==='arm'){k.on(arm??'chrome').tube(bend([[X-.004,y-.09,z],[X+out*.6,y-.06,z+.01],[X+out,y,z+.01]],.03),.0075,8);k.box(.02,.012,.06,[X,y-.09,z],.004)}
  else {k.on(arm??'trim');k.box(.030,h*.62,.085,[X+.008,y-.012,z+.005],.012);k.box(out*.8,h*.30,.05,[X+out*.36,y-.030,z+.008],.012)}
  k.at(c,[0,-yaw,0],()=>{const W=w/2,H=h/2;k.on(stuff).panel(rect(-W,-H,W,H,min(W,H)*(kind==='mod'?.62:.35),f?1:5),[],(u,v)=>[u,v,(kind==='mod'?.055:.032)-.030*((u/W)**2*.6+(v/H)**2*.5)],{du:f?[]:[-W*.6,-W*.25,W*.25,W*.6],dv:f?[]:[-H*.5,0,H*.5],deep:kind==='mod'?.065:.040,r:.008});k.on('mirror').plate(rect(-W+.010,-H+.010,W-.010,H-.010,min(W,H)*.45,3),[],{deep:.002,r:.001,at:[0,0,-.012],rot:[0,PI,0]});k.on('black').plate(rect(-W+.002,-H+.002,W-.002,H-.002,min(W,H)*.45,3),[],{deep:.002,r:.001,at:[0,0,-.0095],rot:[0,PI,0]})
   // The lower half in another stuff, and the repeater let into the shell above it.
   if(foot&&!f){const m=o=>(u,v)=>[u*(1+o),v*(1+o),.055-.030*((u/W)**2*.6+(v/H)**2*.5)+.003+o*.05],R=min(W,H)*.62;k.on(foot).panel(round([[-W,-H,R],[W,-H,R],[W,-H*.34,.012],[W*.2,-H*.46,.02],[-W,-H*.34,.012]],0,4),[],m(.012),{du:[-W*.6,-W*.25,W*.25,W*.6],dv:[-H*.7],deep:.068,r:.005});if(turn)k.on(turn).panel(round([[W*.06,-H*.44,.006],[W*.99,-H*.30,.008],[W*.99,-H*.06,.014],[W*.5,-H*.20,.02]],0,3),[],m(.006),{du:[W*.3,W*.6,W*.8],deep:.050,r:.003})}})
 }))
}
/** The mirror of a newer car: a drop-shaped shell, dark below its waist, a thread of light round the tip, on a rubber foot. */
function wing(k,s,{z,y,stuff,hex,w,h,out}){const f=k.far;z??=s.lineA(s.edge(s.A[0][0])+.08)-.10;y??=s.edge(z)+.085;const X=s.skin(...s.at(z,y))[0],H=h/2,D=.105,T=[[0,.16,-.30,.42],[.05,.50,-.62,.66],[.14,.80,-.84,.84],[.28,.97,-.95,.96],[.46,1,-1,1],[.64,.93,-1,.97],[.80,.77,-.93,.86],[.92,.50,-.76,.66],[.98,.24,-.50,.40],[1,.02,-.24,.20]],waist=-.12
 const P=(t,a,g=0)=>{const x=lerp(-w/2,w/2,t[0]),mid=waist*H,q=Math.sin(a),e=q>0?mid+(t[1]*H-mid)*q**.9:mid+(mid-t[2]*H)*-((-q)**.8);return [x,e,(D*t[3]+g)*Math.max(0,Math.cos(a))**.75-.012-.030*(t[0]-.3)**2]},A=(a,b,n)=>Array.from({length:n+1},(_,i)=>lerp(a,b,i/n))
 k.both(()=>k.bone('doorL',()=>{k.on('trim').loft([[X-.012,-.104,.070,.018],[X+.012,-.092,.066,.020],[X+out*.42,-.066,.050,.018],[X+out*.66,-H*.80,.052,.014]].map(([x,o,a,b])=>round([[-a,-b],[a,-b],[a,b],[-a,b]],Math.min(a,b)*.9,f?1:3).map(([p,q])=>[x,y+o+q,z+.010+p])),{closed:true,caps:true,flip:true})
  k.at([X+out,y,z+.012],[0,-.12,0],()=>{k.on(stuff,hex).loft(T.map(t=>A(Q,0,f?3:8).map(a=>P(t,a))),{closed:false,flip:false});k.on('trim').loft(T.map(t=>A(0,-Q,f?2:6).map(a=>P(t,a,-.0015))),{closed:false,flip:false});if(!f){k.on('silver').tube(T.slice(3,-1).map(t=>P(t,-.20,.0005)),.0030,6);const E=[...T.slice(1,-1).map(t=>[lerp(-w/2,w/2,t[0]),t[1]*H*.96]),...T.slice(1,-1).reverse().map(t=>[lerp(-w/2,w/2,t[0]),t[2]*H*.96])];k.on('black').plate(E.map(([a,b])=>[-a,b]).reverse(),[],{deep:.006,r:.002,at:[0,0,-.013],rot:[0,PI,0]});k.on('mirror').plate(E.map(([a,b])=>[-a*.93,b*.90]).reverse(),[],{deep:.002,r:.001,at:[0,0,-.0145],rot:[0,PI,0]})}else k.on('black').plate(T.slice(1,-1).map(t=>[-lerp(-w/2,w/2,t[0]),t[1]*H]).reverse().concat(T.slice(1,-1).map(t=>[-lerp(-w/2,w/2,t[0]),t[2]*H])),[],{deep:.004,r:0,at:[0,0,-.013],rot:[0,PI,0]})})}))}
/** Door handles. kind: flap (sunk plate), bar (chromed pull), mod (painted grip), cup (a hollow over a bright lever), scoop (a flap across a squarish hollow), tall (upright, sunk into the edge of the door). */
export function handles(k,...a){return faint(k,()=>handles_(k,...a))}
function handles_(k,s,{kind='flap',stuff='black',more}={}){
 if(k.far)return;const one=(d,i)=>{const z=(d.b1??d.b)+(d.hz??.115),y=d.hy??s.edge(z)-.085,p=s.skin(...s.at(z,y)),go=()=>k.at(p,[0,Q,0],()=>{
  if(kind==='flap'){k.on('black').box(.150,.044,.006,[0,0,.000],.002);k.on(stuff).box(.105,.034,.012,[-.018,.002,.005],.004);k.on('steel').at([.055,0,.004],[Q,0,0],()=>k.lathe([[.010,0],[.009,.003],[0,.003]],12))}
  else if(kind==='bar'){k.on('chrome');k.box(.040,.024,.010,[.060,0,.003],.004);k.box(.030,.022,.010,[-.062,0,.003],.004);k.tube(bend([[-.062,0,.004],[-.052,0,.028],[.040,0,.032],[.058,0,.012]],.014),.0072,8);k.at([.066,0,.008],[Q,0,0],()=>k.lathe([[.010,0],[.009,.008],[0,.010]],12))}
  else if(kind==='tall'){k.on('black').box(.058,.25,.006,[0,0,0],.003);k.on(stuff).box(.030,.215,.014,[.006,0,.005],.006);k.on('steel').at([-.014,-.095,.004],[Q,0,0],()=>k.lathe([[.009,0],[.008,.003],[0,.003]],10))}
  else if(kind==='lever'){k.on('black').at([.040,.004,.001],[Q,0,0],()=>k.lathe([[.036,-.002],[.034,.001],[.030,.0],[0,-.001]],20));k.on(stuff);k.at([.048,0,.004],[Q,0,0],()=>k.lathe([[.019,0],[.018,.016],[.013,.021],[0,.022]],14));k.loft([[.050,.013,.013],[0,.011,.011],[-.070,.010,.010],[-.108,.008,.008]].map(([x,a,b])=>[[x,-a,.016-b*.4],[x,a,.016-b*.4],[x,a*.7,.016+b],[x,-a*.7,.016+b]]),{caps:true})}
  // A squarish hollow in the skin with its flap across the upper half; the paint shows in the hollow under it.
  else if(kind==='scoop'){const P=s.skin(...s.at(z,y+.03)),R=round([[-.058,-.046,.016],[.050,-.046,.016],[.062,.046,.012],[-.062,.046,.012]],0,4);k.at([0,0,0],[-Math.atan2(p[0]-P[0],.03),0,0],()=>{k.faint(()=>{k.on('black').panel(R,[],(u,v)=>[u,v,.0014],{r:0,deep:0});k.on('paint').bead(R,(u,v)=>[u,v,0],[[-.004,.001],[-.002,.0030],[.002,.0032],[.006,.0004]],{});k.on('paint').loft([[-.050,.0018],[-.026,.0060],[.026,.0060],[.046,.0018]].map(([x,o])=>[[x*.86,-.041,.0024],[x,-.032,.0022+o*.3],[x,-.017,.0020+o]]),{closed:false,flip:true})})
   k.on(stuff).loft([[-.060,.010,.004],[-.056,.017,.010],[-.030,.019,.013],[.030,.019,.013],[.056,.017,.010],[.060,.010,.004]].map(([x,b,o])=>[[x,.010-b*.55,.002],[x,.006-b*.35,o],[x,.012+b*.60,o+.004],[x,.026+b*.5,o*.7],[x,.026+b*.62,.002]]),{closed:true,caps:true,flip:true})})}
  // A thumb's hollow pressed in the panel, and a bright lever hung under it that grows wider to its pull.
  else if(kind==='cup'){const P=s.skin(...s.at(z,y+.03)),t=[0,0,0],G=1.22,R=[...Array.from({length:15},(_,j)=>{const a=j/14*Math.PI;return [.050*G*Math.cos(a),-.004+.046*G*Math.sin(a)**.8]})];k.at(t,[-Math.atan2(p[0]-P[0],.03),0,0],()=>{k.faint(()=>{k.on('hard2',0x8d8577).panel(R,[],(u,v)=>[u,v,.0016],{r:0,deep:0});k.on('black').panel(R.map(([u,v])=>[u*.86,(v+.004)*.55-.004]),[],(u,v)=>[u,v,.0022],{r:0,deep:0});k.on('paint').bead(R,(u,v)=>[u,v,0],[[-.005,.001],[-.002,.0036],[.002,.0040],[.007,.0004]],{})})
   k.on(stuff).loft([[-.086,.004,.004,.007],[-.080,.0095,.008,.012],[-.052,.0125,.010,.018],[-.034,.0105,.0075,.024],[.030,.0105,.0075,.025],[.048,.0130,.010,.020],[.078,.0125,.009,.013],[.086,.005,.004,.007]].map(([x,a,b,o])=>Array.from({length:12},(_,j)=>{const q=j/12*2*Math.PI,c=Math.cos(q),e=Math.sin(q);return [x*G,-.012+a*G*Math.sign(c)*Math.abs(c)**.75,o+b*Math.sign(e)*Math.abs(e)**.75]})),{caps:true,flip:true})})}
  else if(kind==='bowl'){const P=s.skin(...s.at(z,y+.02)),R=Array.from({length:22},(_,j)=>{const a=j/22*2*Math.PI;return [.050*Math.cos(a),.036*Math.sin(a)]});k.at([0,0,0],[-Math.atan2(p[0]-P[0],.02),0,0],()=>{k.on('ink',0x17191d).panel(R,[],(u,v)=>[u,v,.0014],{r:0,deep:0});k.on('paint').bead(R,(u,v)=>[u,v,0],[[-.004,.001],[-.002,.0032],[.002,.0034],[.006,.0004]],{});k.on(stuff).loft([[-.094,.005,.004,.008],[-.080,.010,.008,.016],[-.02,.0125,.009,.022],[.04,.0125,.009,.022],[.082,.010,.008,.015],[.094,.005,.004,.007]].map(([x,a,b,o])=>Array.from({length:10},(_,j)=>{const t=j/10*2*Math.PI;return [x,.004+a*Math.cos(t),o+b*Math.sin(t)]})),{caps:true,flip:true});k.on('black').box(.060,.0035,.004,[-.010,-.006,.0305],.001)})}
  else {k.on('black').box(.150,.036,.004,[0,0,-.001],.0015);k.on(stuff).tube(bend([[-.082,0,-.004],[-.066,0,.022],[.060,0,.024],[.082,0,-.004]],.02),q=>.0105,8)}
 });i===0?k.bone('doorL',go):go()};k.both(()=>s.doors.forEach(one))
 // More of them on the kerb side only, [z, height]: a sliding door has its own.
 if(more)k.other(()=>more.forEach(([z,hy])=>one({b:z,hz:0,hy},1)))
}
/** A strip laid along the flank from z0 to z1 at height y: [out of the skin, height] each. */
export function strip(k,s,z0,z1,prof,stuff,hex,seams=[]){const f=k.far,n=f?2:Math.max(2,Math.ceil(abs(z1-z0)/.09));if(!f&&prof.every(p=>typeof p[1]!=='function')){const q=[];prof.forEach((p,i)=>{q.push([p[0]>0?p[0]+.003:p[0],p[1]]);const b=prof[i+1];if(b){const m=Math.floor(abs(b[1]-p[1])/.022);for(let j=1;j<=m;j++){const t=j/(m+1);q.push([lerp(p[0]>0?p[0]+.003:p[0],b[0]>0?b[0]+.003:b[0],t),lerp(p[1],b[1],t)])}}});prof=q}const cut=[...s.doors.flatMap((d,i)=>[d.a,d.b]),...seams].filter(z=>z<max(z0,z1)-.01&&z>min(z0,z1)+.01).sort((a,b)=>b-a),pts=[max(z0,z1),...cut,min(z0,z1)]
 k.both(()=>k.faint(()=>{for(let i=0;i+1<pts.length;i++){const a=pts[i]-(i?.003:0),b=pts[i+1]+(i+2<pts.length?.003:0),mid=(a+b)/2,D=s.doors[0],go=()=>{k.on(stuff,hex).loft(Array.from({length:n+1},(_,j)=>{const z=lerp(a,b,j/n);return prof.map(([o,y])=>{const Y=typeof y==='function'?y(z):y;return add(s.skin(...s.at(z,Y)),[typeof o==='function'?o(z):o,0,0])})}),{caps:true})};mid<D.a&&mid>D.b?k.bone('doorL',go):go()}}))}
/** Flares round the wheel openings. prof: [away from the opening, out of the skin]. */
export function flares(k,...a){return faint(k,()=>flares_(k,...a))}
function flares_(k,s,{stuff='trim',hex,prof=[[0,-.03],[-.002,.030],[.006,.038],[.030,.036],[.052,.020],[.058,-.004]],bolts=0,grow:o=0,ends=[0,0],only,cuts=[],tone}={}){
 const f=k.far;k.both(()=>{for(const i of only===undefined?[0,1]:[only]){const e=s.arch(i,f?2:7).map(p=>p),X=(p,q)=>s.flank(...s.at(p[0],min(p[1],s.ys)))[0]+q,P=f?[prof[0],prof[2]??prof[1],prof.at(-2),prof.at(-1)]:prof
  {const go=()=>k.on(stuff,hex).loft(P.map(([d,q])=>grow(e,-d,true).map((p,n)=>[X(p,q),p[1],p[0]])),{closed:false,flip:true});tone?toned(k,s,go,tone===1?[]:tone):go()}
  // The ends of the band.
  if(!f)for(const [n,fl] of [[0,0],[e.length-1,1]]){const l=prof.map(([d,q])=>{const p=grow(e,-d,true)[n];return [X(p,q),p[1],p[0]]});const q=e[fl?n-1:1],w=[0,q[1]-e[n][1],q[0]-e[n][0]];for(let j=1;j+1<l.length;j++){const [a,b,c]=[l[0],l[j],l[j+1]],u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],d=(u[2]*v[0]-u[0]*v[2])*w[1]+(u[0]*v[1]-u[1]*v[0])*w[2];d>0?k.tri(a,c,b):k.tri(a,b,c)}}
  // Fine joints across it, at these shares of its length.
  if(!f)for(const t of cuts){const n=Math.round(t*(e.length-1)),L=prof.slice(1).map(([d,q])=>{const g=grow(e,-d,true),a=g[n-1],b=g[n+1],l=hypot(b[0]-a[0],b[1]-a[1]);return [-.0028,.0028].map(h=>[X(g[n],q)+.0022,g[n][1]+(b[1]-a[1])/l*h,g[n][0]+(b[0]-a[0])/l*h])});k.on('ink').loft(L,{closed:false,flip:true})}
  if(bolts&&!f)for(let n=2;n<e.length-2;n+=bolts){const p=grow(e,-.030,true)[n];k.on('black').at([X(p,(prof.find(q=>q[0]>.02)??[0,.03])[1]-.002),p[1],p[0]],[0,0,-Q],()=>k.lathe([[.0065,0],[.006,.003],[0,.004]],6))}
 }})
}
/** An arch whose breadth changes: a ribbon on the flank between two lines of as many points each, [z, y] from ahead to behind. prof is [share of the way from the inner line to the outer, out of the skin]. */
export function brow(k,...a){return faint(k,()=>brow_(k,...a))}
function brow_(k,s,inner,outer,prof,{stuff='trim',hex,seg=5,cuts=[]}={}){
 const f=k.far,I=spline(inner,f?1:seg),O=spline(outer,f?1:seg),h=1e-3
 // Ahead of the corner a place is found by its true z.
 const put=(z,y,q)=>{const Y=min(y,s.ys+.12);let [u,v]=s.at(min(z,s.NOSE),Y);if(z>s.NOSE){let a=s.NOSE,b=s.NOSE+s.cr*1.35;for(let i=0;i<24;i++){const m=(a+b)/2;s.flank(m,v)[2]<z?a=m:b=m}u=(a+b)/2}const p=s.skin(u,v),d=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],A=d(s.skin(u+h,v),s.skin(u-h,v)),B=d(s.skin(u,v+h),s.skin(u,v-h)),n=[-(A[1]*B[2]-A[2]*B[1]),-(A[2]*B[0]-A[0]*B[2]),-(A[0]*B[1]-A[1]*B[0])],l=hypot(...n)||1;return [p[0]+n[0]/l*q,y+n[1]/l*q,p[2]+n[2]/l*q]}
 const rows=prof.map(([t,q])=>I.map((p,i)=>put(lerp(p[0],O[i][0],t),lerp(p[1],O[i][1],t),q)))
 k.both(()=>{k.on(stuff,hex).loft(rows,{closed:false});if(f)return
  for(const e of [0,I.length-1]){const l=rows.map(r=>r[e]),c=rows[0][e],w=rows[2].at(e?-2:1);for(let j=1;j+1<l.length;j++){const a=c,b=l[j],g=l[j+1],m=[(b[1]-a[1])*(g[2]-a[2])-(b[2]-a[2])*(g[1]-a[1]),(b[2]-a[2])*(g[0]-a[0])-(b[0]-a[0])*(g[2]-a[2]),(b[0]-a[0])*(g[1]-a[1])-(b[1]-a[1])*(g[0]-a[0])],o=m[0]*(a[0]-w[0])+m[1]*(a[1]-w[1])+m[2]*(a[2]-w[2]);o>0?k.tri(a,b,g):k.tri(a,g,b)}}
  for(const t of cuts){const i=Math.round(t*(I.length-1)),a=rows.map(r=>r[i]).slice(1,-1);k.on('ink').tube(a,.0022,4);k.on(stuff,hex)}})
}
/** Steps along the sills: bars or boards. */
export function steps(k,...a){return faint(k,()=>steps_(k,...a))}
function steps_(k,s,{kind='bar',y=.33,out=.05,a,b,stuff='trim',r=.026}={}){a??=s.doors[0].a-.05;b??=s.doors.at(-1).b+.1;const f=k.far,X=s.flank((a+b)/2,s.sill+.02)[0]+out
 k.both(()=>{k.on(stuff);if(kind==='bar')k.tube(bend([[X-.12,y+.01,a+.06],[X,y,a],[X,y,b],[X-.12,y+.01,b-.06]],.05),r,f?5:9);else{k.box(.15,.030,a-b,[X,y,(a+b)/2],.010);if(!f)for(let i=0;i<4;i++)k.on('black').box(.016,.005,a-b-.08,[X-.045+i*.03,y+.017,(a+b)/2],.0015)}if(!f)for(const z of [lerp(a,b,.12),(a+b)/2,lerp(a,b,.88)])k.on('frame').rod([X-.01,y-.006,z],[X-.24,y+.02,z],.014,6)})}
/** Flat flaps behind the wheels. */
export function flaps(k,...a){return faint(k,()=>flaps_(k,...a))}
function flaps_(k,s,list=[1],{y0=.22,y1:top=.46,w=.24,stuff='rubber'}={}){k.both(()=>{for(const i of list){const y1=i&&s.deck!=='bed'?min(top,(s.r??room(s)).deckY-.030):top,e=s.arch(i,2).at(-1),z=e[0]-.012;k.on(stuff).box(w,y1-y0,.007,[s.track+.02,(y0+y1)/2,z],.002);if(!k.far)k.on('steel').box(w,.016,.010,[s.track+.02,y1-.01,z],.002)}})}
/** A snorkel up the pillar; side 1 is the driver's. */
export function snorkel(k,...a){return faint(k,()=>snorkel_(k,...a))}
function snorkel_(k,s,{side=-1,z,y,stuff='trim',head=1}={}){const f=k.far,z0=z??s.A[0][0]+.30,y0=y??s.edge(z0)-.12,X=s.flank(...s.at(z0,y0))[0],a=s.A[0],b=s.A[1],P=t=>{const yy=lerp(a[1]+.02,b[1]+.06,t),zz=s.lineA(min(yy,b[1]))-.0-(yy>b[1]?(yy-b[1])*.3:0),x=s.skin(...s.at(zz-.02,min(yy,b[1]-.01)))[0];return [x+.030,yy,zz+.012]}
 const pts=[[X+.005,y0,z0+.03],[X+.035,y0+.01,z0-.03],[X+.040,y0+.10,z0-.12],P(.02),P(.35),P(.7),P(1)],w=side
 const go=()=>{k.on(stuff);const L=spline(pts,f?2:5);k.loft(L.map((p,i)=>{const q=L[min(L.length-1,i+1)],o=L[max(0,i-1)],d=unit(sub(q,o)),t=i/(L.length-1),hw=lerp(.060,.036,smooth(0,.35,t)),hd=.026,n=unit([0,d[2],-d[1]]);return Array.from({length:f?6:12},(_,j)=>{const A=j/(f?6:12)*2*PI,c=cos(A),e=sin(A),u=abs(c)**.7*sign(c)*hd,v=abs(e)**.7*sign(e)*hw;return [p[0]+u,p[1]+n[1]*v,p[2]+n[2]*v]})}),{caps:true,flip:true})
  const e=pts.at(-1);k.box(.075,.13,.10,[e[0]+.004,e[1]+.055,e[2]+.012],.018);if(!f){k.on('black').box(.055,.095,.006,[e[0]+.004,e[1]+.060,e[2]+.062],.002);k.on(stuff);for(let i=0;i<5;i++)k.box(.055,.006,.010,[e[0]+.004,e[1]+.025+i*.018,e[2]+.064],.001);k.on('iron');for(const t of [.3,.75]){const p=P(t);k.box(.02,.014,.05,[p[0]-.022,p[1],p[2]-.004],.003)}}}
 side>0?go():k.other(go)}
/** A ladder on the tail or a side: two rails through the points, rungs between. */
export function ladder(k,...a){return faint(k,()=>ladder_(k,...a))}
function ladder_(k,p,w,ax,{r=.013,rung=.23,stuff='trim',bone}={}){const f=k.far,go=()=>{k.on(stuff);const L=bend(p,.05);for(const q of [0,w])k.tube(L.map(v=>add(v,ax,q)),r,f?5:8);let acc=rung*.6;for(let i=0;i+1<L.length;i++){const a=L[i],b=L[i+1],l=hypot(...sub(b,a));let t=acc;while(t<l){const c=[0,1,2].map(j=>lerp(a[j],b[j],t/l));k.rod(c,add(c,ax,w),r*.8,f?4:7);t+=rung}acc=t-l}};bone?k.bone(bone,go):go()}

/** The frame over the doors behind: from their upper edge round to the edge of the roof. */
export function header(k,s){
 if(s.C||s.noroof||!s.lids?.length)return
 const y1=s.backTop??max(...s.lids.map(l=>l[1])),v=s.RR,f=k.far,G=min(gape(s,y1),s.roofX(v+.01)-.004),e=s.roof(0,v);const X0=f?[-1,-.6,0,.6,1]:[-1,-.8,-.5,-.25,0,.25,.5,.8,1]
 if(e[2]-s.dish(0,y1)<.006||e[1]-y1<.0065){k.on(s.headerStuff??s.upper??s.stuff??'paint',s.roofHex);k.loft(X0.map(q=>{const x=q*G,r=s.roof(x*min(1,s.roofX(v+.01)/G),v+.03),d=s.dish(x,y1);return [[x,y1-.035,d+.036],[x,r[1]-.002,d+.036]]}),{closed:false});corners(k,s);return}
 const X=f?[-1,-.6,0,.6,1]:[-1,-.97,-.85,-.65,-.4,-.15,0,.15,.4,.65,.85,.97,1],y0=y1+.006
 k.on(s.headerStuff??s.upper??s.stuff??'paint',s.roofHex);toned(k,s,()=>k.loft(X.map(q=>{const x=q*G,r=s.roof(x*min(1,s.roofX(v+.01)/G),v),d=s.dish(x,y0),h=r[1]-y0,g=min(.014,h*.45),dy=s.dish(x,min(r[1]-g,s.yTop));return [[x,y1-.03,d+.034],[x,y0,d+.034],[x,y0,d+.003],[x,y0+.003,d],[x,r[1]-g,dy+.001],[x,r[1]-g*.3,dy+g*.35],[x,r[1]+.001,min(dy+g+.004,r[2]+.004)],[x,r[1]+.001,r[2]+.006]]}),{closed:false}))
 corners(k,s)
}
/** The rounded corners: where the rail of the tail runs on behind the roof's last row, the sliver between them is closed. */
function corners(k,s){
 const f=k.far,R=s.RR,p0=s.leafX?s.postAt(s.T1):s.postU??s.post??.05,N=f?2:7,h=s.roofH(R+1e-4),end=s.RU-p0;let a=end,b=s.TAIL0+.05;if(s.skin(b,s.T1)[2]>R)for(let i=0;i<20;i++){const m=(a+b)/2;s.skin(m,s.T1)[2]>R?b=m:a=m}
 if(b-end<.004)return;k.both(()=>toned(k,s,()=>(k.on(s.headerStuff??s.upper??s.stuff??'paint',s.roofHex),k.loft(Array.from({length:N+1},(_,i)=>{const p=s.skin(lerp(b,end,i/N),s.T1),r=s.roof(min(p[0],h),R);return [p,[lerp(p[0],r[0],.5),max(lerp(p[1],r[1],.5),r[1]-.002),lerp(p[2],r[2],.55)],r]}),{closed:false}))))
}

/** The little door over the filler, one side only (1: the driver's): z0 back to z1. */
export function fuel(k,s,z0,z1,y0,y1,{side=-1,r=.02,stuff}={}){if(k.far)return;const go=()=>{const L=round([[z0,y0,r],[z1,y0,r],[z1,y1,r],[z0,y1,r]],0,3),m=(o)=>(z,y)=>add(s.skin(...s.at(z,y)),[o,0,0]),d=[(z0+z1)/2];k.on('ink',0x14110e).panel(grow(L,.004),[],m(.0006),{flip:true,du:d,r:0,deep:0});k.on(stuff??s.stuff??'paint').panel(L,[],m(.0020),{flip:true,du:d,r:.0015,deep:.002})};side>0?go():k.other(go)}
/** A groove cut along the flank or round a panel: points of (z, y). */
export function seam(k,s,L,{w=.0045,closed=false,both=true}={}){if(k.far)return;const go=()=>k.on('ink',0x14110e).tube(L.map(([z,y])=>add(s.skin(...s.at(z,y)),[-w*.35,0,0])),w,4,{closed});both?k.both(go):go()}

/** One bright line along the panes, any shape: path in (z, y); what lies on the first door goes with the door. */
export function paneline(k,s,path,{stuff='chrome',w=.0055,o=.003,closed=false}={}){
 const f=k.far,d=s.doors[0],sb=d.b1??d.b,st=d.b2??sb,P=round(path.map(([z,y,r])=>[z,y,r??.03]),0,f?1:5),D=[];const n=P.length
 for(let j=closed?0:1;j<n;j++){const a=P[(j-1+n)%n],c=P[j],m=max(1,Math.ceil(hypot(c[0]-a[0],c[1]-a[1])/(f?.3:.07)));for(let t=0;t<m;t++)D.push([lerp(a[0],c[0],t/m),lerp(a[1],c[1],t/m)])}D.push(closed?D[0]:P.at(-1))
 const on=([z,y])=>z>lerp(sb,st,min(1,max(0,(y-s.edge(sb))/(s.rail(sb)-s.edge(sb))))),q=([z,y])=>{const p=s.skin(...s.at(z,y));return [p[0]+o,p[1],p[2]]}
 k.both(()=>{let run=[],at=on(D[0]);const go=()=>{if(run.length>1){const R=run;const t=()=>k.on(stuff).tube(R.map(q),w,f?3:6);at?k.bone('doorL',t):t()}};for(const p of D){const a=on(p);if(a!==at){go();run=[];at=a}run.push(p)}go()})
}
/** One long band of glass, as later cars have it: what stands between the panes is black, a bright line runs round the whole. Call it after fit(). */
export function dlo(k,s,{stuff='black',chrome,line=.013,w=.005,low=true}={}){
 const f=k.far,{du,dv}=cuts(s,f),M=o=>(u,v)=>{const p=s.skin(u,v);return [p[0]+o,p[1],p[2]]},ord=p=>{const v=p.map(q=>q[1]),m=(Math.min(...v)+max(...v))/2,z=(a,b)=>b[0]-a[0],lo=p.filter(q=>q[1]<m).sort(z),hi=p.filter(q=>q[1]>=m).sort(z);return {fb:lo[0],rb:lo.at(-1),ft:hi[0],rt:hi.at(-1)}}
 const W=[...s.doors.map((d,i)=>({...ord(doorLine(s,i).win[0]),d,i})),...(s.side??[]).map(w=>ord(w.map(([z,y])=>s.at(z,y))))];if(f&&!chrome)return
 k.both(()=>{for(let i=0;i+1<W.length;i++){const a=W[i],b=W[i+1],d=a.d,g=.004,sb=d?d.b1??d.b:(a.rb[0]+b.fb[0])/2,st=d?d.b2??sb:(a.rt[0]+b.ft[0])/2,A=[[a.rb[0]+.012,a.rb[1]-.004],[sb+g,a.rb[1]-.004],[st+g,a.rt[1]+.004],[a.rt[0]+.012,a.rt[1]+.004]],B=[[sb-(d?g:-g),b.fb[1]-.004],[b.fb[0]-.012,b.fb[1]-.004],[b.ft[0]-.012,b.ft[1]+.004],[st-(d?g:-g),b.ft[1]+.004]]
   const put=L=>k.on(stuff).panel(L,[],M(.0022),{flip:true,du,dv,r:.001,deep:.003});i===0?k.bone('doorL',()=>put(A)):put(A);put(B)}
  if(chrome)W.forEach((a,i)=>{const n=W[i+1],d=a.d,e=line,sb=d?(d.b1??d.b)+.003:0,st=d?(d.b2??d.b1??d.b)+.003:0,p=W[i-1],pd=p?.d,zb=n?sb:0,L=[]
   const lo=[p?[(pd.b1??pd.b)-.003,a.fb[1]-e]:[a.fb[0]+e*2.2,a.fb[1]-e],n?[sb,a.rb[1]-e]:[a.rb[0]-e*1.6,a.rb[1]-e]],hi=[p?[(pd.b2??pd.b1??pd.b)-.003,a.ft[1]+e]:[a.ft[0]+e,a.ft[1]+e],n?[st,a.rt[1]+e]:[a.rt[0]-e,a.rt[1]+e]]
   const go=()=>{const path=!p?[...(low?[lo[1]]:[]),lo[0],hi[0],hi[1]]:!n?[hi[0],hi[1],lo[1],...(low?[lo[0]]:[])]:null;k.on(chrome);for(const q of path?[path]:[hi,...(low?[lo]:[])]){const R=round(q.map((c,j)=>[...c,j&&j<q.length-1?.03:0]),0,f?1:4),D=[];R.forEach((c,j)=>{if(j){const o=R[j-1],m=max(1,Math.ceil(hypot(c[0]-o[0],c[1]-o[1])/.09));for(let t=1;t<m;t++)D.push([lerp(o[0],c[0],t/m),lerp(o[1],c[1],t/m)])}D.push(c)});k.tube(D.map(([u,v])=>M(.002)(u,v)),w,f?3:6)}};i===0?k.bone('doorL',go):go()})})
}
/** A straight beam across an end, its corners turned back: prof is [out, height] from the top round to the bottom. */
export function beam(k,{z,dir=1,hw,x0,prof,stuff='steel',hex,bow=0,turn=.10,back=.08,drop=0,n=3}={}){
 const f=k.far,a=x0??-hw,X=[...new Set([a,...(x0===undefined?Array.from({length:f?1:n},(_,i)=>-hw+turn*(i+1)/(f?1:n)):[]),...range(a+turn,hw-turn,f?9:.3),...Array.from({length:f?1:n},(_,i)=>hw-turn+turn*i/(f?1:n)),hw].map(v=>+v.toFixed(4)))].sort((p,q)=>p-q)
 const sec=x=>{const t=clamp((abs(x)-(hw-turn))/turn,0,1),b=back*t*t+bow*(x/hw)**2;return prof.map(([o,y])=>[x,y-drop*t,z+dir*(o-(o>.001?b:0))])};k.on(stuff,hex).loft(X.map(sec),{caps:true,flip:dir<0})}
/** Paint of another colour laid on the flanks: a line of (z, y). */
export function decal(k,s,L,stuff,{hex,o=.0035,r=.004,both=true}={}){const f=k.far,{du,dv}=cuts(s,f),go=()=>k.on(stuff,hex).panel(round(L.map(([z,y,q])=>s.at(z,y,q??r)),0,f?1:4),[],(u,v)=>{const p=s.skin(u,v);return [p[0]+o,p[1],p[2]]},{flip:true,du,dv,r:0,deep:.002});both?k.both(go):go()}
