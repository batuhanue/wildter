// Sign-in dialog and the online session around a running game. Online play is optional:
// with no server configured, or after "Çevrimdışı oyna", the game stays single-player.
import {serverUrl,saved,check,forget,serverConfig,exchange,devLogin,googleButton,googleSignOut,type Session} from '../net/auth.ts'
import {Online} from '../net/online.ts'

const SKIP='wildter.offline'

export type Account={online?:Online,session?:Session,available:boolean,name?:string,label():string,open():void,dispose():void}

export function account(onStatus:()=>void,say:(text:string,seconds?:number)=>void,onSession:(s:Session|undefined)=>void=()=>{}):Account{
 const server=serverUrl()
 let online:Online|undefined,session:Session|undefined,closed=false
 const dialog=document.createElement('dialog')
 dialog.className='account'
 // Typing a name must not drive the truck.
 for(const t of ['keydown','keyup'] as const)dialog.addEventListener(t,e=>e.stopPropagation())
 document.body.append(dialog)

 const connect=(s:Session)=>{
  session=s
  online?.close()
  online=new Online(s,{
   change:()=>{onStatus()},
   kicked:reason=>say(reason,5),
   invalid:()=>{forget();session=undefined;online=undefined;onSession(undefined);say('Oturum süresi doldu, yeniden giriş yap',5);onStatus();open()}
  })
  onSession(s)
  onStatus()
 }
 const signedIn=(s:Session)=>{try{localStorage.removeItem(SKIP)}catch{};dialog.close();say('Hoş geldin, '+s.profile.name,3);connect(s)}
 const fail=(e:unknown)=>{
  const msg=dialog.querySelector('.error')
  if(msg)msg.textContent=e instanceof Error?e.message:'Giriş yapılamadı'
 }

 async function open(){
  if(closed)return
  dialog.replaceChildren()
  const h=document.createElement('h2'),p=document.createElement('p'),err=document.createElement('p')
  err.className='error'
  h.textContent='Wild Terrain · Çevrimiçi'
  dialog.append(h,p)
  if(!server){
   p.textContent='Bu sürümde oyun sunucusu tanımlı değil; tek kişilik oynanıyor.'
   dialog.append(button('Tamam',()=>dialog.close()))
   if(!dialog.open)dialog.showModal()
   return
  }
  if(session&&online){
   p.textContent=`${session.profile.name} olarak giriş yaptın. ${online.status==='online'?'Vadide '+(online.roster.size+1)+' oyuncu var.':'Bağlanıyor…'}`
   dialog.append(button('Çıkış yap',async()=>{
    online?.close();online=undefined;session=undefined;onSession(undefined);forget();await googleSignOut()
    try{localStorage.setItem(SKIP,'1')}catch{}
    dialog.close();onStatus();say('Çıkış yapıldı',3)
   },'quiet'),button('Kapat',()=>dialog.close()))
   if(!dialog.open)dialog.showModal()
   return
  }
  p.textContent='Google hesabınla giriş yap, aynı vadide diğer sürücülerle buluş. İlerlemen hesabına kaydedilir; sunucuya adın, rengin ve oyun kaydın gider.'
  const slot=document.createElement('div');slot.className='google'
  slot.textContent='Bağlanıyor…'
  dialog.append(slot,err)
  if(!dialog.open)dialog.showModal()
  try{
   const cfg=await serverConfig(server)
   if(cfg.googleClientId){
    slot.addEventListener('signin-error',e=>fail((e as CustomEvent).detail))
    await googleButton(slot,cfg.googleClientId,c=>exchange(server,c).then(signedIn,fail))
   }else slot.textContent='Google girişi bu sunucuda henüz açılmadı.'
   if(cfg.dev){
    const name=document.createElement('input')
    name.placeholder='Test adı';name.maxLength=24;name.value='Sürücü'
    const row=document.createElement('div');row.className='dev'
    row.append(name,button('Test girişi',()=>devLogin(server,name.value).then(signedIn,fail),'quiet'))
    dialog.insertBefore(row,err)
   }
  }catch(e){
   slot.textContent=''
   // Name the address and the likely cause: a blocked origin and a wrong address both
   // surface as a failed fetch, so say what to check.
   fail(Error(`Sunucuya ulaşılamadı: ${server} · Bu sayfanın adresi (${location.origin}) sunucunun ALLOWED_ORIGINS listesinde mi, adres doğru mu?`))
   console.warn(e)
  }
  dialog.append(button('Kapat',()=>{try{localStorage.setItem(SKIP,'1')}catch{};dialog.close()},'quiet'))
 }
 function button(text:string,act:()=>unknown,kind=''){
  const b=document.createElement('button');b.type='button';b.textContent=text;b.className=kind
  b.onclick=()=>void act();return b
 }

 // Start: resume a saved session. Signing in is offered on the title screen.
 if(server){
  const s=saved(server)
  if(s)void check(s).then(fresh=>{if(closed)return;if(fresh)connect(fresh);else onStatus()})
 }
 return {
  get online(){return online},
  get session(){return session},
  available:!!server,
  get name(){return session?.profile.name},
  label(){
   if(!online)return server?'Yerel · giriş yap':'Yerel'
   const n=online.roster.size+1
   return online.status==='online'?`Çevrimiçi · ${n} oyuncu`:online.status==='closed'?'Bağlantı kapandı':'Bağlanıyor…'
  },
  open:()=>void open(),
  dispose(){closed=true;online?.close();dialog.remove()}
 }
}
