// Slot- and stack-based inventory container shared by the player's backpack and the vehicle's trunk.

export type InventoryItemId='matches'|'brush'|'wood'|'metal'|'tarp'|'can'|'pot'|'fruit'|'fish'|'cookedFish'|'smokedFish'|'canvas'|'nails'|'rod'|'axe'|'flashlight'|'battery'|'chair'|'lantern'|'saw'|'mix'

export type ItemDef={
 id:InventoryItemId
 name:string
 short:string
 maxStack:number
 weight:number
 desc:string
}

export const ITEMS:Record<InventoryItemId,ItemDef>={
 matches:{
  id:'matches',
  name:'Kibrit Kutusu',
  short:'Kibrit',
  maxStack:1,
  weight:.1,
  desc:'Kamp ateşini yakmak için kullanılır.'
 },
 wood:{
  id:'wood',
  name:'Odun',
  short:'Odun',
  maxStack:6,
  weight:2,
  desc:'Uzun yanar. Odunluğa dizilir, evde kullanılır.'
 },
 metal:{
  id:'metal',
  name:'Metal Boru',
  short:'Boru',
  maxStack:6,
  weight:2.5,
  desc:'Barınak direği, ev iskeleti.'
 },
 brush:{id:'brush',name:'Çalı Çırpı',short:'Çalı',maxStack:8,weight:.4,desc:'Ateşi tutuşturur, çabuk yanar.'},
 tarp:{id:'tarp',name:'Branda',short:'Branda',maxStack:1,weight:3,desc:'Dört direğin arasına gerilince barınak olur.'},
 can:{id:'can',name:'Su Bidonu',short:'Bidon',maxStack:1,weight:.6,desc:'5 litre içme suyu alır. Çeşmeden ya da kaynatılmış suyla dolar.'},
 pot:{id:'pot',name:'Tencere',short:'Tencere',maxStack:1,weight:1.1,desc:'Göl suyunu ateşte kaynatmak için.'},
 fruit:{id:'fruit',name:'Elma',short:'Elma',maxStack:6,weight:.2,desc:'Meyve ağaçlarından toplanır. Biraz doyurur, biraz da susuzluk giderir.'},
 fish:{id:'fish',name:'Çiğ Balık',short:'Balık',maxStack:4,weight:.6,desc:'Yanan kamp ateşinde pişirilmeli.'},
 cookedFish:{id:'cookedFish',name:'Pişmiş Balık',short:'Pişmiş',maxStack:4,weight:.5,desc:'İyice doyurur.'},
 smokedFish:{id:'smokedFish',name:'Tütsülenmiş Balık',short:'Tütsülü',maxStack:8,weight:.4,desc:'Bozulmaz, doyurur. Markette çiğ balıktan iyi para eder.'},
 canvas:{id:'canvas',name:'Çadır Bezi',short:'Bez',maxStack:1,weight:6,desc:'Kendi kampının çadırı ve tentesi için.'},
 nails:{id:'nails',name:'Çivi Kutusu',short:'Çivi',maxStack:6,weight:.8,desc:'Odunluk, masa, teras: kampta ne çakılacaksa.'},
 rod:{id:'rod',name:'Olta',short:'Olta',maxStack:1,weight:1,desc:'Göl ve dere kıyısında balık tutmak için.'},
 axe:{id:'axe',name:'Balta',short:'Balta',maxStack:1,weight:1.6,desc:'Ağaçtan odun keser.'},
 saw:{id:'saw',name:'Motorlu Testere',short:'Testere',maxStack:1,weight:5.6,desc:'Baltadan hızlı keser. Devri yeşilde tut, bastırıp boğma.'},
 mix:{id:'mix',name:'Testere Yakıtı',short:'Yakıt',maxStack:4,weight:.9,desc:'Benzin ve yağ karışımı. Testerenin deposu bitince kendiliğinden konur.'},
 flashlight:{id:'flashlight',name:'El Feneri',short:'Fener',maxStack:1,weight:.4,desc:'[L] ile aç/kapat. Bir pil yaklaşık 4 oyun saati yakar.'},
 chair:{id:'chair',name:'Kamp Sandalyesi',short:'Sandalye',maxStack:1,weight:3,desc:'Bagajdan alınca eline gelir, istediğin yere kurarsın.'},
 lantern:{id:'lantern',name:'Gaz Lambası',short:'Lamba',maxStack:1,weight:1.4,desc:'Bagajdan alınca eline gelir. [L] ile yakıp söndürürsün.'},
 battery:{id:'battery',name:'Yedek Pil',short:'Pil',maxStack:6,weight:.1,desc:'Fenerin pili bitince kendiliğinden takılır.'}
}

export type InventorySlot={
 id:InventoryItemId
 qty:number
}

export class Inventory {
 readonly capacity:number
 readonly slots:Array<InventorySlot|null>

 constructor(capacity:number){
  this.capacity=Math.max(1,Math.floor(capacity))
  this.slots=Array.from({length:this.capacity},()=>null)
 }

 clear(){
  for(let i=0;i<this.slots.length;i++)this.slots[i]=null
 }

 count(id:InventoryItemId):number{
  let total=0
  for(const s of this.slots)if(s&&s.id===id)total+=s.qty
  return total
 }

 usedSlots():number{
  let n=0
  for(const s of this.slots)if(s&&s.qty>0)n++
  return n
 }

 totalWeight():number{
  let w=0
  for(const s of this.slots)if(s)w+=ITEMS[s.id].weight*s.qty
  return Math.round(w*10)/10
 }

 freeSpaceFor(id:InventoryItemId):number{
  const max=ITEMS[id].maxStack
  let space=0
  for(const s of this.slots){
   if(!s)space+=max
   else if(s.id===id)space+=Math.max(0,max-s.qty)
  }
  return space
 }

 canAdd(id:InventoryItemId,qty=1):boolean{
  return qty<=0||this.freeSpaceFor(id)>=qty
 }

 // Adds up to qty items (filling existing partial stacks first, then empty slots). Returns added count.
 add(id:InventoryItemId,qty=1):number{
  if(qty<=0)return 0
  const max=ITEMS[id].maxStack
  let left=Math.floor(qty)
  for(const s of this.slots){
   if(!s||s.id!==id||s.qty>=max)continue
   const take=Math.min(left,max-s.qty)
   s.qty+=take
   left-=take
   if(left<=0)return Math.floor(qty)
  }
  for(let i=0;i<this.slots.length&&left>0;i++){
   if(this.slots[i])continue
   const put=Math.min(left,max)
   this.slots[i]={id,qty:put}
   left-=put
  }
  return Math.floor(qty)-left
 }

 // Removes up to qty items across slots (from last stack first to keep early slots tidy). Returns removed count.
 remove(id:InventoryItemId,qty=1):number{
  if(qty<=0)return 0
  let left=Math.floor(qty)
  for(let i=this.slots.length-1;i>=0&&left>0;i--){
   const s=this.slots[i]
   if(!s||s.id!==id)continue
   const take=Math.min(left,s.qty)
   s.qty-=take
   left-=take
   if(s.qty<=0)this.slots[i]=null
  }
  return Math.floor(qty)-left
 }

 // Moves up to qty of a given item ID to another inventory container.
 transferTo(target:Inventory,id:InventoryItemId,qty=1):number{
  const avail=Math.min(Math.floor(qty),this.count(id),target.freeSpaceFor(id))
  if(avail<=0)return 0
  const removed=this.remove(id,avail)
  const added=target.add(id,removed)
  if(added<removed)this.add(id,removed-added)
  return added
 }

 // Moves up to qty items from a specific slot index to another inventory container.
 transferSlotTo(slotIndex:number,target:Inventory,qty?:number):{moved:number,id?:InventoryItemId}{
  const s=this.slots[slotIndex]
  if(!s||s.qty<=0)return {moved:0}
  const want=qty===undefined?s.qty:Math.min(s.qty,Math.max(1,Math.floor(qty)))
  const canFit=Math.min(want,target.freeSpaceFor(s.id))
  if(canFit<=0)return {moved:0,id:s.id}
  const id=s.id
  s.qty-=canFit
  if(s.qty<=0)this.slots[slotIndex]=null
  target.add(id,canFit)
  return {moved:canFit,id}
 }

 // Moves as many items as possible from this container into target.
 transferAllTo(target:Inventory):number{
  let total=0
  for(let i=0;i<this.slots.length;i++){
   if(!this.slots[i])continue
   const res=this.transferSlotTo(i,target)
   total+=res.moved
  }
  return total
 }
}
