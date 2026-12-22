class_name Grade
## The web game's film look (grade.ts) as a colour table, so it costs no extra pass: the table
## undoes the engine's ACES curve, applies the saturation and warm/cool split, then the neutral curve.
## The engine reads the table at the raw colour, so cell i stands for (i + .5) / N, not i / (N - 1).
## Made once by tools/grade.gd into world/grade.res.
const N := 64
const A := Basis(Vector3(.59719, .07600, .02840), Vector3(.35458, .90834, .13383), Vector3(.04823, .01566, .83777))
const B := Basis(Vector3(1.60475, -.10208, -.00327), Vector3(-.53108, 1.10813, -.07276), Vector3(-.07367, -.00605, 1.07602))
static func at(i: int) -> float: return (i + .5) / N if i else 0.0
static func fit(v: float) -> float: return (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081)
static func unfit(y: float) -> float:
	var a := 1.0 - .983729 * y; var b := .0245786 - .4329510 * y; var c := -.000090537 - .238081 * y
	return (-b + sqrt(maxf(0.0, b * b - 4.0 * a * c))) / (2.0 * maxf(a, 1e-4))
## Khronos Neutral, as three.js has it: mid colours stay as painted, only highlights roll off.
static func neutral(c: Vector3) -> Vector3:
	var x := minf(c.x, minf(c.y, c.z)); c -= Vector3.ONE * (x - 6.25 * x * x if x < .08 else .04)
	var peak := maxf(c.x, maxf(c.y, c.z)); var start := .76; if peak < start: return c
	var d := 1.0 - start; var top := 1.0 - d * d / (peak + d - start)
	return (c * top / peak).lerp(Vector3.ONE * top, 1.0 - 1.0 / (.15 * (peak - top) + 1.0))
static func texture() -> ImageTexture3D:
	var b: PackedByteArray = (load("res://world/grade.res") as Pack).data.rgba; var layers: Array[Image] = []; var n := N * N * 4
	for z in N: layers.append(Image.create_from_data(N, N, false, Image.FORMAT_RGBA8, b.slice(z * n, z * n + n)))
	var t := ImageTexture3D.new(); t.create(Image.FORMAT_RGBA8, N, N, N, false, layers); return t
static func bake() -> PackedByteArray:
	var ia := A.inverse(); var ib := B.inverse(); var white := fit(1.8 * 1000.0); var ex := 1.0 / .6
	var out := PackedByteArray()
	for z in N:
		var im := Image.create(N, N, false, Image.FORMAT_RGBA8)
		for y in N: for x in N:
			var c := Color(at(x), at(y), at(z)).srgb_to_linear()
			var r := ib * (Vector3(c.r, c.g, c.b) * white)
			var h := ia * Vector3(unfit(clampf(r.x, 0.0, .9999)), unfit(clampf(r.y, 0.0, .9999)), unfit(clampf(r.z, 0.0, .9999))) / ex
			h = h.max(Vector3.ZERO)
			var l := h.dot(Vector3(.2126, .7152, .0722))
			h = (Vector3.ONE * l).lerp(h, .92).max(Vector3.ZERO) * Vector3(.97, 1.0, 1.04).lerp(Vector3(1.02, 1.0, .97), clampf(l * 1.6, 0.0, 1.0))
			var o := neutral(h).clamp(Vector3.ZERO, Vector3.ONE)
			im.set_pixel(x, y, Color(o.x, o.y, o.z).linear_to_srgb())
		out.append_array(im.get_data())
	return out
