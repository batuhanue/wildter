class_name Winch
## Front winch (winch.ts): a cable from the bumper hook to a tree, rock or wall ahead. It pulls and never pushes; the
## drum slows with load and stalls at its rated pull. Electric: with the engine dead, drowned in a lake, the battery
## still turns it, only slower.
static var reach := 28.0 ## a longer cable can be bought
const HOOK := Vector3(0, .05, 2.05); const RATED := 42000.0; const LINE := .55; const PAYOUT := 1.2; const STIFF := 260000.0; const DAMP := 24000.0; const BATTERY := .55
var anchor := Vector3.INF; var length := 0.0; var tension := 0.0
func attached() -> bool: return anchor != Vector3.INF

## The nearest thing to hook onto, straight ahead or a little to the sides.
static func find(t: Truck) -> Vector3:
	var from := t.global_transform * HOOK; var best := reach; var at := Vector3.INF; var space := t.get_world_3d().direct_space_state
	for yaw in [0.0, -.25, .25, -.5, .5, -.8, .8]: for pitch in [.05, .2, -.05]:
		var d := (t.global_basis * Vector3(sin(yaw), pitch, cos(yaw))).normalized(); var q := PhysicsRayQueryParameters3D.create(from, from + d * best, 3, [t.get_rid(), t.axles[0].get_rid(), t.axles[1].get_rid()]); var hit := space.intersect_ray(q)
		if hit and hit.collider is StaticBody3D and not hit.collider.has_meta("ground") and from.distance_to(hit.position) > 1.5: best = from.distance_to(hit.position); at = hit.position
	return at
func attach(t: Truck) -> bool:
	anchor = find(t); tension = 0
	if attached(): length = (t.global_transform * HOOK).distance_to(anchor) + .3
	return attached()
func release() -> void: anchor = Vector3.INF; tension = 0

## wind: 1 reels in, -1 pays out, 0 holds.
func step(t: Truck, wind: int, dt: float) -> void:
	if not attached(): return
	var h := t.global_transform * HOOK; var way := anchor - h; var d := maxf(way.length(), 1e-6); way /= d; var r := h - t.global_position; var com := t.global_basis * t.center_of_mass
	var closing := (t.linear_velocity + t.angular_velocity.cross(r - com)).dot(way)
	if wind < 0: length = minf(reach, length + PAYOUT * dt)
	elif wind > 0: length = maxf(1.5, length - LINE * (1.0 if t.running else BATTERY) * maxf(0, 1 - tension / RATED) * dt)
	if wind > 0 and d < length: length = maxf(1.5, d) # slack comes in at once
	var x := d - length; tension = clampf(STIFF * x - DAMP * closing, 0, RATED * (1.6 if t.running or wind == 0 else 1.0)) if x > 0 else 0.0
	if STIFF * x > RATED * 1.6: length += x - RATED * 1.6 / STIFF # past that the brake slips
	if tension > 0: t.apply_impulse(way * tension * dt, r)
