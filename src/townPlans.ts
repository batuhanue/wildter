import {townMaps} from './townMaps.ts'
// What stands where, and why. Every town is planned by hand along its road: a fuel station at the
// way in, the shop and the square in the middle, workshops with their yards at the edge, homes
// between them. Pure data, read by valley.ts (buildings) and valleyProps.ts (yards, services).

// Real size in metres [w, h, d]; +Z is the front that faces the road.
export const BUILDINGS={
 fuel_station:[13.3,8.2,14.5],market:[11.4,8.3,10.8],repair_shop:[15.6,7.6,10.2],workshop:[12.7,6.2,8.3],
 lumber_mill:[20.3,10,12.5],red_cabin:[8.74,5.83,6.65],green_cabin:[6.7,7.1,7.1],
 stone_house:[7.2,7.6,7.6],balcony_townhouse:[7.7,9.15,9.45],two_story_house:[9.4,8.75,9.2],
 church:[7.6,13.4,13],barn:[11.8,7.6,13.5],wooden_cabin:[6.7,7.1,7.1],
 // Mountain houses, after the user's own references (client/village.ts). A model fills its box, so these are its true sizes.
 chalet:[9.94,8.38,9.76],chalet_inn:[10.95,10.78,10.68],villa:[10.58,9.67,10.3],hay_store:[9.48,7.93,9.58],gallery_house:[11.79,9.32,12.45],
 red_farm:[11.12,7.37,10.29],fisher_house:[9.78,7.82,11.74],blue_house:[9.18,8.13,9.74],town_house:[8.28,11.45,8.98],modern_house:[9.18,8.04,10.34],
 garage_house:[11.6,9.17,9.29],porch_house:[8.65,7.56,9.99],manor:[15.88,16.6,12.42],chapel:[7.3,18,12.45]
} as const satisfies Record<string,readonly [number,number,number]>
export type Building=keyof typeof BUILDINGS

// Solid parts of the models you can drive into or under, in metres from the centre:
// [x0, x1, z0, z1, height]. Models without an entry are one box.
export const PARTS:Partial<Record<Building,readonly (readonly [number,number,number,number,number])[]>>={
 // Shop at the back, then the two posts of the canopy and the pumps between them.
 fuel_station:[[-6.2,5.2,-6.9,0,7],[-5.2,-4.3,5,6.1,6.5],[3.1,4.1,5,6.1,6.5],[-2.3,1.5,5.1,6,1.9]],
 // Walls round an open bay: the truck fits through the middle door.
 repair_shop:[[-7.6,-7.1,-4.8,4.4,5],[7.1,7.6,-4.8,4.4,5],[-7.6,7.6,-4.9,-4.4,5],[-7.6,-.9,3.9,4.4,5],[2.5,7.6,3.9,4.4,5]],
 // Open front: posts, a back wall and closed ends.
 lumber_mill:[[-9.6,9.4,-5.8,-4.9,8],[-9.5,-8.7,-5,1.2,8],[7.4,9.3,-5,5.6,8],[-9.7,-9,4,5,7],[-2,-1.1,4.4,5.4,7]]
}

// [building, metres along the road from the town centre, side (+1 right, -1 left), extra setback]
export type Plan=[Building,number,1|-1,number?]
export type Town={name:string,road:string,x:number,z:number,span:number,plan:Plan[],extra?:[Building,number,number,number][]}
// Towns with a drawn plan: streets, houses and yards are in townMaps.ts. The rest stand along one road.
export const towns:Town[]=[
 ...townMaps.map(m=>({name:m.name,road:m.main.id,x:m.x,z:m.z,span:82,plan:[]})),
 // Outer ring. The last fuel before the southern border.
 {name:'Güneykaya',road:'ana-yol',x:-90,z:-1180,span:140,plan:[
  ['fuel_station',-44,1],['market',-8,1,2],['repair_shop',-40,-1,2],['red_cabin',-12,-1,2],['stone_house',14,-1,2],['green_cabin',33,-1,2],['workshop',18,1,2],['barn',44,1,5]]},
 // Mill village on the southern stream road.
 {name:'Değirmendere',road:'nehir-gecidi',x:650,z:-1190,span:130,plan:[
  ['barn',-48,1,6],['stone_house',-26,1,2],['wooden_cabin',-30,-1,2],['market',0,-1,2],['red_cabin',-4,1,2],['workshop',26,-1,2],['stone_house',18,1,2],['green_cabin',40,1,2]]},
 // Farms on the eastern plain, a short walk from Turna lake.
 {name:'Karaağaç',road:'turna-yolu',x:1052,z:-55,span:140,plan:[
  ['barn',-50,1,6],['stone_house',-30,1,2],['workshop',-34,-1,2],['red_cabin',-10,-1,2],['market',-4,1,2],['stone_house',14,-1,2],['barn',26,1,6],['wooden_cabin',36,-1,2]]},
 // Hamlet on the western plateau.
 {name:'Akçaova',road:'bati-yolu',x:-1075,z:100,span:140,plan:[
  ['workshop',-48,1,2],['red_cabin',-24,1,2],['wooden_cabin',-30,-1,2],['market',0,-1,2],['green_cabin',-2,1,2],['wooden_cabin',20,1,2],['barn',30,-1,5],['stone_house',42,1,2]]},
 // Highland basin behind the snow massif.
 {name:'Yukarıyayla',road:'kuzey-yolu',x:15,z:1147,span:130,plan:[
  ['repair_shop',-36,1,2],['wooden_cabin',-30,-1,2],['wooden_cabin',-10,-1,2],['market',-6,1,2],['red_cabin',12,-1,2],['stone_house',16,1,2],['green_cabin',34,-1,2],['barn',42,1,5]]},
 // Quarry crew and swamp loggers.
 {name:'Taş Ocağı',road:'tas-ocagi',x:640,z:420,span:0,plan:[
  ['workshop',-26,1,2],['wooden_cabin',-22,-1,2],['wooden_cabin',-2,-1,2],['workshop',2,1,2]]},
 {name:'Bataklık Kampı',road:'bataklik',x:-500,z:-905,span:0,plan:[
  ['wooden_cabin',-16,1,2],['wooden_cabin',4,-1,2],['wooden_cabin',18,1,2]]}
]

// Places you can use. The camp system reads these instead of guessing from the buildings.
export type Service={kind:'market'|'water'|'wood'|'board'|'fruit'|'fuel',x:number,z:number,yaw?:number}

// Ready camp grounds beside the water: tents round a fire place, a tap, wood and parking.
export const campgrounds:[string,number,number,number][]=[['Çamlıgöl Kampı',98,44,-Math.PI/2],['Dağ Gölü Kampı',24,618,-1.2],['Nehir Kampı',208,-520,0]]

// Plots for sale. Fixed: a plot bought in an older save must stay where it was.
export const PLOT_SPOTS:readonly [number,number,number,number][]=[[183.995,233.297,1.1732,1100],[-213.088,-774.05,2.8168,650],[498.447,-273.672,.5831,800],[370.473,-616.003,.4016,750],[822.694,-489.72,2.7852,550],[641.767,288.302,-1.6733,700],[-32.019,-297.214,1.504,1050],[-52.853,558.224,1.9392,950]]
