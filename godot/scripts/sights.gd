class_name Sights
## The places worth stopping at (src/sights.ts). Halt there a moment, on foot or in the truck, and it is found: on the map for
## good, and counted. Which ones there are is the world's; which are found is the player's.
const REACH := 11.0; const STAY := 1.4
var found := {}; var there := 0.0
func list() -> Array: return World.t.sights
func left() -> Array: return list().filter(func(s: Dictionary) -> bool: return not found.has(s.id))
## Found just now, or nothing. `still`: how fast the player goes.
func step(dt: float, p: Vector3, speed: float) -> Dictionary:
	for s in list():
		if found.has(s.id) or Vector2(p.x - s.x, p.z - s.z).length() > REACH or absf(p.y - s.y) > 6: continue
		there = there + dt if speed < 2.5 else 0.0
		if there >= STAY: there = 0; found[s.id] = true; return s
		return {}
	there = 0; return {}
func snapshot() -> Array: return found.keys()
func restore(d: Variant) -> void:
	found.clear(); if d is Array: for s in list(): if d.has(s.id): found[s.id] = true
