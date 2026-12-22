shader_type spatial;
render_mode cull_disabled,ambient_light_disabled,skip_vertex_transform,specular_disabled;
#define CUTOUT
#define INSTANCE_TINT (single ? vec3(1.0) : INSTANCE_CUSTOM.rgb)
#include "scenery.gdshaderinc"
