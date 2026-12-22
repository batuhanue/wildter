import * as T from 'three'
import {seedRandom} from '../world.ts'

// Small plants built in code, a few folded facets each, so they can stand in dense drifts:
// violet flower spikes beside the packed heather, and low turf clumps between the grass blades.
type Part=T.BufferGeometry
function mesh(pos:number[],col:number[]):Part{
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3))
 g.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2))
 // Lit like the ground, leaning a little outwards.
 const n:number[]=[];for(let i=0;i<pos.length;i+=3){const v=new T.Vector3(pos[i]*.7,1,pos[i+2]*.7).normalize();n.push(v.x,v.y,v.z)}
 g.setAttribute('normal',new T.Float32BufferAttribute(n,3))
 return g
}
/** A blade folded along its middle: two long facets with their own shade. */
function blade(pos:number[],col:number[],a:number,r:number,h:number,w:number,lean:number,low:T.Color,high:T.Color){
 const c=Math.cos(a),s=Math.sin(a),px=-s*w,pz=c*w,b=[c*r,0,s*r],m=[c*(r+lean*.4),h*.55,s*(r+lean*.4)],t=[c*(r+lean),h,s*(r+lean)]
 const k=low.clone().lerp(high,.55),d=.86
 pos.push(b[0]-px*.6,0,b[2]-pz*.6,b[0]+px*.6,0,b[2]+pz*.6,m[0]+px,m[1],m[2]+pz, b[0]-px*.6,0,b[2]-pz*.6,m[0]+px,m[1],m[2]+pz,m[0]-px,m[1],m[2]-pz, m[0]-px,m[1],m[2]-pz,m[0]+px,m[1],m[2]+pz,...t)
 for(const q of [low,low,k])col.push(q.r,q.g,q.b)
 for(const q of [low,k,k])col.push(q.r*d,q.g*d,q.b*d)
 for(const q of [k,k,high])col.push(q.r,q.g,q.b)
}
const hex=(h:number)=>new T.Color(h)
export const flora:Record<string,()=>Part[][]>={
 bell_spikes(){
  // Near: three tiers to a spike. Far: fewer, thicker spikes of one tier.
  return [[spikes(11,13,3)],[spikes(4,8,1)]]
 },
 arnica:()=>[[arnica(8,11)],[arnica(3,6)]],
 sapling:()=>[[sapling(5,7)],[sapling(3,5)]],
 boulder:()=>[[boulder(1)],[boulder(0)]],
 turf:()=>[[tufts(34,.55)],[tufts(12,1.1)]]
}
function spikes(leaves:number,stems:number,tiers:number){
  const rng=seedRandom(61),pos:number[]=[],col:number[]=[],bells=[0x9d78ad,0xb18cbd,0xc3a0c8,0x8a669c].map(hex)
  for(let i=0;i<leaves;i++)blade(pos,col,rng()*6.28,.05+.2*rng(),.24+.2*rng(),.035,.16+.14*rng(),hex(0x46552c),hex(0x7f8f4a))
  for(let i=0;i<stems;i++){
   const a=i*2.4+rng(),r=.05+.3*Math.sqrt(rng()),lean=.05+.12*rng(),h=.72+.28*rng(),x0=Math.cos(a)*r,z0=Math.sin(a)*r,x1=x0+Math.cos(a)*lean,z1=z0+Math.sin(a)*lean
   const stem=hex(0x5d6b38);pos.push(x0-.008,0,z0,x0+.008,0,z0,x1,h*.6,z1);for(let k=0;k<3;k++)col.push(stem.r,stem.g,stem.b)
   // The spike: three crooked tiers of bells, narrower to the top.
   for(let t=0;t<tiers;t++){
    const y0=h*(.4+t*.2),y1=y0+h*(tiers>1?.22:.6),R=(tiers>1?.052:.075)*(1-t*.27),f=(y0/h),cx=x0+(x1-x0)*f,cz=z0+(z1-z0)*f,turn=rng()*6
    const ring=[0,1,2].map(k=>[cx+Math.cos(turn+k*2.094)*R,y0+h*.05,cz+Math.sin(turn+k*2.094)*R])
    for(let k=0;k<3;k++){
     const c=bells[Math.floor(rng()*4)],q=ring[(k+1)%3]
     pos.push(...ring[k],...q,cx,y1,cz, ...q,...ring[k],cx,y0-h*.03,cz)
     for(let v=0;v<3;v++)col.push(c.r,c.g,c.b);for(let v=0;v<3;v++)col.push(c.r*.7,c.g*.7,c.b*.7)
    }
   }
  }
  return mesh(pos,col)
}
/** Mountain arnica: a low rosette and muted golden heads, each a shallow cup of five facets. */
function arnica(leaves:number,stems:number){
 const rng=seedRandom(47),pos:number[]=[],col:number[]=[],gold=[0xd2ab4c,0xc79a3e,0xddbd6b,0xbf8f3f].map(hex),stem=hex(0x66733c)
 for(let i=0;i<leaves;i++)blade(pos,col,i*2.4+rng(),.03+.1*rng(),.16+.16*rng(),.05,.2+.16*rng(),hex(0x4c5a2c),hex(0x84924c))
 for(let i=0;i<stems;i++){
  const a=i*2.4+rng(),r=.06+.3*Math.sqrt(rng()),x=Math.cos(a)*r,z=Math.sin(a)*r,h=.62+.38*rng(),X=x+Math.cos(a)*.1,Z=z+Math.sin(a)*.1,R=stems<8?.11:.082,turn=rng()*6,c=gold[Math.floor(rng()*4)]
  pos.push(x-.009,0,z,x+.009,0,z,X,h-.02,Z);for(let k=0;k<3;k++)col.push(stem.r,stem.g,stem.b)
  for(let k=0;k<5;k++){
   const p=(k:number)=>[X+Math.cos(turn+k*1.2566)*R,h+.02+.03*Math.sin(turn+k*1.2566),Z+Math.sin(turn+k*1.2566)*R]
   pos.push(X,h-.03,Z,...p(k+1),...p(k));for(let v=0;v<3;v++){const d=(v?1:.62)*(k%2?.93:1);col.push(c.r*d,c.g*d,c.b*d)}
  }
 }
 return mesh(pos,col)
}
/** A young spruce: crooked tiers of drooping boughs, paler at the tips where this year's shoots are. */
function sapling(tiers:number,spokes:number){
 const rng=seedRandom(83),pos:number[]=[],col:number[]=[],deep=hex(0x3f4d2a),mid=hex(0x5a6938),tip=hex(0x8a964e),bark=hex(0x5c4a36)
 pos.push(-.02,0,0,.02,0,0,0,.6,0, 0,0,-.02,0,0,.02,0,.6,0);for(let k=0;k<6;k++)col.push(bark.r,bark.g,bark.b)
 for(let t=0;t<tiers;t++){
  const f=t/tiers,y=.1+f*.74,R=.5*(1-f)**.85+.05,top=y+(tiers<4?.36:.25)*(1-f*.4),turn=rng()*6
  for(let k=0;k<spokes;k++){
   const a=turn+k*6.2832/spokes,b=3.1416/spokes,s=R*(.78+.32*rng()),q=[Math.cos(a)*s,y-.06*rng(),Math.sin(a)*s],l=[Math.cos(a-b)*R*.45,y+.07,Math.sin(a-b)*R*.45],r=[Math.cos(a+b)*R*.45,y+.07,Math.sin(a+b)*R*.45]
   pos.push(0,top,0,...q,...l,0,top,0,...r,...q)
   for(const [c,d] of [[mid,.86],[tip,1],[deep,.9],[mid,1],[deep,1],[tip,1.05]] as [T.Color,number][])col.push(c.r*d,c.g*d,c.b*d)
  }
 }
 return mesh(pos,col)
}
/** A split-off block of pale granite: flat facets, darker and a little green at the foot. */
function boulder(detail:number){
  const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,rng=seedRandom(29),seen=new Map<string,number>(),col:number[]=[],v=new T.Vector3()
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);const id=[v.x,v.y,v.z].map(q=>q.toFixed(3)).join();let r=seen.get(id);if(r===undefined){r=.8+.3*rng();seen.set(id,r)}
   // Cut planes make a few large faces out of the ball.
   v.multiplyScalar(r);v.set(Math.max(-.72,Math.min(.8,v.x+.2*v.y)),Math.min(.78,v.y),Math.max(-.7,Math.min(.74,v.z-.15*v.x)))
   p.setXYZ(i,v.x*.66,Math.max(-.05,v.y*.62+.44),v.z*.66)
  }
  g.computeVertexNormals();g.setAttribute('uv',new T.BufferAttribute(new Float32Array(p.count*2),2))
  const n=g.attributes.normal,c=new T.Color(),grey=[0x8f8c83,0x9c988d,0x85837c,0xa5a094].map(hex),moss=hex(0x6d7150)
  for(let i=0;i<p.count;i+=3){c.copy(grey[Math.floor(rng()*4)]).multiplyScalar(.86+.18*Math.max(0,n.getY(i)));const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3;if(y<.22)c.lerp(moss,.4);for(let k=0;k<3;k++)col.push(c.r,c.g,c.b)}
  g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g
}
function tufts(n:number,wide=1){
  const rng=seedRandom(17),pos:number[]=[],col:number[]=[]
  for(let i=0;i<n;i++){const tall=rng();blade(pos,col,i*2.4+rng(),.04+.3*Math.sqrt(rng()),.45+.55*tall,(.05+.03*rng())*wide,.08+.26*rng(),hex(0x4d5a2b),hex(tall>.5?0x98a356:0x808d45))}
  return mesh(pos,col)
}
