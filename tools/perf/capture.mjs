// The same frames every time: one picture per pose, with the clock, the wind and the random numbers held.
//   node tools/perf/capture.mjs outDir [quality] [width] [height] [port] [dpr]
// Run it against two servers (the reference commit in a worktree, and the change), or twice against one
// for the A/A check, then tools/perf/compare.py --dirs. POSES='[["name",[eye],[target]],...]' replaces the set.
// QUERY='&weather=rain' adds to the address.
import {createRequire} from 'node:module'
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs'
const {chromium}=createRequire(import.meta.url)('playwright')
const [dir='shots',quality='high',W='1280',H='720',port='5199',dpr='1']=process.argv.slice(2)
const poses=JSON.parse(process.env.POSES??readFileSync(new URL('./poses.json',import.meta.url),'utf8'))
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/opt/pw-browsers/chromium',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
const page=await browser.newPage({viewport:{width:+W,height:+H},deviceScaleFactor:+dpr})
page.on('pageerror',e=>console.log('HATA',e.message))
const T0=Date.parse('2026-01-01T09:00:00Z')
await page.clock.install({time:T0})
await page.addInitScript(q=>{localStorage.setItem('wildter.quality',q);let s=7;Math.random=()=>(s=(s*16807)%2147483647)/2147483647},quality)
await page.goto(`http://localhost:${port}/?engine=off${process.env.QUERY??''}`)
await page.waitForFunction(()=>window.__wildter&&document.body.dataset.phase==='running',null,{timeout:100000,polling:200})
await page.evaluate(()=>window.__wildter.view.ready)
// Loading takes a different time on every run; from here on the clock only moves when it is told to.
await page.clock.pauseAt(T0+3600e3-60e3)
await page.evaluate(()=>{
 const {game,view}=window.__wildter
 view.scene.onBeforeRender=r=>{window.__r=r}
 game.time.minutes=660;game.time.minutesPerSec=0
 // The scene only: no HUD, no truck motion.
 document.body.classList.add('capture')
 const s=document.createElement('style');s.textContent='body.capture>*:not(#game),body.capture #game>*:not(canvas){visibility:hidden!important}';document.head.append(s)
})
const stats=[];let at=T0+3600e3-50e3
for(const [name,eye,target,minutes=660] of poses){
 await page.evaluate(([e,t,m])=>{const {game,view}=window.__wildter;game.time.minutes=m;view.setShot(e,t)},[eye,target,minutes])
 // Time for the lists, the undergrowth and the grass to be planted: real frames on a held clock.
 for(let i=0;i<Number(process.env.FRAMES??45);i++)await page.clock.runFor(17)
 await page.clock.pauseAt(at+=10e3)
 for(let i=0;i<3;i++)await page.clock.runFor(17)
 const info=await page.evaluate(()=>{const {calls,triangles}=window.__wildter.view.profiler,c=document.querySelector('#game canvas');return {calls,triangles,buffer:[c.width,c.height],capped:c.dataset.capped??null}})
 await page.locator('#game canvas').screenshot({path:`${dir}/${name.replaceAll(' ','-')}.png`})
 stats.push({name,...info});console.log(JSON.stringify(stats.at(-1)))
}
writeFileSync(dir+'/stats.json',JSON.stringify({quality,size:[+W,+H],dpr:+dpr,poses:stats},null,1)+'\n')
await browser.close()
