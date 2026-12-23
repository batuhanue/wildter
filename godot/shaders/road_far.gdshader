shader_type spatial;
// Beyond the reach of the sun shadow, where the engine would still take its samples and throw them away.
render_mode blend_mix,depth_draw_never,ambient_light_disabled,skip_vertex_transform,shadows_disabled;
#include "road.gdshaderinc"
