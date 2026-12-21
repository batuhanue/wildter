// Sign-in: Google gives the game an ID token (web: Google Identity Services button;
// Android app: the native account picker). The game server checks it and answers with its
// own session ticket, which is all the game keeps (localStorage).
import type {Profile} from './protocol.ts'

export type Session={server:string,token:string,profile:Profile}
const KEY='wildter.session',SERVER_KEY='wildter.server'

// Accepts "host", "host/" or a full URL; a bare host gets https:// (http:// for localhost).
export function normalize(raw:string|undefined|null){
 let v=(raw??'').trim().replace(/\/+$/,'')
 if(!v)return null
 if(!/^https?:\/\//i.test(v))v=(/^(localhost|127\.0\.0\.1)(:|$)/.test(v)?'http://':'https://')+v
 try{const u=new URL(v);return u.origin}catch{return null}
}
// Server address: ?server=… (remembered), else the build's VITE_WILDTER_SERVER ("self": this page's own origin).
export function serverUrl():string|null{
 try{
  const q=new URLSearchParams(location.search).get('server')
  if(q==='off')localStorage.removeItem(SERVER_KEY)
  const n=normalize(q)
  if(n){localStorage.setItem(SERVER_KEY,n);return n}
  const s=normalize(localStorage.getItem(SERVER_KEY))
  if(s)return s
 }catch{}
 const env=import.meta.env.VITE_WILDTER_SERVER as string|undefined
 // "self": the game is served by the game server itself (Railway image).
 if(env==='self')return typeof location!=='undefined'?location.origin:null
 return normalize(env)
}

export function saved(server:string):Session|null{
 try{
  const s=JSON.parse(localStorage.getItem(KEY)??'null') as Session|null
  return s&&s.server===server&&typeof s.token==='string'?s:null
 }catch{return null}
}
export const forget=()=>{try{localStorage.removeItem(KEY)}catch{}}
const keep=(s:Session)=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}}

async function call<T>(server:string,path:string,init?:RequestInit):Promise<T>{
 const r=await fetch(server+path,{...init,headers:{'Content-Type':'application/json',...init?.headers}})
 const body=await r.json().catch(()=>({}))
 if(!r.ok)throw Error(body.error??'Sunucu hatası '+r.status)
 return body as T
}
export const serverConfig=(server:string)=>call<{protocol:number,googleClientId:string|null,dev:boolean}>(server,'/config')

// Still valid on the server? (Ticket expired or account removed → null.)
export async function check(s:Session){
 try{
  const {profile}=await call<{profile:Profile}>(s.server,'/me',{headers:{Authorization:'Bearer '+s.token}})
  const fresh={...s,profile};keep(fresh);return fresh
 }catch{return null}
}

export async function exchange(server:string,credential:string){
 const {token,profile}=await call<{token:string,profile:Profile}>(server,'/auth/google',{method:'POST',body:JSON.stringify({credential})})
 const s={server,token,profile};keep(s);return s
}
export async function devLogin(server:string,name:string){
 const {token,profile}=await call<{token:string,profile:Profile}>(server,'/auth/dev',{method:'POST',body:JSON.stringify({name})})
 const s={server,token,profile};keep(s);return s
}

// Saved game on the player's account (src/simulation/save.ts). keepalive lets the last
// write leave while the page closes.
export async function loadSave(s:Session){
 return (await call<{save:unknown}>(s.server,'/save',{headers:{Authorization:'Bearer '+s.token}})).save
}
export async function storeSave(s:Session,save:unknown,keepalive=false){
 await call(s.server,'/save',{method:'PUT',keepalive,headers:{Authorization:'Bearer '+s.token},body:JSON.stringify({save})})
}

const native=()=>!!(window as {Capacitor?:{isNativePlatform?():boolean}}).Capacitor?.isNativePlatform?.()

// Android app: Google blocks its web sign-in inside embedded WebViews, so the app asks the
// system account picker (Credential Manager) for an ID token issued to the web client id.
export async function nativeGoogle(clientId:string){
 const {SocialLogin}=await import('@capgo/capacitor-social-login')
 await SocialLogin.initialize({google:{webClientId:clientId,mode:'online'}})
 const r=await SocialLogin.login({provider:'google',options:{scopes:['email','profile']}})
 const res=r.result as {responseType?:string,idToken?:string|null}
 if(!res.idToken)throw Error('Google kimlik bilgisi alınamadı')
 return res.idToken
}

type GsiId={initialize(o:object):void,renderButton(el:HTMLElement,o:object):void,disableAutoSelect():void}
let gsi:Promise<GsiId>|undefined
function loadGsi(){
 gsi??=new Promise((resolve,reject)=>{
  const s=document.createElement('script')
  s.src='https://accounts.google.com/gsi/client';s.async=true
  s.onload=()=>{const id=(window as {google?:{accounts?:{id?:GsiId}}}).google?.accounts?.id;id?resolve(id):reject(Error('Google'))}
  s.onerror=()=>{gsi=undefined;reject(Error('Google giriş betiği yüklenemedi'))}
  document.head.append(s)
 })
 return gsi
}
// Web: Google's own button (required by Google's branding rules) inside our dialog.
export async function googleButton(host:HTMLElement,clientId:string,onCredential:(c:string)=>void){
 if(native()){
  const b=document.createElement('button')
  b.className='googleNative';b.type='button';b.textContent='Google ile giriş yap'
  b.onclick=()=>void nativeGoogle(clientId).then(onCredential).catch(e=>host.dispatchEvent(new CustomEvent('signin-error',{detail:e})))
  host.replaceChildren(b)
  return
 }
 const id=await loadGsi()
 id.initialize({client_id:clientId,callback:(r:{credential:string})=>onCredential(r.credential),ux_mode:'popup',auto_select:false,itp_support:true})
 host.replaceChildren()
 id.renderButton(host,{theme:'filled_black',size:'large',shape:'pill',text:'signin_with',locale:'tr',width:260})
}
export async function googleSignOut(){
 if(native()){try{const {SocialLogin}=await import('@capgo/capacitor-social-login');await SocialLogin.logout({provider:'google'})}catch{}}
 else gsi?.then(id=>id.disableAutoSelect()).catch(()=>{})
}
