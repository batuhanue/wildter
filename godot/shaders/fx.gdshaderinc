// Shared by the particle shaders. Every particle is written once, when it leaves the pipe or the
// tyre; its whole flight is worked out here from its age, so nothing is uploaded afterwards.
#include "common.gdshaderinc"
global uniform float w_fx;
// The web's particle shaders write screen colours directly: undo the film curve for them.
vec3 w_raw(vec3 c) {
	vec3 y = pow(clamp(c, 0.0, 0.97), vec3(2.2)), a = 1.0 - 0.983729 * y, b = 0.0245786 - 0.432951 * y, k = -0.000090537 - 0.238081 * y;
	return max(vec3(0.0), (-b + sqrt(b * b - 4.0 * a * k)) / (2.0 * a)) * 0.6 * w_gain;
}
