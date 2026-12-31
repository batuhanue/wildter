class_name Route
## Shortest drive along the roads (src/client/route.ts), for the map's line.
static var net_: Route
var p := PackedVector2Array(); var links: Array[PackedInt32Array] = []; var cell := {}
static func net() -> Route:
	if not net_: net_ = Route.new()
	return net_
static func metres(m: float) -> String: return "%d m" % maxi(10, roundi(m / 10) * 10) if m < 950 else ("%.1f km" if m < 9500 else "%.0f km") % (m / 1000)

func _init() -> void:
	# Roads meet only at their real junctions (roadNet.ts), never because two of them run close to each other.
	var at: Array = World.t.joins; var roads: Array = World.t.roads; var node := []; for r in roads: node.append({})
	for j in at: node[j[0]][int(j[1])] = -1; node[j[2]][int(j[3])] = -1
	for k in roads.size():
		var r: Dictionary = roads[k]; var prev := -1; var n: int = r.x.size()
		for i in n:
			if i % 3 and i < n - 1 and not node[k].has(i): continue
			p.append(Vector2(r.x[i], r.z[i])); links.append(PackedInt32Array()); node[k][i] = p.size() - 1
			if prev >= 0: _join(prev, p.size() - 1)
			prev = p.size() - 1
	for j in at: _join(node[j[0]][int(j[1])], node[j[2]][int(j[3])])
	# The west shore has no through road. Join its off-road approach to the
	# surveyed junction so the last leg cannot snap across Turna Lake.
	var junction := 0
	var start := Vector2(650,80)
	for i in p.size():
		if p[i].distance_squared_to(start) < p[junction].distance_squared_to(start): junction = i
	for point in [Vector2(665,87),Vector2(670,85),Vector2(695,87),Vector2(725,89),Vector2(750,91),Vector2(780,93),Vector2(810,97),Vector2(840,101),Vector2(850,107),Vector2(870,111),Vector2(880,110)]:
		p.append(point)
		links.append(PackedInt32Array())
		_join(junction,p.size()-1)
		junction = p.size()-1
	for i in p.size(): var k := Vector2i((p[i] / 40).floor()); if not cell.has(k): cell[k] = PackedInt32Array()
	for i in p.size(): cell[Vector2i((p[i] / 40).floor())].append(i)

func _join(a: int, b: int) -> void: links[a].append(b); links[b].append(a)
func _near(at: Vector2, r: float) -> PackedInt32Array:
	var out := PackedInt32Array(); var a := Vector2i(((at - Vector2(r, r)) / 40).floor()); var b := Vector2i(((at + Vector2(r, r)) / 40).floor())
	for x in range(a.x, b.x + 1): for y in range(a.y, b.y + 1): out.append_array(cell.get(Vector2i(x, y), PackedInt32Array()))
	return out
func nearest(at: Vector2) -> int:
	var best := -1; var d := INF
	for r in [40.0, 120.0, 400.0, 3000.0]:
		for i in _near(at, r): var e := p[i].distance_to(at); if e < d: d = e; best = i
		if best >= 0 and d <= r: break
	return best

func route(from: Vector3, to: Vector3, blocked := -1, north := -1) -> Dictionary:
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
			if v == blocked or u == blocked or v == north or u == north: continue
			var d := dist[u] + p[u].distance_to(p[v])
			if d >= dist[v]: continue
			dist[v] = d; back[v] = u; heap.append([d, v]); i = heap.size() - 1
			while i > 0 and heap[(i - 1) / 2][0] > heap[i][0]: var t: Array = heap[i]; heap[i] = heap[(i - 1) / 2]; heap[(i - 1) / 2] = t; i = (i - 1) / 2
	if dist[s] == INF: direct.cut = true; return direct # no road leads there
	var way := PackedVector2Array([a]); var at := s
	while at >= 0: way.append(p[at]); at = back[at]
	way.append(b); var long := a.distance_to(p[s]) + dist[s] + p[e].distance_to(b)
	# The nearest point of a road may lie behind: the line joins the road beside the player instead of turning back for it.
	for i: int in [1, way.size() - 2]:
		var j: int = 2 if i == 1 else i - 1; if way.size() < 5: break
		var from_ := a if i == 1 else b; var q := Geometry2D.get_closest_point_to_segment(from_, way[i], way[j]); long += from_.distance_to(q) - from_.distance_to(way[i]) - q.distance_to(way[i]); way[i] = q
	return {points = way, length = long}
