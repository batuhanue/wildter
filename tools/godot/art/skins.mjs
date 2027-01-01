// What the surfaces of the built things are made of. Every facet near the eye learns whether it is plaster, wood or stone
// and which way its grain runs (UV.x says what, UV2 where, in metres), so the shader can lay a relief over it. Windows learn
// where their edges are, for the curtains behind the glass, and the sunny ones get a box of flowers.
import {Float32BufferAttribute} from 'three'
import {block,Mold} from '../../../src/client/craft.ts'
const SKIP=/^(oak|spruce|fir|scots_pine|larch|birch|birch_bent|hedge|crop_|heather|daisies|fern_plant|berry_bush|bell_spikes|turf|grass_clump|tall_grass|pebble|arnica|sapling|fallen_leaves|cattail_reeds|hay_|camp_|smoke_rack|log_|chop_block|tent_gear|backpack|felled_|bough_|lantern_post|water_barrel|wool|clothesline|flagpole)/
export const HOMES=['chalet','chalet_inn','blue_house','town_house','villa','fisher_house','garage_house','porch_house','red_farm','gallery_house','manor','wooden_cabin']
const srgb=v=>v<=.0031308?v*12.92:1.055*Math.max(v,0)**(1/2.4)-.055,hash=(a,b)=>{const s=Math.sin(a*127.1+b*311.7)*43758.5453;return s-Math.floor(s)}
export const PLASTER=.25,WOOD=.5,STONE=.75,IRON=1.25
// Paints vary in lightness only, so a colour is known by its proportions: lime washes and field stone by name, the rest by sight.
const tone=h=>{const [r,g,b]=[h>>16,h>>8&255,h&255].map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});return [g/r,b/r]}
const LIMED=[0x8fa67a,0xdcc79e,0xdcc8a0,0xe2d0ae,0xe5ddd0,0xe6dfd2,0xead9b4,0xebe4d2,0xe3d5b4,0xe6ddc8].map(tone),HEWN=[0x8f8474,0x7d7467,0x9d917e,0x716a5f,0x897b66,0x948c80,0xb3a48a,0xa39680,0xbdae95,0x9a8c76,0xb0553a,0xa34c33,0xbc6243,0x98452f,0xb65a3c,0xa94f3b,0x9b4535,0xb55d45,0x8f4033,0xa9553c,0x9c4c36,0xb35f44,0x914630,0xa8583f].map(tone)
const known=(l,r,g,b)=>l.some(q=>Math.abs(g/r-q[0])<.012&&Math.abs(b/r-q[1])<.012)
// The hangar: flags and foot are stone, everything painted or oiled is wood, canvas stays smooth, iron carries hammer marks.
const FLAGS=[0x8b857a,0x7f796f,0x969084].map(tone),SMOOTH=[0xb3a88c,0x9c9a86,0x9a9a94].map(tone)
function forged(r,g,b){const [R,G,B]=[r,g,b].map(srgb),hi=Math.max(R,G,B);if(known(SMOOTH,r,g,b)||hi<.16)return 0;return known(HEWN,r,g,b)||known(FLAGS,r,g,b)?STONE:(hi-Math.min(R,G,B))/hi<.13&&hi<.43?IRON:WOOD}
function kind(lr,lg,lb,area,long,n,house){
 if(house&&known(LIMED,lr,lg,lb)&&Math.abs(n[1])<.3)return PLASTER
 if(known(HEWN,lr,lg,lb))return STONE
 const [r,g,b]=[lr,lg,lb].map(srgb)
 const hi=Math.max(r,g,b),lo=Math.min(r,g,b),sat=(hi-lo)/Math.max(hi,.01),wall=Math.abs(n[1])<.2
 if(sat<.13&&hi<.42)return hi>.16&&area<.55?IRON:0 // leave deep window recesses alone
 if(r>=g&&g>=b&&sat>.33&&hi<.80&&!(wall&&area>1.2&&long<2.5))return n[1]>.25&&r/g>1.6?STONE:WOOD
 if(long>4.5)return WOOD
 return sat<.30?STONE:WOOD
}
export function skins(w,f32,put){
 let marked=0,panes=0,boxes=0
 for(const id in w.models){
  const m=w.models[id][0];if(SKIP.test(id)||m?.hand||!m?.col||!m.proc&&!w.models[id][0].proc)continue
  const s=w.sites.find(s=>s.id===id),row=s?f32(s.data):null,[W,H,D]=row&&row.length?row.subarray(4,7):[1,1,1]
  const P=f32(m.pos),N=f32(m.nor),C=f32(m.col),U=m.uv?f32(m.uv):new Float32Array(P.length/3*2),I=m.idx.t==='u32'?new Uint32Array(f32(m.idx).buffer):f32(m.idx),n=I.length
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),col=new Float32Array(n*3),uv=new Float32Array(n*2),uv2=new Float32Array(n*2),glass=[]
  for(let t=0;t<n;t+=3){
   const p=[],mark=U[I[t]*2]
   for(let k=0;k<3;k++){const i=I[t+k],o=t+k;for(let q=0;q<3;q++){pos[o*3+q]=P[i*3+q];nor[o*3+q]=N[i*3+q];col[o*3+q]=C[i*3+q]}uv[o*2]=U[i*2];uv[o*2+1]=U[i*2+1];p.push([P[i*3]*W,P[i*3+1]*H,P[i*3+2]*D])}
   const e=[0,1,2].map(k=>p[(k+1)%3].map((v,q)=>v-p[k][q])),l=e.map(v=>Math.hypot(...v)),x=[e[0][1]*e[1][2]-e[0][2]*e[1][1],e[0][2]*e[1][0]-e[0][0]*e[1][2],e[0][0]*e[1][1]-e[0][1]*e[1][0]],A=Math.hypot(...x)||1e-9,nn=x.map(v=>-v/A)
   if(mark>=2){if(mark<3.45&&Math.abs(nn[1])<.2)glass.push({t,p,n:nn});continue}
   // The two legs of the quad this facet is half of; the diagonal is the longest side.
   const legs=[0,1,2].sort((a,b)=>l[b]-l[a]).slice(1),long=l[legs[0]]/Math.max(l[legs[1]],1e-4),k=/rock|boulder|cairn|rubble|stone|millstone|fountain/.test(id)?STONE:id.startsWith('hangar')?forged(...[0,1,2].map(q=>C[I[t]*3+q])):kind(...[0,1,2].map(q=>C[I[t]*3+q]),A*.5,long,nn,H>2.4);if(!k)continue
   let T=k===WOOD?e[legs[0]].map(v=>v/l[legs[0]]):Math.abs(nn[1])>.9?[1,0,0]:(q=>[nn[2]/q,0,-nn[0]/q])(Math.hypot(nn[0],nn[2]))
   if(T[0]+T[1]*1.01+T[2]*1.02<0)T=T.map(v=>-v)
   const B=[nn[1]*T[2]-nn[2]*T[1],nn[2]*T[0]-nn[0]*T[2],nn[0]*T[1]-nn[1]*T[0]],own=k===WOOD?hash(C[I[t]*3]*97,C[I[t]*3+2]*89):0
   for(let q=0;q<3;q++){const o=t+q;uv[o*2]=k;uv2[o*2]=p[q].reduce((a,v,j)=>a+v*T[j],own*7);uv2[o*2+1]=p[q].reduce((a,v,j)=>a+v*B[j],own*3)}
   marked++
  }
  // Panes that hang in one frame make one window.
  const wins=[];for(const g of glass){const T=[g.n[2],0,-g.n[0]],off=g.p[0].reduce((a,v,j)=>a+v*g.n[j],0),us=g.p.map(v=>v[0]*T[0]+v[2]*T[2]),b={n:g.n,off,T,u0:Math.min(...us),u1:Math.max(...us),y0:Math.min(...g.p.map(v=>v[1])),y1:Math.max(...g.p.map(v=>v[1])),list:[g]};wins.push(b)}
  for(let again=true;again;){again=false;for(let i=0;i<wins.length;i++)for(let j=wins.length-1;j>i;j--){const a=wins[i],b=wins[j];if(a.n.reduce((s,v,q)=>s+v*b.n[q],0)<.99||Math.abs(a.off-b.off)>.03||b.u0>a.u1+.17||a.u0>b.u1+.17||b.y0>a.y1+.17||a.y0>b.y1+.17)continue;Object.assign(a,{u0:Math.min(a.u0,b.u0),u1:Math.max(a.u1,b.u1),y0:Math.min(a.y0,b.y0),y1:Math.max(a.y1,b.y1)});a.list.push(...b.list);wins.splice(j,1);again=true}}
  // A workshop has no curtains.
  if(!id.startsWith('hangar'))for(const v of wins)for(const g of v.list)for(let q=0;q<3;q++){const o=g.t+q;uv2[o*2]=(g.p[q][0]*v.T[0]+g.p[q][2]*v.T[2]-v.u0)/(v.u1-v.u0||1);uv2[o*2+1]=(g.p[q][1]-v.y0)/(v.y1-v.y0||1)}
  panes+=wins.length
  const near=[],far=[]
  if(HOMES.includes(id)){
   const red=(o)=>{const r=srgb(col[o*3]),g=srgb(col[o*3+1]);return r>.7&&g<.5}
   for(const [k,v] of wins.entries()){
    const wide=v.u1-v.u0,tall=v.y1-v.y0,cu=(v.u0+v.u1)/2;if(wide<.5||wide>2.2||tall<.6||hash(k+.3,wide*3+id.length)>(v.y0<2.6?.97:.7))continue
    // Nothing may stand where the box goes, and no other flowers there already.
    let busy=0,sill=v.off;for(let o=0;o<n;o++){const x=pos[o*3]*W,y=pos[o*3+1]*H,z=pos[o*3+2]*D,u=x*v.T[0]+z*v.T[2],d=x*v.n[0]+z*v.n[2]-v.off;if(Math.abs(u-cu)>wide/2+.1||y>v.y0+.1||y<v.y0-.45||d<-.1||d>1.3)continue;if(red(o))busy=99;if(d<.34)sill=Math.max(sill,v.off+d);else busy++}
    if(busy>2)continue
    const [a,b]=box(wide+.16,k*31+id.length*7),turn=Math.atan2(v.n[0],v.n[2]),X=v.T[0]*cu+v.n[0]*(sill+.12),Z=v.T[2]*cu+v.n[2]*(sill+.12);for(const [g,to] of [[a,near],[b,far]]){g.rotateY(turn).translate(X,v.y0-.17,Z);to.push(g)}
    boxes++
   }
  }
  w.models[id][0]={...m,...join({pos,nor,col,uv,uv2},near,[W,H,D],put)}
  if(far.length&&w.models[id][1]){const f=w.models[id][1],I2=new Uint32Array(f32(f.idx).buffer),P2=f32(f.pos),N2=f32(f.nor),C2=f32(f.col),U2=f32(f.uv),q=(a,k)=>Float32Array.from({length:I2.length*k},(_,i)=>a[I2[Math.floor(i/k)]*k+i%k]);w.models[id][1]={...f,...join({pos:q(P2,3),nor:q(N2,3),col:q(C2,3),uv:q(U2,2)},far,[W,H,D],put)}}
 }
 console.log('skins on',marked,'facets; windows',panes,'flower boxes',boxes)
}
/** The arrays of a model with loose pieces (in metres, front counter-clockwise) added to it. */
function join(a,extra,[W,H,D],put){
 const pos=[a.pos],nor=[a.nor],col=[a.col],uv=[a.uv],uv2=[a.uv2]
 for(const g0 of extra){const g=g0.index?g0.toNonIndexed():g0,{position:p,normal:n,color:c}=g.attributes,k=p.count,o=Array.from({length:k},(_,i)=>i%3?i-i%3+3-i%3:i);pos.push(o.flatMap(i=>[p.getX(i)/W,p.getY(i)/H,p.getZ(i)/D]));nor.push(o.flatMap(i=>{const v=[n.getX(i)*W,n.getY(i)*H,n.getZ(i)*D],l=Math.hypot(...v)||1;return v.map(q=>q/l)}));col.push(o.flatMap(i=>[c.getX(i),c.getY(i),c.getZ(i)]));uv.push(o.flatMap(()=>[0,2]));if(a.uv2)uv2.push(o.flatMap(()=>[0,0]))}
 const all=(l,k)=>{const n=l.reduce((s,v)=>s+v.length,0),f=new Float32Array(n);let i=0;for(const v of l){f.set(v,i);i+=v.length}return {...put(f,'f32'),k}},P=all(pos,3)
 return {pos:P,nor:all(nor,3),col:all(col,3),uv:all(uv,2),...(a.uv2?{uv2:all(uv2,2)}:{}),idx:put(Array.from({length:P.n/3},(_,i)=>i),'u32')}
}
/** A window box a metre or so wide, its back to the wall, full of summer flowers. The second is what one sees from afar. */
function box(w,seed){
 const THEME=[[0xd63a30,0xe8574a,0xf0e6da],[0xe06a8c,0xd9436a,0xf3dfe0],[0xefc23e,0xf2e9d6,0xe08a34],[0x9a6cc0,0xc79ad8,0xf0cf52]],pal=THEME[Math.floor(hash(seed,1)*4)],make=fine=>{
  const m=new Mold(),r=(i,k)=>hash(seed+i*1.7,k+.37),L=w/2
  const tri=(c,s,hex,a,up)=>{const x=Math.cos(a)*s,z=Math.sin(a)*s;m.tri([c[0]-x,c[1],c[2]-z],[c[0]+x*.3-z,c[1]+up,c[2]+z*.3+x],[c[0]+x*.3+z,c[1]+up*.6,c[2]+z*.3-x],hex,.1)}
  // Trailing leaves over the rim, then the heads: small cones of petals looking up and out.
  const n=fine?Math.round(w*42):0;for(let i=0;i<n;i++){const u=(r(i,2)-.5)*w*.98,z=-.06+.2*r(i,3),y=.12+.13*r(i,4)-(z>.08?.12*r(i,5):0),a=r(i,6)*6.28,s=.07+.035*r(i,7),h=[0x4f7a2c,0x6a9438,0x3f6526][i%3],c=Math.cos(a)*s,q=Math.sin(a)*s;m.face([[u-c,y,z-q],[u+q*.6,y+.05,z-c*.6],[u+c,y+.02,z+q],[u-q*.6,y+.04,z+c*.6]],[u,y-1,z-.4],h,.12)}
  const f=fine?Math.round(w*40):Math.round(w*7);for(let i=0;i<f;i++){const u=((i+.5)/f-.5)*w*.96+(r(i,8)-.5)*.05,z=-.05+.19*r(i,9),y=.2+.13*r(i,10)-(z>.09?.1:0),s=(fine?.05:.105)*(.8+.5*r(i,11)),h=pal[Math.floor(r(i,12)*3)],k=fine?6:3,at=j=>{const a=j/k*6.283+i;return [u+Math.cos(a)*s,y+.018+Math.sin(a)*.012,z+Math.sin(a)*s*.8+.01]};for(let j=0;j<k;j++)m.face([[u,y-.012,z],at(j),at(j+1)],[u,y-1,z-.35],h,.08)}
  const g=[m.done()];return g[0]}
 const wood=[0x7a4c2c,0x8a5a36][seed&1],crate=fine=>{const m=new Mold(),L=w/2,q=(a,b,c,d,o)=>m.face([a,b,c,d],o,wood,.05),O=[0,0,0];q([-L,-.1,.12],[L,-.1,.12],[L*1.02,.1,.14],[-L*1.02,.1,.14],O);for(const s of [-1,1])q([s*L,-.1,-.1],[s*L,-.1,.12],[s*L*1.02,.1,.14],[s*L*1.02,.1,-.1],O);m.face([[-L,-.1,-.1],[L,-.1,-.1],[L,-.1,.12],[-L,-.1,.12]],[0,1,0],0x4a2f1c);m.face([[-L,.085,-.1],[L,.085,-.1],[L,.085,.13],[-L,.085,.13]],[0,-1,0],0x3a2a1a);return m.done()}
 const merge=l=>{const g=l[0].clone(),j=(k,n)=>{const a=l.flatMap(q=>[...q.attributes[k].array]);g.setAttribute(k,new Float32BufferAttribute(a,n))};j('position',3);j('normal',3);j('color',3);j('uv',2);return g}
 const near=[crate(true),make(true)];for(const s of [-1,0,1])near.push(block(.035,.22,.03,s*w*.46,0,.145,0x5c3a22))
 near.push(block(w+.05,.035,.045,0,.095,.145,0x6b4227));return [merge(near),merge([crate(false),make(false)])]
}
