import {BOOK,ORDER} from '../book.mjs';import fs from 'node:fs'
const o={order:ORDER.flatMap(a=>a[1])};for(const k in BOOK)o[k]={call:BOOK[k][4]};fs.writeFileSync(process.env.PAGES+'/book.json',JSON.stringify(o))
