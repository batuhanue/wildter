import type {WebGLProgramParametersWithUniforms,Texture} from 'three'

// Anchor the grain in a building's original axes, allowing for instance scale.
// One shader variant for near buildings. Foliage, distant meshes and casters skip it.
export function villageFinish(s:WebGLProgramParametersWithUniforms,atlas:Texture){
 s.uniforms.uCraft={value:atlas}
 s.vertexShader='varying vec3 vTimber;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 vTimber=position;
 #ifdef USE_INSTANCING
 vTimber*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 #endif`)
 s.fragmentShader='varying vec3 vTimber; uniform sampler2D uCraft;\n'+s.fragmentShader.replace('#include <normal_fragment_maps>',`
 #include <normal_fragment_maps>
 vec3 ax=dFdx(vTimber),ay=dFdy(vTimber);
 vec3 plane=abs(cross(ax,ay));
 vec2 wall=plane.y>max(plane.x,plane.z)?vTimber.xz:vec2(plane.x>plane.z?vTimber.z:vTimber.x,vTimber.y);
 vec3 paint=diffuseColor.rgb;
 float hi=max(paint.r,max(paint.g,paint.b)),lo=min(paint.r,min(paint.b,paint.g));
 bool board=paint.r>paint.g*1.23&&paint.g>paint.b*1.12&&hi<.65;
 bool iron=hi-lo<hi*.24&&hi<.145;
 bool lime=hi>.45&&plane.y<max(plane.x,plane.z)*.33;
 vec2 tile=board?vec2(1,0):iron?vec2(1,1):lime?vec2(0,0):vec2(0,1);
 vec2 q=wall*(board?vec2(.5,2.):iron?vec2(2.5):lime?vec2(.417):vec2(.83));
 vec2 gx=dFdx(q),gy=dFdy(q);
 vec3 vx=dFdx(-vViewPosition),vy=dFdy(-vViewPosition);
 float scale=max(length(gx),length(gy));
 float detail=(1.-smoothstep(9.,28.,length(vViewPosition)))*(1.-smoothstep(.018,.07,scale));
 #ifdef CRAFT_PANE
 if(vPane>.5)detail=0.;
 #endif
 float det=gx.x*gy.y-gy.x*gx.y;
 if(detail>.001&&abs(det)>1e-12){
  vec2 uvCraft=tile*.5+(4.+fract(q)*248.)/512.;
  vec3 grain=textureGrad(uCraft,uvCraft,gx*(248./512.),gy*(248./512.)).rgb;
  vec3 a=normalize((vx*gy.y-vy*gx.y)*sign(det));
  vec3 b=normalize((vy*gx.x-vx*gy.x)*sign(det));
  normal=normalize(normal+((grain.r*2.-1.)*a+(grain.g*2.-1.)*b)*(.64*detail));
  diffuseColor.rgb*=mix(1.,clamp(grain.b*2.,.55,1.44),detail*.78);
 }`)
}
