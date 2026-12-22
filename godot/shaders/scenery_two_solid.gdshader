shader_type spatial;
// Same as scenery_two, for cells wholly inside their fade band: no discard, so the GPU can reject hidden pixels early.
render_mode cull_disabled,ambient_light_disabled,skip_vertex_transform,specular_disabled;
#define INSTANCE_TINT (single ? vec3(1.0) : INSTANCE_CUSTOM.rgb)
#define SOLID
#include "scenery.gdshaderinc"
