shader_type spatial;
// Beyond the reach of the sun shadow, where the engine would still take its samples and throw them away.
render_mode ambient_light_disabled,skip_vertex_transform,shadows_disabled;
#include "terrain.gdshaderinc"
