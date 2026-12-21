// Wild Terrain room server: Google sign-in, session tickets and the shared valley.
//
// Environment:
//  PORT               listen port (default 8787)
//  GOOGLE_CLIENT_ID   OAuth web client id(s), comma separated (required for Google sign-in)
//  SESSION_SECRET     32+ random characters for signing session tickets (required)
//  ALLOWED_ORIGINS    browser origins allowed to call the API (comma separated)
//  DATA_FILE          player store (default data/players.json)
//  ALLOW_DEV_LOGIN=1  enables POST /auth/dev for local tests; never set it in production
//  WEB_ROOT           built game (vite dist) to serve on this address too (set in the Docker image)
import http from 'node:http'
import {WebSocketServer} from 'ws'
import {googleKeys,verifyIdToken} from './google.mjs'
import {sessions} from './session.mjs'
import {store} from './store.mjs'
import {World} from './world.mjs'
import {web} from './web.mjs'
import {PROTOCOL,displayName} from '../../src/net/protocol.ts'

const env=process.env
const port=+(env.PORT||8787)
const clientIds=(env.GOOGLE_CLIENT_ID||'').split(',').map(s=>s.trim()).filter(Boolean)
const origins=new Set((env.ALLOWED_ORIGINS||'http://localhost:5173,http://localhost:4173,https://localhost,capacitor://localhost').split(',').map(s=>s.trim()))
const tickets=sessions(env.SESSION_SECRET)
const accounts=store(env.DATA_FILE??'data/players.json')
const world=new World()
const site=web(env.WEB_ROOT)
// The game served from this server talks to it on its own address.
const own=(req,o)=>{try{return new URL(o).host===req.headers.host}catch{return false}}
const profile=a=>({id:a.id,name:a.name,color:a.color})

function cors(req,res){
 const o=req.headers.origin
 if(o&&origins.has(o)){res.setHeader('Access-Control-Allow-Origin',o);res.setHeader('Vary','Origin')}
 res.setHeader('Access-Control-Allow-Methods','GET,POST,PUT,OPTIONS')
 res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization')
}
const reply=(res,code,body)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body))}
function body(req,limit=8192){
 return new Promise((resolve,reject)=>{
  let size=0,chunks=[]
  // Too large: drain without keeping it, then answer (destroying the socket hides the reason).
  req.on('data',c=>{size+=c.length;if(size>256*1024)req.destroy();else if(size<=limit)chunks.push(c)})
  req.on('end',()=>{if(size>limit)return reject(Error('large'));try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}'))}catch{reject(Error('json'))}})
  req.on('error',reject)
 })
}
// Sign-in attempts per address: 20 a minute.
const attempts=new Map()
const limited=ip=>{const now=Date.now(),a=attempts.get(ip)??{n:0,t:now};if(now-a.t>60e3){a.n=0;a.t=now}a.n++;attempts.set(ip,a);return a.n>20}

const signed=req=>{const id=tickets.check((req.headers.authorization??'').replace(/^Bearer /,''));return id&&accounts.get(id)}
// A save is a few kilobytes; at most 12 writes a minute per account.
const SAVE_LIMIT=32768,writes=new Map()
const saves=id=>{const now=Date.now(),w=writes.get(id)??{n:0,t:now};if(now-w.t>60e3){w.n=0;w.t=now}w.n++;writes.set(id,w);return w.n>12}

const server=http.createServer(async(req,res)=>{
 cors(req,res)
 if(req.method==='OPTIONS'){res.writeHead(204);res.end();return}
 const url=new URL(req.url,'http://x')
 try{
  if(req.method==='GET'&&url.pathname==='/health')return reply(res,200,{ok:true,protocol:PROTOCOL,online:world.players.size})
  if(req.method==='GET'&&url.pathname==='/config')return reply(res,200,{protocol:PROTOCOL,googleClientId:clientIds[0]??null,dev:env.ALLOW_DEV_LOGIN==='1'})
  if(req.method==='POST'&&url.pathname==='/auth/google'){
   if(limited(req.socket.remoteAddress))return reply(res,429,{error:'Çok fazla deneme'})
   if(!clientIds.length)return reply(res,503,{error:'Google girişi sunucuda ayarlı değil'})
   const {credential}=await body(req)
   let g
   try{g=verifyIdToken(credential,await googleKeys(),clientIds)}
   catch(e){return reply(res,401,{error:'Google oturumu doğrulanamadı',detail:e.message})}
   const a=accounts.upsert('google',g.sub,{name:displayName(g.name)})
   return reply(res,200,{token:tickets.issue(a.id),profile:profile(a)})
  }
  if(req.method==='POST'&&url.pathname==='/auth/dev'&&env.ALLOW_DEV_LOGIN==='1'){
   const {name}=await body(req)
   const a=accounts.upsert('dev',displayName(name),{name:displayName(name)})
   return reply(res,200,{token:tickets.issue(a.id),profile:profile(a)})
  }
  if(req.method==='GET'&&url.pathname==='/me'){
   const a=signed(req)
   return a?reply(res,200,{profile:profile(a)}):reply(res,401,{error:'Oturum geçersiz'})
  }
  // The player's saved game (see src/simulation/save.ts). The server keeps it as given.
  if(url.pathname==='/save'&&(req.method==='GET'||req.method==='PUT')){
   const a=signed(req)
   if(!a)return reply(res,401,{error:'Oturum geçersiz'})
   if(req.method==='GET')return reply(res,200,{save:accounts.load(a.id)})
   if(saves(a.id))return reply(res,429,{error:'Çok sık kayıt'})
   const {save}=await body(req,SAVE_LIMIT)
   if(!save||typeof save!=='object'||Array.isArray(save)||!Number.isFinite(save.v)||!Number.isFinite(save.at))return reply(res,400,{error:'Kayıt okunamadı'})
   accounts.store(a.id,save)
   return reply(res,200,{ok:true})
  }
  if(site?.(req,res,url.pathname))return
  reply(res,404,{error:'Bulunamadı'})
 }catch(e){e?.message==='large'?reply(res,413,{error:'İstek çok büyük'}):reply(res,400,{error:'İstek okunamadı'})}
})

const wss=new WebSocketServer({server,path:'/play',maxPayload:4096,perMessageDeflate:false})
wss.on('connection',(socket,req)=>{
 const o=req.headers.origin
 if(o&&!origins.has(o)&&!own(req,o)){socket.close(4003,'origin');return}
 let player=null
 const send=m=>{if(socket.readyState===1)socket.send(JSON.stringify(m))}
 const hello=setTimeout(()=>socket.close(4001,'hello'),5000)
 socket.on('error',()=>socket.terminate())
 socket.on('close',()=>{clearTimeout(hello);world.leave(player)})
 socket.on('message',data=>{
  let m
  try{m=JSON.parse(data.toString())}catch{socket.close(1007,'json');return}
  if(!player){
   if(m?.type!=='hello')return socket.close(4001,'hello')
   if(m.protocol!==PROTOCOL)return socket.close(4002,'protocol')
   const id=tickets.check(m.token),a=id&&accounts.get(id)
   if(!a)return socket.close(4004,'session')
   clearTimeout(hello)
   accounts.touch(a.id)
   player=world.join(profile(a),send)
   if(!player)return socket.close(4005,'full')
   player.close=()=>socket.close(4006,'replaced')
   return
  }
  if(!world.message(player,m))socket.close(4008,'abuse')
 })
})
const tick=setInterval(()=>world.broadcast(),World.interval)
server.listen(port,()=>console.log(`Wild Terrain server on :${port} · Google ${clientIds.length?'on':'off'} · dev login ${env.ALLOW_DEV_LOGIN==='1'?'ON':'off'}`))
const stop=()=>{clearInterval(tick);accounts.flush();wss.close();server.close(()=>process.exit(0));setTimeout(()=>process.exit(0),2000).unref()}
process.on('SIGTERM',stop);process.on('SIGINT',stop)
