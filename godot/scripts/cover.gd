class_name Cover
## Undergrowth (cover.ts). The world file keeps two bytes a plant: which try of the cell's random row
## took root, and as what. Place, size, turn and tint are drawn again from that row, on the worker.
const REACH := 110.0
const CELL := 32.0
const BED := 8.0
const DRAWS := 7
const M := 0xffffffff
const SHAPE := {heather = [1.48, 1.05], daisies = [.65, .55], fern_plant = [1.45, 1.38], berry_bush = [1.27, 1.05], bell_spikes = [.95, .95], turf = [1.15, 1.15], grass_clump = [2.2, 2.2], tall_grass = [1.0, .88], pebble = [1.39, 1.23], boulder = [1.5, 1.3], arnica = [.8, .8], sapling = [.92, .92], fallen_leaves = [1.0, 1.0]}
## Plants that stand for a reason (meadow.mjs): walls, fences, verges, shores, and the leaves under a tree.
const KINDS := ["heather", "daisies", "fern_plant", "berry_bush", "bell_spikes", "turf", "grass_clump", "tall_grass", "pebble", "boulder", "arnica", "sapling", "fallen_leaves"]
const TINT := [0xffffff, 0xf0f2e2, 0xe2e8cf, 0xf6eed8, 0xdde4d0]
const GRASS := [0xc3c9a0, 0xb4bd92, 0xcfcda2, 0xa9b48c, 0xbcbf98]
var ids: Array; var side: int; var start: PackedInt32Array; var plants: PackedByteArray
var more: PackedByteArray; var from: PackedInt32Array ## the plants with a place, eight bytes each, and where each cell's begin
var all: Array ## every kind there is a model for
var mul := PackedInt64Array(); var add := PackedInt64Array() ## the random row after n draws
var tints := {}
var bare := [] ## trodden ground: [{x, z, yaw}, is it the camp]; nothing tall grows through the bed, a floor or a fire
var lost := {} ## stones carried off (Things.spot)
var cells := {} ## cell: 16 beds of 8 m, each {id: buffer}

func _init() -> void:
	var d: Dictionary = (load("res://world/cover.res") as Pack).data; ids = d.ids; side = d.side; start = d.start; plants = d.plants; more = d.more; from = d.from; all = ids + ["fallen_leaves"]
	var a := 1; var c := 0
	for i in 2000 * DRAWS + 1: mul.append(a); add.append(c); c = (c * 1664525 + 1013904223) & M; a = (a * 1664525) & M
	for id in all:
		var row := []; for h in (GRASS if id in ["grass_clump", "tall_grass"] else [0xffffff] if id in ["pebble", "boulder", "fallen_leaves"] else TINT): row.append(Color.hex((h << 8) | 255).srgb_to_linear())
		tints[id] = row

static func size(id: String, open: bool, g: float) -> float:
	match id:
		"pebble": return .1 + .3 * g * g
		"boulder": return .14 + .3 * g * g
		"heather": return .42 + .3 * g
		"bell_spikes": return .4 + .4 * g
		"tall_grass": return .3 + .22 * g if open else .34 + .26 * g
		"fern_plant": return .4 + .3 * g if open else .5 + .45 * g
		"berry_bush": return .45 + .35 * g
		"daisies", "arnica": return .34 + .24 * g
		"sapling": return .45 + .65 * g * g
		"grass_clump": return .2 + .16 * g
	return .13 + .17 * g * g

static func trodden(q: Array, x: float, z: float) -> bool:
	var s: Dictionary = q[0]; if absf(x - s.x) > 8 or absf(z - s.z) > 8: return false
	if q[1]: return Campsite.bare(s, x, z)
	var c := cos(s.yaw); var n := sin(s.yaw); var dx: float = x - s.x; var dz: float = z - s.z; return absf(dx * c - dz * n) < s.get("rx", 1.35) and absf(dx * n + dz * c) < s.get("rz", 1.3) # a bed, or a piece of camp gear with its own measure

func plant(k: Vector2i) -> Array:
	var out := []; for i in 16: out.append({})
	var j := (k.y + side / 2) * side + k.x + side / 2
	if k.x < -side / 2 or k.y < -side / 2 or k.x >= side / 2 or k.y >= side / 2: return out
	# Numbers wrap to 32 bits as in the web game.
	var seed_ := ((k.x * 83492791) ^ (k.y * 29765729)) & M; var n := ids.size()
	for q in range(start[j], start[j + 1]):
		var v := plants.decode_u16(q * 2); var o := (v & 2047) * DRAWS + 1; var code := (v >> 11) & 15
		var id: String = ids[code] if code < n else "fern_plant" if code == n else "tall_grass"
		var u := ((mul[o] * seed_ + add[o]) & M) / 4294967296.0; var w := ((mul[o + 1] * seed_ + add[o + 1]) & M) / 4294967296.0
		var grow := ((mul[o + 4] * seed_ + add[o + 4]) & M) / 4294967296.0; var turn := ((mul[o + 5] * seed_ + add[o + 5]) & M) / 4294967296.0 * 6.283; var tone := ((mul[o + 6] * seed_ + add[o + 6]) & M) / 4294967296.0
		var h := .45 if v >> 15 else size(id, code >= n, grow); var x := (k.x + u) * CELL; var z := (k.y + w) * CELL; var s: Array = SHAPE[id]
		if lost and id in ["pebble", "boulder"] and lost.has(Things.spot(x, z)): continue
		if bare and not id in ["pebble", "boulder"] and bare.any(trodden.bind(x, z)): continue
		var row: Array = tints[id]; var t: Color = row[int(tone * row.size())]
		var c := cos(turn); var sn := sin(turn); var a: float = h * s[0] * (.9 + .2 * tone); var d: float = h * s[1] * (1.1 - .2 * tone)
		var bed: Dictionary = out[int(w * 4) * 4 + int(u * 4)]
		if not bed.has(id): bed[id] = PackedFloat32Array()
		bed[id].append_array(PackedFloat32Array([c * a, 0, sn * d, x, 0, h, 0, World.height(x, z) - (h * .3 if id == "pebble" else h * .26 if id == "boulder" else .04), -sn * a, 0, c * d, z, t.r, t.g, t.b, 1]))
	for q in range(from[j], from[j + 1]):
		var e := _placed(q); var id: String = e[0]; var x: float = k.x * CELL + e[1]; var z: float = k.y * CELL + e[2]; var h: float = e[3]; var tone: float = e[5]; var stone: bool = id == "pebble" or id == "boulder"
		if lost and stone and lost.has(Things.spot(x, z)): continue
		if bare and not stone and bare.any(trodden.bind(x, z)): continue
		var row: Array = tints[id]; var t: Color = row[int(tone * row.size())]; var s: Array = SHAPE[id]; var c := cos(e[4]); var sn := sin(e[4]); var a: float = h * s[0] * (.9 + .2 * tone); var d: float = h * s[1] * (1.1 - .2 * tone); var y := World.height(x, z)
		var bed: Dictionary = out[clampi(int(e[2] / BED), 0, 3) * 4 + clampi(int(e[1] / BED), 0, 3)]
		if not bed.has(id): bed[id] = PackedFloat32Array()
		if id == "fallen_leaves": # they lie on the slope, a hand above the land where a square is paved
			var gx := (World.height(x + .5, z) - World.height(x - .5, z)); var gz := (World.height(x, z + .5) - World.height(x, z - .5))
			bed[id].append_array(PackedFloat32Array([c * a, 0, sn * d, x, gx * c * a - gz * sn * a, 1, gx * sn * d + gz * c * d, y + .034, -sn * a, 0, c * d, z, t.r, t.g, t.b, 1])); continue
		bed[id].append_array(PackedFloat32Array([c * a, 0, sn * d, x, 0, h, 0, y - (h * .3 if id == "pebble" else h * .26 if id == "boulder" else .04), -sn * a, 0, c * d, z, t.r, t.g, t.b, 1]))
	return out

## Plant `q` of those with a place: [kind, x and z in its cell, height, turn, tone].
func _placed(q: int) -> Array:
	var o := q * 8; return [KINDS[more[o + 4]], more.decode_u16(o) / 65536.0 * CELL, more.decode_u16(o + 2) / 65536.0 * CELL, 1.0 if more[o + 4] == 12 else more[o + 5] / 160.0, more[o + 6] / 256.0 * TAU, more[o + 7] / 256.0]

## Only what a truck can feel in a cell: 8 m bed -> {stones: [x, z, w, h, d, yaw], bushes: [x, z, h, id]}.
func low(k: Vector2i) -> Dictionary:
	var out := {}; var j := (k.y + side / 2) * side + k.x + side / 2
	if k.x < -side / 2 or k.y < -side / 2 or k.x >= side / 2 or k.y >= side / 2: return out
	var seed_ := ((k.x * 83492791) ^ (k.y * 29765729)) & M; var n := ids.size()
	for q in range(start[j], start[j + 1]):
		var v := plants.decode_u16(q * 2); var code := (v >> 11) & 15; var id: String = ids[code] if code < n else "fern_plant" if code == n else "tall_grass"
		if id == "turf": continue
		var o := (v & 2047) * DRAWS + 1; var grow := ((mul[o + 4] * seed_ + add[o + 4]) & M) / 4294967296.0; var h := .45 if v >> 15 else size(id, code >= n, grow); var stone := id == "boulder" or id == "pebble"
		if h < (.16 if stone else .2): continue
		var x := (k.x + ((mul[o] * seed_ + add[o]) & M) / 4294967296.0) * CELL; var z := (k.y + ((mul[o + 1] * seed_ + add[o + 1]) & M) / 4294967296.0) * CELL; var bed := Vector2i(floori(x / BED), floori(z / BED)); var kind := "stones" if id == "boulder" else "pebbles" if stone else "bushes"
		if stone and lost.has(Things.spot(x, z)): continue
		if not out.has(bed): out[bed] = {}
		if not out[bed].has(kind): out[bed][kind] = []
		if stone:
			var turn := ((mul[o + 5] * seed_ + add[o + 5]) & M) / 4294967296.0 * 6.283; var tone := ((mul[o + 6] * seed_ + add[o + 6]) & M) / 4294967296.0
			out[bed][kind].append([x, z, h * SHAPE[id][0] * (.9 + .2 * tone), h, h * SHAPE[id][1] * (1.1 - .2 * tone), turn])
		else: out[bed][kind].append([x, z, h, id])
	for q in range(from[j], from[j + 1]):
		var e := _placed(q); var id: String = e[0]; var h: float = e[3]; var stone: bool = id == "boulder" or id == "pebble"
		if id == "fallen_leaves" or h < (.16 if stone else .2): continue
		var x: float = k.x * CELL + e[1]; var z: float = k.y * CELL + e[2]; if stone and lost.has(Things.spot(x, z)): continue
		var bed := Vector2i(floori(x / BED), floori(z / BED)); var kind := "stones" if id == "boulder" else "pebbles" if stone else "bushes"
		if not out.has(bed): out[bed] = {}
		if not out[bed].has(kind): out[bed][kind] = []
		out[bed][kind].append([x, z, h * SHAPE[id][0] * (.9 + .2 * e[5]), h, h * SHAPE[id][1] * (1.1 - .2 * e[5]), e[4]] if stone else [x, z, h, id])
	return out

## The 8 m beds in reach and in view, nearest first, told as Scenery.pack tells its squares.
func beds(eye: Vector3, list: Array, planes: Array[Plane], slip: float, swing: float, way := Vector3.ZERO) -> Array:
	var res := []; var reach := REACH * float(Quality.current().cover) + slip
	for e in list:
		if e[0] - 23 > reach: break
		if e[4] > 0: continue
		var k: Vector2i = e[1]
		if not cells.has(k): cells[k] = plant(k)
		for i in 16:
			var bed: Dictionary = cells[k][i]
			if bed.is_empty(): continue
			var c := Vector3(k.x * CELL + (i % 4 + .5) * BED, 0, k.y * CELL + (i / 4 + .5) * BED); var d := Vector2(c.x - eye.x, c.z - eye.z).length()
			if d - 6 > reach: continue
			c.y = World.height(c.x, c.z) + .5; var gap := Scenery.outside(planes, c); var d3 := c.distance_to(eye); var out := gap - 9 - slip - (d3 + 6) * swing
			var vz := (c - eye).dot(way) if way != Vector3.ZERO else d
			if out < .5: res.append([d, bed, 1e9, 5.7, out, gap + 9 - slip - maxf(0, d3 - 6) * swing, vz - 8.5 - slip - d3 * swing])
	if cells.size() > 160:
		var ex := floori(eye.x / CELL); var ez := floori(eye.z / CELL)
		for k in cells.keys(): if maxi(absi(k.x - ex), absi(k.y - ez)) > 6: cells.erase(k)
	res.sort_custom(func(a, b): return a[0] < b[0]); return res
