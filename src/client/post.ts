import * as T from 'three'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import {ShaderPass} from 'three/examples/jsm/postprocessing/ShaderPass.js'
import {OutputPass} from 'three/examples/jsm/postprocessing/OutputPass.js'

// Filmic finish for the high presets: HDR target with MSAA, a soft bloom that only catches
// real highlights (sun glints, fire, lamps), and a grade (gentle saturation, warm mids,
// cool shadows, vignette) applied in linear light before tone mapping.
const Grade={
 uniforms:{tDiffuse:{value:null},uNight:{value:0},uVignette:{value:.32}},
 vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform sampler2D tDiffuse;uniform float uNight,uVignette;varying vec2 vUv;
 void main(){
  vec4 c=texture2D(tDiffuse,vUv);vec3 col=c.rgb;
  float l=dot(col,vec3(.2126,.7152,.0722));
  col=mix(vec3(l),col,mix(1.14,.9,uNight));
  // Split tone: shadows lean teal, highlights lean warm.
  float t=clamp(l*1.6,0.,1.);
  col*=mix(vec3(.95,1.,1.05),vec3(1.05,1.,.93),t);
  col=mix(col,col*vec3(.8,.9,1.15),uNight*.35);
  vec2 d=(vUv-.5)*vec2(1.,.82);
  col*=mix(1.,smoothstep(.82,.2,length(d)),uVignette+uNight*.2);
  gl_FragColor=vec4(col,c.a);
 }`,
}

export function createPost(renderer:T.WebGLRenderer,scene:T.Scene,cam:T.Camera){
 const size=renderer.getDrawingBufferSize(new T.Vector2())
 const target=new T.WebGLRenderTarget(size.x,size.y,{type:T.HalfFloatType,samples:4})
 const composer=new EffectComposer(renderer,target)
 composer.addPass(new RenderPass(scene,cam))
 const bloom=new UnrealBloomPass(new T.Vector2(size.x/2,size.y/2),.22,.55,.92)
 composer.addPass(bloom)
 const grade=new ShaderPass(Grade)
 composer.addPass(grade)
 composer.addPass(new OutputPass())
 let w=0,h=0,pr=0
 return {
  render(night:number){
   const nw=innerWidth,nh=innerHeight,npr=renderer.getPixelRatio()
   if(nw!==w||nh!==h||npr!==pr){w=nw;h=nh;pr=npr;composer.setPixelRatio(pr);composer.setSize(w,h)}
   grade.uniforms.uNight.value=night
   // Night: fire, lamps and headlights glow more.
   bloom.strength=.2+night*.45
   bloom.threshold=.92-night*.3
   composer.render()
  },
  dispose(){composer.dispose();target.dispose()},
 }
}
