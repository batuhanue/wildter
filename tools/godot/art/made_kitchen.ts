// The camp kitchen: copper, aluminium, red and cream enamel with a blue rim, black steel. Every vessel stands with its
// body over the origin, its handle towards +x; the sizes are those of kitchen.gd.
import {beam,box,C,drum,E,fine,type G,lathe,M,made,mix,N,own,type Paint,plain,pod,rod,skin,torus,tube,turn,type V,W} from './atelier.ts'
const PI=Math.PI,rim=C.indigo,tea=plain(0xa8481f),soup=plain(0xc9772e),meat=plain(0x6e3f2a),char=plain(0x2e201a),bread=plain(0xc99a58),crumb=plain(0xe6cf9c),tomato=plain(0xb83a2b),pepper=plain(0x5f8a3a),egg=plain(0xf0ead8),yolk=plain(0xe3a52e),cheese=plain(0xe9d9a0),olive=plain(0x2c2a24)
/** A grip bent out of the side of a vessel: from `y1` down to `y0`, standing `out` off the wall at `r`. */
const grip=(r:number,y0:number,y1:number,out:number,t:number,p:Paint,flat=.6)=>tube([[r-.004,y1,0],[r+out*.8,y1+.004,0],[r+out,(y0+y1)/2,0],[r+out*.8,y0-.004,0],[r-.004,y0,0]],t,p,{n:6,flat})
/** An enamel plate, .24 across: a flat well, a raised rim with a blue edge. */
const plate=()=>[lathe([[0,0],[.07,0],[.075,.006],[.112,.016],[.12,.018],[.12,.022],[.11,.021],[.074,.011],[0,.011]],16,k=>k===3||k===4?rim:E.cream,{crease:60})]
/** .25 x .1 x .09: a copper cezve, tinned inside, a long brass handle. */
export const cezve=made(430,()=>[lathe([[0,0],[.034,0],[.04,.006],[.038,.03],[.029,.066],[.031,.082],[.041,.098],[.043,.1],[.038,.097],[.027,.08],[.026,.064],[0,.064]],14,k=>k>7?M.tin:M.copper,{crease:50}),
 beam([.03,.086,0],[.2,.104,0],.007,.016,M.brass,{r:.003}),fine(()=>[drum(.006,0,.006,M.copper,6,.001).translate(.045,.092,.0),skin([[-.043,.1,-.012],[-.055,.103,0],[-.043,.1,.012],[-.036,.09,0]],[[0,1,3],[1,2,3]],M.copper,{two:M.tin,crease:70})])],[.25,.1,.09])
/** .15 x .2 x .1: an eight-sided moka pot of cast aluminium, a black grip and knob. */
export const moka_pot=made(432,()=>[lathe([[0,0],[.044,0],[.047,.006],[.036,.082],[.038,.092],[.036,.1],[.046,.158],[.046,.164],[.03,.18],[.012,.186],[0,.186]],8,k=>k===3||k===4?mix(M.tin,M.steel,.5):M.tin,{crease:0,turn:PI/8}),
 lathe([[0,.186],[.011,.186],[.013,.196],[.008,.2],[0,.2]],8,M.black),grip(.04,.1,.156,.05,.009,M.black),skin([[-.044,.162,-.012],[-.064,.168,0],[-.044,.162,.012],[-.04,.14,0]],[[0,1,3],[1,2,3],[0,2,1]],M.tin,{two:true,crease:70})],[.15,.2,.1])
/** .29 x .21 x .18: the double teapot in red enamel: water below, the brew on top. */
export const tea_pot=made(434,()=>{
 const p=E.red,g:G[]=[lathe([[0,0],[.07,0],[.082,.012],[.086,.06],[.075,.098],[.06,.108],[.058,.112]],14,p),lathe([[.05,.112],[.06,.118],[.064,.15],[.055,.178],[.04,.186],[.012,.19],[0,.19]],14,p),lathe([[0,.19],[.012,.19],[.015,.2],[.01,.21],[0,.21]],8,M.black)]
 g.push(grip(.082,.03,.092,.05,.008,M.black),grip(.06,.128,.172,.038,.007,M.black),tube([[-.078,.04,0],[-.12,.07,0],[-.155,.11,0]],(i)=>[.016,.012,.009][i],p,{n:7}),tube([[-.058,.14,0],[-.09,.16,0],[-.105,.178,0]],(i)=>[.011,.008,.006][i],p,{n:6}))
 g.push(fine(()=>[torus(.059,.003,.112,M.steel,14,4)]))
 return g
},[.29,.21,.18])
/** .16 x .2 x .125: a steel jug with a pottery dripper on it, paper in the cone. */
export const drip_jug=made(436,()=>[lathe([[0,0],[.05,0],[.056,.006],[.056,.1],[.058,.106],[.052,.106],[.05,.012],[0,.012]],14,M.steel,{crease:50}),grip(.055,.025,.09,.045,.008,M.black),
 lathe([[0,.108],[.064,.108],[.066,.114],[.064,.12],[.034,.122],[.036,.13],[.062,.192],[.064,.2],[.058,.198],[.03,.13],[0,.128]],14,k=>k>7?E.white:C.cream,{crease:50}),
 fine(()=>[lathe([[.03,.134],[.06,.2],[.062,.206]],12,E.white,{crease:80}),skin([[-.056,.104,-.012],[-.07,.108,0],[-.056,.104,.012],[-.052,.09,0]],[[0,1,3],[1,2,3],[0,2,1]],M.steel,{two:true,crease:70})])],[.16,.2,.125])
/** .46 x .06 x .25: a black steel pan, its handle riveted on. */
export const fry_pan=made(438,()=>[lathe([[0,0],[.1,0],[.108,.006],[.124,.04],[.125,.045],[.12,.044],[.104,.012],[0,.012]],18,k=>k>4?mix(M.black,M.iron,.5):M.black,{crease:50}),
 beam([.118,.04,0],[.33,.05,0],.008,.026,M.iron,{r:.003}),fine(()=>[-.008,.008].map(z=>drum(.004,0,.004,M.steel,6,.001).translate(.135,.045,z)))],[.46,.06,.25])
/** .43 x .06 x .3: an iron grate with what grills on it: two chops, peppers, a tomato. */
export const grill_grate=made(440,()=>{
 const g:G[]=[],X=.21,Z=.142
 for(const s of [-1,1])g.push(rod([-X,.012,s*Z],[X,.012,s*Z],.006,M.iron,{n:6}),rod([s*X,.012,-Z],[s*X,.012,Z],.006,M.iron,{n:6}),rod([s*X,.012,s*.05],[s*(X+.0),.0,s*.05],.004,M.iron,{n:4}))
 for(let i=0;i<11;i++)g.push(rod([-X+(i+.5)*2*X/11,.012,-Z],[-X+(i+.5)*2*X/11,.012,Z],.0035,M.iron,{n:4}))
 g.push(pod([-.1,.03,-.04],[.12,.026,.09],meat,{round:.6}),pod([.03,.03,.05],[.11,.026,.085],meat,{round:.6}),pod([.13,.031,-.06],[.09,.028,.035],pepper,{round:.7}),pod([-.06,.031,.09],[.085,.026,.032],pepper,{round:.7}),pod([.14,.034,.07],[.05,.038,.05],tomato,{round:.8}))
 g.push(fine(()=>[[-.1,-.04],[.03,.05]].flatMap(([x,z])=>[-.025,.0,.025].map(d=>box([x+d,.0435,z],[.008,.003,.07],char,{r:.001})))))
 return g
},[.43,.06,.3])
/** .08 x .13 x .08: an opened tin with a paper band, a spoon in it. */
export const food_tin=made(442,()=>[lathe([[0,0],[.034,0],[.036,.004],[.036,.108],[.034,.11],[.032,.108],[.032,.1],[0,.1]],12,(k)=>k===2?E.red:k>5?soup:M.tin,{crease:50}),fine(()=>[lathe([[.0365,.03],[.0365,.05]],12,E.cream,{crease:80}),lathe([[.0365,.066],[.0365,.074]],12,E.cream,{crease:80})]),
 rod([.005,.09,0],[.052,.14,.004],.003,M.steel,{n:5}),pod([.055,.142,.004],[.022,.008,.016],M.steel,{round:.7}).rotateZ(.8*0)],[.08,.13,.08])
/** .115 x .09 x .085: an enamel mug, cream with a blue rim. */
export const camp_mug=made(444,()=>[lathe([[0,0],[.036,0],[.039,.004],[.04,.08],[.0415,.086],[.038,.086],[.036,.01],[0,.01]],14,k=>k===3||k===4?rim:E.cream,{crease:55}),grip(.039,.018,.066,.034,.006,E.cream)],[.115,.09,.085])
/** .095 x .1 x .095: a waisted glass of tea on a white saucer with a gilt edge. */
export const tea_glass=made(446,()=>[lathe([[0,0],[.03,0],[.036,.004],[.044,.008],[.045,.011],[.04,.011],[.03,.007],[0,.007]],14,k=>k===3?M.brass:E.white,{crease:60}),
 lathe([[0,.007],[.02,.007],[.022,.012],[.0175,.046],[.02,.06],[.027,.076]],12,own(tea),{crease:70}),lathe([[.027,.076],[.029,.088],[.0295,.096],[.027,.096],[.026,.08],[0,.08]],12,k=>k>2?own(tea):own(N.glass),{crease:70})],[.095,.1,.095])
/** .25 x .05 x .25: breakfast on an enamel plate: an egg, cheese, olives, tomato, bread. */
export const breakfast_plate=made(448,()=>[plate(),pod([-.03,.014,-.03],[.085,.01,.075],egg,{round:.8}),pod([-.03,.02,-.03],[.03,.014,.03],yolk,{round:.9}),box([.045,.022,-.035],[.04,.022,.03],cheese,{r:.004}).rotateY(.3),box([.05,.02,.01],[.032,.018,.028],cheese,{r:.004}),
 ...[[.0,.045],[.025,.055],[-.02,.06]].map(([x,z])=>pod([x,.018,z],[.018,.015,.015],olive,{round:.9})),...[[-.07,.02],[-.06,.05]].map(([x,z])=>drum(.018,.011,.007,tomato,10,.002).translate(x,0,z)),
 box([.0,.016,-.082],[.075,.012,.04],bread,{r:.004,top:crumb}).rotateY(.12)],[.25,.05,.25])
/** .25 x .05 x .25: the grill on a plate: a chop, bread, a tomato, a pepper. */
export const grill_plate=made(450,()=>[plate(),pod([-.03,.024,-.01],[.11,.026,.08],meat,{round:.6}),fine(()=>[-.025,0,.025].map(d=>box([-.03+d,.0375,-.01],[.008,.003,.06],char,{r:.001}))),box([.055,.02,-.05],[.06,.018,.04],bread,{r:.004,top:crumb}).rotateY(-.4),pod([.05,.03,.04],[.045,.036,.045],tomato,{round:.8}),pod([-.01,.022,.07],[.08,.022,.03],pepper,{round:.7})],[.25,.05,.25])
/** .18 x .09 x .18: a bowl of soup, a spoon standing in it. */
export const camp_bowl=made(452,()=>[lathe([[0,0],[.04,0],[.045,.005],[.078,.066],[.083,.075],[.078,.075],[.07,.06],[0,.058]],16,k=>k===3||k===4?rim:k>5?soup:E.cream,{crease:50}),
 fine(()=>[[.02,.01],[-.03,.02],[-.005,-.03],[.035,-.025]].map(([x,z],i)=>pod([x,.06,z],[.018,.008,.016],i%2?crumb:pepper,{round:.8}))),rod([.02,.062,.01],[.12,.092,.03],.0032,M.steel,{n:5}),pod([.125,.094,.031],[.026,.008,.018],M.steel,{round:.7})],[.18,.09,.18])
