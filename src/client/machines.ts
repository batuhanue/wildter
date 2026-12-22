import {block,plank,turned,pipe,hull,wheel,put,twin,coat,Mold,type G,type P} from './craft.ts'

// Everything with wheels, and the steel things that stand about in a yard. Metres; z runs forward.
// Pale paint takes the site's tint.
const BODY=0xf2f1ec,BLACK=0x2b2c2d,STEEL=0x8b8f90,CAST=0x44474a,GLASS=0x2f3e45,PANE=0x3d5058,CHROME=0xb9bab5,RED=0x9c2c22,AMBER=0xc9782a,LAMP=0xf3ecd2,RUST=0x7d5138
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t
/** Bark round a trunk lying along Z, both ends sawn. */
export function trunk(r:number,l:number,x:number,y:number,z:number,n=9):G{
 const m=new Mold(),K=[0,.36,.68,1],R=K.map(()=>Array.from({length:n},()=>r*(.92+.13*m.rng()))),turn=m.rng()*6,tone=[0x6d5440,0x5b4634,0x7b6049,0x65503c]
 const at=(k:number,i:number,s=1):P=>{const a=(i%n)/n*Math.PI*2+turn;return [Math.cos(a)*R[k][i%n]*s,Math.sin(a)*R[k][i%n]*s,(K[k]-.5)*l]}
 for(let k=0;k<3;k++)for(let i=0;i<n;i++)m.quad(at(k,i),at(k,i+1),at(k+1,i+1),at(k+1,i),tone[Math.floor(m.rng()*4)],.08)
 for(const k of [0,3]){const e:P=[0,0,k?0:0],o:P=[0,0,(K[k]-.5)*l];for(let i=0;i<n;i++){m.face([o,at(k,i,.55),at(k,i+1,.55)],e,0xb68b58,.05);m.face([at(k,i,.55),at(k,i,.9),at(k,i+1,.9),at(k,i+1,.55)],e,0xcaa36d,.04);m.face([at(k,i,.9),at(k,i),at(k,i+1),at(k,i+1,.9)],e,0x5a4735,.05)}}
 return put(m.done(),x,y,z)
}
const lamp=(r:number,x:number,y:number,z:number,dir=1,hex=LAMP)=>[turned([[r*1.18,-.05],[r*1.18,.02],[r,.03]],10,CHROME).rotateX(dir*Math.PI/2).translate(x,y,z),turned([[r,.02],[r*.6,.042],[0,.05]],10,hex).rotateX(dir*Math.PI/2).translate(x,y,z)]

/** A square-shouldered family estate of the eighties. */
function parked_car():G[][]{
 const arch=(z:number)=>{for(const c of [-1.28,1.28]){const d=Math.abs(z-c);if(d<.42)return .33+Math.sqrt(.42*.42-d*d)*.98}return 0}
 // Half outline: floor, sill, flank, crease, shoulder, window foot, window head, roof edge, roof.
 const cut=(z:number,w:number,deck:number,roof=0,inset=0,sill=.3)=>{
  const a=arch(z),lo=Math.max(sill,a),fl=Math.max(sill+.06,a)
  const up:[number,number][]=roof?[[w*.9,.94],[w*.78-inset,roof-.07],[w*.68-inset,roof-.01],[0,roof+.02]]:[[w*.88,deck-.012],[w*.7,deck+.008],[w*.4,deck+.02],[0,deck+.026]]
  return {z,p:[[0,sill],[w*.92,lo],[w*.985,fl],[w,Math.max(.7,a+.012)],[w*.965,roof?.9:deck-.045],...up] as [number,number][]}
 }
 const wells=(c:number)=>[-.42,-.36,-.22,0,.22,.36,.42].map(d=>c+d)
 const w=.84,cuts=[cut(-2.07,.78,.8,0,0,.42),cut(-2.02,.815,.93,0,0,.34)]
 const roofAt=(z:number):number=>z<-2||z>.98?0:z<-1.66?lerp(1.0,1.41,(z+2)/.34):z<-.9?1.43:z<.34?1.445:lerp(1.43,.96,(z-.34)/.64)
 const deckAt=(z:number)=>z<1?.93:lerp(.92,.8,((z-1)/1.05)**1.5)
 const zs=[-1.98,-1.86,...wells(-1.28),-.78,-.7,-.02,.06,.3,.36,...wells(1.28).filter(z=>z>.7),1.76,1.96,2.04].sort((a,b)=>a-b)
 for(const z of zs){const r=roofAt(z);cuts.push(cut(z,z>1.9?.8:z>1.7?.825:w,deckAt(z),r,z>1.9||z<-1.9?.02:0,z>1.9?.34:.3))}
 const last=cuts.at(-1)!;cuts.push({z:2.08,p:last.p.map(([x,y])=>[x*.97,Math.min(y,.79)] as [number,number])})
 const Z=cuts.map(c=>c.z)
 const p:G[]=[hull(cuts,(k,j)=>{
  if(k<0||k>=Z.length-1)return j<2?BLACK:BODY
  const a=Z[k],b=Z[k+1],m=(a+b)/2
  if(j===0)return 0x1b1c1d
  if(j===1)return 0x38393a
  if(j===5&&m>-1.72&&m<.3){const post=(a>=-.79&&b<=-.69)||(a>=-.03&&b<=.07);return post?BLACK:m<-.78?GLASS:PANE}
  if(j>=5&&m>.35&&m<.98)return j===7?PANE:j===6?GLASS:BODY
  if(j>=6&&m<-1.66&&m>-2)return j===7?GLASS:BODY
  return BODY
 })]
 // Black strips that part doors, bonnet and tailgate; mouldings and handles.
 for(const s of [-1,1]){
  for(const z of [-.74,.02,.72])p.push(block(.012,.46,.014,s*.838,.66,z,0x4b4c4c,{c:.002,wear:0}))
  p.push(block(.03,.055,2.1,s*.842,.62,-.02,BLACK,{c:.01}),block(.03,.06,.55,s*.8,.62,-1.86,BLACK,{c:.01}),block(.03,.06,.3,s*.81,.62,1.86,BLACK,{c:.01}))
  for(const z of [-.62,.16])p.push(block(.03,.03,.14,s*.828,.82,z,CHROME,{c:.008}))
  p.push(block(.05,.03,.04,s*.8,.97,.52,BLACK),block(.17,.12,.09,s*.9,1.02,.52,BODY,{c:.03}),block(.13,.08,.012,s*.9,1.02,.472,0x9fb0b6,{c:.004}))
  p.push(pipe([[s*.5,1.49,-1.6],[s*.5,1.52,-1.5],[s*.5,1.52,.1],[s*.5,1.475,.2]],.016,BLACK,5))
  p.push(...lamp(.1,s*.6,.67,2.075),block(.1,.13,.04,s*.77,.67,2.05,AMBER,{c:.015}),block(.13,.24,.05,s*.72,.76,-2.055,RED,{c:.02}),block(.13,.08,.055,s*.72,.6,-2.05,AMBER,{c:.02}))
 }
 p.push(block(1.72,.15,.13,0,.43,2.1,BLACK,{c:.035}),block(1.7,.15,.13,0,.45,-2.09,BLACK,{c:.035}),block(.86,.17,.03,0,.67,2.085,0x232425,{c:.01}))
 for(let i=0;i<4;i++)p.push(block(.84,.012,.02,0,.612+i*.038,2.105,CHROME,{c:.003,wear:0}))
 p.push(block(.42,.1,.015,0,.45,2.172,0xe8e4d8,{c:.004}),block(.42,.1,.015,0,.68,-2.085,0xe8e4d8,{c:.004}),block(.5,.03,.05,0,.76,-2.08,BLACK,{c:.01}))
 for(const x of [-.32,.22])p.push(pipe([[x,.965,.98],[x+.42,1.05,.86]],.009,0x222222,4))
 p.push(pipe([[-.45,.3,-1.7],[-.45,.28,-2.17]],.03,0x6f6a62,6),pipe([[-.6,.93,1.1],[-.62,1.5,1.0]],.006,0x222222,4))
 for(const z of [-1.28,1.28])for(const x of [-.75,.75])p.push(...wheel(.33,.2,x,z,{n:16}))
 return [p]
}

/** A working tractor of the seventies: bonnet over an open engine, roll frame with a tin roof. */
function tractor():G[][]{
 const p:G[]=[],bon=(z:number,w:number,t:number,b:number)=>({z,p:[[0,b],[w*.96,b],[w,b+.04],[w,t-.11],[w*.8,t-.02],[0,t]] as [number,number][]})
 p.push(hull([bon(.14,.29,1.5,1.02),bon(.3,.3,1.5,1.06),bon(1.3,.285,1.45,1.06),bon(1.5,.27,1.42,.86),bon(1.6,.24,1.36,.84)],(k,j)=>k>=4||k===3&&j<2?BLACK:BODY))
 // Nose: grille, lamps, badge. Flanks: louvres and a stripe.
 for(let i=0;i<7;i++)p.push(block(.4,.022,.03,0,.9+i*.055,1.608,STEEL,{c:.006}))
 p.push(block(.05,.42,.04,0,1.08,1.612,BODY,{c:.012}))
 for(const s of [-1,1]){
  p.push(...lamp(.062,s*.15,1.24,1.62))
  for(let i=0;i<6;i++)p.push(block(.014,.17,.05,s*.297,1.2,.5+i*.13,BLACK,{c:.004}))
  p.push(block(.012,.045,1.1,s*.301,1.36,.75,0x55585a,{c:.004}))
 }
 // Engine and frame.
 p.push(block(.36,.34,.9,0,.86,.7,CAST,{c:.04,vary:.08}),block(.42,.12,.86,0,.66,.72,0x35383a,{c:.03}),block(.46,.5,.95,0,.72,-.3,CAST,{c:.09,vary:.08}),block(.3,.2,.5,0,.74,1.36,0x3a3d3f,{c:.03}))
 for(let i=0;i<4;i++)p.push(block(.07,.08,.1,.21,.96,.42+i*.17,0x6b4a38,{c:.02}),block(.05,.16,.09,-.2,.92,.42+i*.17,0x54585a,{c:.015}))
 p.push(turned([[.055,0],[.06,.03],[.06,.17],[.05,.19],[0,.19]],8,AMBER).translate(-.25,.72,.98),turned([[.09,-.03],[.12,-.03],[.12,.03],[.09,.03],[0,.03]],10,0x2a2c2d).rotateX(Math.PI/2).translate(0,.86,1.2))
 // Exhaust stack with its silencer and rain flap.
 p.push(pipe([[.23,.98,.7],[.36,1.02,.72],[.37,1.12,.72],[.37,1.36,.72]],.032,RUST,6),turned([[.035,1.34],[.072,1.38],[.072,1.8],[.035,1.84],[.032,2.22],[.036,2.24]],9,(k)=>k<3?0x5a4a40:STEEL).translate(.37,0,.72),block(.08,.012,.09,.37,2.27,.69,STEEL,{rx:.6,c:.003}))
 p.push(turned([[.03,1.48],[.03,1.66],[.07,1.68],[.075,1.76],[.03,1.8],[0,1.8]],8,BLACK).translate(-.17,0,1.05))
 // Front axle, weights.
 p.push(block(1.24,.11,.13,0,.5,1.16,CAST,{c:.03}),block(.16,.24,.3,0,.6,1.16,CAST,{c:.03}))
 for(let i=0;i<6;i++)p.push(block(.07,.3,.18,-.2+i*.08,.72,1.72,0x3c3f41,{c:.025,vary:.09}))
 for(const s of [-1,1]){
  p.push(pipe([[s*.1,.62,1.02],[s*.62,.5,.98]],.022,STEEL,5),pipe([[s*.58,.34,1.16],[s*.58,.7,1.16]],.045,CAST,6))
  p.push(...wheel(.41,.24,s*.7,1.16,{rim:0xd8cda6,lugs:14,n:14,deep:.2}),...wheel(.78,.4,s*.78,-.62,{rim:0xd8cda6,lugs:18,n:18,deep:.3}))
  p.push(turned([[.1,0],[.16,.02],[.16,.34],[.1,.4]],8,CAST).rotateZ(-s*Math.PI/2).translate(s*.2,.78,-.62))
  // Mudguard: a bent sheet over the tyre with a rolled lip.
  const m=new Mold(),R=.9,n=9,a0=.28,a1=2.5,q=(i:number,x:number,r=R):P=>{const a=lerp(a0,a1,i/n);return [s*x,.78+Math.sin(a)*r,-.62+Math.cos(a)*r]}
  for(let i=0;i<n;i++){const f=[q(i,.5),q(i+1,.5),q(i+1,.99),q(i,.99)],O:P=[s*.75,.78,-.62];m.face(f,O,BODY,.03);m.face([q(i,.5,R-.02),q(i+1,.5,R-.02),q(i+1,.99,R-.02),q(i,.99,R-.02)].map(v=>v) as P[],[s*.75,3+.78,-.62],0x5b5c5b,.04)
   m.face([q(i,.99),q(i+1,.99),q(i+1,.99,R-.06),q(i,.99,R-.06)],[0,1,-.62],BODY,.03,.2);m.face([q(i,.5),q(i+1,.5),q(i+1,.5,R-.34),q(i,.5,R-.34)],[s*3,1,-.62],BODY,.04);m.face([q(i,.5),q(i+1,.5),q(i+1,.5,R-.34),q(i,.5,R-.34)],[s*-3,1,-.62],BODY,.04)}
  p.push(m.done(),block(.1,.07,.04,s*.86,1.5,-1.26,RED,{c:.012}),...lamp(.05,s*.9,1.72,-.28))
  // Steps and running board.
  p.push(block(.3,.03,.42,s*.42,.62,.02,0x3c3f41,{c:.008}),block(.22,.03,.24,s*.5,.4,.06,0x3c3f41,{c:.008}),pipe([[s*.4,.62,.06],[s*.42,.4,.06]],.014,CAST,4),pipe([[s*.6,.62,.06],[s*.6,.4,.06]],.014,CAST,4))
  // Roll frame.
  p.push(pipe([[s*.46,1.2,-1.02],[s*.47,2.42,-1.08],[s*.45,2.5,-1],[s*.45,2.5,.0],[s*.45,2.42,.1],[s*.42,1.42,.2]],.034,BLACK,6))
  // Lift arms and links at the back.
  p.push(pipe([[s*.18,.6,-.78],[s*.36,.5,-1.42]],.032,CAST,5),pipe([[s*.26,1.14,-.86],[s*.34,1.06,-1.22],[s*.34,.54,-1.3]],.02,STEEL,5))
 }
 p.push(block(1.24,.075,1.44,0,2.56,-.45,BODY,{c:.03}),block(1.05,.05,1.2,0,2.61,-.45,BODY,{c:.025,vary:.03}),block(1.2,.02,1.4,0,2.515,-.45,0x4a4b4a,{c:.005}))
 for(const s of [-1,1])p.push(...lamp(.055,s*.42,2.5,.3),...lamp(.05,s*.42,2.48,-1.18,-1))
 p.push(turned([[.05,2.63],[.055,2.65],[.055,2.72],[.03,2.76],[0,2.76]],8,k=>k<1?BLACK:AMBER).translate(-.42,0,-.95))
 // Seat, wheel, panel, levers.
 p.push(block(.46,.1,.42,0,1.18,-.62,0x36332f,{c:.03}),block(.46,.36,.09,0,1.42,-.84,0x3c3934,{c:.035,rx:-.12}),pipe([[0,.95,-.6],[0,1.14,-.62]],.05,CAST,6),block(.5,.03,.9,0,.98,-.36,0x3a3c3d,{c:.01}))
 p.push(block(.42,.22,.1,0,1.5,.1,BLACK,{c:.03,rx:-.4}),block(.3,.1,.012,0,1.55,.05,0xc9c4b2,{c:.003,rx:-.4}),pipe([[0,1.4,.12],[0,1.6,-.14]],.018,CAST,5))
 const rim:P[]=Array.from({length:13},(_,i)=>{const a=i/12*6.283;return [Math.cos(a)*.17,1.61+Math.sin(a)*.17*.55,-.15+Math.sin(a)*.17*.83]})
 p.push(pipe(rim,.014,0x222324,5));for(let i=0;i<3;i++)p.push(pipe([[0,1.6,-.14],rim[i*4]],.009,STEEL,4))
 for(const [x,z] of [[.2,-.1],[.26,-.22],[-.22,-.16]] as const)p.push(pipe([[x,.98,z],[x+.02,1.3,z-.05]],.01,STEEL,4),turned([[.022,0],[.026,.02],[.014,.045],[0,.045]],6,x>.22?RED:BLACK).translate(x+.02,1.29,z-.05))
 p.push(block(.13,.05,.42,0,.46,-1.36,CAST,{c:.012}),turned([[.035,0],[.045,.02],[.045,.07],[0,.08]],8,STEEL).translate(0,.485,-1.5),block(.36,.2,.24,-.42,.86,.3,BODY,{c:.03}))
 return [p]
}

/** The timber lorry: a snub cab, a crane folded behind it, stakes and a full load. */
function log_truck():G[][]{
 const p:G[]=[],PAINT=0xa03a2c,DUSK=0x7e2c21
 for(const s of [-1,1])p.push(block(.12,.24,7.7,s*.42,.92,-.25,0x333638,{c:.02}))
 for(const z of [-3.6,-1.4,0,1.6])p.push(block(.8,.16,.12,0,.92,z,0x333638))
 const c=(z:number,w:number,t:number,g:number,b=.78)=>({z,p:[[0,b],[w*.96,b],[w,b+.07],[w,1.62],[w*.985,1.7],[w*.9,g],[w*.82,t],[0,t+.05]] as [number,number][]})
 const cab=[c(2.12,1.08,2.56,2.46),c(2.2,1.12,2.62,2.5),c(2.5,1.12,2.64,2.5),c(2.58,1.12,2.64,2.5),c(3.36,1.12,2.62,2.48),c(3.46,1.12,2.6,2.46),c(3.88,1.11,1.76,1.74),c(3.98,1.07,1.66,1.66),c(4.0,1.04,1.5,1.5)]
 const Z=cab.map(q=>q.z)
 p.push(hull(cab,(k,j)=>{if(k<0)return j===5||j===6?PAINT:DUSK;if(k>=Z.length-1)return PAINT;const z=(Z[k]+Z[k+1])/2;if(j<1)return BLACK;if(j===1)return DUSK;if(z>3.46&&z<3.88)return j===6?PANE:j===5?PANE:j===4?BLACK:PAINT;if(j===4||j===5)return z>2.58&&z<3.36&&j===4?PANE:PAINT;return PAINT}))
 // Front: visor, grille, lamps, bumper, wipers.
 p.push(block(1.98,.1,.3,0,2.64,3.62,0x2f3133,{c:.03,rx:.22}),block(1.35,.44,.05,0,1.32,4.02,0x26282a,{c:.015}))
 for(let i=0;i<5;i++)p.push(block(1.3,.03,.03,0,1.16+i*.08,4.052,CHROME,{c:.008}))
 p.push(block(2.24,.34,.26,0,.72,4.02,0x3a3d3f,{c:.06}),block(.6,.14,.02,0,.72,4.155,0xe8e4d8,{c:.004}),block(1.0,.09,.02,0,1.66,4.0,BODY,{c:.005}))
 for(const x of [-.55,.3])p.push(pipe([[x,1.77,3.9],[x+.5,2.02,3.77]],.012,0x202122,4))
 for(const s of [-1,1]){
  p.push(...lamp(.11,s*.82,1.22,4.03),block(.12,.1,.05,s*1.0,1.06,4.01,AMBER,{c:.015}),...lamp(.08,s*.8,.72,4.15))
  // Door lines, handle, step, mirror.
  for(const z of [2.52,3.4])p.push(block(.012,.82,.02,s*1.122,1.22,z,DUSK,{c:.003,wear:0}))
  p.push(block(.03,.04,.16,s*1.13,1.5,2.7,CHROME,{c:.008}),block(.34,.06,.5,s*1.0,.62,3.0,0x3a3d3f,{c:.015}),block(.3,.05,.42,s*1.02,.9,3.02,0x3a3d3f,{c:.012}))
  p.push(pipe([[s*1.08,2.34,3.5],[s*1.2,2.36,3.62],[s*1.2,1.8,3.62],[s*1.1,1.74,3.62]],.014,BLACK,4),block(.06,.42,.2,s*1.205,2.08,3.62,BLACK,{c:.02}))
  p.push(...wheel(.48,.3,s*.98,3.08,{rim:0xb8b2a0,n:16}));for(const z of [-1.95,-3.05])p.push(...wheel(.48,.5,s*.9,z,{rim:0xb8b2a0,n:16,deep:.36}))
  // Arches, mud flaps, tank and tool box between the axles.
  const m=new Mold();for(let i=0;i<7;i++){const a=(j:number,r:number,x:number):P=>{const t=.05+j/7*3.04;return [s*x,.48+Math.sin(t)*r,3.08+Math.cos(t)*r]},O:P=[s*1,.48,3.08];m.face([a(i,.56,.8),a(i+1,.56,.8),a(i+1,.56,1.155),a(i,.56,1.155)],O,BLACK,.05);m.face([a(i,.56,1.155),a(i+1,.56,1.155),a(i+1,.66,1.14),a(i,.66,1.14)],[0,.5,3.08],BLACK,.05,.06)}
  p.push(m.done());for(const z of [-3.66,2.38])p.push(block(.5,.46,.03,s*.88,.42,z,0x242526,{c:.008}))
  p.push(s>0?turned([[.2,-.55],[.27,-.52],[.27,.52],[.2,.55],[0,.55]],10,STEEL).rotateX(Math.PI/2).translate(.82,.68,.95):block(.5,.42,.95,-.82,.7,.9,0x4a4d4e,{c:.03}))
  if(s>0)for(const z of [.6,1.3])p.push(turned([[.28,-.03],[.285,0],[.28,.03]],10,BLACK).rotateX(Math.PI/2).translate(.82,.68,z))
  p.push(block(.16,.12,.05,s*.7,.9,-4.1,RED,{c:.015}))
 }
 p.push(block(2.2,.12,.1,0,.86,-4.08,0x3a3d3f,{c:.02}))
 // Exhaust behind the cab and the folded crane.
 p.push(turned([[.05,.95],[.1,1.02],[.1,1.9],[.05,1.96],[.05,2.7]],8,k=>k<3?0x6d6a64:STEEL).translate(-.95,0,1.98))
 const CR=0xc08a34
 p.push(block(.6,.5,.42,0,1.28,1.75,0x3a3d3f,{c:.05}),block(.26,1.1,.26,0,2,1.75,CR,{c:.04}),block(1.5,.2,.2,.25,2.52,1.75,CR,{c:.03,rz:.1}),block(1.35,.15,.15,.2,2.34,1.62,CR,{c:.03,rz:-.12}),pipe([[.1,1.75,1.86],[.75,2.46,1.86]],.045,STEEL,6),pipe([[-.4,2.42,1.68],[-.52,2.2,1.66],[-.5,2,1.66]],.03,BLACK,5),block(.2,.16,.2,-.5,1.95,1.66,0x3a3d3f))
 for(const s of [-1,1])p.push(pipe([[-.5+s*.06,1.88,1.66],[-.5+s*.22,1.68,1.66],[-.5+s*.06,1.46,1.66]],.035,CR,5))
 // Bunks with stakes, the load, two chains.
 for(const z of [-3.6,-1.5,.95]){p.push(block(2.3,.14,.16,0,1.1,z,0x3a3d3f,{c:.03}));for(const s of [-1,1])p.push(block(.09,1.66,.11,s*1.11,1.93,z,0x54585a,{c:.02}))}
 for(let k=0;k<4;k++)for(let i=0;i<5-(k%2);i++){const r=.205+((i*5+k*3)%4)*.008;p.push(trunk(r,5.9+((i*3+k)%4)*.14,(i-(4-(k%2))/2)*.43,1.39+k*.365,-1.3+((i+k*2)%3-1)*.09))}
 for(const z of [-2.6,-.3])p.push(pipe([[-1.1,1.2,z],[-1.08,2.5,z],[-.7,2.74,z],[.7,2.74,z],[1.08,2.5,z],[1.1,1.2,z]],.018,STEEL,4))
 return [p]
}

/** A light farm trailer with drop sides. */
function trailer():G[][]{
 const p:G[]=[],TIN=0x4c6673
 for(let i=0;i<7;i++)p.push(plank(2.56,.04,.225,-.69+i*.23,.66,-.2,0x80694f,{ry:Math.PI/2,end:0xa88f6c}))
 for(const s of [-1,1]){
  p.push(block(.05,.08,2.62,s*.6,.59,-.2,0x3b3f41),block(.04,.4,2.62,s*.84,.88,-.2,TIN,{c:.012}),block(.06,.05,2.66,s*.84,1.075,-.2,0x5d7884,{c:.012}))
  for(const z of [-1.46,-.62,.22,1.06])p.push(block(.05,.42,.07,s*.87,.87,z,0x3f5560,{c:.012}))
  for(const z of [-1.44,1.04])p.push(block(.03,.05,.1,s*.885,.98,z,STEEL,{c:.008}))
  const m=new Mold(),O:P=[s*.96,.33,-.3];for(let i=0;i<6;i++){const a=(j:number,x:number):P=>{const t=.2+j/6*2.74;return [s*x,.33+Math.sin(t)*.42,-.3+Math.cos(t)*.42]};m.face([a(i,.87),a(i+1,.87),a(i+1,1.05),a(i,1.05)],O,0x3b3f41,.05)}
  p.push(m.done(),...wheel(.33,.18,s*.95,-.3,{n:14}),pipe([[s*.5,.56,1.12],[s*.05,.5,1.98]],.04,0x3b3f41,6),block(.12,.09,.04,s*.7,.62,-1.53,RED,{c:.012}))
 }
 for(const z of [-1.5,1.1])p.push(block(1.68,.4,.04,0,.88,z,TIN,{c:.012}),block(1.72,.05,.06,0,1.075,z,0x5d7884,{c:.012}),block(.07,.4,.05,0,.88,z+Math.sign(z)*.02,0x3f5560,{c:.012}))
 p.push(block(1.8,.07,.08,0,.33,-.3,0x3b3f41),block(.3,.09,.02,.3,.6,-1.525,0xe8e4d8,{c:.004}),block(.1,.09,.26,0,.52,2,STEEL,{c:.025}),pipe([[.12,.66,1.72],[.12,.06,1.72]],.025,STEEL,6),turned([[.07,-.02],[.075,0],[.07,.02],[0,.02]],9,BLACK).rotateZ(Math.PI/2).translate(.12,.075,1.72),pipe([[.12,.66,1.72],[.2,.7,1.72]],.012,STEEL,4))
 return [p]
}

/** A shipping container: pressed sides, cast corners, four lock bars. White paint takes the site's tint. */
function container():G[][]{
 const m=new Mold(),p:G[]=[],T0=0xd6d5cf,T1=0xbab9b3,L=2.92,W=1.12,lo=.2,hi=2.44
 // Pressed sheet: out, slope, in, slope.
 const wave=(n:number,l:number,f:(u:number,o:number,y:number)=>P)=>{const s=l*2/n;for(let i=0;i<n;i++){const a=-l+i*s,u=[a,a+s*.34,a+s*.5,a+s*.84,a+s],o=[.0,.0,-.045,-.045,0];const I=f(a+s/2,-1.5,1.3);for(let k=0;k<4;k++)m.face([f(u[k],o[k],lo),f(u[k+1],o[k+1],lo),f(u[k+1],o[k+1],hi),f(u[k],o[k],hi)],I,k===2?T1:k%2?0xc4c3bd:T0,.035)}}
 for(const s of [-1,1])wave(17,L,(u,o,y)=>[u,y,s*(W+.05+o)])
 wave(7,W,(u,o,y)=>[-(L+.05+o),y,u])
 for(let i=0;i<14;i++){const a=-L+i*L*2/14,b=a+L*2/14;m.face([[a,2.5,-W],[b-.1,2.5,-W],[b-.1,2.5,W],[a,2.5,W]],[0,0,0],T0,.04);m.face([[b-.1,2.5,-W],[b,2.47,-W],[b,2.47,W],[b-.1,2.5,W]],[0,0,0],T1,.04)}
 p.push(m.done())
 for(const s of [-1,1]){
  for(const [y,h] of [[.1,.18],[2.49,.13]])p.push(block(6,h,.12,0,y,s*1.16,T1,{c:.025}))
  for(const x of [-3,3]){p.push(block(.13,2.4,.13,x*.99,1.3,s*1.15,T1,{c:.025}));for(const y of [.07,2.53])p.push(block(.2,.13,.18,x*.98,y,s*1.13,0x8f8e89,{c:.02}))}
  // Doors.
  p.push(block(.06,2.26,1.09,2.95,1.3,s*.56,T0,{c:.012}));for(const y of [.62,1.3,1.98])p.push(block(.03,.5,.9,2.98,y,s*.56,T1,{c:.02}))
  for(const z of [.3,.82]){p.push(pipe([[3.01,.16,s*z],[3.01,2.46,s*z]],.02,STEEL,5),block(.03,.05,.3,3.02,1.12,s*(z-.12),STEEL,{c:.01}));for(const y of [.2,.9,1.7,2.4])p.push(block(.05,.08,.1,2.995,y,s*z,0x6e716f,{c:.012}))}
 }
 for(const x of [-3,3])for(const y of [.1,2.49])p.push(block(.12,.14,2.3,x*.99,y,0,T1,{c:.025}))
 for(const [x,z] of [[-1.1,.8],[-.8,.95]] as const)p.push(block(.5,.1,.012,x,1.95-(z-.8)*1.2,1.176,0x8d8c86,{c:.003,wear:0}))
 return [p]
}

function dumpster():G[][]{
 const p:G[]=[],C=0x4a6b4c,D=0x3d5a40,ring=(y:number,x:number,z:number):P[]=>[[-x,y,-z],[x,y,-z],[x,y,z],[-x,y,z]],m=new Mold(),a=ring(.17,.76,.4),b=ring(1.08,.88,.52),O:P=[0,.6,0]
 for(let i=0;i<4;i++){const j=(i+1)%4;m.face([a[i],a[j],b[j],b[i]],O,C,.05)}m.face(a,O,D);p.push(m.done())
 p.push(block(1.84,.07,.07,0,1.07,.52,D),block(1.84,.07,.07,0,1.07,-.52,D))
 for(const s of [-1,1]){
  p.push(block(.07,.07,1.08,s*.88,1.07,0,D),pipe([[s*.9,.8,-.3],[s*.98,.82,-.28],[s*.98,.82,.28],[s*.9,.8,.3]],.024,STEEL,5))
  // Two lids, one not quite shut.
  p.push(block(.86,.05,1.1,s*.44,s>0?1.2:1.135,0,0x33383a,{c:.018,rx:s>0?.1:.02}),block(.2,.03,.05,s*.44,s>0?1.17:1.16,.55,0x4a5052))
  for(const e of [-1,1])p.push(pipe([[s*.66,.18,e*.34],[s*.66,.1,e*.34]],.03,STEEL,5),turned([[.05,-.03],[.085,-.025],[.085,.025],[.05,.03],[0,.03]],9,BLACK).rotateZ(Math.PI/2).translate(s*.66,.085,e*.34))
 }
 for(const x of [-.55,0,.55])p.push(block(.08,.86,.04,x*.97,.62,.475,D,{rx:.13}),block(.08,.86,.04,x*.97,.62,-.475,D,{rx:-.13}))
 p.push(block(.5,.26,.012,-.27,.72,.5,0xd8d3c3,{rx:.13,c:.003}),block(.32,.05,.014,-.27,.75,.506,0x5b7a5c,{rx:.13,c:.003}),plank(.5,.03,.3,.5,1.13,.18,0xa98a62,{rx:.3,rz:.15}))
 return [p]
}

/** Lying gas tank on saddles, with its valve dome and gauge. */
function gas_tank():G[][]{
 const p:G[]=[],r=.6,W=0xe6e4da
 p.push(turned([[0,-1.82],[.24,-1.79],[.45,-1.69],[.565,-1.55],[r,-1.42],[r,-1.4],[r,-.47],[r,.47],[r,1.4],[r,1.42],[.565,1.55],[.45,1.69],[.24,1.79],[0,1.82]],16,(k,i)=>k===4||k===8?0xc4c1b4:i<4&&k%5===2?0xd7d4c7:W,{vary:.02}).rotateX(Math.PI/2).translate(0,1.05,0))
 for(const s of [-1,1]){
  p.push(block(.98,.12,.34,0,.06,s*.95,0x9a968b,{c:.03,vary:.08}),block(.8,.34,.14,0,.28,s*.95,0x5d6163,{c:.03}),turned([[r+.012,-.05],[r+.02,0],[r+.012,.05]],16,0x6d7173).rotateX(Math.PI/2).translate(0,1.05,s*.95),pipe([[0,1.62,s*1.1],[0,1.74,s*1.1],[0,1.74,s*1.22],[0,1.6,s*1.22]],.022,STEEL,5))
 }
 p.push(turned([[.19,1.58],[.19,1.76],[.21,1.77],[.17,1.84],[0,1.86]],11,k=>k<1?0x8a3b2c:0xa44a38),turned([[.06,1.6],[.06,1.68],[0,1.69]],8,STEEL).translate(0,0,.45),block(.4,.3,.012,.602,1.12,.35,0xc9a23c,{c:.003}),block(.26,.05,.014,.606,1.16,.35,0x2c2d2d,{c:.003}))
 p.push(pipe([[-.1,1.7,-.12],[-.1,1.72,-.4],[-.45,1.55,-.45],[-.64,1.05,-.45],[-.5,.1,-.45]],.018,0xb0863e,5))
 return [p]
}
const PAINT_OF=new Set([BODY,0xd6d5cf,0xbab9b3,0xc4c3bd])
const made=(f:()=>G[][],paint=false)=>()=>{coat.of=paint?PAINT_OF:null;try{return twin(f()[0])}finally{coat.of=null}}
export const machines:Record<string,()=>G[][]>={parked_car:made(parked_car,true),tractor:made(tractor,true),log_truck:made(log_truck),trailer:made(trailer),container:made(container,true),dumpster:made(dumpster),gas_tank:made(gas_tank)}
