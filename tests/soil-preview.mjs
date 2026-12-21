import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {brotliDecompressSync} from 'node:zlib'
const libs='/tmp/wildter-check/node_modules/@sparticuz/chromium/bin/al2023.tar.br'
execFileSync('tar',['-xf','-','-C','/tmp/wildter-check'],{input:brotliDecompressSync(readFileSync(libs))})
process.env.LD_LIBRARY_PATH='/tmp/wildter-check/al2023/lib:/tmp/wildter-check/lib:/tmp:'+(process.env.LD_LIBRARY_PATH||'')
import chromium from '/tmp/wildter-check/node_modules/@sparticuz/chromium/build/index.js'
process.env.SOIL_CHROMIUM=await chromium.executablePath()
process.env.SOIL_ARGS=JSON.stringify(chromium.args)
await import('./soil-browser.mjs')
