// Exercise the production mobile controls and input sampler in isolation.
// Run with Node 22.18+ and Playwright Chromium.
const {chromium}=require('playwright')
const {readFileSync}=require('node:fs')
const {stripTypeScriptTypes}=require('node:module')
const assert=require('node:assert/strict')
const read=p=>readFileSync(p,'utf8')
const script=p=>stripTypeScriptTypes(read(p)).replace(/^export /gm,'')
async function run(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']})
 try{
  const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:844,height:390}})
  const errors=[]
  page.on('pageerror',err=>errors.push(String(err)))
  await page.setContent(read('index.html').replace(/<script type="module".*?<\/script>/,''))
  await page.addStyleTag({content:read('src/style.css')})
  await page.addScriptTag({content:script('src/simulation/core.ts')+'\n'+script('src/client/mobileControls.ts')+`
   const input=new InputState(),events=new AbortController()
   const game={drive:{range:'4H',handbrake:false},ignition:{phase:'RUNNING'}}
   const controls=createMobileControls(input,{press:s=>window.last=s,toggleSeat(){},toggleInventory(){},toggleHandbrake(){},toggleIgnition(){}},{signal:events.signal})
   window.sample=()=>input.read(1)
   window.mode=walk=>{
    game.walker=walk
    document.body.dataset.pov=walk?'walk':'drive'
    controls.clear();controls.sync(game,'test')
   }
   for(const id of ['loading','jobHud','prompt','campHud'])document.getElementById(id).hidden=true
   window.mode(false)
   document.getElementById('drivetrain').style.cssText='width:104px;height:150px'
  `})
  const session=await page.context().newCDPSession(page)
  const touch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points})
  const sample=()=>page.evaluate(()=>window.sample())
  const sizes=[[320,568],[360,800],[390,844],[412,915],[568,320],[640,360],[667,375],[780,360],[844,390],[915,412],[1024,768],[768,1024]]
  for(const [width,height] of sizes){
   await page.setViewportSize({width,height})
   for(const walk of [false,true]){
    const result=await page.evaluate(walk=>{
     window.mode(walk)
     const names=['#minimap','.clock','.mQuickBar','#openSettings',...(walk?['#mStick','.mWalkBtns']:['.vhud','#mSteerPad','.mPedalCluster'])]
     const boxes=names.map(n=>document.querySelector(n).getBoundingClientRect())
     const issues=[]
     boxes.forEach((a,i)=>{
      if(a.width<=0||a.height<=0||a.left<0||a.top<0||a.right>innerWidth+.1||a.bottom>innerHeight+.1)issues.push('bounds '+names[i])
      for(let j=0;j<i;j++){
       const b=boxes[j]
       if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)issues.push(names[i]+' intersects '+names[j])
      }
     })
     if(boxes[0].left>30||boxes[0].top>30||boxes[0].width>=200)issues.push('map placement')
     if(!walk&&(boxes[4].left<innerWidth/2||boxes[5].left>30||boxes[5].bottom<innerHeight-40))issues.push('driving placement')
     return issues
    },walk)
    assert.deepEqual(result,[],width+'x'+height+' '+walk+' '+result.join(', '))
   }
  }
  await page.setViewportSize({width:844,height:390})
  await page.evaluate(()=>window.mode(false))
  await page.waitForTimeout(100)
  const box=await page.locator('#mSteerPad').boundingBox()
  const x=box.x+box.width/2,y=box.y+box.height/2,r=box.width*.39
  const arc=a=>({x:x+r*Math.sin(a),y:y-r*Math.cos(a),id:1})
  const gas=await page.locator('.mGas').boundingBox()
  const pedal={x:gas.x+gas.width/2,y:gas.y+gas.height/2,id:2}
  await touch('touchStart',[arc(0)])
  await touch('touchStart',[arc(0),pedal])
  await touch('touchMove',[arc(.86),pedal])
  await page.waitForTimeout(50)
  const mid=await sample()
  assert.ok(mid.steer<-.08&&mid.steer>-.13&&mid.throttle>0,JSON.stringify(mid))
  for(const a of [2.3,3.6,5,6.4,8]){await touch('touchMove',[arc(a),pedal]);await page.waitForTimeout(35)}
  await page.waitForTimeout(50)
  assert.equal((await sample()).steer,-1)
  await touch('touchCancel',[])
  assert.equal((await sample()).steer,0)
  assert.equal((await sample()).throttle,0)
  await touch('touchStart',[arc(0)])
  await touch('touchMove',[arc(-.9)])
  await page.waitForTimeout(50)
  assert.ok((await sample()).steer>.09)
  for(const a of [2.3,3.6,5,6.4,8]){await touch('touchMove',[arc(-a)]);await page.waitForTimeout(35)}
  assert.equal((await sample()).steer,1)
  await touch('touchEnd',[])
  assert.equal((await sample()).steer,0)
  await touch('touchStart',[{x,y,id:1}])
  await touch('touchMove',[{x:x+40,y,id:1}])
  await page.waitForTimeout(50)
  assert.ok((await sample()).steer<-.3)
  await touch('touchEnd',[])
  await page.tap('#mCam')
  assert.equal(await page.evaluate(()=>window.last),'KeyC')
  // Crossing the angular branch cut must be a small positive turn.
  await touch('touchStart',[arc(-1.65)])
  await touch('touchMove',[arc(-1.35)])
  await page.waitForTimeout(45)
  const seam=await sample()
  assert.ok(seam.steer<0&&seam.steer>-.3)
  await touch('touchEnd',[])
  const point=async(sel,id)=>{
   const b=await page.locator(sel).boundingBox()
   return {x:b.x+b.width/2,y:b.y+b.height/2,id}
  }
  const brake=await point('.mBrake',3),rev=await point('.mRev',4)
  await touch('touchStart',[brake])
  assert.equal((await sample()).brake,1)
  await touch('touchEnd',[])
  assert.equal((await sample()).brake,0)
  await touch('touchStart',[rev])
  assert.ok((await sample()).throttle<0)
  await touch('touchEnd',[])
  await touch('touchStart',[arc(0)])
  await touch('touchStart',[arc(0),pedal])
  await touch('touchMove',[arc(-1.1),pedal])
  await page.waitForTimeout(50)
  await page.setViewportSize({width:390,height:844})
  await page.waitForTimeout(150)
  const released=await sample()
  assert.equal(released.steer,0)
  assert.equal(released.throttle,0)
  await touch('touchEnd',[])
  console.log('wrap, brake, reverse and orientation change OK',seam.steer)
  assert.deepEqual(errors,[])
  console.log('Mobile controls:',sizes.length,'viewports x drive/walk, arc, slide, multitouch, cancel and camera OK',mid)
 }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1})

