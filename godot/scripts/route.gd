class_name Route
## Shortest drive along the roads (src/client/route.ts), for the map's line.
static var net_: Route
var p := PackedVector2Array(); var links: Array[PackedInt32Array] = []; var cell := {}
static func net() -> Route:
	if not net_: net_ = Route.new()
	return net_
static func metres(m: float) -> String: return "%d m" % maxi(10, roundi(m / 10) * 10) if m < 950 else ("%.1f km" if m < 9500 else "%.0f km") % (m / 1000)

func _init() -> void:
	for r in World.t.roads:
		var prev := -1; var n: int = r.x.size()
		for i in range(0, n, 3) if n % 3 == 1 else range(0, n, 3) + [n - 1]:
			p.append(Vector2(r.x[i], r.z[i])); links.append(PackedInt32Array()); var k := p.size() - 1
			if prev >= 0: _join(prev, k)
			prev = k
	for i in p.size(): var k := Vector2i((p[i] / 40).floor()); if not cell.has(k): cell[k] = PackedInt32Array()
	for i in p.size(): cell[Vector2i((p[i] / 40).floor())].append(i)
	for i in p.size(): for j in _near(p[i], 7): if j > i and p[i].distance_to(p[j]) < 7 and not _linked(i, j): _join(i, j)

func _join(a: int, b: int) -> void: links[a].append(b); links[b].append(a)
func _near(at: Vector2, r: float) -> PackedInt32Array:
	var out := PackedInt32Array(); var a := Vector2i(((at - Vector2(r, r)) / 40).floor()); var b := Vector2i(((at + Vector2(r, r)) / 40).floor())
	for x in range(a.x, b.x + 1): for y in range(a.y, b.y + 1): out.append_array(cell.get(Vector2i(x, y), PackedInt32Array()))
	return out
func _linked(a: int, b: int) -> bool:
	var front := [a]; var seen := {a: true}
	for h in 6:
		var next := []
		for n in front: for m in links[n]: if m == b: return true
		for n in front: for m in links[n]: if not seen.has(m): seen[m] = true; next.append(m)
		front = next
	return false
func nearest(at: Vector2) -> int:
	var best := -1; var d := INF
	for r in [40.0, 120.0, 400.0, 3000.0]:
		for i in _near(at, r): var e := p[i].distance_to(at); if e < d: d = e; best = i
		if best >= 0 and d <= r: break
	return best

func route(from: Vector3, to: Vector3) -> Dictionary:
	var a := Vector2(from.x, from.z); var b := Vector2(to.x, to.z); var direct := {points = PackedVector2Array([a, b]), length = a.distance_to(b)}; var s := nearest(a); var e := nearest(b)
	if s < 0 or e < 0 or p[s].distance_to(a) + p[e].distance_to(b) >= direct.length: return direct
	var dist := PackedFloat32Array(); dist.resize(p.size()); dist.fill(INF); var back := PackedInt32Array(); back.resize(p.size()); back.fill(-1); var heap: Array = [[0.0, e]]; dist[e] = 0
	while heap: # from the goal, so the parents read in driving order
		var top: Array = heap[0]; var last: Array = heap.pop_back(); var n := heap.size(); var i := 0
		if n:
			heap[0] = last
			while true:
				var l := i * 2 + 1; var m := i
				if l < n and heap[l][0] < heap[m][0]: m = l
				if l + 1 < n and heap[l + 1][0] < heap[m][0]: m = l + 1
				if m == i: break
				var t: Array = heap[m]; heap[m] = heap[i]; heap[i] = t; i = m
		var u: int = top[1]
		if top[0] > dist[u] + .001: continue
		if u == s: break
		for v in links[u]:
			var d := dist[u] + p[u].distance_to(p[v])
			if d >= dist[v]: continue
			dist[v] = d; back[v] = u; heap.append([d, v]); i = heap.size() - 1
			while i > 0 and heap[(i - 1) / 2][0] > heap[i][0]: var t: Array = heap[i]; heap[i] = heap[(i - 1) / 2]; heap[(i - 1) / 2] = t; i = (i - 1) / 2
	if dist[s] == INF: return direct
	var way := PackedVector2Array([a]); var at := s
	while at >= 0: way.append(p[at]); at = back[at]
	way.append(b); var long := a.distance_to(p[s]) + dist[s] + p[e].distance_to(b)
	# The nearest point of a road may lie behind: the line joins the road beside the player instead of turning back for it.
	for i: int in [1, way.size() - 2]:
		var j: int = 2 if i == 1 else i - 1; if way.size() < 5: break
		var from_ := a if i == 1 else b; var q := Geometry2D.get_closest_point_to_segment(from_, way[i], way[j]); long += from_.distance_to(q) - from_.distance_to(way[i]) - q.distance_to(way[i]); way[i] = q
	return {points = way, length = long}
