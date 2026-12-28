// the two pages of contents -> out/index_0.png, index_1.png and godot/data/catalogue.json
import {createRequire} from 'module';import fs from 'fs';import {BOOK,ORDER} from '../book.mjs'
const require=createRequire('/opt/node22/lib/node_modules/'),{chromium}=require('playwright')
const D=process.env.PAGES+'/',S=process.env.FONTS+'/',W=1638,H=2048,F=S+'fontsource-roboto-condensed-6.0.0/package/files/roboto-condensed-'
const font=[400,500,700].flatMap(w=>['latin-ext','latin'].map(s=>`@font-face{font-family:C;font-weight:${w};src:url(data:font/woff2;base64,${fs.readFileSync(F+s+'-'+w+'-normal.woff2').toString('base64')});unicode-range:${s==='latin'?'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+2000-206F,U+20AC,U+2122,U+2212':'U+0100-02BA,U+02BD-02C5,U+1E00-1E9F,U+20A0-20AB,U+20AD-20CF'}}`)).join('')
const cars=JSON.parse(fs.readFileSync('godot/data/cars.json')),order=ORDER.flatMap(a=>a[1]),up=s=>s.toLocaleUpperCase('tr'),q=1.3585,X=v=>4.1+v*q,Y=v=>6.1+v*q
const FACE={'Kompakt sınıf':'08','Spor sınıfı':'23','Klasik otomobiller':'15','Dört mevsim steyşın':'07','Aile arazisi':'17','Klasik arazi':'27','Ağır sefer sınıfı':'01','İş kamyonetleri':'12','Panelvanlar':'20','Karavanlar':'25','Ağır iş sınıfı':'36'}
const SIDE=[ORDER.slice(0,6),ORDER.slice(6)],FIRST=4,index=[]
const b=await chromium.launch(),g=await b.newPage({viewport:{width:W,height:H}})
for(const [n,list] of SIDE.entries()){
 const y0=Y(404),y1=Y(1420),h=(y1-y0)/list.length
 const blocks=list.map(([cls,ids],k)=>{const thumb=`<div class=th><img src="file://${D}cut_${FACE[cls]}.png"></div>`,rows=`<div class=l>${ids.map(id=>`<div class=r data-id=${id}><span>${cars[id].brand} ${cars[id].name}</span><i></i><b>₺${cars[id].price.toLocaleString('tr')}</b></div>`).join('')}</div>`
  return `<div class="b ${(k+n)%2?'f':''}" data-id=${ids[0]} style="top:${y0+k*h}px;height:${h}px">${thumb}<div class=t><h2>${up(cls)}</h2>${rows}</div></div>`}).join('')
 const doc=`<!doctype html><html lang=tr><meta charset=utf8><style>${font}*{margin:0;box-sizing:border-box}body{width:${W}px;height:${H}px;overflow:hidden;font-family:C;position:relative;isolation:isolate;color:#2b241e}
 #p{position:absolute;inset:0;background:url(file://${D}paper${n+1}.png);${n?'':'transform:scaleX(-1)'}}#k{position:absolute;inset:0;background:#fff;mix-blend-mode:multiply;isolation:isolate}#k>img{position:absolute;left:0;top:0;width:${W}px;height:${H}px}
 .x{position:absolute;text-align:center;white-space:nowrap;font-weight:700;color:#30271f;left:0;width:${W}px}
 .b{position:absolute;left:${X(104)}px;width:${X(1096)-X(104)}px;display:flex;align-items:center;gap:34px;border-top:2px solid #6b5c4a}.b:first-of-type{border-top:0}.f{flex-direction:row-reverse}
 .th{width:300px;height:86%;display:flex;align-items:center;justify-content:center;flex:none}.th img{max-width:100%;max-height:100%}
 .t{flex:1}h2{font-size:43px;font-weight:700;letter-spacing:1px;margin-bottom:5px;color:#30271f}.l{columns:2;column-gap:44px}.r{display:flex;align-items:baseline;font-size:32px;line-height:41px;break-inside:avoid;white-space:nowrap}.r i{flex:1;border-bottom:2px dotted #8a7a66;margin:0 8px;transform:translateY(-6px)}.r b{font-weight:700}
 </style><div id=p></div><div id=k><img src="file://${D}frame2.png"><div class=x style="top:${Y(127)}px;height:${40*q}px;font-size:${35*q}px;line-height:${40*q}px">WILDTER ARAÇ KATALOĞU – ELLİ ARAÇ, ON İKİ MARKA</div><div class=x style="top:${Y(205)}px;font-size:${46*q}px;line-height:${58*q}px">İÇİNDEKİLER</div><div class=x style="top:${Y(262)}px;font-size:${70*q}px;line-height:${74*q}px">${n?'SEFER VE İŞ':'YOL VE PATİKA'}</div>${blocks}</div></html>`
 fs.writeFileSync(D+'ix.html',doc);await g.goto('file://'+D+'ix.html');await g.evaluate(()=>document.fonts.ready)
 const R=await g.evaluate(()=>[...document.querySelectorAll('.b')].map(b=>{const f=e=>{const r=e.getBoundingClientRect();return [r.left,r.top,r.right,r.bottom]};return [f(b),b.dataset.id,[...b.querySelectorAll('.r')].map(r=>[f(r),r.dataset.id]),b.querySelector('.t').scrollHeight>b.clientHeight||[...b.querySelectorAll('.r')].some(r=>r.scrollWidth>r.clientWidth+1)]}))
 const uv=r=>[r[0]/W,r[1]/H,r[2]/W,r[3]/H].map(v=>+v.toFixed(4));for(const [r,id,rows,bad] of R){if(bad)console.log('sigmadi',id);for(const [q2,i2] of rows)index.push([2+n,...uv(q2),FIRST+order.indexOf(i2)]);index.push([2+n,...uv(r),FIRST+order.indexOf(id)])}
 fs.mkdirSync(D+'out',{recursive:true});await g.screenshot({path:`${D}out/index_${n}.png`})}
await b.close()
const pages=['page_00','page_01','index_0','index_1',...order.map(i=>'car_'+i),...[2,3,4,5,6,7,8,9,10,11].map(i=>'page_'+String(i).padStart(2,'0'))]
fs.writeFileSync('godot/data/catalogue.json',JSON.stringify({pages,index}));console.log(pages.length,'sayfa',index.length,'yer')
