shader_type spatial;
// No discard: what this land hides is rejected before it is shaded.
render_mode ambient_light_disabled,skip_vertex_transform;
#include "terrain.gdshaderinc"
