// Wild Terrain room server: Google sign-in, session tickets and the shared valley.
//
// Environment:
//  PORT               listen port (default 8787)
//  GOOGLE_CLIENT_ID   OAuth web client id(s), comma separated (required for Google sign-in)
//  SESSION_SECRET     32+ random characters for signing session tickets (required)
//  ALLOWED_ORIGINS    browser origins allowed to call the API (comma separated)
//  DATA_FILE          player store (default data/players.json)
//  ALLOW_DEV_LOGIN=1  enables POST /auth/dev for local tests; never set it in production
import http from 'node:http'
import {WebSocketServer} from 'ws'
import {googleKeys,verifyIdToken} from './google.mjs'
import {sessions} from './session.mjs'
import {store} from './store.mjs'
import {World} from './world.mjs'
import {PROTOCOL,displayName} from '../../src/net/protocol.ts'

const env=process.env
const port=+(env.PORT||8787)
const clientIds=(env.GOOGLE_CLIENT_ID||'').split(',').map(s=>s.trim()).filter(Boolean)
const origins=new Set((env.ALLOWED_ORIGINS||'http://localhost:5173,http://localhost:4173,https://localhost,capacitor://localhost').split(',').map(s=>s.trim()))
const tickets=sessions(env.SESSION_SECRET)
const accounts=store(env.DATA_FILE??'data/players.json')
const world=new World()
const profile=a=>({id:a.id,name:a.name,color:a.color})

function cors(req,res){
 const o=req.headers.origin
 if(o&&origins.has(o)){res.setHeader('Access-Control-Allow-Origin',o);res.setHeader('Vary','Origin')}
 res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS')
 res.setHeader('Access-Control-Allow-Headers','Content-Type,Authorization')
}
const reply=(res,code,body)=>{res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body))}
function body(req){
 return new Promise((resolve,reject)=>{
  let size=0,chunks=[]
  req.on('data',c=>{if((size+=c.length)>8192){reject(Error('large'));req.destroy()}else chunks.push(c)})
  req.on('end',()=>{try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')||'{}'))}catch{reject(Error('json'))}})
  req.on('error',reject)
 })
}
// Sign-in attempts per address: 20 a minute.
const attempts=new Map()
const limited=ip=>{const now=Date.now(),a=attempts.get(ip)??{n:0,t:now};if(now-a.t>60e3){a.n=0;a.t=now}a.n++;attempts.set(ip,a);return a.n>20}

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
   const id=tickets.check((req.headers.authorization??'').replace(/^Bearer /,''))
   const a=id&&accounts.get(id)
   return a?reply(res,200,{profile:profile(a)}):reply(res,401,{error:'Oturum geçersiz'})
  }
  reply(res,404,{error:'Bulunamadı'})
 }catch(e){reply(res,400,{error:'İstek okunamadı'})}
})

const wss=new WebSocketServer({server,path:'/play',maxPayload:4096,perMessageDeflate:false})
wss.on('connection',(socket,req)=>{
 const o=req.headers.origin
 if(o&&!origins.has(o)){socket.close(4003,'origin');return}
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
