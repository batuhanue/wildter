shader_type spatial;
// Beyond the reach of the sun shadow, where the engine would still take its samples and throw them away.
render_mode cull_disabled,ambient_light_disabled,skip_vertex_transform,specular_disabled,shadows_disabled;
#define BUMP
#define INSTANCE_TINT (single ? vec3(1.0) : INSTANCE_CUSTOM.rgb)
#define SOLID
#include "scenery.gdshaderinc"
