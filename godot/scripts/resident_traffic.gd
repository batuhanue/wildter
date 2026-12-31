extends RefCounted
## One local avoidance plan per pedestrian. The truck remains under the driver's control.
var corners := PackedVector2Array()
var anchor := Vector2.INF
var heading := 0.0
var retry := 0.0
var recheck := 0.0
var yielding := false
var contact := false
var probe := PhysicsShapeQueryParameters3D.new()

func _init() -> void:
	var capsule := CapsuleShape3D.new()
	capsule.radius = .31
	capsule.height = 1.52
	probe.shape = capsule
	probe.collision_mask = 3

func clear() -> void:
	corners.clear()
	anchor = Vector2.INF
	retry = 0
	recheck = 0
	yielding = false
	contact = false

static func ground(p: Vector2) -> Vector3:
	return Vector3(p.x, World.road_height(p.x, p.y), p.y)

func _safe(a: Vector2, b: Vector2, space: PhysicsDirectSpaceState3D) -> bool:
	var count := maxi(1, ceili(a.distance_to(b) / .48))
	var height := World.road_height(a.x, a.y)
	for j in range(1, count + 1):
		var p := ground(a.lerp(b, float(j) / count))
		if absf(p.y - height) > .42 or World.water_level(p.x, p.z) > p.y + .12: return false
		height = p.y
		probe.transform = Transform3D(Basis.IDENTITY, p + Vector3.UP * .94)
		if not space.intersect_shape(probe, 1).is_empty(): return false
	return true

# In truck coordinates, test the four sides of the clearance rectangle.
static func _cuts(rect: Rect2, a: Vector2, b: Vector2) -> bool:
	var box := AABB(Vector3(rect.position.x, -1, rect.position.y), Vector3(rect.size.x, 2, rect.size.y))
	return box.intersects_segment(Vector3(a.x, 0, a.y), Vector3(b.x, 0, b.y)) != null

func _around(at: Vector2, goal: Vector2, half: Vector2, space: PhysicsDirectSpaceState3D) -> void:
	var bounds := Rect2(-half, half * 2)
	if bounds.has_point(goal): return
	var best := INF
	var edge := half + Vector2.ONE * .36
	for axis in 2:
		for side in [-1.0, 1.0]:
			var a := edge
			a[axis] *= side
			if at[1-axis] < goal[1-axis]: a[1-axis] *= -1
			var b := a
			b[1-axis] *= -1
			if not _cuts(bounds, at, b): a = b
			if not _cuts(bounds, a, goal): b = a
			if _cuts(bounds, at, a) or _cuts(bounds, b, goal): continue
			var cost := at.distance_to(a) + a.distance_to(b) + b.distance_to(goal)
			if cost >= best: continue
			var start := anchor + at.rotated(heading)
			var first := anchor + a.rotated(heading)
			var last := anchor + b.rotated(heading)
			var finish := anchor + goal.rotated(heading)
			if not _safe(start, first, space) or not _safe(first, last, space) or not _safe(last, finish, space): continue
			best = cost
			corners = PackedVector2Array([first, last, finish])

func target(dt: float, pos: Vector3, wanted: Vector3, ahead: Vector2, truck: Truck) -> Vector3:
	var center := Vector2(truck.global_position.x, truck.global_position.z)
	var here := Vector2(pos.x, pos.z)
	var angle := -truck.global_rotation.y
	var at := (here - center).rotated(-angle)
	var velocity := Vector2(truck.linear_velocity.x, truck.linear_velocity.z).rotated(-angle)
	var half := truck.pedestrian_extent + Vector2(.49, .49)
	var bounds := Rect2(-half, half * 2)
	var space := truck.get_world_3d().direct_space_state
	yielding = false
	contact = false
	retry = maxf(0, retry - dt)
	if center.distance_squared_to(anchor) > .16 or absf(angle_difference(angle, heading)) > .1:
		clear()
		anchor = center
		heading = angle
	var moving := velocity.length_squared() > .36
	var inside := bounds.has_point(at)
	if moving or inside:
		corners.clear()
		var predicted := at - velocity * 1.8
		if inside or _cuts(bounds.grow(.32), at, predicted):
			yielding = true
			contact = bounds.grow(-.17).has_point(at)
			var axis := 0 if absf(velocity.y) >= absf(velocity.x) else 1
			if not moving: axis = 0 if half.x - absf(at.x) < half.y - absf(at.y) else 1
			# A reversing vehicle or a freshly loaded save may already overlap the capsule.
			# Resolve against the vehicle footprint, checking scenery separately.
			if inside: probe.exclude = truck.rids()
			for side in [1.0, -1.0]:
				if side < 0 and not inside and absf(at[axis]) > .45: break
				var away := at
				away[axis] = side * (-1.0 if at[axis] < 0 else 1.0) * (half[axis] + .42)
				var safe := center + away.rotated(angle)
				if _safe(here, safe, space):
					if inside: probe.exclude = []
					return ground(safe)
			if inside: probe.exclude = []
			return pos
	if moving: return wanted
	while not corners.is_empty() and here.distance_squared_to(corners[0]) < .012:
		corners.remove_at(0)
	recheck -= dt
	if not corners.is_empty() and recheck <= 0:
		var from := here
		for point in corners:
			if not _safe(from, point, space):
				corners.clear()
				retry = 0
				break
			from = point
		recheck = .2
	if corners.is_empty():
		var next := Vector2(wanted.x, wanted.z)
		if not _cuts(bounds, at, (next - center).rotated(-angle)): return wanted
		if retry <= 0:
			anchor = center
			heading = angle
			_around(at, (ahead - center).rotated(-angle), half, space)
			retry = .55
			recheck = .2
	yielding = true
	return pos if corners.is_empty() else ground(corners[0])
