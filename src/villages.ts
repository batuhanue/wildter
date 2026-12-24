import type {TownMap} from './townMaps.ts'
import type {Building} from './townPlans.ts'

// What the first towns have grown into: houses round lanes and squares that open to the water, as in the Alps.
// Drawn in the same plan pixels as townMaps.ts. It is laid over the finished valley: the first streets, trees, plots and
// services were placed without knowing of it, so nothing outside these places has moved and old saves stay valid.
export type Growth=Pick<TownMap,'streets'|'lots'|'areas'|'lines'|'props'|'trees'|'stripes'>&{
 /** Houses of the first plan that a new one replaces, by their middle. */
 razed:[number,number][],
 /** Ground cleared of everything before building. */
 clear:[number,number][][]}
const box=(x0:number,y0:number,x1:number,y1:number):[number,number][]=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]]
export const grown:Record<string,Growth>={
 // A square with a fountain, a stone lane down to the lake and along it, a terrace over the water; houses in small groups.
 Çamlıgöl:{
  razed:[[765,160],[558,342],[765,375],[912,232],[955,360],[840,540],[868,706]],clear:[[[640,745],[850,745],[1000,745],[1000,800],[850,800],[720,1000],[640,1060],[560,1130],[530,1100],[640,900]]],
  streets:[{id:'cg-gol',kind:'cobble',width:4.4,pts:[[800,642],[794,700],[768,775],[716,838],[676,910],[648,990],[612,1062],[528,1122]]},
   {id:'cg-teras',kind:'cobble',width:3.2,pts:[[788,722],[850,772],[950,776]]}],
  // By use: the inn, shops and town houses round the square and the lane, the fisherman on the shore, farms with their hay at the edge, homes up the hill.
  lots:[['chalet_inn',852,532,0],['blue_house',892,712,180],['town_house',672,800,90],['villa',606,884,90],['blue_house',578,962,90],['town_house',566,806,270],['fisher_house',664,1100,90],
   ['chalet',765,160,0],['garage_house',558,336,0],['chalet',765,372,0],['porch_house',914,236,0],['red_farm',962,365,0],['porch_house',618,430,90],
   ['chalet',900,92,0],['hay_store',1006,86,0],['gallery_house',1052,276,180],['modern_house',1150,232,180],['hay_store',1080,384,0],
   ['villa',976,514,0],['garage_house',1072,508,0],['gallery_house',1176,494,0],['villa',1010,698,180],
   ['red_farm',330,236,0],['chalet',226,232,0],['hay_store',122,232,0],['garage_house',104,428,180],['chapel',690,1215,270]],
  areas:[['cobble',[[765,565],[790,565],[800,622],[765,632]]],['cobble',box(905,744,998,800)],['earth',box(290,130,372,180)],['veg',box(180,140,262,182)]],
  lines:[['fence',[[160,290],[160,120],[395,120]]],['fence',[[860,30],[1060,30]]],['fence',[[1005,440],[1120,440],[1200,330]]],['hedge',[[540,1000],[600,1000]]]],
  props:[['fountain',640,598],['bench',900,748,0],['bench',1000,748,0],['planter',790,560],['planter',775,628],['bench',702,946,90],['planter',724,890,90],['bench',668,1024,90],['rowboat',1078,862,30],['garden_bed',312,150],['garden_bed',345,150],['parked_car',470,1160,0,0x6f7f86],['flagpole',960,790]],
  trees:'a250,95 a290,90 a335,92 a200,95 t820,600 t735,800 t700,1000 t650,1075 t1110,420 t1190,440 b1020,170 b860,150 t300,300 b700,720 t1080,740'
 },
 // A lakeside town: one stone street from the road to the head of a spit, roofs in steps on both sides of it, the old
 // customs house with its tower at the end and the harbour in the bay to the south.
 Gölbaşı:{
  razed:[[898,105],[942,245]],clear:[[[468,330],[800,310],[880,420],[900,560],[860,700],[770,810],[690,840],[470,860]]],
  streets:[{id:'gb-cadde',kind:'cobble',width:4.8,pts:[[430,608],[520,604],[620,600],[750,592],[893,572],[1000,562],[1100,557],[1196,555]]}],
  // Town houses shoulder to shoulder along the street, the fisherman by the harbour, chalets and farms on the slope behind.
  lots:[['chalet_inn',535,512,0],['town_house',500,680,180],['town_house',650,516,0],['town_house',728,512,0],['town_house',802,504,0],
   ['villa',690,684,180],['town_house',778,674,180],['fisher_house',930,700,90],['garage_house',640,346,0],['porch_house',745,350,0],['gallery_house',534,394,0],['modern_house',545,768,90],
   ['chalet',560,190,0],['red_farm',664,180,0],['chalet',900,104,90],['villa',946,236,90],['hay_store',770,170,0],
   ['chapel',1046,476,0],['villa',1132,466,0],['town_house',1040,646,180],['blue_house',1118,646,180],['manor',1284,548,270]],
  areas:[['cobble',[[1165,490],[1225,490],[1225,622],[1165,622]]],['cobble',box(438,574,474,640)],['earth',box(480,436,520,462)]],
  lines:[['hedge',[[470,345],[470,450]]],['fence',[[505,130],[710,122]]],['hedge',[[1000,430],[1000,520]]],['wall',[[640,735],[830,735]]]],
  props:[['fountain',1192,520],['bench',1172,600,90],['bench',1214,600,270],['planter',1166,505],['planter',1218,505],['planter',620,560],['planter',630,640],['bench',980,600,90],['notice_board',890,625,0],['parasol',975,640],
   ['rowboat',1100,800,100],['rowboat',1060,790,70],['boathouse',975,800,90],['flagpole',1210,600],['garden_bed',480,450],['parked_car',560,235,90,0xc9b38a],['wood_crate',985,860],['wood_crate',995,870]],
  trees:'t600,440 b655,440 t860,620 t610,760 b480,560 t1005,420 t1190,640 b1085,560 t770,440 b820,770 t880,790 p450,150 p740,110 p800,60 t960,340 b610,250'
 }
}

/** Hills under the towns that lie on a slope: [plan x, plan y, how far it reaches in plan pixels, height in metres]. They are added
 *  to the finished ground; streets climb them and every house stands on a terrace of its own. Ova, Çiftlikköy and Nehirköy stay flat. */
export const HILLS:Record<string,[number,number,number,number][]>={
 Çamlıgöl:[[1000,-60,700,6.5],[110,60,480,4]],
 Gölbaşı:[[0,560,860,9.5],[660,40,440,3.6]],
 Kayalı:[[1080,130,620,5.6]],
 'Kuzey Yayla':[[700,-60,560,4.6]],
 'Güney Geçit':[[900,210,470,5]],
 Doğanlı:[[150,520,440,5.4]]
}

/** The houses that stand in each town now, for the plain ones of the first valley: small homes, stone houses, tall houses. */
export const RENEW:Record<string,{small:Building[],stone:Building[],tall:Building[]}>={
 Gölbaşı:{small:['garage_house','porch_house'],stone:[],tall:[]},
 // In the order of the first plan: hay stands by the barns, the fisherman by the lake, town houses in the street.
 Kayalı:{small:['blue_house','porch_house','chalet','town_house','blue_house','porch_house','fisher_house','red_farm'],stone:['villa','garage_house','town_house'],tall:['town_house','gallery_house','villa','blue_house','town_house','gallery_house']},
 Çiftlikköy:{small:['red_farm','porch_house','chalet','chalet','garage_house','red_farm','porch_house','hay_store','chalet'],stone:['garage_house'],tall:['gallery_house']},
 Ova:{small:['porch_house','red_farm','garage_house','villa','porch_house','modern_house','porch_house','red_farm','porch_house','blue_house','hay_store','garage_house'],stone:['villa','garage_house','porch_house'],tall:['gallery_house']},
 Nehirköy:{small:['porch_house'],stone:['villa','garage_house','blue_house','porch_house','town_house','villa','garage_house'],tall:['town_house','gallery_house']},
 'Kuzey Yayla':{small:['chalet','red_farm','porch_house'],stone:['garage_house','villa'],tall:['gallery_house','chalet_inn','chalet','gallery_house','town_house','chalet']},
 'Güney Geçit':{small:['chalet','porch_house','red_farm','blue_house','chalet'],stone:['garage_house'],tall:['gallery_house']},
 Doğanlı:{small:['chalet','porch_house','blue_house','blue_house','modern_house','porch_house','garage_house','blue_house','porch_house','chalet','red_farm','modern_house','town_house','porch_house','chalet'],stone:['town_house','garage_house','villa'],tall:['town_house','gallery_house','chalet_inn','town_house','town_house','gallery_house']},
 Güneykaya:{small:['porch_house','red_farm'],stone:['garage_house'],tall:['villa']},
 Değirmendere:{small:['blue_house','porch_house'],stone:['villa','garage_house'],tall:['gallery_house']},
 Karaağaç:{small:['chalet','red_farm'],stone:['garage_house','villa'],tall:['gallery_house']},
 Akçaova:{small:['red_farm','porch_house','blue_house'],stone:['garage_house'],tall:['gallery_house']},
 Yukarıyayla:{small:['chalet','gallery_house','hay_store','red_farm'],stone:['garage_house'],tall:['chalet_inn']}
}

/** Land built out into a lake, walled all round: a head at x/z, `yaw` the way from the shore to it, half its width at the
 *  head and at the shore, and how high it stands over the water. */
export type Spit={lake:string,x:number,z:number,yaw:number,length:number,tip:number,base:number,rise:number,/** Leaves the rail open at the head, for a jetty. */open?:boolean}
/** Set by townMaps.ts from the plans below, which it can turn into metres. */
export const SPITS:{town:string,lake:string,from:[number,number],to:[number,number],tip:number,base:number,rise:number,open?:boolean}[]=[
 {town:'Gölbaşı',lake:'Turna gölü',from:[985,556],to:[1366,554],tip:16.5,base:26,rise:1.65},
 {town:'Çamlıgöl',lake:'Çamlıgöl',from:[952,770],to:[952,876],tip:10.5,base:14,rise:1.5,open:true}
]
