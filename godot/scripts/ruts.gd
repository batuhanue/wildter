class_name Ruts extends RefCounted
## Pressed ground (ruts.ts): 25 cm nodes in 32 m tiles, millimetres, positive is a hollow.
## Collision squares, the ground shader's picture and the save all read these tiles.
const N := 128
const RES := .25
const DEPTH := [0.0, .024, .045, .085, 0.0, .045, .08, .085, .10]
const LIP := [0.0, .15, .32, .32, 0.0, .24, .2, .36, .3]
const WET := [0.0, 0.0, 1.5, .24, 0.0, .65, 0.0, 0.0, 0.0]
class Tile:
	var mm := PackedInt32Array()
	var img := PackedByteArray()
var tiles := {}
var dirty := {} ## tiles whose picture changed
var squares := {} ## 2.5 m squares (grid index) that hold at least one node
var touched := {} ## square -> its nodes that moved since the collision last read them

func node(gx: int, gz: int) -> int:
	var t: Tile = tiles.get(Vector2i(gx >> 7, gz >> 7)); return t.mm[(gz & 127) * N + (gx & 127)] if t else 0

func depth(x: float, z: float) -> float:
	var fx := x / RES; var fz := z / RES; var gx := floori(fx); var gz := floori(fz); var u := fx - gx; var v := fz - gz; var b := node(gx + 1, gz); var c := node(gx, gz + 1)
	return .001 * (node(gx, gz) * (1 - u - v) + b * u + c * v if u + v <= 1 else node(gx + 1, gz + 1) * (u + v - 1) + b * (1 - v) + c * (1 - u))

func put(gx: int, gz: int, mm: int) -> void:
	var k := Vector2i(gx >> 7, gz >> 7); var t: Tile = tiles.get(k)
	if t == null: t = Tile.new(); t.mm.resize(N * N); t.img.resize(N * N); t.img.fill(82); tiles[k] = t
	var o := (gz & 127) * N + (gx & 127); t.mm[o] = mm; var grey := roundi((mm + 160) * .51)
	if t.img[o] != grey: t.img[o] = grey; dirty[k] = true # under two millimetres it is the same grey: nothing to send
	# The squares that own this node: one, or two and four on their shared edges. Each remembers which of its 11 x 11 nodes moved.
	var a := gx + 5760; var b := gz + 5760; var i := a / 10; var j := b / 10; var u := a - i * 10; var v := b - j * 10
	_mark(Vector2i(i, j), v * 11 + u)
	if u == 0: _mark(Vector2i(i - 1, j), v * 11 + 10)
	if v == 0: _mark(Vector2i(i, j - 1), 110 + u)
	if u == 0 and v == 0: _mark(Vector2i(i - 1, j - 1), 120)

func _mark(q: Vector2i, n: int) -> void:
	if touched.has(q): touched[q].append(n)
	else: squares[q] = true; touched[q] = PackedInt32Array([n])

func stamp(x: float, z: float, fx: float, fz: float, press: float, dig: float, speed: float, wet: float, kind: int) -> void:
	var s: float = DEPTH[kind]; var l := sqrt(fx * fx + fz * fz)
	if s == 0.0 or press <= 0 or l == 0: return
	dig = clampf(dig, 0, 1); var pace := clampf(absf(speed) / 3, 0, 1)
	var target := minf(.3, s * sqrt(minf(4, press)) * (1 + WET[kind] * wet) / (1 + .025 * absf(speed)) * (1 + .5 * dig))
	fx /= l; fz /= l; var cx := roundi(x / RES); var cz := roundi(z / RES); var rate := minf(.8, .17 * pace + .022 * dig + .3 * maxf(0, press - 1.65)); var lip: float = LIP[kind]
	var full := target * 1.1 + .025; var key := Vector2i(1 << 20, 0); var t: Tile
	for gz in range(cz - 3, cz + 4): for gx in range(cx - 3, cx + 4):
		var px := gx * RES - x; var pz := gz * RES - z; var along := absf(px * fx + pz * fz)
		if along >= .46: continue
		var across := absf(px * fz - pz * fx)
		if across >= .46: continue
		if gx >> 7 != key.x or gz >> 7 != key.y: key = Vector2i(gx >> 7, gz >> 7); t = tiles.get(key)
		var fall := minf(1, (.46 - along) / .24); var was := t.mm[(gz & 127) * N + (gx & 127)] if t else 0; var old := was * .001; var bed := clampf((.24 - across) / .14, 0, 1); var next: float
		if bed > 0: var h := maxf(0, old); next = h + maxf(0, target * fall * bed - h) * rate + fall * bed * (.0008 * dig + .00016 * pace)
		else: next = -target * lip * sin(PI * (.46 - across) / .22) * fall
		var mm := roundi(clampf(next, -.12, minf(full, .3)) * 1000)
		mm = maxi(was, mm) if was > 0 or mm > 0 else mini(was, mm)
		if mm == was or (was == 0 and DEPTH[World.kind(gx * RES, gz * RES)] == 0.0): continue
		put(gx, gz, mm)
		if t == null: t = tiles[key]

## Copies changed tiles (or all, after the window moved) into the ground shader's picture.
func paint(img: Image, corner: Vector2i, all: bool) -> bool:
	var did := false
	if all: img.fill(Color8(82, 82, 82))
	for k in (tiles if all else dirty):
		var at: Vector2i = k * N - corner
		if at.x < img.get_width() and at.y < img.get_height() and at.x > -N and at.y > -N:
			img.blit_rect(Image.create_from_data(N, N, false, Image.FORMAT_R8, tiles[k].img), Rect2i(0, 0, N, N), at); did = true
	dirty.clear(); return did or all
