// Where grass grows in the Godot game, and the plants that stand for a reason: at the foot of a wall, along a fence, on a
// verge, by the water, and the leaves under a tree. The bake leaves grass out of whole rectangles round every building and
// of a wide ring round every lake; here it comes up to the wall, the kerb and the wet edge.
//  grass.bin  2880 x 2880, one byte each: how thick the meadow stands on that metre.
//  extra.bin  plants per 32 m cell (u16 each), then eight bytes a plant: x, z in the cell (u16), kind, height (1/160 m), turn, tone.
import fs from 'node:fs'
export const KINDS=['heather','daisies','fern_plant','berry_bush','bell_spikes','turf','grass_clump','tall_grass','pebble','boulder','arnica','sapling','fallen_leaves']
const N=2880,H=N/2,CELL=32,smooth=(a,b,v)=>{const t=Math.min(1,Math.max(0,(v-a)/(b-a)));return t*t*(3-2*t)}
const hash=(x,z,k)=>{let h=(Math.imul(Math.round(x*64),374761393)^Math.imul(Math.round(z*64),668265263)^Math.imul(k+1,1274126177))>>>0;h=Math.imul(h^h>>>13,1103515245)>>>0;return ((h^h>>>16)>>>0)/4294967296}
const blur=(x,z,s)=>{const X=Math.floor(x/s),Z=Math.floor(z/s),u=smooth(0,1,x/s-X),v=smooth(0,1,z/s-Z),h=(i,j)=>hash((X+i)*1.7,(Z+j)*1.3,97);return (h(0,0)*(1-u)+h(1,0)*u)*(1-v)+(h(0,1)*(1-u)+h(1,1)*u)*v}
export async function meadow(dir,w,fresh,f32,spots=[]){
 const file=dir+'/grass.bin',kept=dir+'/grass.base.bin';if(fresh||!fs.existsSync(kept))fs.copyFileSync(file,kept)
 const V=await import('../../../src/valley.ts');V.useValley(true);const {areaAt}=await import('../../../src/townMaps.ts')
 const g=Uint8Array.from(fs.readFileSync(kept)),kind=fs.readFileSync(dir+'/surface.bin'),B=f32(w.blocks),at=(x,z)=>Math.floor(z+H)*N+Math.floor(x+H)
 // Everything solid that is not a tree keeps the grass off its own floor, no further than a hand's breadth.
 const foot=new Uint8Array(N*N),wide=(x,z,a,W,D,f)=>{const c=Math.cos(a),s=Math.sin(a),R=Math.hypot(W,D)/2+1;for(let j=Math.floor(z-R);j<=z+R;j++)for(let i=Math.floor(x-R);i<=x+R;i++){const dx=i+.5-x,dz=j+.5-z,e=Math.max(Math.abs(dx*c-dz*s)-W/2,Math.abs(dx*s+dz*c)-D/2),o=(j+H)*N+i+H;if(o>=0&&o<N*N)foot[o]=Math.max(foot[o],255*(1-smooth(-.35,.45,e)))}}
 for(let i=0;i<B.length;i+=8){const k=w.blockKinds[B[i]];if(k==='tree'||k==='sign'||k==='bridge')continue;const W=B[i+4],D=B[i+6];if(k==='rock'?W>1.6:W*D>1.2)wide(B[i+1],B[i+3],B[i+7],k==='rock'?W*.7:W,k==='rock'?D*.7:D)}
 for(const m of spots)if(m.w&&m.d)wide(m.x,m.z,m.yaw??0,m.w-.3,m.d-.3)
 let more=0
 for(let j=30;j<N-30;j++)for(let i=30;i<N-30;i++){
  const o=j*N+i,k=kind[o];if(k===8||k===4||k===6||g[o]>170&&!foot[o])continue
  const x=i+.5-H,z=j+.5-H;let v=g[o]
  if(v<=170&&(k===5||k===7||k===3)){
   const a=areaAt(x,z);if(a&&a.kind!=='lawn'){if(v)g[o]=Math.round(v*(1-foot[o]/255));continue}
   const l=V.waterLevel(x,z),up=l>-1e8?V.valleyHeight(x,z)-l:9,edge=V.distances(x,z).edge
   // Marsh stays mud; the shore of a lake grows green from the first dry step, in tongues.
   if(k===3&&l<-1e8)continue
   v=Math.max(v,255*(1-Math.min(1,V.snowAt(x,z)*2.5))*smooth(.1,.55,up-.28*(blur(x,z,3.1)-.5))*smooth(.15,.8,edge)*(.66+.34*blur(x,z,9)))
  }
  v*=1-foot[o]/255;if(v>g[o])more++;g[o]=Math.round(v)
 }
 fs.writeFileSync(file,g)
 // --- Plants with a place -------------------------------------------------------------------------------------------
 const cells=Array.from({length:(N/CELL)**2},()=>[]),many={}
 const free=(x,z)=>Math.abs(x)<H-30&&Math.abs(z)<H-30&&foot[at(x,z)]<90
 const put=(id,x,z,h,k=0)=>{const X=x+H,Z=z+H,c=Math.floor(Z/CELL)*(N/CELL)+Math.floor(X/CELL),b=Buffer.alloc(8);b.writeUInt16LE(Math.min(65535,X%CELL/CELL*65536),0);b.writeUInt16LE(Math.min(65535,Z%CELL/CELL*65536),2);b[4]=KINDS.indexOf(id);b[5]=Math.min(255,h*160);b[6]=hash(x,z,31+k)*256;b[7]=hash(x,z,41+k)*256;cells[c].push(b);many[id]=(many[id]??0)+1}
 const rows=function*(test){for(const s of w.sites)if(test.test(s.id)){const d=f32(s.data);for(let i=0;i<d.length;i+=8)yield [d[i],d[i+2],d[i+3],d[i+4],d[i+5],d[i+6],s.id]}}
 const lush=(x,z)=>g[at(x,z)]/255
 // Along the walls: shrubs at the corners, lupins and ferns between, the door left free.
 for(const [x,z,a,W,,D] of rows(/^(chalet|chalet_inn|blue_house|town_house|villa|fisher_house|garage_house|porch_house|red_farm|gallery_house|manor|wooden_cabin|chapel|church|market|barn|hay_store|shed|workshop|watermill|hangar)$/)){
  const c=Math.cos(a),s=Math.sin(a),round=2*(W+D);for(let q=.4;q<round;q+=.62){
   let u,v;const side=q<W?0:q<W+D?1:q<2*W+D?2:3,t=side===0?q:side===1?q-W:side===2?q-W-D:q-2*W-D,r=hash(x+q,z,3),off=.16+.5*r
   if(side===0){u=t-W/2;v=D/2+off;if(Math.abs(u)<W*.24+.6)continue}else if(side===1){u=W/2+off;v=D/2-t}else if(side===2){u=W/2-t;v=-D/2-off}else{u=-W/2-off;v=t-D/2}
   const X=x+u*c+v*s,Z=z-u*s+v*c;if(!free(X,Z)||lush(X,Z)<.18)continue
   const corner=Math.min(t,(side%2?D:W)-t)<.9,p=hash(X,Z,5),stand=blur(X,Z,2.3);if(p>(corner?.8:.3+.55*smooth(.35,.65,stand)))continue
   const m=hash(X,Z,6),id=corner&&m<.6?'berry_bush':m<.2?'berry_bush':m<.45?'bell_spikes':m<.62?'fern_plant':m<.84?'daisies':'grass_clump'
   put(id,X,Z,{berry_bush:.5+.42*r,bell_spikes:.6+.3*r,fern_plant:.45+.3*r,daisies:.36+.16*r,grass_clump:.3+.16*r}[id])
  }}
 // Along fences and dry walls the mower never comes near.
 for(const [x,z,a,W] of rows(/^(fence|wire_fence|stone_wall|lake_rail|hedge)$/)){
  const c=Math.cos(a),s=Math.sin(a);for(let q=-W/2;q<W/2;q+=.45)for(const e of [-1,1]){
   const r=hash(x+q,z+e,7),X=x+q*c+e*(.2+.4*r)*s,Z=z-q*s+e*(.2+.4*r)*c;if(!free(X,Z)||lush(X,Z)<.3)continue
   const p=hash(X,Z,8);if(p>.18+.5*smooth(.4,.7,blur(X,Z,4)))continue
   const m=hash(X,Z,9),id=m<.4?'grass_clump':m<.68?'daisies':m<.8?'bell_spikes':m<.9?'arnica':'fern_plant';put(id,X,Z,{grass_clump:.34+.2*r,daisies:.38+.18*r,bell_spikes:.55+.3*r,arnica:.36+.14*r,fern_plant:.42+.24*r}[id])
  }}
 // Village greens and verges: daisies in company, a few buttercups, tufts the scythe has missed.
 for(const t of w.towns){const R=(t.span||60)*1.5;for(let i=-R;i<R;i+=.95)for(let j=-R;j<R;j+=.95){
  const x=t.x+i+.9*hash(t.x+i,t.z+j,10),z=t.z+j+.9*hash(t.x+i,t.z+j,11),d=Math.hypot(x-t.x,z-t.z);if(d>R||!free(x,z)||lush(x,z)<.4)continue
  const r=hash(x,z,12),p=hash(x,z,13)/(1-.75*smooth(R*.7,R,d)),a=smooth(.5,.72,blur(x,z,6.5)),b=smooth(.56,.76,blur(x+300,z,9));
  if(p<.05+.36*a*a)put('daisies',x,z,.4+.2*r);else if(p<.075+.36*a*a+.24*b*b)put('arnica',x,z,.4+.16*r);else if(p<.125+.36*a*a+.26*b*b)put('grass_clump',x,z,.28+.22*r);else if(hash(x,z,25)>.9925)put('bell_spikes',x,z,.6+.3*r);else if(hash(x,z,26)>.9935&&V.distances(x,z).edge>1.6)put('berry_bush',x,z,.42+.42*r)
 }}
 // Shores: stones where the waves reach, sedge and flowers behind them.
 const reeds=[]
 for(const l of w.lakes){const R=Math.max(l.rx,l.rz)*1.5+6,town=w.towns.some(t=>t.span&&Math.hypot(t.x-l.x,t.z-l.z)<t.span+R),st=town?.62:1.1;for(let i=-R;i<R;i+=st)for(let j=-R;j<R;j+=st){
  const x=l.x+i+st*hash(l.x+i,l.z+j,14),z=l.z+j+st*hash(l.x+i,l.z+j,15),e=Math.hypot((x-l.x)/l.rx,(z-l.z)/l.rz);if(e<.75||e>1.5||!free(x,z))continue
  const level=V.waterLevel(x,z);if(level<-1e8)continue;const up=V.valleyHeight(x,z)-level;if(up<-.6||up>.7||V.distances(x,z).edge<.4)continue
  const k=kind[at(x,z)];if(k<3)continue
  const r=hash(x,z,16),p=hash(x,z,17),bed=blur(x,z,5.5),marsh=smooth(town?.38:.52,town?.54:.68,bed)
  if(up>-.22&&up<.3){const n=(1-marsh)*(1-Math.abs(up-.03)/.32);if(p<.34*n){put('pebble',x,z,.07+.24*r*r);continue}if(p<.4*n){put('boulder',x,z,.2+.42*r*r);continue}}
  if(up>-.42&&up<.06&&p>1-(town?.42:.3)*marsh){reeds.push([x,V.valleyHeight(x,z)-.05,z,r*6.28,1.5+.5*hash(x,z,18)]);continue}
  // On the bank the stones lie in families, a big one and those that split from it, and lupins stand in drifts.
  if(up>.06&&up<.7){const q=hash(x,z,31);if(q<(town?.34:.16)*smooth(.62,.8,blur(x+80,z,2.6))){put('boulder',x,z,.26+.62*r*r);continue}if(up>.16&&q>1-(town?.42:.24)*smooth(.6,.74,blur(x+500,z,3.6))){put('bell_spikes',x,z,.6+.34*r);continue}}
  if(up>.12&&p<(town?.4:.3)){const m=hash(x,z,19),id=m<.45?'grass_clump':m<.62?'tall_grass':m<.76?'daisies':m<.86?'fern_plant':m<.92?'bell_spikes':'berry_bush';put(id,x,z,{grass_clump:.36+.26*r,tall_grass:.4+.24*r,daisies:.38+.18*r,fern_plant:.5+.3*r,bell_spikes:.6+.3*r,berry_bush:.5+.42*r}[id])}
 }}
 // Leaves: under every broad crown, and blown into the corners of squares and streets.
 const strewn=(x,z)=>free(x,z)&&lush(x,z)<.35&&kind[at(x,z)]!==6&&kind[at(x,z)]!==8
 for(const [x,z,,W] of rows(/^(oak|birch|birch_bent)$/)){const n=Math.round(3+W*1.3);for(let q=0;q<n;q++){const a=hash(x+q,z,20)*6.283,r=W*(.15+.85*Math.sqrt(hash(x,z+q,21))),X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r;if(strewn(X,Z))put('fallen_leaves',X,Z,1)}}
 for(const t of w.towns){const R=(t.span||60)*1.2;for(let i=-R;i<R;i+=1.3)for(let j=-R;j<R;j+=1.3){const x=t.x+i+1.3*hash(t.x+i,t.z+j,22),z=t.z+j+1.3*hash(t.x+i,t.z+j,23);if(Math.hypot(x-t.x,z-t.z)>R||!strewn(x,z))continue;const near=lush(x+1.4,z)>.3||lush(x-1.4,z)>.3||lush(x,z+1.4)>.3||lush(x,z-1.4)>.3||foot[at(x+1,z)]>90||foot[at(x-1,z)]>90||foot[at(x,z+1)]>90||foot[at(x,z-1)]>90;if(hash(x,z,24)<(near?.3:.035)+.12*smooth(.55,.75,blur(x,z,5)))put('fallen_leaves',x,z,1)}}
 const count=Buffer.alloc(cells.length*2);for(const [i,c] of cells.entries())count.writeUInt16LE(c.length,i*2);fs.writeFileSync(dir+'/extra.bin',Buffer.concat([count,...cells.flat()]))
 console.log('grass on',more,'metres more; plants',JSON.stringify(many),'most in a cell',Math.max(...cells.map(c=>c.length)),'reeds',reeds.length);return reeds
}
