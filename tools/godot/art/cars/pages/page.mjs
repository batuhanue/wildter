// page.mjs ids... : the printed page of each car -> out/NN.png (1638x2048)
import {createRequire} from 'module';import fs from 'fs';import {BOOK,ORDER} from '../book.mjs'
const require=createRequire('/opt/node22/lib/node_modules/'),{chromium}=require('playwright')
const D=process.env.PAGES+'/',S=process.env.FONTS+'/',W=1638,H=2048,F=S+'fontsource-roboto-condensed-6.0.0/package/files/roboto-condensed-'
const font=[400,500,700].flatMap(w=>['latin-ext','latin'].map(s=>`@font-face{font-family:C;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(F+s+'-'+w+'-normal.woff2').toString('base64')});unicode-range:${s==='latin'?'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+2000-206F,U+20AC,U+2122,U+2212':'U+0100-02BA,U+02BD-02C5,U+1E00-1E9F,U+20A0-20AB,U+20AD-20CF'}}`)).join('')
const cars=JSON.parse(fs.readFileSync('godot/data/cars.json')),order=ORDER.flatMap(a=>a[1]),ink='#30271f',body='#2b241e'
const up=s=>s.toLocaleUpperCase('tr'),upn=s=>s.toUpperCase(),q=1.3585,X=v=>4.1+v*q,Y=v=>6.1+v*q
export const turns=c=>c.drive==='fwd'?'fwd':c.modes.length===1&&c.modes[0]==='2H'?'rwd':'4'
export const drive=c=>c.modes.length>1?c.modes.join(' · '):{fwd:'Önden',rwd:'Arkadan',4:'Sürekli 4x4'}[turns(c)]
export const box=c=>c.shift==='CVT'?'Kademesiz':`${c.box.length} ileri ${c.shift==='AT'?'otomatik':'düz'}`
const b=await chromium.launch(),g=await b.newPage({viewport:{width:W,height:H}})
const ids=process.argv.slice(2).length?process.argv.slice(2):order
for(const id of ids){const c=cars[id],[price,cls,plate,desc,call]=BOOK[id],i=order.indexOf(id),T=[],svg=[]
 const put=(x0,y0,x1,y1,t,fs_,wt,al,o='')=>T.push(`<div class="x ${al} ${o}" style="left:${X(x0)}px;top:${Y(y0)}px;width:${(x1-x0)*q}px;height:${(y1-y0)*q}px;font-size:${fs_*q}px;font-weight:${wt};color:${wt>=700?ink:body}"><span>${t}</span></div>`)
 put(140,127,1070,167,`WILDTER ARAÇ KATALOĞU – ${up(cls)}`,35,700,'c');put(466,207,742,262,upn(c.brand),50,700,'c')
 put(105,266,1102,334,upn(c.name),72,700,'c');put(205,1128,1002,1184,`₺${price.toLocaleString('tr')},00 – ${up(plate)}`,62,700,'c')
 // what it is to camp with: a bed inside, a roof that rises. The words are the vehicle's own (cars.json).
 const camp=[c.berth&&c.berth[2],c.camp&&c.camp[2]].filter(Boolean)
 put(104,1206,858,camp.length?1284:1318,desc,31,400,'l','wrap');if(camp.length)put(104,1288,858,1324,`<b>Kamp:</b> ${camp.join(' · ')}`,29,400,'l')
 const st=[['Güç',`${c.hp} BG`],['Ağırlık',`${c.kg.toLocaleString('tr')} kg`],['Çekiş',drive(c)],['Vites',box(c)]];[196,438,682,922].forEach((x,k)=>put(x,1350,x+[140,140,162,186][k],1416,`<b>${st[k][0]}:</b><br>${st[k][1]}`,29,400,'l'))
 // 3 callouts: words in the free corner, a pencilled arrow to the part
 const C=JSON.parse(fs.readFileSync(`${D}illo/${id}.json`)),ox=X(80),oy=Y(400)
 call.forEach(([,t],k)=>{const [sx,sy,px,py]=C[k],cx=ox+sx*1410,cy=oy+sy*945,tx=ox+px,ty=oy+py,w=300;const words=t.split(' ');let L=[t];if(t.length>16&&words.length>1){let m=1e9;for(let j=1;j<words.length;j++){const a=words.slice(0,j).join(' '),z=words.slice(j).join(' ');if(Math.max(a.length,z.length)<m){m=Math.max(a.length,z.length);L=[a,z]}}}
  const hh=L.length*45,ww=Math.max(...L.map(l=>l.length))*17;T.push(`<div class="x c halo" style="left:${cx-w/2}px;top:${cy-hh/2}px;width:${w}px;height:${hh}px;font-size:39px;color:${body}"><span>${L.join('<br>')}</span></div>`)
  const dx=tx-cx,dy=ty-cy,k1=Math.min((ww/2+12)/Math.abs(dx||1e-6),(hh/2+10)/Math.abs(dy||1e-6)),l=Math.hypot(dx,dy);if(k1<.95){const ax=cx+dx*k1,ay=cy+dy*k1,ux=dx/l,uy=dy/l,e=[tx,ty];svg.push(`<path d="M${ax} ${ay}L${e[0]-ux*9} ${e[1]-uy*9}" stroke="#fff" stroke-opacity=".85" stroke-width="7"/><path d="M${ax} ${ay}L${e[0]-ux*9} ${e[1]-uy*9}" stroke="#2a221b" stroke-width="2.8"/><path d="M${e[0]} ${e[1]}L${e[0]-ux*22-uy*7.5} ${e[1]-uy*22+ux*7.5}L${e[0]-ux*22+uy*7.5} ${e[1]-uy*22-ux*7.5}Z" fill="#2a221b" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/>`)}})
 // the order box the pencil ticks
 svg.push(`<g transform="translate(${X(990)} ${Y(1262)}) scale(${q})" fill="none" stroke="#3a3027" stroke-width="2.2"><path d="M-104 -34H112V34H-104Z" stroke-width="1.5"/><path d="M-99 -29H107V29H-99Z" stroke-width=".9"/><text x="32" y="10" text-anchor="end" font-size="28" font-weight="700" fill="#30271f" stroke="none" letter-spacing="1">SİPARİŞ</text><rect x="45" y="-15" width="30" height="30" rx="2"/></g>`)
 // drive and gearbox, drawn in the manner of the two printed signs beside them
 const on=turns(c)==='4',f=on||turns(c)==='fwd',r=on||turns(c)==='rwd',wh=(x,y,a)=>`<rect x="${x-6}" y="${y-11}" width="12" height="22" rx="3.5" ${a?'fill="#3a342e"':'fill="none"'} stroke="#3a342e" stroke-width="3"/>`
 svg.push(`<g transform="translate(${X(641)} ${Y(1382)}) scale(${q*1.02})" stroke="#3a342e" stroke-width="5" fill="none"><path d="M-20 -19H20M-20 19H20M0 -19V19"/>${wh(-24,-19,f)}${wh(24,-19,f)}${wh(-24,19,r)}${wh(24,19,r)}<circle cx="0" cy="${r?19:-19}" r="6.5" fill="#3a342e" stroke="none"/></g>`)
 svg.push(`<g transform="translate(${X(884)} ${Y(1382)}) scale(${q*1.02})" stroke="#3a342e" stroke-width="5" fill="none" stroke-linecap="round">${c.shift==='MT'?'<path d="M-20 -20V20M0 -20V20M20 -20V20M-20 0H20"/><circle cx="0" cy="-20" r="7.5" fill="#3a342e" stroke="none"/>':c.shift==='AT'?'<path d="M0 -24V24"/><path d="M12 -20H20M12 -7H20M12 6H20M12 19H20" stroke-width="4"/><circle cx="0" cy="8" r="9" fill="#3a342e" stroke="none"/>':'<circle cx="-14" cy="0" r="9"/><circle cx="14" cy="0" r="14"/><path d="M-15 -11L12 -17M-15 11L12 17" stroke-width="4"/>'}</g>`)
 const L=!(i%2)
 const doc=`<!doctype html><html lang=tr><meta charset=utf8><style>${font}*{margin:0;box-sizing:border-box}body{width:${W}px;height:${H}px;overflow:hidden;font-family:C;position:relative;isolation:isolate}
 #p{position:absolute;inset:0;background:url(file://${D}paper${i%4}.png);${L?'transform:scaleX(-1)':''}}#k{position:absolute;inset:0;background:#fff;mix-blend-mode:multiply;isolation:isolate}#k>img{position:absolute;left:0;top:0;width:${W}px;height:${H}px}#k>img.i{left:${ox}px;top:${oy}px;width:1410px;height:945px}
 .x{position:absolute;display:flex;align-items:center;white-space:nowrap;line-height:1.16}.x span{display:block;transform-origin:0 50%}.c{justify-content:center;text-align:center}.c span{transform-origin:50% 50%}.wrap{white-space:normal}.halo{text-shadow:0 0 .22em #fff,0 0 .22em #fff,0 0 .12em #fff,0 0 .3em #fff,0 0 .5em #fff}b{font-weight:700}svg{position:absolute;inset:0;font-family:C}</style><div id=p></div><div id=k><img class=i src="file://${D}illo/${id}.png"><img src="file://${D}frame.png" style="mix-blend-mode:multiply"><svg width=${W} height=${H}>${svg.join('')}</svg>${T.join('')}</div></html>`
 fs.writeFileSync(D+`p${process.pid}.html`,doc);await g.goto('file://'+D+`p${process.pid}.html`);await g.evaluate(()=>document.fonts.ready)
 const tight=await g.evaluate(()=>{const out=[];for(const e of document.querySelectorAll('.x')){const s=e.firstChild,f=parseFloat(e.style.fontSize),wrap=e.classList.contains('wrap');let k=1;if(wrap){while(s.offsetHeight>e.clientHeight&&k>.6){k*=.98;e.style.fontSize=f*k+'px'}}else{let sx=Math.min(1,e.clientWidth/s.offsetWidth);while(sx<.86&&k>.5){k*=.985;e.style.fontSize=f*k+'px';sx=Math.min(1,e.clientWidth/s.offsetWidth)}s.style.transform=`scaleX(${sx})`}if(k<.8)out.push([+k.toFixed(2),s.innerText.slice(0,40)])}return out})
 fs.mkdirSync(D+'out',{recursive:true});await g.screenshot({path:`${D}out/${id}.png`});console.log(id,JSON.stringify(tight))}
await b.close();fs.rmSync(D+`p${process.pid}.html`)
