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
for(const id of Object.keys(SPECS).sort()){const c=(await import(`./w${id}.mjs`)).default,k=new Kit(),i=build(k,c);o[id]={brand:c.brand,name:c.name,...numbers(id,i.s,c),price:BOOK[id][0],...((c.under?.engine?.at?.[2]??1)<0?{aft:true}:{}),spots:spots(k,i,c)};const t=i.s.camp;if(t?.top)o[id].camp=[+(t.base-.43-i.s.R+(t.angle?.18:.30)).toFixed(3),+(t.angle?t.top[2]*.35:t.top[2]).toFixed(3),t.angle?'Kamp tavanı':'Tavan çadırı']}
fs.writeFileSync(fileURLToPath(new URL('../../../../godot/data/cars.json',import.meta.url)),'{\n'+Object.entries(o).map(([k,v])=>`${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')+'\n}\n')
if(process.argv[2])for(const [k,v] of Object.entries(o))console.log(k,v.brand,v.name,'cg',v.at[1]+.43+v.R,'z',v.at[2],'corner',v.corner.join(),'rate',v.rate,'lock',v.lock,'spr',v.sprung,'whl',v.wheel,'axl',v.axle.join(),'turn',v.turn.join(),'sol',v.solid.join(),v.boxes.map(b=>b.join(' ')).join(' | '))
