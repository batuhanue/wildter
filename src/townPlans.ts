// What stands where, and why. Every town is planned by hand along its road: a fuel station at the
// way in, the shop and the square in the middle, workshops with their yards at the edge, homes
// between them. Pure data, read by valley.ts (buildings) and valleyProps.ts (yards, services).

// Real size in metres [w, h, d]; +Z is the front that faces the road.
export const BUILDINGS={
 fuel_station:[20,7.7,17.7],market:[12,7.6,13.4],repair_shop:[17,7.3,13.2],workshop:[12,7,10.7],
 lumber_mill:[26,10.6,16.6],red_cabin:[10,6.7,9.1],green_cabin:[10,6.7,9.1],
 stone_house:[9,7,9],balcony_townhouse:[8,9,8],two_story_house:[9,8,10],cottage:[9,7,9],
 church:[10,13,13],barn:[11,8,15],wooden_cabin:[8,6,9]
} as const satisfies Record<string,readonly [number,number,number]>
export type Building=keyof typeof BUILDINGS

// Solid parts of the models you can drive into or under, in metres from the centre:
// [x0, x1, z0, z1, height]. Models without an entry are one box.
export const PARTS:Partial<Record<Building,readonly (readonly [number,number,number,number,number])[]>>={
 // Shop and pump island; the forecourt under the canopy stays open.
 fuel_station:[[-9,10,-8.9,0,6],[-8,-1,4.9,6.1,1.7]],
 // Walls round an open bay: the truck fits through the door.
 repair_shop:[[-8.5,-4.5,-6.9,.6,3],[-6.6,-4.6,.6,6.3,5],[-6.6,-2.7,5,6.3,5],[.9,8.5,5,6.3,5],[2.4,6.5,-6,5,5],[-6.5,6.5,-6.9,-5.6,5]],
 lumber_mill:[[2,13,-.6,6.6,7],[-1.2,2,0,6.6,7],[-12.2,-8,-5.5,6.6,4],[4,12.8,-8.3,-.6,5]]
}

// [building, metres along the road from the town centre, side (+1 right, -1 left), extra setback]
export type Plan=[Building,number,1|-1,number?]
export type Town={name:string,road:string,x:number,z:number,span:number,plan:Plan[],extra?:[Building,number,number,number][]}
export const towns:Town[]=[
 // Start town: fuel at the south entrance, repair shop opposite, market on the square, homes north.
 {name:'Çamlıgöl',road:'ana-yol',x:0,z:-60,span:110,plan:[
  ['fuel_station',-20,-1],['repair_shop',-15,1,1],['market',0,-1,2],['green_cabin',27,1,1],['red_cabin',30,-1,1],['wooden_cabin',43,1,2]],
  // Free-standing: [building, x, z, yaw]. The church looks down on the town from its hill.
  extra:[['church',-60,32,Math.PI/2],['red_cabin',-15,0,Math.PI/2],['green_cabin',-14,20,Math.PI/2],['wooden_cabin',-52,-70,0],['cottage',-90,-30,Math.PI],['barn',-13,88,Math.PI/2]]},
 // Stone market town on the highway.
 {name:'Kayalı',road:'dogu-yolu',x:610,z:-305,span:150,plan:[
  ['fuel_station',-92,1],['repair_shop',-66,-1,1],['workshop',-60,1,1],['balcony_townhouse',-38,1],['stone_house',-40,-1],['market',-12,-1,2],['two_story_house',-22,1],
  ['church',34,1,5],['two_story_house',14,-1],['stone_house',52,-1],['balcony_townhouse',34,-1],['cottage',62,1,2]]},
 // Farms: barns with paddocks, one workshop for the tractors.
 {name:'Çiftlikköy',road:'ciftlik',x:-460,z:15,span:150,plan:[
  ['barn',-70,1,6],['cottage',-50,1,2],['workshop',-34,-1,2],['red_cabin',-12,1,2],['cottage',10,-1,2],['barn',34,-1,6],['wooden_cabin',30,1,3],['barn',66,1,6],['cottage',56,-1,2]]},
 // Plains town at the crossing: shop, workshop, homes round them.
 {name:'Ova',road:'ova-yolu',x:440,z:90,span:150,plan:[
  ['workshop',-54,1,2],['cottage',-34,-1,2],['green_cabin',-28,1,2],['market',-4,1,2],['two_story_house',-10,-1,1],['red_cabin',14,-1,2],['stone_house',22,1,1],['barn',50,-1,6],['cottage',46,1,2]]},
 // Riverside fishing and timber village.
 {name:'Nehirköy',road:'nehir-yolu',x:440,z:-615,span:150,plan:[
  ['workshop',-50,-1,2],['wooden_cabin',-34,1,2],['red_cabin',-22,-1,2],['market',2,-1,2],['green_cabin',-10,1,2],['wooden_cabin',22,1,2],['red_cabin',28,-1,2],['cottage',44,1,2]]},
 // Holiday cabins above the lake road.
 {name:'Gölbaşı',road:'gol-kiyisi',x:220,z:175,span:120,plan:[
  ['red_cabin',-40,1,3],['green_cabin',-18,1,3],['wooden_cabin',-28,-1,3],['red_cabin',6,-1,3],['green_cabin',27,-1,3],['wooden_cabin',48,-1,3]]},
 // Highland hamlet at the foot of the snow.
 {name:'Kuzey Yayla',road:'kuzey-patika',x:-50,z:410,span:120,plan:[
  ['wooden_cabin',-40,1,2],['cottage',-22,-1,2],['workshop',-6,1,2],['wooden_cabin',8,-1,2],['red_cabin',24,1,2],['wooden_cabin',38,-1,2]]},
 // Freight stop on the southern highway: fuel, shop, warehouses round a container yard.
 {name:'Güney Geçit',road:'ana-yol',x:-20,z:-680,span:130,plan:[
  ['fuel_station',-46,1],['market',-3,-1,2],['workshop',-12,1,3],['workshop',2,1,3],['repair_shop',34,1,2],['red_cabin',20,-1,2],['green_cabin',36,-1,2]]},
 // Quarry crew and swamp loggers.
 {name:'Taş Ocağı',road:'tas-ocagi',x:640,z:420,span:0,plan:[
  ['workshop',-26,1,2],['wooden_cabin',-22,-1,2],['wooden_cabin',-2,-1,2],['workshop',2,1,2]]},
 {name:'Bataklık Kampı',road:'bataklik',x:-500,z:-905,span:0,plan:[
  ['wooden_cabin',-16,1,2],['wooden_cabin',4,-1,2],['wooden_cabin',18,1,2]]}
]

// Places you can use. The camp system reads these instead of guessing from the buildings.
export type Service={kind:'market'|'water'|'wood'|'board'|'fruit',x:number,z:number}

// Ready camp grounds beside the water: tents round a fire place, a tap, wood and parking.
export const campgrounds:[string,number,number,number][]=[['Çamlıgöl Kampı',92,2,0],['Dağ Gölü Kampı',-12,642,Math.PI/2],['Nehir Kampı',208,-520,0]]
