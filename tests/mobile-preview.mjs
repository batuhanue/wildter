import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {brotliDecompressSync} from 'node:zlib'
import chromium from '/tmp/mobile-check/node_modules/@sparticuz/chromium/build/index.js'
const libs='/tmp/mobile-check/node_modules/@sparticuz/chromium/bin/al2023.tar.br'
execFileSync('tar',['-xf','-','-C','/tmp/mobile-check'],{input:brotliDecompressSync(readFileSync(libs))})
process.env.LD_LIBRARY_PATH='/tmp/mobile-check/al2023/lib:/tmp/mobile-check/lib:/tmp:'+(process.env.LD_LIBRARY_PATH||'')
process.env.CHROMIUM_PATH=await chromium.executablePath()
await import('./mobile-controls.cjs')
