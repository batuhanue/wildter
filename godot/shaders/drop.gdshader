shader_type spatial;
render_mode ambient_light_disabled,skip_vertex_transform,specular_disabled,depth_draw_never,shadows_disabled;
#include "bit.gdshaderinc"
void fragment() { ALBEDO = vTint; EMISSION = vTint * w_hemi((INV_VIEW_MATRIX * vec4(NORMAL, 0.0)).xyz); ALPHA = 0.6; FOG = w_haze(-VERTEX.z); }
