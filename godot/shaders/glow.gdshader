shader_type spatial;
render_mode unshaded,blend_add,cull_disabled,depth_draw_never,shadows_disabled;
// Pool of light under a street lamp, and the red lamp on the radio mast.
#include "fx.gdshaderinc"
uniform vec3 color; // on screen
uniform float power = 0.0;
uniform bool mast = false;
void vertex() {
	if (mast) MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * length(MODEL_MATRIX[0].xyz), INV_VIEW_MATRIX[1] * length(MODEL_MATRIX[1].xyz), INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}
void fragment() {
	float d = length(UV - 0.5) * 2.0, a = mast ? mix(mix(1.0, 0.95, min(d / 0.18, 1.0)), 0.0, smoothstep(0.18, 1.0, d)) : d < 0.45 ? mix(1.0, 0.333, d / 0.45) : mix(0.333, 0.0, min((d - 0.45) / 0.55, 1.0));
	ALBEDO = w_raw((mast ? mix(vec3(1.0, 0.92, 0.88), color, min(d / 0.18, 1.0)) : color) * a * power);
}
