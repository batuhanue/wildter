import chapters from './chapters.json' with {type:'json'}

// The story: chapters (a map each), missions in a row, steps inside a mission. The rest of the game only
// tells what happened (`tell('fish',1)`) and answers how things stand (`fact('money')`); what that means
// is in chapters.json, which the Android game reads too. Mirrored in story.gd.
export type Step={on?:string,has?:string,n?:number,text:string,at?:string}
export type Mission={id:string,name:string,xp:number,pay?:number,steps:Step[],/** Open once these are done; the web game still takes them in a row. */needs?:string[],/** Only in the Android game. */godot?:boolean}
export type Chapter={id:string,name:string,missions:Mission[]}
export const CHAPTERS=(chapters as Chapter[]).map(c=>({...c,missions:c.missions.filter(m=>!m.godot)}))
/** Experience a level begins at. */
export const LEVELS=[0,100,250,450,700,1000,1400,1850,2350,2900,3500,4200] as const
/** What is worth doing outside the missions. */
export const SIDE:Record<string,number>={fish:10,fell:12,deliver:50,sell:4,stack:1,sleep:10,boil:6,tie:3}
export type News={kind:'step'|'mission'|'level'|'chapter',text:string,pay:number}

export class Story{
 chapter=0
 xp=0
 done=new Set<string>()
 /** How far each step of the mission at hand is. */
 count:number[]=[]
 news:News[]=[]
 fact:(what:string)=>number=()=>0
 pay:(n:number)=>void=()=>{}
 private shown=''
 constructor(){this.begin()}
 get now():Mission|null{return CHAPTERS[this.chapter]?.missions.find(m=>!this.done.has(m.id))??null}
 get level(){let l=1;while(l<LEVELS.length&&this.xp>=LEVELS[l])l++;return l}
 /** The way from this level to the next, 0 to 1. */
 get part(){const l=this.level;return l>=LEVELS.length?1:(this.xp-LEVELS[l-1])/(LEVELS[l]-LEVELS[l-1])}
 private begin(){this.count=this.now?.steps.map(()=>0)??[]}
 need(s:Step){return s.n??1}
 full(i:number){const m=this.now;return !!m&&this.count[i]>=this.need(m.steps[i])}
 /** The first step still open: what the screen asks for. */
 get step():{step:Step,i:number}|null{
  const m=this.now,i=m?.steps.findIndex((_,i)=>!this.full(i))??-1
  return i<0?null:{step:m!.steps[i],i}
 }
 /** Something was done. Every step of the mission listens, whatever its turn. */
 tell(what:string,n=1){
  if(!(n>0))return
  this.gain((SIDE[what]??0)*n)
  this.now?.steps.forEach((s,i)=>{if(s.on===what)this.count[i]=Math.min(this.need(s),this.count[i]+n)})
  this.look()
 }
 private gain(xp:number){
  const l=this.level;this.xp+=xp
  if(this.level>l)this.news.push({kind:'level',text:`Seviye ${this.level}`,pay:0})
 }
 /** Reads how things stand and moves on when all is done. The game calls it a few times a second. */
 look(){
  for(let guard=0;guard<40;guard++){
   const m=this.now;if(!m)return
   // What has to be so is looked at only when its turn comes, and once it was so it counts.
   for(const [i,s] of m.steps.entries()){
    if(this.full(i))continue
    if(s.has)this.count[i]=Math.min(this.need(s),Math.max(0,this.fact(s.has)))
    if(!this.full(i))break
   }
   if(!m.steps.every((_,i)=>this.full(i))){
    const s=this.step!,key=m.id+s.i
    if(key!==this.shown){this.shown=key;this.news.push({kind:'step',text:s.step.text,pay:0})}
    return
   }
   this.done.add(m.id);this.news.push({kind:'mission',text:m.name,pay:m.pay??0})
   if(m.pay)this.pay(m.pay)
   this.gain(m.xp)
   if(!this.now&&this.chapter+1<CHAPTERS.length&&CHAPTERS[this.chapter+1].missions.length){this.chapter++;this.news.push({kind:'chapter',text:CHAPTERS[this.chapter].name,pay:0})}
   this.begin()
  }
 }
 reset(){this.chapter=0;this.xp=0;this.done.clear();this.news=[];this.shown='';this.begin()}
 snapshot(){return {chapter:this.chapter,xp:Math.round(this.xp),done:[...this.done],at:this.now?.id??'',count:this.count.map(c=>Math.round(c*100)/100)}}
 restore(d:unknown){
  this.reset()
  const o=d as {chapter?:unknown,xp?:unknown,done?:unknown,at?:unknown,count?:unknown}|null,num=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>=0
  if(!o||typeof o!=='object')return
  if(num(o.chapter))this.chapter=Math.min(CHAPTERS.length-1,Math.floor(o.chapter))
  if(num(o.xp))this.xp=Math.min(1e6,o.xp)
  const known=new Set(CHAPTERS.flatMap(c=>c.missions.map(m=>m.id)))
  if(Array.isArray(o.done))for(const id of o.done)if(known.has(id))this.done.add(id)
  this.begin()
  // A mission that has changed since the save begins again.
  if(o.at===this.now?.id&&Array.isArray(o.count)&&o.count.length===this.count.length&&o.count.every(num))this.count=o.count.map((c,i)=>Math.min(this.need(this.now!.steps[i]),c))
 }
}
