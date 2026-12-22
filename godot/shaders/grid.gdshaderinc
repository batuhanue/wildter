
uniform sampler2D uHeight : filter_nearest, repeat_disable;
const float CELL = 2.5;
const int GRID = 1152;
float gridAt(ivec2 i){return texelFetch(uHeight,clamp(i,ivec2(0),ivec2(GRID)),0).r;}
// The physics grid's own two triangles per cell.
float groundAt(vec2 p){
 vec2 f=p/CELL+float(GRID)*.5;ivec2 i=ivec2(floor(f));vec2 u=f-floor(f);
 float b=gridAt(i+ivec2(1,0)),c=gridAt(i+ivec2(0,1));
 if(u.x+u.y<=1.0){float a=gridAt(i);return a+(b-a)*u.x+(c-a)*u.y;}
 float d=gridAt(i+ivec2(1,1));return d+(c-d)*(1.0-u.x)+(b-d)*(1.0-u.y);
}
