import * as T from 'three'

// One tileable fractal-noise texture shared by the terrain, sky and water shaders. A single
// lookup replaces three octaves of sine-hash noise (twelve hashes) per call.
// The tile covers CELLS noise cells: sample with p/CELLS to match value noise at p.
export const CELLS=64
let cached:T.DataTexture|null=null
export function noiseTexture(){
 if(cached)return cached
 const n=512,data=new Uint8Array(n*n)
 const layer=(cells:number,seed:number)=>{
  const g=new Float32Array(cells*cells)
  let s=seed
  for(let i=0;i<g.length;i++){s=(Math.imul(s,1664525)+1013904223)>>>0;g[i]=((s>>>8)&0xffff)/65535}
  return (u:number,v:number)=>{
   const x=u*cells,y=v*cells,i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j
   // Quintic easing: no visible cell edges in clouds or water.
   const a=fx*fx*fx*(fx*(fx*6-15)+10),b=fy*fy*fy*(fy*(fy*6-15)+10)
   const at=(p:number,q:number)=>g[(q%cells)*cells+p%cells]
   return (at(i,j)*(1-a)+at(i+1,j)*a)*(1-b)+(at(i,j+1)*(1-a)+at(i+1,j+1)*a)*b
  }
 }
 const a=layer(CELLS,11),b=layer(CELLS*2,29),c=layer(CELLS*4,53)
 for(let j=0;j<n;j++)for(let i=0;i<n;i++)
  data[j*n+i]=Math.round(255*(a(i/n,j/n)*.58+b(i/n,j/n)*.29+c(i/n,j/n)*.13))
 const t=new T.DataTexture(data,n,n,T.RedFormat)
 t.wrapS=t.wrapT=T.RepeatWrapping
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true
 t.needsUpdate=true
 return cached=t
}

/** The same value the shaders' wtFbm(p) reads, so grass and ground agree on where a patch is. */
export function noiseAt(x:number,z:number){
 const d=noiseTexture().image.data as Uint8Array,n=512,u=x/CELLS*n-.5,v=z/CELLS*n-.5,i=Math.floor(u),j=Math.floor(v),fx=u-i,fz=v-j
 const at=(a:number,b:number)=>d[((b%n+n)%n)*n+(a%n+n)%n]/255
 return (at(i,j)*(1-fx)+at(i+1,j)*fx)*(1-fz)+(at(i,j+1)*(1-fx)+at(i+1,j+1)*fx)*fz
}
