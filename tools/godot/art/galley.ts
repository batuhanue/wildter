import {both,BRASS,CREAM,IRON,OXIDE,STEEL} from './hall.ts'
import {block,pipe,turned} from '../../../src/client/craft.ts'

// The camp kitchen: what stands on the stove or over the fire, and what is carried away from it. Metres. A handle
// is at +X, a spout at -X. These are small things seen from a step away: a dozen sides near, seven far.
const COPPER=0xb06a3c,ALU=0xb7b8b2,BLACK=0x1f1f1e,SOOT=0x2a2623,ENAMEL=0xe6dfcf,RIM=0x27364a,COFFEE=0x2b1a10,FOAM=0x7a5636,TEA=0xa8401c,PAPER=0xf4f1ea
const EGG=0xf2eee2,YOLK=0xf0b030,BREAD=0xc9a06a,CRUMB=0xead9b2,CHEESE=0xf1e2a0,MEAT=0x6a3b28,CHAR=0x2c1d16,PEPPER=0x5f8a3a,TOMATO=0xc23b2a,BROTH=0xb5632a,BEANS=0x8a4b2a

/** .25 x .1 x .09: copper cezve, narrow at the neck, on its long brass handle. */
export const cezve=both(fine=>{
 const n=fine?12:7
 return [turned([[0,0],[.04,0],[.043,.012],[.031,.062],[.04,.092],[.037,.092],[.029,.064],[0,.064]],n,k=>k<1?SOOT:k<4?COPPER:k<6?STEEL:FOAM,{vary:.05}),
  pipe([[.034,.078,0],[.09,.092,0],[.2,.104,0]],.0055,BRASS,5),
  ...(fine?[turned([[.018,.0646],[0,.0652]],n,COFFEE,{vary:.03})]:[])]
})
/** .15 x .2 x .1: eight-sided aluminium moka pot, black handle and knob. */
export const moka_pot=both(fine=>[
 turned([[0,0],[.05,0],[.05,.012],[.04,.078],[.045,.08],[.045,.09],[.04,.092],[.05,.16],[.05,.166],[.012,.186],[0,.186]],8,k=>k<1?SOOT:k===3||k===4?STEEL:ALU,{vary:.04}),
 turned([[0,.186],[.011,.186],[.011,.2],[0,.202]],6,BLACK),
 pipe([[.046,.152,0],[.082,.154,0],[.088,.105,0]],.0085,BLACK,fine?5:4),
 block(.03,.014,.024,-.052,.158,0,ALU,{c:.004})
])
/** .29 x .21 x .18: a caydanlik in red enamel, the small pot for the brew stood on the big one for the water. */
export const tea_pot=both(fine=>{
 const n=fine?12:7
 return [turned([[0,0],[.08,0],[.088,.015],[.088,.085],[.07,.105],[.058,.105]],n,k=>k<1?SOOT:OXIDE,{vary:.04}),
  turned([[.05,.1],[.062,.108],[.064,.165],[.05,.182],[.014,.19],[0,.19]],n,OXIDE,{vary:.04}),
  turned([[0,.19],[.012,.19],[.014,.2],[.009,.21],[0,.212]],6,BLACK),
  pipe([[-.08,.04,0],[-.125,.07,0],[-.15,.105,0]],.011,OXIDE,5),pipe([[-.058,.135,0],[-.085,.15,0],[-.1,.17,0]],.008,OXIDE,5),
  pipe([[.084,.07,0],[.125,.08,0],[.13,.03,0],[.088,.02,0]],.007,BLACK,fine?5:4),pipe([[.062,.16,0],[.105,.165,0],[.108,.125,0],[.064,.12,0]],.006,BLACK,fine?5:4)]
})
/** .16 x .2 x .125: steel jug with a cream cone on it, the paper standing a finger above the rim. */
export const drip_jug=both(fine=>{
 const n=fine?12:7
 return [turned([[0,0],[.048,0],[.052,.01],[.05,.1],[.04,.112],[.03,.112]],n,k=>k<1?SOOT:STEEL,{vary:.04}),
  turned([[.03,.11],[.062,.114],[.062,.12],[.034,.124],[.06,.19],[.057,.19],[.03,.13],[0,.128]],n,k=>k===5?PAPER:k>5?COFFEE:CREAM,{vary:.03}),
  turned([[.057,.186],[.059,.2],[.056,.2],[.054,.186]],n,PAPER,{vary:.02}),
  pipe([[.05,.09,0],[.092,.088,0],[.095,.035,0],[.052,.028,0]],.007,BLACK,fine?5:4)]
})
const egg=(x:number,z:number,y:number,fine:boolean)=>[turned([[.044,y],[.036,y+.006],[0,y+.007]],fine?9:6,EGG,{vary:.03,wobble:.3}).translate(x,0,z),turned([[.016,y+.006],[.011,y+.016],[0,y+.018]],fine?8:5,YOLK,{vary:.04}).translate(x+.006,0,z-.004)]
/** .46 x .06 x .25: black steel pan, two eggs set in it and cheese gone soft beside them. */
export const fry_pan=both(fine=>[
 turned([[0,0],[.1,0],[.122,.034],[.126,.036],[.119,.036],[.098,.008],[0,.008]],fine?14:8,k=>k<2?SOOT:0x3a3633,{vary:.05}),
 block(.21,.012,.028,.225,.042,0,IRON,{c:.004}),
 ...egg(-.035,.03,.009,fine),...egg(.04,-.028,.0105,fine),
 ...(fine?[block(.03,.012,.026,-.05,.014,-.05,CHEESE,{c:.004,ry:.4}),block(.026,.012,.024,-.015,.014,-.065,CHEESE,{c:.004,ry:-.3})]:[])
])
/** .43 x .06 x .3: wire grate for over the embers; a steak, two peppers and a halved tomato on it. */
export const grill_grate=both(fine=>{
 const X=.21,Z=.14,Y=.012,n=fine?9:5,g=[block(.12,.022,.085,-.09,Y+.016,-.03,MEAT,{c:.008,vary:.08})]
 for(const s of [-1,1])g.push(pipe([[-X,Y,s*Z],[X,Y,s*Z]],.006,IRON,4),pipe([[s*X,Y,-Z],[s*X,Y,Z]],.006,IRON,4))
 for(let i=1;i<n;i++){const x=-X+2*X*i/n;g.push(pipe([[x,Y,-Z],[x,Y,Z]],.0035,STEEL,3))}
 if(fine)for(const z of [-.055,-.03,-.005])g.push(block(.1,.003,.007,-.09,Y+.0275,z,CHAR,{c:.001,ry:.5}))
 g.push(pipe([[.02,Y+.02,-.085],[.075,Y+.024,-.07],[.13,Y+.02,-.09]],.016,PEPPER,5),pipe([[.03,Y+.02,-.02],[.09,Y+.023,-.03],[.14,Y+.019,-.015]],.014,0xb8502a,5))
 for(const [x,z] of [[.05,.07],[.115,.06]])g.push(turned([[.03,Y+.004],[.026,Y+.02],[0,Y+.024]],fine?8:5,TOMATO,{vary:.06}).translate(x,0,z))
 return g
})
/** .08 x .13 x .08: an opened tin of beans, the lid bent back. */
export const food_tin=both(fine=>{
 const n=fine?10:6
 return [turned([[0,0],[.037,0],[.037,.028],[.0375,.028],[.0375,.046],[.0375,.06],[.0375,.08],[.037,.08],[.037,.104],[.034,.104],[.034,.09],[0,.09]],n,k=>k===3||k===5?OXIDE:k===4?CREAM:k===10?BEANS:STEEL,{vary:.04}),
  ...(fine?[turned([[.033,0],[0,.0006]],n,STEEL).rotateZ(1.15).translate(.047,.116,0),turned([[0,0],[.033,.0006]],n,0x7f7f79).rotateZ(1.15).translate(.047,.116,0)]:[])]
})
/** .115 x .09 x .085: enamel mug, cream with a blue rim, coffee to a finger under it. */
export const camp_mug=both(fine=>{
 const n=fine?12:7
 return [turned([[0,0],[.036,0],[.04,.006],[.04,.078],[.042,.082],[.042,.086],[.0385,.086],[.037,.072],[0,.072]],n,k=>k>2&&k<6?RIM:k===7?COFFEE:ENAMEL,{vary:.03}),
  pipe([[.04,.066,0],[.068,.064,0],[.07,.03,0],[.041,.022,0]],.006,ENAMEL,fine?5:4)]
})
/** .095 x .1 x .095: a slim-waisted tea glass on its saucer, full to the gold line. */
export const tea_glass=both(fine=>{
 const n=fine?12:7
 return [turned([[0,0],[.042,0],[.046,.006],[.044,.009],[.02,.006],[0,.006]],n,k=>k===2?0xb9973f:0xf2efe8,{vary:.02}),
  turned([[0,.006],[.021,.006],[.024,.014],[.0165,.05],[.024,.082],[.026,.096],[.0245,.096],[.0225,.084],[0,.084]],n,k=>k<1?0xd8d4cb:k<4?TEA:k<7?0xd9d6cf:0x963614,{vary:.03})]
})
const dish=(n:number,r=.12)=>turned([[0,0],[r*.6,0],[r,.016],[r+.004,.02],[r,.023],[r*.62,.008],[0,.008]],n,k=>k===2||k===3?RIM:ENAMEL,{vary:.03})
const slice=(x:number,z:number,ry:number)=>[block(.075,.014,.055,x,.017,z,BREAD,{c:.005,ry}),block(.064,.003,.044,x,.0255,z,CRUMB,{c:.001,ry})]
/** .25 x .05 x .25: breakfast on an enamel plate: two eggs, bread, a wedge of cheese, olives and tomato. */
export const breakfast_plate=both(fine=>[
 dish(fine?14:8),...egg(-.03,.04,.0085,fine),...egg(.045,.03,.0098,fine),...slice(-.035,-.045,.35),
 block(.045,.022,.03,.05,.02,-.045,CHEESE,{c:.004,ry:-.4}),
 ...(fine?[[-.085,.0],[-.078,.022],[.0,-.005]].map(([x,z])=>block(.016,.014,.016,x,.016,z,0x26251f,{c:.005})):[]),
 ...(fine?[[.082,-.005],[.09,.02]].map(([x,z])=>turned([[.019,.009],[.017,.014],[0,.015]],7,TOMATO,{vary:.05}).translate(x,0,z)):[])
])
/** .25 x .05 x .25: the grill's plate: a steak with its stripes, a pepper, half a tomato, bread. */
export const grill_plate=both(fine=>[
 dish(fine?14:8),block(.105,.02,.07,-.02,.019,.025,MEAT,{c:.007,vary:.08}),
 ...(fine?[-.0,.025,.05].map(z=>block(.085,.003,.006,-.02,.0295,z,CHAR,{c:.001,ry:.5})):[]),
 pipe([[-.07,.022,-.055],[-.02,.026,-.06],[.03,.022,-.05]],.014,PEPPER,5),
 turned([[.03,.009],[.026,.025],[0,.029]],fine?8:5,TOMATO,{vary:.06}).translate(.07,0,-.02),...slice(.06,.05,-.5)
])
/** .18 x .09 x .18: an enamel bowl of something hot, a spoon standing in it. */
export const camp_bowl=both(fine=>[
 turned([[0,0],[.045,0],[.05,.006],[.082,.05],[.086,.056],[.082,.058],[.074,.046],[0,.048]],fine?12:7,k=>k===3||k===4?RIM:k===6?BROTH:ENAMEL,{vary:.04}),
 ...(fine?[block(.026,.016,.022,-.03,.05,.015,0xd9c17a,{c:.006,ry:.5}),block(.02,.014,.02,.02,.05,-.03,0xd0762a,{c:.006,ry:1}),block(.028,.016,.022,.018,.05,.03,MEAT,{c:.006,ry:-.4}),block(.018,.012,.018,-.02,.05,-.035,0xd9c17a,{c:.005})]:[]),
 pipe([[.01,.05,0],[.075,.08,.012],[.13,.092,.02]],.0042,STEEL,4)
])
