shader_type spatial;
render_mode cull_disabled,ambient_light_disabled,specular_disabled;
#include "common.gdshaderinc"
varying vec3 tint;
void vertex(){
	float part=UV.x;
	float side=sign(VERTEX.x);
	float a=sin(INSTANCE_CUSTOM.x)*INSTANCE_CUSTOM.y*0.43*side;
	bool leg=part<0.3 && VERTEX.y<0.9;
	bool arm=UV.y>0.5;
	if (arm || leg){
		float pivot=leg?0.82:1.42;
		if(arm) a=-a+INSTANCE_CUSTOM.z*(0.52+0.25*sin(TIME*4.0+side));
		VERTEX.y-=pivot;
		VERTEX.yz=mat2(vec2(cos(a),-sin(a)),vec2(sin(a),cos(a)))*VERTEX.yz;
		VERTEX.y+=pivot;
	}
	vec3 coat[8]=vec3[8](vec3(.39,.12,.06),vec3(.07,.21,.23),vec3(.05,.14,.09),vec3(.49,.25,.09),vec3(.08,.15,.29),vec3(.29,.17,.11),vec3(.3,.26,.15),vec3(.15,.11,.18));
	tint=part<0.3?vec3(.055,.06,.08):part<0.5?coat[int(INSTANCE_CUSTOM.w)]:part<0.7?vec3(.59,.49,.4):vec3(.12,.10,.075);
}
// Lit like the animals and the things around them: the sky's share from above and below, the sun, the valley's air.
void fragment(){
	vec3 c=tint;
	ALBEDO=c; ROUGHNESS=1.0; SPECULAR=0.0;
	EMISSION=c*w_hemi(normalize((INV_VIEW_MATRIX*vec4(FRONT_FACING?NORMAL:-NORMAL,0.0)).xyz));
	W_AIR
}
void light(){DIFFUSE_LIGHT+=clamp(dot(NORMAL,LIGHT),0.0,1.0)*ATTENUATION*W_SUN/W_PI;}
