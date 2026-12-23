class_name Afloat
## The truck in water (afloat.ts; forces: wade in dynamics.mjs). Four corners of a leaking box: it pushes a wave ahead of
## it, the river leans on its side, deep water lifts it off its tyres until it has filled up.
const LONG := 3.6; const WIDE := 1.62; const HIGH := 1.2; const KEEL := -.34; const SEAL := .42; const RHO := 1000.0
const FILL := 26.0; const DRAIN := 9.0; const INTAKE := .86; const GASP := 1.3
var under := 0.0; var flood := 0.0; var choke := 0.0
static func lift(deep: float, full: float) -> float: return RHO * 9.81 * LONG * WIDE * HIGH / 4 * deep * SEAL * (1 - .9 * full)
## Newtons at one corner along the body [side, up, ahead], drag only: quadratic, never more than would stop it in this step.
static func drag(deep: float, u: Vector3, mass: float, dt: float) -> Vector3:
	var area := Vector3(LONG * HIGH / 4 * deep * 1.15, LONG * WIDE / 4 * minf(1, deep * 4) * 1.1, WIDE * HIGH / 4 * deep * .95); var out := Vector3.ZERO
	for i in 3: out[i] = -signf(u[i]) * minf(.5 * RHO * area[i] * u[i] * u[i], mass / 4 * absf(u[i]) / dt * .4)
	return out
## One tick; true when the engine has just swallowed water. The axles hang on the body, so their weight counts.
func step(b: Truck, dt: float) -> bool:
	var p := b.global_position; var top := World.water_level(p.x, p.z)
	if top < p.y - 1.6: under = 0; choke = 0; flood = maxf(0, flood - dt / DRAIN); return false
	var q := b.global_basis; var w := World.flow(p.x, p.z); var mass := b.mass + b.axles[0].mass + b.axles[1].mass; var all := 0.0; var nose := 0.0; var com := b.global_transform * b.center_of_mass
	for i in 4:
		var at := q * Vector3(.62 if i % 2 else -.62, KEEL, 1.3 if i < 2 else -1.3); var deep := clampf((top - (p.y + at.y)) / HIGH, 0, 1); all += deep / 4; if i < 2: nose += deep / 2
		if deep <= 0: continue
		var v := b.linear_velocity + b.angular_velocity.cross(p + at - com) - Vector3(w.x, 0, w.y)
		b.apply_force(q * drag(deep, q.inverse() * v, mass, dt) + Vector3(0, lift(deep, flood), 0), at + Vector3(0, deep * HIGH * .5, 0))
	under = all; flood = clampf(flood + (dt / FILL if all > .5 else -dt / DRAIN), 0, 1); choke = choke + dt if nose > INTAKE else 0.0
	return b.running and choke > GASP
