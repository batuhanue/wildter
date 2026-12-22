// Repaints the natural ground layers (meadow, rock, shore, forest floor, dry litter) of the terrain
// atlas as hand-painted low-poly facets. Road ribbons and the cobble plaza are left as they are.
// Usage: node tools/terrain-paint.mjs [dir=public/terrain]
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import sharp from 'sharp'

const DIR=process.argv[2]||'public/terrain',TILE=512,COLS=5,W=TILE*COLS
const hex=h=>[h>>16&255,h>>8&255,h&255]
// n: facets across the tile; tilt: how far facets lean; ramp: colours from low to high ground.
const LAYERS={
 9:{n:24,tilt:.2,jitter:.42,rough:.95,ramp:[0x6f7c32,0x7c8839,0x879140,0x8f9845,0x98a04c],spread:.62},
 10:{n:8,tilt:.85,jitter:.4,rough:.92,ramp:[0x7f7869,0x948c7a,0xa49b86,0xaea692,0xb9b29f],spread:.5},
 11:{n:18,tilt:.3,jitter:.42,rough:.7,ramp:[0x5a5338,0x655f3e,0x6f6b45,0x79784b,0x83844f],spread:.6},
 12:{n:20,tilt:.26,jitter:.42,rough:.95,ramp:[0x57482f,0x5c5735,0x586138,0x5f6b3c,0x687643],spread:.7},
 13:{n:20,tilt:.24,jitter:.42,rough:.95,ramp:[0x6f5b36,0x7d6b3e,0x8a7a45,0x8c854a,0x8b8c4c],spread:.7}
}
function random(s){return()=>{s=Math.imul(s^s>>>15,s|1);s^=s+Math.imul(s^s>>>7,s|61);return((s^s>>>14)>>>0)/4294967296}}
async function open(name){return {name,...await sharp(`${DIR}/${name}.webp`).ensureAlpha().raw().toBuffer({resolveWithObject:true})}}
const [alb,pbr,rough]=await Promise.all(['albedo','pbr','rough'].map(open))

for(const [layer,L] of Object.entries(LAYERS)){
 const rng=random(layer*7919+17),n=L.n,cell=TILE/n,at=(i,j)=>((j%n+n)%n)*n+(i%n+n)%n
 const P=Array.from({length:n*n},()=>[(rng()-.5)*2*L.jitter,(rng()-.5)*2*L.jitter,rng()])
 // Broad patches: heights follow a slow wave that repeats with the tile, plus each vertex's own.
 const slow=(i,j)=>.5+.25*Math.sin(2*Math.PI*(i+j)/n+layer)+.25*Math.cos(2*Math.PI*(2*i-j)/n)
 const V=(i,j)=>{const p=P[at(i,j)];return [(i+.5+p[0])*cell,(j+.5+p[1])*cell,.55*p[2]+.45*slow(i,j)]}
 const ramp=L.ramp.map(hex),ox=layer%COLS*TILE,oy=Math.floor(layer/COLS)*TILE
 const paint=(a,b,c)=>{
  const h=(a[2]+b[2]+c[2])/3,ux=b[0]-a[0],uy=b[1]-a[1],vx=c[0]-a[0],vy=c[1]-a[1],det=ux*vy-uy*vx
  const uh=(b[2]-a[2])*cell,vh=(c[2]-a[2])*cell
  // Gradient of the facet's plane, then its normal.
  const gx=(uh*vy-vh*uy)/det*L.tilt,gy=(vh*ux-uh*vx)/det*L.tilt,l=Math.hypot(gx,gy,1),nx=-gx/l,ny=-gy/l
  const t=Math.min(.999,Math.max(0,.5+(h-.5)*1.5*L.spread+(rng()-.5)*L.spread))*(ramp.length-1),k=Math.floor(t),f=t-k
  // A little of the light is painted in, as on the models: facets facing up-left are lighter.
  const lit=1+(-nx-ny)*.16+(rng()-.5)*.05
  const col=[0,1,2].map(q=>Math.max(0,Math.min(255,(ramp[k][q]*(1-f)+ramp[k+1][q]*f)*lit)))
  const x0=Math.floor(Math.min(a[0],b[0],c[0])),x1=Math.ceil(Math.max(a[0],b[0],c[0])),y0=Math.floor(Math.min(a[1],b[1],c[1])),y1=Math.ceil(Math.max(a[1],b[1],c[1]))
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const px=x+.5-a[0],py=y+.5-a[1],u=(px*vy-py*vx)/det,v=(py*ux-px*uy)/det
   if(u<0||v<0||u+v>1)continue
   const o=((oy+(y%TILE+TILE)%TILE)*W+ox+(x%TILE+TILE)%TILE)*4
   for(let q=0;q<3;q++)alb.data[o+q]=col[q]
   pbr.data[o]=(nx*.5+.5)*255;pbr.data[o+1]=(ny*.5+.5)*255;pbr.data[o+2]=Math.max(0,Math.min(1,a[2]+(b[2]-a[2])*u+(c[2]-a[2])*v))*255
   rough.data[o]=rough.data[o+1]=rough.data[o+2]=L.rough*255
  }
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const a=V(i,j),b=V(i+1,j),c=V(i+1,j+1),d=V(i,j+1)
  if(rng()<.5){paint(a,b,c);paint(a,c,d)}else{paint(a,b,d);paint(b,c,d)}
 }
}
{
 // The meadow is brushed: thousands of short pointed strokes over the facets, in tufts of one shade.
 const rng=random(77123),ox=9%COLS*TILE,oy=TILE,ramp=[0x566027,0x646f2d,0x737f35,0x818b3b,0x8f9542,0x9a9a49].map(hex)
 const wave=(x,y)=>{const u=x/TILE*2*Math.PI,v=y/TILE*2*Math.PI;return .5+.17*Math.sin(3*u+Math.cos(2*v)*1.4)+.17*Math.cos(3*v-2*u)+.12*Math.sin(5*u+4*v)+.08*Math.cos(7*v+3*u)}
 for(let k=0;k<4200;k++){
  const x=rng()*TILE,y=rng()*TILE,dir=rng()*6.283,t=Math.min(.999,Math.max(0,wave(x,y)+(rng()-.5)*.42))*(ramp.length-1),i=Math.floor(t),f=t-i,lift=k/4200
  for(let b=0;b<3;b++){
   const a=dir+(b-1)*.5+(rng()-.5)*.3,len=9+13*rng(),w=1.6+1.8*rng(),c=Math.cos(a),s=Math.sin(a),shade=(.8+.3*rng())*(.84+.16*lift)
   const col=[0,1,2].map(q=>Math.min(255,(ramp[i][q]*(1-f)+ramp[i+1][q]*f)*shade)),R=Math.ceil(len)
   for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){
    const u=dx*c+dy*s,v=-dx*s+dy*c;if(u<0||u>len||Math.abs(v)>w*(1-u/len)+.3)continue
    const o=((oy+((y+dy|0)%TILE+TILE)%TILE)*W+ox+((x+dx|0)%TILE+TILE)%TILE)*4,edge=v/w
    for(let q=0;q<3;q++)alb.data[o+q]=col[q]*(.9+.1*u/len)
    pbr.data[o]=(-s*edge*.16*.5+.5)*255;pbr.data[o+1]=(c*edge*.16*.5+.5)*255;pbr.data[o+2]=(.25+.6*lift)*255
   }
  }
 }
}
// The autumn path keeps its leaves, but in the muted earth of the palette (once: the check is its own mean).
{
 const L=5,each=f=>{for(let y=0;y<TILE;y++)for(let x=0;x<TILE;x++)f((((Math.floor(L/COLS)*TILE+y)*W+L%COLS*TILE+x)*4))},m=[0,0,0]
 each(o=>{for(let q=0;q<3;q++)m[q]+=alb.data[o+q]/(TILE*TILE)})
 console.log('autumn path',m.map(Math.round).join(' '))
 if(m[0]-m[2]>75){const to=[143,114,74];each(o=>{const l=(alb.data[o]*.35+alb.data[o+1]*.5+alb.data[o+2]*.15)/(m[0]*.35+m[1]*.5+m[2]*.15);for(let q=0;q<3;q++)alb.data[o+q]=Math.min(255,.72*to[q]*(.35+.65*l)+.28*alb.data[o+q]*.9)})}
}
// Gravel roads: crushed grey-brown stone, small and angular, packed smoother in the two wheel tracks.
{
 let seed=20815;const rng=()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}
 const ox=2*TILE,ramp=[0x6d6460,0x857a74,0x9c908a,0xb2a69f,0xcdc1b8].map(hex)
 const put=(x,y,col,nx,ny,h)=>{if(x<0||x>=TILE)return;const o=((y%TILE+TILE)%TILE*W+ox+x)*4;for(let q=0;q<3;q++)alb.data[o+q]=col[q];pbr.data[o]=(nx*.5+.5)*255;pbr.data[o+1]=(ny*.5+.5)*255;pbr.data[o+2]=h*255;rough.data[o]=rough.data[o+1]=rough.data[o+2]=242}
 const wave=(x,y)=>.5+.22*Math.sin(y/TILE*6.283+x/60)+.18*Math.cos(y/TILE*12.566-x/38),edge=y=>66+9*Math.sin(y/TILE*12.566)+6*Math.sin(y/TILE*31.416+1)
 for(let y=0;y<TILE;y++)for(let x=0;x<TILE;x++){const e=edge(y);if(x<e||x>TILE-e*.95)continue;const k=.9+.1*wave(x,y)+(rng()-.5)*.08;put(x,y,[112*k,102*k,95*k],0,0,.3)}
 for(let k=0;k<34000;k++){
  const y=Math.floor(rng()*TILE),e=edge(y),x=e-7+rng()*(TILE-2*e+14),track=Math.min(Math.abs(x-178),Math.abs(x-334))<34,r=(track?1.5:1.8)+(rng()**6)*(track?2.4:5.5),n=4+Math.floor(rng()*2),turn=rng()*6.283
  const P=Array.from({length:n},(_,i)=>{const a=turn+i/n*6.283+(rng()-.5)*.6,q=r*(.75+.4*rng());return [Math.cos(a)*q,Math.sin(a)*q]}),t=Math.min(.999,Math.max(0,.06+.82*rng()+.12*wave(x,y)-(track?.04:0)))*4,i=Math.floor(t),f=t-i
  const tx=(rng()-.5)*.55,ty=(rng()-.5)*.55,lit=1+(-tx-ty)*.2,col=[0,1,2].map(q=>Math.min(255,(ramp[i][q]*(1-f)+ramp[i+1][q]*f)*lit)),R=Math.ceil(r*1.2)
  for(let dy=-R;dy<=R;dy++)for(let dx=-R;dx<=R;dx++){let inside=true;for(let j=0;j<n&&inside;j++){const a=P[j],b=P[(j+1)%n];if((b[0]-a[0])*(dy-a[1])-(b[1]-a[1])*(dx-a[0])<0)inside=false}
   if(inside)put(Math.floor(x)+dx,y+dy,col,tx,ty,.45+.4*rng())}
 }
}
// The grass along the road tiles takes the meadow's olive instead of its own bright green.
for(const layer of [2,3,4]){
 const ox=layer%COLS*TILE,oy=Math.floor(layer/COLS)*TILE
 for(let y=0;y<TILE;y++)for(let x=0;x<TILE;x++){const o=((oy+y)*W+ox+x)*4,[r,g,b]=alb.data.subarray(o,o+3);const t=Math.min(1,Math.max(0,(g/(r+1)-1.03)/.13))*Math.min(1,Math.max(0,(g/(b+1)-1.1)/.15));if(!t)continue;const l=(.3*r+.59*g+.11*b)/132*.8+.14;[128,134,72].forEach((v,q)=>{alb.data[o+q]=Math.min(255,alb.data[o+q]*(1-t)+v*l*t)})}
}
const save=(m,o)=>sharp(m.data,{raw:{width:m.info.width,height:m.info.height,channels:4}}).removeAlpha().webp(o).toFile(`${DIR}/${m.name}.webp`)
await Promise.all([save(alb,{quality:92}),save(pbr,{lossless:true,effort:4}),save(rough,{quality:90})])
if(DIR==='public/terrain'){
 // Keep the manifest the tests read in step: file sums, mean colours, how well each tile wraps.
 const file='reports/terrain-tiles.json',m=JSON.parse(fs.readFileSync(file,'utf8'))
 for(const n of ['albedo','pbr','rough']){const b=fs.readFileSync(`${DIR}/${n}.webp`);m[n].bytes=b.length;m[n].sha256=createHash('sha256').update(b).digest('hex');console.log(n,(b.length/1024|0)+' KB')}
 for(const layer of [...Object.keys(LAYERS),'2','3','4','5']){
  const px=(x,y,q)=>alb.data[((Math.floor(layer/COLS)*TILE+y)*W+layer%COLS*TILE+x)*4+q]/255,sum=[0,0,0]
  const step=(x0,x1)=>{let s=0;for(let y=0;y<TILE;y++)for(let q=0;q<3;q++)s+=(px(x0,y,q)-px(x1,y,q))**2;return Math.sqrt(s/TILE/3)}
  for(let y=0;y<TILE;y+=2)for(let x=0;x<TILE;x+=2)for(let q=0;q<3;q++)sum[q]+=px(x,y,q)
  // The usual step between neighbours, over seven columns: a single one can fall in a smooth rut.
  const l=m.layers[layer];if(+layer>5||layer==='2')l.source='tools/terrain-paint.mjs';l.seamRms=+step(TILE-1,0).toFixed(4);l.innerRms=+([1,2,3,4,5,6,7].reduce((q,k)=>q+step(TILE/8*k-1,TILE/8*k),0)/7).toFixed(4)
  l.meanColor='#'+sum.map(v=>Math.round(v/(TILE*TILE/4)*255).toString(16).padStart(2,'0')).join('')
 }
 fs.writeFileSync(file,JSON.stringify(m,null,2)+'\n')
}
