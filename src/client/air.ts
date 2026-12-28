// The moving air: one wind for grass, plants, trees and cloth, cloud shade that drifts over the
// land, and ground mist. The GLSL below is also the phone build's (tools/godot/airshaders.mjs).
import * as T from 'three'
export {windAt} from '../simulation/wind.ts'

/** Which way the wind blows, as in the shaders. */
export const WIND=[.872,.49] as const
export const WIND_GLSL=`
// Fronts roll along the wind, bent and broken sideways into patches, with lulls in between:
// 0 in a lull, 1 on the crest of a gust. Neighbours answer together, one after the other.
float windGust(vec2 p,float t){
 float a=dot(p,vec2(.872,.49)),c=dot(p,vec2(-.49,.872));
 float g=.46+.34*sin(a*.082-t*.78+1.9*sin(c*.034+t*.06))+.2*sin(a*.19-t*1.4+c*.12);
 g=clamp(g*(.74+.34*sin(a*.012-t*.17+c*.009)),0.,1.);
 return g*g*(3.-2.*g);
}
// Low plants: v is the point in the unit model, at the foot in the world, tall in metres. They go
// with the gust and spring back, and their leaves shiver on top of that. Metres, world space.
vec3 windLean(vec3 v,vec3 at,float tall,float t,float soft){
 float g=windGust(at.xz,t),s=at.x*1.7+at.z*2.3,y=v.y*v.y*tall;
 float lean=soft*(.12+g+.2*(.3+g)*sin(t*2.6+s)),f=soft*(.2+g)*sin(t*6.3+s+v.x*5.+v.z*7.);
 return vec3(.872,0.,.49)*(lean*y)+vec3(-.49,.3,.872)*(f*.11*tall*v.y)-vec3(0.,.45*lean*lean*y,0.);
}
// Trees: the stem gives a little, every bough rides up and down as one piece in its own time and streams a little
// with the gust, and its leaves flicker. b (treeWind.ts): how far out, when, how loose.
vec3 windTree(vec3 v,vec3 at,float tall,float t,float soft,vec4 b){
 float g=windGust(at.xz,t),s=at.x*.7+at.z*1.3,r=b.x*.5*tall,a=t*2.1+s+b.y*6.2832;
 float lean=soft*(.15+g+.35*(.3+g)*sin(t*1.2+s));
 float bob=(.25+g)*(sin(a)+.3*sin(t*3.4+s*1.7+b.y*12.5664)),f=b.z*(.12+g)*sin(t*5.7+s+v.x*23.+v.z*29.+v.y*19.)*min(.04,.0027*tall);
 return vec3(.872,0.,.49)*(lean*v.y*v.y*tall+(bob*.3+g*.6)*.024*r)+vec3(0.,bob*.028*r*(.4+.6*b.x),0.)+vec3(-.49,.7,.872)*f;
}`
/** Every wave of the wind above runs at a multiple of 0.01 radians a second, so after this many seconds they all
 *  stand where they began: a clock wound back there makes no plant jump. */
export const WIND_TURN=200*Math.PI
/** The same for the slow air below, whose shade also drifts: 17 hours. */
export const AIR_TURN=20000*Math.PI
export const AIR_GLSL=`
// Shade of the clouds on the land: 1 in the sun, 1-k under the middle of a cloud.
float cloudShade(vec2 p,float t,float k){
 p-=vec2(5.,3.)*t;
 float s=sin(p.x*.0105+1.9*sin(p.y*.0067+1.))+sin(p.y*.0123+1.7*sin(p.x*.0081));
 return 1.-k*smoothstep(.5,1.4,s);
}
// Ground mist between the eye and a point: thick low down, gone above the crowns, torn into slow
// wisps. m: strength, height of its floor, depth of the layer, time.
float airMist(vec3 eye,vec3 ray,vec4 m){
 vec3 h=(vec3(eye.y,eye.y+ray.y*.5,eye.y+ray.y)-m.y)/m.z,e=exp(-max(h,vec3(-.6)));
 vec2 p=eye.xz+ray.xz;
 float w=.75+.5*sin(p.x*.041+p.y*.017-m.w*.13+1.6*sin(p.y*.029+m.w*.05));
 return 1.-exp(-m.x*clamp(length(ray)-10.,0.,300.)*(e.x+4.*e.y+e.z)*.1667*w);
}
// How much a point is lit up by the sun behind the haze.
float airGlow(vec3 ray,vec3 sun){float mu=max(0.,dot(ray,sun)/max(.01,length(ray)));mu*=mu;return mu*mu*mu;}`
// Light through a leaf held against the sun, for anything green or straw coloured.
export const LEAF_GLSL=`
vec3 leafThrough(vec3 paint,vec3 view,vec3 light){
 float mu=max(0.,-dot(view,light));mu*=mu;
 // A broad olive penumbra around the amber core. Bark stays opaque.
 float blade=smoothstep(.78,1.08,paint.g/max(paint.r,.001));
 vec3 transmitted=mix(vec3(.78,.97,.48),vec3(1.27,1.04,.54),mu);
 return paint*transmitted*blade*(mu*mu*.5+.12*mu*(1.-mu));
}`

/** Mist through the day: thick at dawn, some at dusk and in the night, a breath of it at noon. */
export function mistAt(hours:number,night:number,wet=0){
 const bell=(at:number,w:number)=>Math.exp(-(((hours-at)/w)**2))
 return .0008+.021*bell(6.3,1.9)+.008*bell(20,1.7)+.005*night+.0024*wet
}

// Plain arrays: three copies vectors into every material, but passes these on as they are, so one
// write a frame reaches all of them.
const mist=new Float32Array([0,0,9,0]),sunny=new Float32Array([0,1,0,0]),glow=new Float32Array(3)
export function installAir(){
 const C=T.ShaderChunk
 if(C.fog_pars_fragment.includes('airMist'))return
 C.fog_pars_vertex=C.fog_pars_vertex.replace('varying float vFogDepth;','varying float vFogDepth;varying vec3 vAirRay;')
 C.fog_vertex=C.fog_vertex.replace('vFogDepth = - mvPosition.z;','vFogDepth = - mvPosition.z;vAirRay=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;')
 C.fog_pars_fragment=C.fog_pars_fragment.replace('varying float vFogDepth;','varying float vFogDepth;varying vec3 vAirRay;uniform vec4 uMist,uSunny;uniform vec3 uGlow;'+AIR_GLSL)
 C.fog_fragment=C.fog_fragment.replace('gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );',
  'fogFactor=1.-(1.-fogFactor)*(1.-airMist(cameraPosition,vAirRay,uMist));gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor+uGlow*airGlow(vAirRay,uSunny.xyz),fogFactor);')
 C.lights_fragment_begin=C.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',`getDirectionalLightInfo( directionalLight, directLight );
#ifdef USE_FOG
 directLight.color*=cloudShade(cameraPosition.xz+vAirRay.xz,uMist.w,uSunny.w);
#endif`)
 for(const s of Object.values(T.ShaderLib) as {uniforms:Record<string,T.IUniform>}[])if(s.uniforms.fogColor)Object.assign(s.uniforms,{uMist:{value:mist},uSunny:{value:sunny},uGlow:{value:glow}})
}
let floor=NaN
/** ground: height of the land or water under the eye; clouds: 0..1 how dark their shade is. */
/** No haze between the map's eye and the land; the mist keeps its own level for the game. */
export function clearAir(now:number,sun:T.Vector3,clouds:number){
 mist[0]=0;mist[3]=now%AIR_TURN;sunny[0]=sun.x;sunny[1]=sun.y;sunny[2]=sun.z;sunny[3]=clouds;glow.fill(0)
}
export function airTick(now:number,dt:number,ground:number,strength:number,sun:T.Vector3,clouds:number,shine:T.Color){
 // The mist keeps its level while the eye climbs a bank, and follows over a hill.
 floor=Number.isNaN(floor)||Math.abs(ground-floor)>60?ground:floor+(ground-floor)*(1-Math.exp(-dt*.25))
 mist[0]=strength;mist[1]=floor;mist[3]=now%AIR_TURN
 sunny[0]=sun.x;sunny[1]=sun.y;sunny[2]=sun.z;sunny[3]=clouds
 glow[0]=shine.r;glow[1]=shine.g;glow[2]=shine.b
}
