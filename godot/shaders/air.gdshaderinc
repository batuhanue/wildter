// Written by tools/godot/airshaders.mjs from the web game; do not edit here.

// Fronts roll along the wind, bent and broken sideways into patches, with lulls in between:
// 0 in a lull, 1 on the crest of a gust. Neighbours answer together, one after the other.
float windGust(vec2 p,float t){
 float a=dot(p,vec2(0.872,0.49)),c=dot(p,vec2(-0.49,0.872));
 float g=0.46+0.34*sin(a*0.082-t*0.78+1.9*sin(c*0.034+t*0.06))+0.2*sin(a*0.19-t*1.4+c*0.12);
 g=clamp(g*(0.74+0.34*sin(a*0.012-t*0.17+c*0.009)),0.0,1.0);
 return g*g*(3.0-2.0*g);
}
// Low plants: v is the point in the unit model, at the foot in the world, tall in metres. They go
// with the gust and spring back, and their leaves shiver on top of that. Metres, world space.
vec3 windLean(vec3 v,vec3 at,float tall,float t,float soft){
 float g=windGust(at.xz,t),s=at.x*1.7+at.z*2.3,y=v.y*v.y*tall;
 float lean=soft*(0.12+g+0.2*(0.3+g)*sin(t*2.6+s)),f=soft*(0.2+g)*sin(t*6.3+s+v.x*5.0+v.z*7.0);
 return vec3(0.872,0.0,0.49)*(lean*y)+vec3(-0.49,0.3,0.872)*(f*0.11*tall*v.y)-vec3(0.0,0.45*lean*lean*y,0.0);
}
// Trees: the stem gives a little, every bough rides up and down as one piece in its own time and streams a little
// with the gust, and its leaves flicker. b (treeWind.ts): how far out, when, how loose.
vec3 windTree(vec3 v,vec3 at,float tall,float t,float soft,vec4 b){
 float g=windGust(at.xz,t),s=at.x*0.7+at.z*1.3,r=b.x*0.5*tall,a=t*2.1+s+b.y*6.2832;
 float lean=soft*(0.15+g+0.35*(0.3+g)*sin(t*1.2+s));
 float bob=(0.25+g)*(sin(a)+0.3*sin(t*3.4+s*1.7+b.y*12.5664)),f=b.z*(0.12+g)*sin(t*5.7+s+v.x*23.0+v.z*29.0+v.y*19.0)*min(0.04,0.0027*tall);
 return vec3(0.872,0.0,0.49)*(lean*v.y*v.y*tall+(bob*0.3+g*0.6)*0.024*r)+vec3(0.0,bob*0.028*r*(0.4+0.6*b.x),0.0)+vec3(-0.49,0.7,0.872)*f;
}
// Shade of the clouds on the land: 1 in the sun, 1-k under the middle of a cloud.
float cloudShade(vec2 p,float t,float k){
 p-=vec2(5.0,3.0)*t;
 float s=sin(p.x*0.0105+1.9*sin(p.y*0.0067+1.0))+sin(p.y*0.0123+1.7*sin(p.x*0.0081));
 return 1.0-k*smoothstep(0.5,1.4,s);
}
// Ground mist between the eye and a point: thick low down, gone above the crowns, torn into slow
// wisps. m: strength, height of its floor, depth of the layer, time.
float airMist(vec3 eye,vec3 ray,vec4 m){
 vec3 h=(vec3(eye.y,eye.y+ray.y*0.5,eye.y+ray.y)-m.y)/m.z,e=exp(-max(h,vec3(-0.6)));
 vec2 p=eye.xz+ray.xz;
 float w=0.75+0.5*sin(p.x*0.041+p.y*0.017-m.w*0.13+1.6*sin(p.y*0.029+m.w*0.05));
 return 1.0-exp(-m.x*clamp(length(ray)-10.0,0.0,300.0)*(e.x+4.0*e.y+e.z)*0.1667*w);
}
// How much a point is lit up by the sun behind the haze.
float airGlow(vec3 ray,vec3 sun){float mu=max(0.0,dot(ray,sun)/max(0.01,length(ray)));mu*=mu;return mu*mu*mu;}
vec3 leafThrough(vec3 paint,vec3 view,vec3 light){
 float mu=max(0.0,-dot(view,light));mu*=mu;
 // A broad olive penumbra around the amber core. Bark stays opaque.
 float blade=smoothstep(0.78,1.08,paint.g/max(paint.r,0.001));
 vec3 transmitted=mix(vec3(0.78,0.97,0.48),vec3(1.27,1.04,0.54),mu);
 return paint*transmitted*blade*(mu*mu*0.5+0.12*mu*(1.0-mu));
}
