// Online play: wire protocol checks, session tickets, Google ID token verification, room
// rules, and a live server with two clients.
import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import {spawn} from 'node:child_process'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import path from 'node:path'
import WebSocket from 'ws'
import {checkState,plausible,pack,displayName,PROTOCOL} from '../src/net/protocol.ts'
import {sessions} from '../server/src/session.mjs'
import {verifyIdToken} from '../server/src/google.mjs'
import {store} from '../server/src/store.mjs'
import {World} from '../server/src/world.mjs'

const state=(o={})=>({seq:1,p:[10,5,-20],q:[0,0,0,1],v:[1,0,2],rpm:900,gear:1,steer:.1,lights:false,resets:0,walk:null,...o})

test('protocol: accepts a sane state and rejects broken or out-of-range ones',()=>{
 assert.deepEqual(checkState(state()),state())
 for(const bad of [null,{},state({p:[1,2]}),state({p:[5000,0,0]}),state({q:[0,0,0,2]}),state({v:[90,0,0]}),
  state({rpm:-1}),state({gear:7}),state({gear:1.5}),state({lights:1}),state({walk:[1,2,3]}),state({seq:-1}),state({p:[NaN,0,0]})])
  assert.equal(checkState(bad),null)
 assert.ok(checkState(state({walk:[1,2,3,.5]})))
})
test('protocol: movement must fit the speed limit unless the player recovered',()=>{
 const a=state(),b=state({seq:2,p:[12,5,-20]})
 assert.ok(plausible(a,b,1/15))
 assert.ok(!plausible(a,state({seq:2,p:[300,5,-20]}),1/15),'teleport')
 assert.ok(plausible(a,state({seq:2,p:[300,5,-20],resets:1}),1/15),'recovery')
 assert.ok(!plausible(a,state({seq:2,p:[300,5,-20],resets:3}),1/15))
 assert.ok(!plausible(b,a,1/15),'old seq')
 const packed=pack(state({p:[1.23456,2,3]}))
 assert.deepEqual(packed.p,[1.23,2,3])
 assert.equal(displayName('  Ada  Lovelace '),'Ada')
 assert.equal(displayName('<script>'),'script')
 assert.equal(displayName(''),'Sürücü')
})
test('sessions: issued tickets check out; forged and expired ones do not',()=>{
 assert.throws(()=>sessions('short'))
 const s=sessions('x'.repeat(40),1000)
 const t=s.issue('abc',0)
 assert.equal(s.check(t,500),'abc')
 assert.equal(s.check(t,1500),null)
 assert.equal(s.check(t.slice(0,-2)+'aa',500),null)
 assert.equal(sessions('y'.repeat(40)).check(t,500),null)
 assert.equal(s.check('v1.e30.x',0),null)
})
test('google: verifies signature, audience, issuer and expiry',()=>{
 const {privateKey,publicKey}=crypto.generateKeyPairSync('rsa',{modulusLength:2048})
 const keys=new Map([['k1',publicKey]])
 const b64=o=>Buffer.from(JSON.stringify(o)).toString('base64url')
 const jwt=(body,kid='k1',key=privateKey)=>{
  const hp=b64({alg:'RS256',kid})+'.'+b64(body)
  return hp+'.'+crypto.sign('RSA-SHA256',Buffer.from(hp),key).toString('base64url')
 }
 const now=1_700_000_000_000,claims={iss:'https://accounts.google.com',aud:'web-id',sub:'123',given_name:'Ada',name:'Ada L',email:'a@b.c',exp:now/1000+600,iat:now/1000}
 assert.deepEqual(verifyIdToken(jwt(claims),keys,['web-id'],now),{sub:'123',name:'Ada',picture:''})
 assert.throws(()=>verifyIdToken(jwt(claims),keys,['other'],now),/audience/)
 assert.throws(()=>verifyIdToken(jwt({...claims,iss:'evil'}),keys,['web-id'],now),/issuer/)
 assert.throws(()=>verifyIdToken(jwt({...claims,exp:now/1000-1}),keys,['web-id'],now),/expired/)
 assert.throws(()=>verifyIdToken(jwt(claims,'k2'),keys,['web-id'],now),/kid/)
 const other=crypto.generateKeyPairSync('rsa',{modulusLength:2048}).privateKey
 assert.throws(()=>verifyIdToken(jwt(claims,'k1',other),keys,['web-id'],now),/signature/)
})
test('store: stable hashed ids, no Google id or e-mail kept',()=>{
 const s=store(null)
 const a=s.upsert('google','108273645546372819',{name:'Ada'}),b=s.upsert('google','108273645546372819',{name:'Ada'})
 assert.equal(a.id,b.id);assert.equal(a.color,b.color);assert.equal(typeof a.color,'number')
 assert.ok(!JSON.stringify(a).includes('108273645546372819'))
 assert.notEqual(s.upsert('google','108273645546372820',{name:'B'}).id,a.id)
})
test('world: join, relay within range, reject cheats, replace second login',()=>{
 let t=0
 const w=new World(()=>t)
 const inbox=()=>{const m=[];return {m,send:x=>m.push(x)}}
 const A=inbox(),B=inbox(),C=inbox()
 const a=w.join({id:'a',name:'A',color:1},A.send),b=w.join({id:'b',name:'B',color:2},B.send)
 assert.equal(A.m[0].type,'welcome');assert.deepEqual(A.m[1],{type:'join',player:{id:'b',name:'B',color:2}})
 assert.deepEqual(B.m[0].roster.map(p=>p.id),['a'])
 assert.ok(w.message(a,{type:'state',state:state()}))
 assert.ok(w.message(b,{type:'state',state:state({p:[900,5,900]})}))
 w.broadcast()
 assert.deepEqual(B.m.at(-1).players,[],'out of interest range')
 t=100
 assert.ok(w.message(b,{type:'state',state:state({seq:2,p:[905,5,900]})}))
 assert.ok(w.message(b,{type:'state',state:state({seq:3,p:[12,5,-20],resets:1})}),'recovery may jump')
 w.broadcast()
 assert.equal(B.m.at(-1).players[0].id,'a')
 assert.equal(A.m.at(-1).players[0].p[0],12)
 t=200
 w.message(a,{type:'state',state:state({seq:2,p:[600,5,-20]})})
 assert.equal(A.m.at(-1).type,'reject')
 // Second login of account b replaces the first.
 let closed=false;b.close=()=>{closed=true}
 w.join({id:'b',name:'B',color:2},C.send)
 assert.ok(closed);assert.equal(B.m.at(-1).type,'kick');assert.equal(w.players.size,2)
 w.leave(b) // the old socket's close must not remove the new one
 assert.equal(w.players.size,2)
 // Flooding closes the connection.
 let ok=true;for(let i=0;i<40;i++)ok=w.message(a,{type:'ping',t:i})&&ok
 assert.equal(ok,false)
})

test('server: two signed-in clients see each other',async t=>{
 const port=18000+Math.floor(Math.random()*1000)
 const dir=mkdtempSync(path.join(tmpdir(),'wt-'))
 const srv=spawn(process.execPath,['server/src/main.mjs'],{env:{...process.env,PORT:String(port),SESSION_SECRET:'s'.repeat(40),ALLOW_DEV_LOGIN:'1',DATA_FILE:path.join(dir,'p.json'),GOOGLE_CLIENT_ID:''},stdio:['ignore','pipe','inherit']})
 t.after(()=>srv.kill())
 await new Promise((ok,fail)=>{srv.stdout.on('data',d=>String(d).includes('server on')&&ok());srv.on('exit',()=>fail(Error('server exited')))})
 const base=`http://127.0.0.1:${port}`
 const cfg=await (await fetch(base+'/config')).json()
 assert.deepEqual(cfg,{protocol:PROTOCOL,googleClientId:null,dev:true})
 assert.equal((await fetch(base+'/auth/google',{method:'POST',body:'{}'})).status,503)
 const login=async name=>(await (await fetch(base+'/auth/dev',{method:'POST',body:JSON.stringify({name})})).json())
 const [ada,bo]=await Promise.all([login('Ada'),login('Bo')])
 assert.equal((await fetch(base+'/me',{headers:{Authorization:'Bearer '+ada.token}})).status,200)
 assert.equal((await fetch(base+'/me',{headers:{Authorization:'Bearer nope'}})).status,401)
 // Saved game: empty at first, then whatever the player stored, only for that player.
 const auth={Authorization:'Bearer '+ada.token}
 assert.deepEqual(await (await fetch(base+'/save',{headers:auth})).json(),{save:null})
 const doc={v:1,at:123,freight:{money:450,deliveries:2}}
 assert.equal((await fetch(base+'/save',{method:'PUT',headers:auth,body:JSON.stringify({save:doc})})).status,200)
 assert.deepEqual((await (await fetch(base+'/save',{headers:auth})).json()).save,doc)
 assert.equal((await fetch(base+'/save',{method:'PUT',headers:{Authorization:'Bearer nope'},body:JSON.stringify({save:doc})})).status,401)
 assert.equal((await fetch(base+'/save',{method:'PUT',headers:auth,body:JSON.stringify({save:[1]})})).status,400)
 assert.equal((await fetch(base+'/save',{method:'PUT',headers:auth,body:JSON.stringify({save:{v:1,at:1,pad:'x'.repeat(40000)}})})).status,413)
 const connect=token=>new Promise((ok,fail)=>{
  const ws=new WebSocket(`ws://127.0.0.1:${port}/play`),inbox=[]
  ws.on('open',()=>ws.send(JSON.stringify({type:'hello',protocol:PROTOCOL,token})))
  ws.on('message',d=>{const m=JSON.parse(d);inbox.push(m);if(m.type==='welcome')ok({ws,inbox})})
  ws.on('close',c=>fail(Error('closed '+c)))
 })
 const bad=new WebSocket(`ws://127.0.0.1:${port}/play`)
 bad.on('open',()=>bad.send(JSON.stringify({type:'hello',protocol:PROTOCOL,token:'forged'})))
 assert.equal(await new Promise(r=>bad.on('close',r)),4004)
 const A=await connect(ada.token),B=await connect(bo.token)
 A.ws.send(JSON.stringify({type:'state',state:state()}))
 const seen=await new Promise(r=>{const i=setInterval(()=>{const s=B.inbox.find(m=>m.type==='snap'&&m.players.length);if(s){clearInterval(i);r(s)}},20)})
 assert.equal(seen.players[0].id,ada.profile.id)
 assert.deepEqual(seen.players[0].p,[10,5,-20])
 assert.ok(A.inbox.some(m=>m.type==='join'&&m.player.name==='Bo'))
 B.ws.close()
 await new Promise(r=>{const i=setInterval(()=>{if(A.inbox.some(m=>m.type==='leave')){clearInterval(i);r()}},20)})
 A.ws.removeAllListeners('close');A.ws.close()
})
test('client: server address is normalised (scheme added, path and slash dropped)',async()=>{
 const {normalize}=await import('../src/net/auth.ts')
 assert.equal(normalize('wildter-production.up.railway.app'),'https://wildter-production.up.railway.app')
 assert.equal(normalize(' https://x.up.railway.app/health/ '),'https://x.up.railway.app')
 assert.equal(normalize('localhost:8787'),'http://localhost:8787')
 assert.equal(normalize(''),null)
 assert.equal(normalize(undefined),null)
})
