shader_type spatial;
render_mode cull_disabled,ambient_light_disabled,skip_vertex_transform,specular_disabled;
#define BUMP
#define INSTANCE_TINT (single ? vec3(1.0) : INSTANCE_CUSTOM.rgb)
#define SOLID
#include "scenery.gdshaderinc"
