extends RefCounted
## Puts a mesh's triangles in an order that lets the graphics card reuse the corners it has just worked out (its
## memory holds some sixteen). Where two triangles are equally deep it is their order that decides which one is seen, so
## all that touch, cross, lie on one another or pass close by keep theirs: the picture stays the same to the last pixel. Used by cook.gd.
const HOLD := 16; const MOST := 8000 ## triangles; bigger meshes stand in the picture once and keep their order

static func tidy(a: Array, sort := true) -> void:
	var idx: PackedInt32Array = a[Mesh.ARRAY_INDEX]; var pos: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; var n := pos.size(); if idx.is_empty(): return
	var streams := range(Mesh.ARRAY_INDEX).filter(func(k: int) -> bool: return a[k] != null and a[k].size() > 0); var first := {}; var same := PackedInt32Array(); same.resize(n)
	# Corners alike to the last bit become one.
	for i in n:
		var key := []
		for k in streams: var w: int = a[k].size() / n; key.append(a[k].slice(i * w, i * w + w))
		if not first.has(key): first[key] = i
		same[i] = first[key]
	for i in idx.size(): idx[i] = same[idx[i]]
	if sort and idx.size() <= MOST * 3:
		var better := sorted(idx, pos); if turns(better, n) < turns(idx, n): idx = better
	# Corners lie in the order they are asked for.
	var to := PackedInt32Array(); to.resize(n); to.fill(-1); var from := PackedInt32Array()
	for i in idx.size():
		var v := idx[i]; if to[v] < 0: to[v] = from.size(); from.append(v)
		idx[i] = to[v]
	for k in streams:
		var w: int = a[k].size() / n; var old: Variant = a[k]; var new: Variant = old.duplicate(); new.resize(from.size() * w)
		for i in from.size(): for j in w: new[i * w + j] = old[from[i] * w + j]
		a[k] = new
	a[Mesh.ARRAY_INDEX] = idx

## How many corners a card works out that remembers the last sixteen.
static func turns(idx: PackedInt32Array, n: int) -> int:
	var at := PackedInt32Array(); at.resize(n); at.fill(-1000); var t := 0
	for v in idx: if t - at[v] >= HOLD: at[v] = t; t += 1
	return t

## Always the triangle that needs the fewest new corners, and of those the one whose corners are soonest done with.
static func sorted(idx: PackedInt32Array, pos: PackedVector3Array) -> PackedInt32Array:
	var m := idx.size() / 3; var at := {}; var left := {}; var after := []; var waits := PackedInt32Array(); waits.resize(m); after.resize(m)
	for t in m: after[t] = []; for c in 3: var v := idx[t * 3 + c]; if not at.has(v): at[v] = []; left[v] = 0
	for t in m: for c in 3: var v := idx[t * 3 + c]; at[v].append(t); left[v] += 1
	for p: Vector2i in piles(idx, pos) + folds(idx, pos): after[p.x].append(p.y); waits[p.y] += 1
	var done := PackedByteArray(); done.resize(m); var out := PackedInt32Array(); var hold: Array[int] = []; var next := 0
	while out.size() < idx.size():
		var best := -1; var mark := -1e9
		for i in hold.size(): for t: int in at[hold[i]]:
			if done[t] or waits[t] > 0: continue
			var s := 0.0
			for c in 3:
				var v := idx[t * 3 + c]; var k := hold.rfind(v); if k >= 0: s += 1.0 + .3 * float(hold.size() - k) / HOLD
				s += 1.2 / sqrt(left[v])
			if s > mark: mark = s; best = t
		if best < 0:
			while done[next]: next += 1 # the first one left waits for none: those before it are done
			best = next
		done[best] = 1
		for q: int in after[best]: waits[q] -= 1
		for c in 3:
			var v := idx[best * 3 + c]; out.append(v); left[v] -= 1
			if not hold.has(v): hold.append(v); if hold.size() > HOLD: hold.pop_front()
	return out

## Pairs of triangles that cover one another in the same plane, pass through one another or nearly touch, the earlier one first.
static func piles(idx: PackedInt32Array, pos: PackedVector3Array) -> Array[Vector2i]:
	var m := idx.size() / 3; var box := AABB(pos[idx[0]], Vector3.ZERO); for v in idx: box = box.expand(pos[v])
	var near := box.get_longest_axis_size() * .02; var cells := {}; var planes := []; var out: Array[Vector2i] = []; var step := maxf(box.get_longest_axis_size() / 24, 1e-6)
	for t in m:
		var a := pos[idx[t * 3]]; var b := pos[idx[t * 3 + 1]]; var c := pos[idx[t * 3 + 2]]; var q := (b - a).cross(c - a); planes.append([a, b, c, q.normalized()]); if q.length_squared() < 1e-24: continue
		var lo := (a.min(b).min(c) - Vector3.ONE * near) / step; var hi := (a.max(b).max(c) + Vector3.ONE * near) / step; var met := {}
		for x in range(floori(lo.x), floori(hi.x) + 1): for y in range(floori(lo.y), floori(hi.y) + 1): for z in range(floori(lo.z), floori(hi.z) + 1):
			var k := Vector3i(x, y, z); if not cells.has(k): cells[k] = []
			for o: int in cells[k]: if not met.has(o): met[o] = true; if _over(planes[o], planes[t], near) or _meet(planes[o], planes[t], near): out.append(Vector2i(o, t))
			cells[k].append(t)
	return out

## Faces that touch, at a corner, along an edge or by passing through one another: both sides of a face are drawn, so
## near the place where they meet they can lie equally deep. Two that go on in one plane never cover one another.
static func folds(idx: PackedInt32Array, pos: PackedVector3Array) -> Array[Vector2i]:
	var at := {}; var out: Array[Vector2i] = []
	for t in idx.size() / 3:
		var met := {}; var p := [pos[idx[t * 3]], pos[idx[t * 3 + 1]], pos[idx[t * 3 + 2]]]
		for v: Vector3 in p:
			if not at.has(v): at[v] = []
			for o: int in at[v]: if not met.has(o): met[o] = true; if _hides(p, [pos[idx[o * 3]], pos[idx[o * 3 + 1]], pos[idx[o * 3 + 2]]]): out.append(Vector2i(o, t))
			at[v].append(t)
	return out

## Can one cover the other from anywhere? Not when both lie in one plane, side by side.
static func _hides(p: Array, q: Array) -> bool:
	var n: Vector3 = (p[1] - p[0]).cross(p[2] - p[0]).normalized(); var m: Vector3 = (q[1] - q[0]).cross(q[2] - q[0]).normalized()
	return absf(n.dot(m)) < .99999 or _over(p + [n], q + [m], 1e-4)

static func _over(p: Array, q: Array, near: float) -> bool:
	var n: Vector3 = p[3]; if absf(n.dot(q[3])) < .995: return false
	for i in 3: if absf(n.dot(q[i] - p[0])) > near and absf(q[3].dot(p[i] - q[0])) > near: return false
	# Apart as soon as one edge of either has all of the other on its far side; a shared edge is no overlap.
	for e: Array in [[p, q], [q, p]]:
		for i in 3:
			var a: Vector3 = e[0][i]; var b: Vector3 = e[0][(i + 1) % 3]; var side := n.cross(b - a).normalized(); var own := side.dot(e[0][(i + 2) % 3] - a); if own < 0: side = -side
			var most := -1e9
			for j in 3: most = maxf(most, side.dot(e[1][j] - a))
			if most <= absf(own) * 1e-4: return false
	return true

## Do they pass through one another, or so near that from afar both are equally deep?
static func _meet(p: Array, q: Array, near: float) -> bool:
	for k in 3: if minf(p[0][k], minf(p[1][k], p[2][k])) > maxf(q[0][k], maxf(q[1][k], q[2][k])) + near or minf(q[0][k], minf(q[1][k], q[2][k])) > maxf(p[0][k], maxf(p[1][k], p[2][k])) + near: return false
	for e: Array in [[p, q], [q, p]]:
		var n: Vector3 = e[1][3] * near
		for i in 3:
			if Geometry3D.segment_intersects_triangle(e[0][i], e[0][(i + 1) % 3], e[1][0], e[1][1], e[1][2]) != null: return true
			if Geometry3D.segment_intersects_triangle(e[0][i] - n, e[0][i] + n, e[1][0], e[1][1], e[1][2]) != null: return true # a corner over the face
	for i in 3: for j in 3:
		var c := Geometry3D.get_closest_points_between_segments(p[i], p[(i + 1) % 3], q[j], q[(j + 1) % 3])
		if c[0].distance_squared_to(c[1]) < near * near: return true
	return false

## One mesh as several, its triangles sorted by where they lie: what is out of view is then never sent to the graphics
## card. `key` gives each middle of a triangle its group. Every point keeps all it carries, so the picture is the same.
static func split(m: ArrayMesh, key: Callable) -> Array[ArrayMesh]:
	var a := m.surface_get_arrays(0)
	var pos: PackedVector3Array = a[Mesh.ARRAY_VERTEX]; var idx: PackedInt32Array = a[Mesh.ARRAY_INDEX]; var groups := {}
	for i in range(0, idx.size(), 3):
		var k: Variant = key.call((pos[idx[i]] + pos[idx[i + 1]] + pos[idx[i + 2]]) / 3)
		if not groups.has(k): groups[k] = PackedInt32Array()
		groups[k].append_array(idx.slice(i, i + 3))
	var out: Array[ArrayMesh] = []
	for k in groups:
		var b := []; b.resize(Mesh.ARRAY_MAX); var own := {}; var from := PackedInt32Array(); var to := PackedInt32Array()
		for i in groups[k]:
			if not own.has(i): own[i] = from.size(); from.append(i)
			to.append(own[i])
		for t in Mesh.ARRAY_INDEX:
			if a[t] == null or a[t].size() == 0: continue
			var each: int = a[t].size() / pos.size(); var c: Variant = a[t].duplicate(); c.resize(from.size() * each)
			for i in from.size(): for j in each: c[i * each + j] = a[t][from[i] * each + j]
			b[t] = c
		b[Mesh.ARRAY_INDEX] = to; var n := ArrayMesh.new(); n.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, b); out.append(n)
	return out

## Signs and rails by squares of 160 m, the far mountains by sixteen directions.
static func square(p: Vector3) -> Vector2i: return Vector2i(floori(p.x / 160), floori(p.z / 160))
static func side(p: Vector3) -> int: return floori((atan2(p.x, p.z) + PI) / TAU * 16) % 16
