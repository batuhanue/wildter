extends Node
## The valley's tables: ground height, surface kinds, roads, towns. Same numbers as the web game.

const CELL := 2.5
const GRID := 1152
const SIDE := GRID + 1
const HALF := GRID * CELL * .5
const KINDS := ["asphalt", "gravel", "dirt", "mud", "rock", "grass", "water", "sand", "snow"]

var t: Dictionary
var maps: Dictionary
var heights: PackedFloat32Array
var surface: PackedByteArray

func _enter_tree() -> void:
	if not ResourceLoader.exists("res://world/tables.res"): return
	t = (load("res://world/tables.res") as Pack).data
	maps = (load("res://world/maps.res") as Pack).data
	maps.merge((load("res://world/stand.res") as Pack).data)
	maps.grass_image = (maps.grass as Texture2D).get_image()
	heights = (maps.height as ImageTexture).get_image().get_data().to_float32_array()
	surface = t.surface

## A vehicle reset or a save restored on a bridge belongs on the deck above the riverbed.
func road_height(x: float, z: float) -> float:
	var ground := height(x, z)
	for bridge in t.bridges:
		var offset := Vector2(x - bridge.x, z - bridge.z).rotated(bridge.yaw)
		if absf(offset.x) <= bridge.w * .5 and absf(offset.y) <= bridge.length * .5:
			return maxf(ground, bridge.y)
	return ground

## Height of the physics triangle under a point (the same split as the web grid).
func height(x: float, z: float) -> float:
	var fx := (x + HALF) / CELL; var fz := (z + HALF) / CELL
	var i := clampi(floori(fx), 0, GRID - 1); var j := clampi(floori(fz), 0, GRID - 1)
	var u := fx - i; var v := fz - j; var o := j * SIDE + i
	var b := heights[o + 1]; var c := heights[o + SIDE]
	if u + v <= 1.0:
		var a := heights[o]
		return a + (b - a) * u + (c - a) * v
	var d := heights[o + SIDE + 1]
	return d + (c - d) * (1.0 - u) + (b - d) * (1.0 - v)

## How much of a road lies here, 0…1: the same picture the ground's shaders read.
var _roads := PackedByteArray(); var _roads_n := 0
func road(x: float, z: float) -> float:
	if not _roads_n: var im: Image = (maps.road as Texture2D).get_image(); im.convert(Image.FORMAT_R8); _roads_n = im.get_width(); _roads = im.get_data().slice(0, _roads_n * _roads_n)
	var u := clampf((x / (2 * HALF) + .5) * _roads_n - .5, 0, _roads_n - 1.001); var v := clampf((z / (2 * HALF) + .5) * _roads_n - .5, 0, _roads_n - 1.001); var i := int(u); var j := int(v); var o := j * _roads_n + i
	return lerpf(lerpf(_roads[o], _roads[o + 1], u - i), lerpf(_roads[o + _roads_n], _roads[o + _roads_n + 1], u - i), v - j) / 255

func normal(x: float, z: float) -> Vector3:
	var fx := (x + HALF) / CELL; var fz := (z + HALF) / CELL
	var i := clampi(floori(fx), 0, GRID - 1); var j := clampi(floori(fz), 0, GRID - 1)
	var o := j * SIDE + i; var b := heights[o + 1]; var c := heights[o + SIDE]
	if fx - i + fz - j <= 1.0: return Vector3((heights[o] - b) / CELL, 1.0, (heights[o] - c) / CELL).normalized()
	var d := heights[o + SIDE + 1]
	return Vector3((c - d) / CELL, 1.0, (b - d) / CELL).normalized()

func kind(x: float, z: float) -> int:
	var n := GRID * CELL
	var i := clampi(floori(x + n * .5), 0, int(n) - 1); var j := clampi(floori(z + n * .5), 0, int(n) - 1)
	return surface[j * int(n) + i]

## Level of the water over a point, or a number far below everything (waterLevel in valley.ts).
const DRY := -1e9
const FLOW := 1.25
var _brooks := {}
func water_level(x: float, z: float) -> float:
	var out := DRY
	for l in t.lakes: if Vector2((x - l.x) / l.rx, (z - l.z) / l.rz).length() < 1.05: out = maxf(out, l.level)
	if absf(z - river_z(x)) < t.river.half + 1: out = maxf(out, _along(t.river_y, x))
	if _brooks.is_empty(): for b in t.brooks: for i in b.x.size(): _brooks.get_or_add(Vector2i(floori(b.x[i] / 8), floori(b.z[i] / 8)), []).append(Vector4(b.x[i], b.z[i], b.y[i], b.half))
	var best := 144.0; var hit := Vector4.INF; var c := Vector2i(floori(x / 8), floori(z / 8))
	for i in 9: for q: Vector4 in _brooks.get(c + Vector2i(i % 3 - 1, i / 3 - 1), []): var d := (q.x - x) * (q.x - x) + (q.y - z) * (q.y - z); if d < best: best = d; hit = q
	if hit != Vector4.INF and sqrt(best) < hit.w + .4: out = maxf(out, hit.z)
	return out
func _along(l: PackedFloat32Array, x: float) -> float: var u := clampf(x + HALF, 0, l.size() - 1.001); var i := int(u); return lerpf(l[i], l[i + 1], u - i)
func river_z(x: float) -> float: return _along(t.river_z, x)
## The river runs east.
func flow(x: float, z: float) -> Vector2:
	var half: float = t.river.half + 1; var off := absf(z - river_z(x)); if off > half: return Vector2.ZERO
	return Vector2(1, river_z(x + .5) - river_z(x - .5)).normalized() * FLOW * maxf(0, 1 - off / half * off / half)
