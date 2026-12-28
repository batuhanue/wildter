shader_type spatial;
render_mode unshaded, shadows_disabled;
// The panes of the hangar seen from within: bright with the day, a little dirty, dark blue by night.
#include "common.gdshaderinc"
uniform vec3 day = vec3(1.0);
void fragment() { vec2 q = UV * 2.0 - 1.0; float dirt = 0.86 + 0.14 * sin(UV.x * 23.0 + UV.y * 9.0) * sin(UV.y * 31.0); ALBEDO = day * dirt * (1.0 - 0.22 * dot(q, q)) * w_gain; FOG = vec4(0.0); }
