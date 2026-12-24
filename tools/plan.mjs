// A town as it really stands, drawn in the pixels of its plan: node --experimental-strip-types tools/plan.mjs <town> out.svg [x0 y0 x1 y1]
import fs from 'node:fs'
const v=await import('../src/valley.ts');v.useValley(true)
const {mapOf,frame,areas}=await import('../src/townMaps.ts'),{buildWorld}=await import('../src/world.ts')
const [,,name,out,...lim]=process.argv,m=mapOf(name),f=frame(m),[X0,Y0,X1,Y1]=lim.length?lim.map(Number):[0,0,1254,1254],c=Math.cos(m.turn),s=Math.sin(m.turn)
const px=(x,z)=>{const a=m.x-x,b=m.z-z;return [(c*a+s*b)/m.k+627,(-s*a+c*b)/m.k+627]}
const w=buildWorld(),k=1/m.k,P=p=>p.map(([x,z])=>px(x,z).map(q=>q.toFixed(0)).join()).join(' ')
let g=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${X0} ${Y0} ${X1-X0} ${Y1-Y0}" width="1400" height="${1400*(Y1-Y0)/(X1-X0)}" font-family="sans-serif"><rect x="${X0}" y="${Y0}" width="9999" height="9999" fill="#8c9c58"/>`
const st=14;for(let y=Y0;y<Y1;y+=st)for(let x=X0;x<X1;x+=st){const [a,b]=f.at(x+st/2,y+st/2),h=v.valleyHeight(a,b),wl=v.waterLevel(a,b);if(wl>h)g+=`<rect x="${x}" y="${y}" width="${st+.5}" height="${st+.5}" fill="${wl-h>1.5?'#3d8fa0':'#74c3c4'}"/>`;else{const q=Math.round((h-(m.level??v.valleyHeight(m.x,m.z)))*7);g+=`<rect x="${x}" y="${y}" width="${st+.5}" height="${st+.5}" fill="rgb(${140+q},${156+q},${88+q})"/>`}}
const A={cobble:'#c9b79a',paved:'#cfc4ae',asphalt:'#6d6e72',gravel:'#b3a98f',earth:'#a5825a',paint:'#fff',lawn:'#9ab864',wheat:'#d9b95a',corn:'#a9a04a',veg:'#7f9a4a',soil:'#7a5a3a',hay:'#d5c07a'},R={asphalt:'#4a4b50',cobble:'#a89a80',gravel:'#d6cba8',dirt:'#b08a5a',mud:'#6a4a2a',rock:'#999'}
for(const a of areas)if(a.town===name)g+=`<polygon points="${P(a.pts)}" fill="${A[a.kind]}" ${a.late?'stroke="#a33"':''}/>`
for(const r of v.roads)g+=`<polyline points="${P([...r.x].map((x,i)=>[x,r.z[i]]))}" fill="none" stroke="${R[r.kind]}" stroke-width="${r.width*k}" stroke-linecap="round" stroke-linejoin="round"/>`
const HOUSE=new Set(v.lots.map(l=>l.id))
for(const q of w.sites){const [x,y]=px(q.x,q.z);if(x<X0-60||x>X1+60||y<Y0-60||y>Y1+60)continue
 const tree=q.id in v.TREES;if(tree){g+=`<circle cx="${x}" cy="${y}" r="${q.w*.5*k}" fill="${/spruce|fir|pine/.test(q.id)?'#38562f':'#5f8c3a'}" opacity=".55"/>`;continue}
 if(/reeds/.test(q.id)){g+=`<circle cx="${x}" cy="${y}" r="3" fill="#cde27a"/>`;continue}
 const co=Math.cos(q.yaw),si=Math.sin(q.yaw),q4=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>[q.x+a*q.w/2*co+b*q.d/2*si,q.z-a*q.w/2*si+b*q.d/2*co])
 const house=HOUSE.has(q.id);g+=`<polygon points="${P(q4)}" fill="${house?'#b5493a':/rock/.test(q.id)?'#888':'#e8c04a'}" stroke="#222"/>`
 if(house)g+=`<line x1="${px(...q4[2])[0]}" y1="${px(...q4[2])[1]}" x2="${px(...q4[3])[0]}" y2="${px(...q4[3])[1]}" stroke="#ff0" stroke-width="6"/>`
 if(!/rock|fence|hedge|crop|wall|rail/.test(q.id)&&(X1-X0<1300||house))g+=`<text x="${x}" y="${y}" font-size="${house?15:10}" text-anchor="middle">${q.id.replace('_house','')}</text>`}
for(const l of w.lines.flat()){const [x,y]=px(l.x,l.z);g+=`<circle cx="${x}" cy="${y}" r="7" fill="#f0f"/>`}
for(const q of w.services){const [x,y]=px(q.x,q.z);g+=`<circle cx="${x}" cy="${y}" r="5" fill="#00f"/>`}
for(let i=Math.ceil(X0/100)*100;i<X1;i+=100)g+=`<line x1="${i}" x2="${i}" y1="${Y0}" y2="${Y1}" stroke="#0004"/><text x="${i+2}" y="${Y0+16}" font-size="16">${i}</text>`
for(let i=Math.ceil(Y0/100)*100;i<Y1;i+=100)g+=`<line y1="${i}" y2="${i}" x1="${X0}" x2="${X1}" stroke="#0004"/><text x="${X0+2}" y="${i-2}" font-size="16">${i}</text>`
fs.writeFileSync(out,g+'</svg>');console.log(name,v.lots.filter(l=>l.town===name).length,'yapı; sığmayan:',w.missed.join(' | '))
