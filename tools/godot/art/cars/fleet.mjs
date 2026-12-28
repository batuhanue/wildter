// Writes how every car drives for the game: node fleet.mjs -> godot/data/cars.json
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {Kit} from '../wildter/kit.mjs'
import {build} from './car.mjs'
import {numbers} from './drive.mjs'
import {spots} from './spots.mjs'
import {SPECS} from './specs.mjs'
import {BOOK} from './book.mjs'
const o={}
/** Which bank of recordings (voices.mjs) an engine is heard with, and a little of its own pitch, so that no two are the same. */
function voice(id,[row,n,how]){
 const d=how.includes('d'),big=['01','17','27','37','46'],sport=['23','39','48'],hill=['09','16','19','34','47']
 const f=row==='V'&&n===8?'':d?(id==='36'?'d6b':n>5?'d6':n>4?'d5':'d4'):row==='H'?(n>5?'h6':['25','50'].includes(id)?'h4e':'h4'):row==='V'?'v6':n===3?'i3':n===5?'i5':n===6?(big.includes(id)?'i6b':'i6'):sport.includes(id)?'i4s':hill.includes(id)?'i4b':'i4'
 return [f,+(1+((+id*37%9)-4)*.009).toFixed(3)]}
for(const id of Object.keys(SPECS).sort()){const c=(await import(`./w${id}.mjs`)).default,k=new Kit(),i=build(k,c);o[id]={brand:c.brand,name:c.name,...numbers(id,i.s,c),price:BOOK[id][0],voice:[],...((c.under?.engine?.at?.[2]??1)<0?{aft:true}:{}),spots:spots(k,i,c)};o[id].voice=voice(id,o[id].sound);const t=i.s.camp;if(t?.top)o[id].camp=[+(t.base-.43-i.s.R+(t.angle?.18:.30)).toFixed(3),+(t.angle?t.top[2]*.35:t.top[2]).toFixed(3),t.angle?'Kamp tavanı':'Tavan çadırı']}
fs.writeFileSync(fileURLToPath(new URL('../../../../godot/data/cars.json',import.meta.url)),'{\n'+Object.entries(o).map(([k,v])=>`${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')+'\n}\n')
if(process.argv[2])for(const [k,v] of Object.entries(o))console.log(k,v.brand,v.name,'cg',v.at[1]+.43+v.R,'z',v.at[2],'corner',v.corner.join(),'rate',v.rate,'lock',v.lock,'spr',v.sprung,'whl',v.wheel,'axl',v.axle.join(),'turn',v.turn.join(),'sol',v.solid.join(),v.boxes.map(b=>b.join(' ')).join(' | '))
