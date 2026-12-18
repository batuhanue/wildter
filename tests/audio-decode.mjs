import {serve} from '../tools/audio-local.mjs'
import {chromium} from 'playwright'
import assert from 'node:assert/strict'
const server=await serve(5197)
let browser
try{
 browser=await chromium.launch({channel:process.argv[2]||'chrome',args:['--disable-background-networking','--mute-audio']})
 const p=await browser.newPage()
 await p.route('**/audio-test',r=>r.fulfill({contentType:'text/html',body:'<button>Test</button>'}))
 await p.goto('http://127.0.0.1:5197/audio-test')
 await p.evaluate(async()=>{
  const {AudioBus}=await import('/src/client/audioBus.ts')
  const clips=await (await fetch('/__i6/index')).json()
  document.querySelector('button').onclick=()=>{window.bus=new AudioBus(clips);bus.ctx.resume()}
 })
 await p.click('button')
 const result=await p.evaluate(async()=>{
  const list=[]
  for(const a of bus.clips){
   const b=await bus.decode(a.id)
   if(b!==await bus.decode(a.id))throw Error('cache')
   let peak=0
   for(let c=0;c<b.numberOfChannels;c++)for(const x of b.getChannelData(c))peak=Math.max(peak,Math.abs(x))
   if(!(peak>0&&peak<1))throw Error(a.id)
   list.push([a.id,b.duration,b.numberOfChannels,peak])
  }
  const {RemoteEngines}=await import('/src/client/audioSpace.ts')
  const remote=new RemoteEngines(bus,'me','a',console.error)
  const send=(id,tick,x,epoch='a')=>remote.receive({id,tick,generation:1,epoch,p:[x,0,0],rpm:850,gear:'N',ratio:1},{x:0,y:0,z:0},0)
  send('me',1,0);send('other',1,71);send('old',1,1,'b')
  if(remote.cars.size)throw Error('self/epoch/radius')
  send('other',2,8);send('other',2,90);send('other',3,71)
  await new Promise(r=>setTimeout(r,40))
  if(remote.cars.size!==1||bus.live.size!==1)throw Error('remote voice')
  send('other',4,81);send('other',5,10);remote.expire(751)
  if(remote.cars.size)throw Error('stale')
  const voice=bus.play(await bus.decode('engine_idle'),true,bus.engine)
  voice.set(.1);voice.stop()
  await new Promise(r=>setTimeout(r,350))
  const state=[bus.ctx.state,bus.live.size,bus.cache.size,voice.source.loopEnd]
  bus.close()
  return {state,list}
 })
 console.log(JSON.stringify(result))
 assert.deepEqual(result.state,['running',0,12,8])
 assert.equal(result.list.length,12)
 assert(!result.list.some(x=>x[0].includes('sweep')))
}finally{await browser?.close();await server.close()}
