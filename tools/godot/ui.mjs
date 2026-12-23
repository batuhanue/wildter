// Icons and the map picture for the native HUD, from the web game's own drawings:
// node tools/godot/ui.mjs   (after maps.mjs)
import fs from 'node:fs'
import sharp from 'sharp'
import {icons} from '../../src/client/icons.ts'
import {useValley,roads,snowAt} from '../../src/valley.ts'
useValley(true)
const {height,surfaceAt,SIZE}=await import('../../src/world.ts')
const html=fs.readFileSync('index.html','utf8'),out={}
const body=s=>s.replace(/^[\s\S]*?<svg[^>]*>/,'').replace(/<\/svg>[\s\S]*$/,'').replace(/ class="[^"]*"/g,'')
for(const [k,v] of Object.entries(icons))out[k]=body(v)
for(const [k,id] of Object.entries({seat:'mSeat',cam:'mCam',ignition:'mIgnition',pack:'mInv',alt:'mAlt',use:'mUse',brake:'x" data-mkey="Space" class="mBrake',gas:'x" data-mkey="KeyW" class="mGas',jump:'x" data-mkey="Space" class="mJump',pause:'openMenu'})){
 const at=html.indexOf(id.startsWith('x"')?id.slice(3):`id="${id}"`);out[k]=body(html.slice(at,at+900))
}
// Drawn for the touch interface only.
Object.assign(out,{
 bidon:out.can,
 door:'<path d="M5 21V11l6-7h8v17zM7.600 11.200H16.600V6.400H12zM14.300 15.200h2.800v-1.300h-2.800z" fill="#fff" fill-rule="evenodd" stroke-width=".8"/>',
 heat:'<path d="M10 13.6V5.4a2 2 0 0 1 4 0v8.2a4.2 4.2 0 1 1-4 0z"/><path d="M12 9v7.4"/><circle cx="12" cy="17.2" r="1.4"/>',
 camp:'<path d="M12 5 4 19h16z" fill="#fff"/><path d="M11 3l1.4 2.4L13.6 3M9.6 19l2.4-5 2.4 5z"/>',
 hand:'<path d="M8 12.500V6a1.400 1.400 0 0 1 2.800 0v5M10.800 10.500V4.800a1.400 1.400 0 0 1 2.800 0v5.700M13.600 10.800V6a1.400 1.400 0 0 1 2.800 0v8.500c0 3.700-2 6-5 6-2.600 0-3.900-1.200-5-3.400l-1.900-3.700a1.400 1.400 0 0 1 2.400-1.400L8 14"/>',
 stone:'<path d="m3.500 17 2-6.500L11 6l6.500 2 3.500 6-1.500 4.500h-14zM5.500 10.500l6 2.500 6-5M11.500 13l1 5.500"/>',
 tyre:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="4"/><path d="M12 3.500V6M12 18v2.500M3.500 12H6M18 12h2.500M6 6l1.700 1.700M16.300 16.300 18 18M18 6l-1.700 1.700M7.700 16.300 6 18"/>',
 gate:'<path d="M3.500 21V10.200L12 3.500l8.500 6.700V21zM7.500 21v-8.500h9V21M12 12.500V21M7.500 12.500 12 21M12 12.500 16.500 21"/>',
 boat:'<path d="M2.500 11.500h19c-1 4.200-3.200 6.500-6 6.500H8.500c-3 0-5-2.300-6-6.500zM8 14.500h8M9.500 11.500 4 4.500M4 4.500 2.800 3M14.500 11.500 20 4.500M20 4.500l1.200-1.500M3 21c1.500-1 3-1 4.500 0s3 1 4.500 0 3-1 4.500 0 3 1 4.500 0"/>',
 jack:'<path d="M9 3v16.500M9 6.500h.01M9 9.500h.01M9 12.500h.01M4.500 20.500h9M6.800 11.500h4.400v4.500H6.800zM11.200 12.500h4M11.200 15l8.300-6.500"/>',
 boards:'<path d="M8 3h8v18H8zM10.500 3v2.500h3V3M10.500 21v-2.500h3V21M10.500 9h.01M13.500 9h.01M10.500 12h.01M13.500 12h.01M10.500 15h.01M13.500 15h.01"/>',
 down:'<path d="M12 4v10M7.500 10 12 14.500 16.500 10M5 19.500h14"/>',
 fuel:'<path d="M5 20.500V5.500Q5 4 6.500 4h6Q14 4 14 5.500v15M3.500 20.500h12M7.500 7.500h4V11h-4zM14 12.500h1.500q1.500 0 1.500 1.500v2.500a1.500 1.500 0 0 0 3 0V9.500l-3-3"/>',
 can:'<path d="M5 8.500 7.500 6H16l3 3v11.500H5zM8 6V3.500h6V6M16 6l2-2M8 11l8 7M16 11l-8 7"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',minus:'<path d="M5 12h14"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>',
 north:'<path d="M12 3l4 9H8z" fill="#f0a33c" stroke="none"/><path d="M12 21l-4-9h8z" fill="#f3ecd6" stroke="none"/>',
 centre:'<circle cx="12" cy="12" r="6.500"/><circle cx="12" cy="12" r="1.500"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3"/>',
 truck:'<path d="M2.500 16.500v-5l3-1 2-4h13v10h-2M8.500 16.500h6M4.500 16.500h-2M7.500 7v3.500h13M13.500 6.500v4"/><circle cx="6.500" cy="17" r="2"/><circle cx="16.500" cy="17" r="2"/>',
 lights:'<path d="M12.500 5.500c5 0 8.500 2.500 8.500 6.500s-3.500 6.500-8.500 6.500c-1.500-4-1.500-9 0-13zM3 7h6M2.500 10.300h6M2.500 13.700h6M3 17h6"/>',
 horn:'<path d="M9 10.500 19 6.500v11L9 13.500zM9 10.500H6a2 2 0 0 0-2 2v0a2 2 0 0 0 2 2h1M7.500 14.500V17h4v-2.700M21.500 9.500v5"/>',
 run:'<circle cx="15.500" cy="4.500" r="1.800"/><path d="M7 9.500 10.500 7l4 1.500-2.500 5 3.500 2.500-.5 5M12 13.500 10 17l-5 .5M14.500 8.500l2 3h3.500M2 11h2.500M1.500 14H5"/>',
 gear:'<circle cx="12" cy="12" r="3.200"/><path d="M10.300 2.800h3.400l.6 2.600 2 1.100 2.500-.8 1.700 3-1.900 1.800v2.400l1.900 1.800-1.700 3-2.500-.8-2 1.100-.6 2.600h-3.400l-.6-2.600-2-1.100-2.500.8-1.700-3 1.900-1.800v-2.400L3.500 8.700l1.700-3 2.500.8 2-1.100z"/>',
 screen:'<path d="M3 4.500h18v12H3zM8.500 20.500h7M12 16.500v4"/>',
 sound:'<path d="M4 9.500h3.500L12 5.500v13l-4.500-4H4zM15 9.500a4 4 0 0 1 0 5M17.500 7a7.500 7.500 0 0 1 0 10"/>',
 pad:'<path d="M7 7h10c3 0 4.500 5 4.500 8.500 0 2.500-3 3-4.500.5l-1-1.500H8L7 16c-1.500 2.500-4.500 2-4.500-.5C2.500 12 4 7 7 7zM8 9.500v3M6.500 11h3M15.500 11h.01M17.500 9.800h.01"/>',
 steer:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.300"/><path d="M3.200 10.500 9.700 12M20.800 10.500 14.300 12M12 14.300V21"/>',
 arrows:'<path d="M9 7 4 12l5 5zM15 7l5 5-5 5z"/>',
 left:'<path d="M15 5 8 12l7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',
 tilt:'<path d="m6.500 8.500 12-2 1.500 9-12 2zM3 10.500c-.7 2-.7 4 .3 6M21.500 7.500c.8 2 .8 4 0 6"/>',
 size:'<path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M11 4h2M11 20h2M4 11v2M20 11v2"/>',
 check:'<path d="m5 12.500 4.500 4.500L19 7"/>',back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',
 reset:'<path d="M5 5v5h5M5.500 9.500a7.500 7.500 0 1 1-1 5"/>',map:'<path d="m3.500 6 5.500-2 6 2 5.500-2v14l-5.500 2-6-2-5.500 2zM9 4v14M15 6v14"/>',
 rescue:'<path d="M12 21V9M7 13.500 12 8l5 5.500M4 4h16"/>',play:'<path d="M8 5v14l11-7z"/>',
 hook:'<path d="M12 6.500v4.500M12 11c3 0 4.500 1.800 4.500 4.200a4.500 4.500 0 0 1-9 0M7.500 15.200l-1.700 1.300M7.500 15.200l1.900 1.200"/><circle cx="12" cy="4.500" r="2"/>',
 reel:'<path d="M4 5v14M20 12H8M12 7.500 7.500 12l4.500 4.500"/>',pay:'<path d="M4 5v14M8 12h12M15.500 7.500 20 12l-4.500 4.500"/>',
 lock:'<path d="M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3M12 14.500v2"/>',up:'<path d="m5 15 7-7 7 7"/>',lower:'<path d="m5 9 7 7 7-7"/>',
 log:'<circle cx="6.500" cy="15" r="3.500"/><circle cx="6.500" cy="15" r=".8"/><path d="M5.300 11.700 16.500 7a3.500 3.500 0 0 1 2.700 6.500L7.800 18.200"/>',
 coin:'<circle cx="12" cy="12" r="9"/><path d="M10.500 6.500V17c3.500 0 5.500-2 5.500-5M8 11.500l6-2.500M8 14.500l6-2.500"/>',
 shop:'<path d="M4.500 11v9h15v-9M3 10.500l2-6h14l2 6zM9.500 20v-5h5v5"/>',home:'<path d="M3.500 11.500 12 4l8.500 7.500M6 10v10h12V10M10 20v-5.500h4V20"/>',
 board:'<path d="M4 4h16v11H4zM7.500 15v6M16.500 15v6M7.500 8h9M7.500 11h6"/>',
 wrench:'<path d="M20.300 5.200 17.300 8.200l-1.500-1.500 3-3a4.800 4.800 0 0 0-6.300 6.300L5 17.500A2.100 2.100 0 0 0 8 20.500l7.500-7.500a4.800 4.800 0 0 0 4.800-7.800z"/>',
 brakelamp:'<circle cx="12" cy="12" r="5.500"/><path d="M12 9v3.500M12 15h.01M4.800 6a9.500 9.500 0 0 0 0 12M19.200 6a9.500 9.500 0 0 1 0 12"/>',
 handbrake:'<path d="M2.500 18.500h7l1-3.500 9.500-6.500a1.600 1.600 0 0 0-1.800-2.600L7.500 12.500l-5 2.500z"/>',
 pedal:'<path d="M5 18.500h12.500L20 7l-9 3z"/>',move:'<path d="M12 4v16M4 12h16M9.500 6.500 12 4l2.500 2.500M9.500 17.500 12 20l2.500-2.500M6.500 9.500 4 12l2.500 2.500M17.500 9.500 20 12l-2.500 2.500"/>'})
fs.writeFileSync('godot/scripts/icons.gd','class_name Icons\n## Generated by tools/godot/ui.mjs from the web game\'s icons (24 px grid, one stroke).\nconst PATHS := '+JSON.stringify(out,null,'\t')+'\n')
fs.mkdirSync('godot/textures/ui',{recursive:true});fs.mkdirSync('godot/ui',{recursive:true})
const ring=(r,w,c,o)=>`<circle cx="80" cy="80" r="${r}" fill="none" stroke="${c}" stroke-width="${w}" stroke-opacity="${o}"/>`
fs.writeFileSync('godot/ui/wheel.svg',`<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 160 160"><circle cx="80" cy="80" r="66" fill="#171b12" fill-opacity=".12"/>${ring(70,13,'#85877a',.72)}<path d="M17 66 62 69 64 92 58 92 24 78 16 78ZM143 66 98 69 96 92 102 92 136 78 144 78ZM68 98 92 98 86 118 87 146 73 146 74 118Z" fill="#94958a" fill-opacity=".85" stroke="#efe6cb" stroke-opacity=".55" stroke-width="1.500"/><circle cx="80" cy="80" r="21" fill="#23271c" fill-opacity=".9" stroke="#efe6cb" stroke-opacity=".75" stroke-width="2"/>${ring(77,1.8,'#efe6cb',.8)}${ring(63.5,1.5,'#efe6cb',.6)}<path d="m67 87 9-12 4 5 4-4 9 11z" fill="#efe6cb"/></svg>`)
// Pedals: worn metal plates, the brake with holes, the throttle with slots.
const plate=(w,h,skew,inner)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${w*2}" height="${h*2}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="${w}" y2="${h}"><stop offset="0" stop-color="#b3b3a4"/><stop offset=".5" stop-color="#8b8c7f"/><stop offset="1" stop-color="#6b6d62"/></linearGradient></defs><g transform="translate(${skew*h} 0) skewX(${-Math.atan(skew)*180/Math.PI})"><rect x="3" y="3" width="${w-skew*h-6}" height="${h-6}" rx="16" fill="url(#g)" fill-opacity=".8" stroke="#e9e3d0" stroke-opacity=".85" stroke-width="2.500"/>${inner}</g></svg>`
const holes=[0,1].flatMap(j=>[0,1,2,3].map(i=>`<ellipse cx="${25+i*17+j*0}" cy="${24+j*17}" rx="5" ry="4.500" fill="#33362c" fill-opacity=".85"/>`)).join(''),slots=[0,1,2,3].map(i=>`<rect x="${17+i*18}" y="20" width="8" height="124" rx="4" fill="#33362c" fill-opacity=".85"/>`).join('')
fs.writeFileSync('godot/ui/brake.svg',plate(140,116,.2,holes));fs.writeFileSync('godot/ui/gas.svg',plate(140,196,.2,slots))
const N=2048,H=new Float32Array(N*N),img=Buffer.alloc(N*N*3),wx=p=>-((p+.5)/N-.5)*SIZE,wz=p=>(.5-(p+.5)/N)*SIZE
for(let y=0;y<N;y++)for(let x=0;x<N;x++)H[y*N+x]=height(wx(x),wz(y))
const e=SIZE/N
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 // Olive land with contour lines every 8 m, blue water, pale snow and rock.
 const X=wx(x),Z=wz(y),s=surfaceAt(X,Z),c=s==='water'?[86,128,150]:snowAt(X,Z)>.35?[136,142,124]:s==='rock'?[98,98,78]:[70,80,52],h=(i,j)=>H[Math.min(N-1,Math.max(0,j))*N+Math.min(N-1,Math.max(0,i))]
 const dx=h(x-1,y)-h(x+1,y),dz=h(x,y-1)-h(x,y+1),shade=s==='water'?1:Math.max(.8,Math.min(1.18,1+(dx*.5+dz*.5)/(2*e)*.5))
 const v=h(x,y)/8,away=Math.abs(v-Math.round(v))/Math.max(1e-4,Math.hypot(dx,dz)/16),line=s==='water'?0:Math.max(0,1.15-away)*Math.min(1,Math.hypot(dx,dz)*4)*.38
 for(let k=0;k<3;k++)img[(y*N+x)*3+k]=Math.min(255,c[k]*shade*(1-line)+[172,178,132][k]*line)
}
// Bare ground for the full map, whose roads are drawn as lines and stay sharp; the web game uses the same picture.
const ground=await sharp(img,{raw:{width:N,height:N,channels:3}}).webp({quality:84}).toBuffer()
fs.writeFileSync('public/map.webp',ground);fs.writeFileSync('godot/textures/ui/ground.webp',ground)
const k=N/SIZE,paths=[0,1].map(pass=>roads.map(r=>{const w=(r.kind==='asphalt'?7:r.kind==='cobble'?5:4)*k;let d='';for(let i=0;i<r.x.length;i+=2)d+=(i?'L':'M')+((-r.x[i]+SIZE/2)*k).toFixed(1)+' '+((-r.z[i]+SIZE/2)*k).toFixed(1)
 return `<path d="${d}" stroke="${pass?(r.kind==='asphalt'?'#e39a3c':r.kind==='cobble'?'#d8cba6':'#c9b88c'):'#33392a'}" stroke-width="${pass?w:w+3*k}"/>`}).join('')).join('')
await sharp(img,{raw:{width:N,height:N,channels:3}}).composite([{input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${N}" height="${N}" fill="none" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`)}]).webp({quality:88}).toFile('godot/textures/ui/map.webp')
console.log(Object.keys(out).length,'icons')
