class_name Grade
## Bake the landscape and vehicle palette into the existing colour table.
## Undo ACES in linear light, roll off highlights and shape the final display colours.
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
## Mid colours stay as painted, only highlights roll off (grade.ts).
static func shoulder(c: Vector3) -> Vector3:
	var peak := maxf(c.x, maxf(c.y, c.z)); if peak < .76: return c
	var top := 1.0 - .0576 / (peak - .52)
	var painted := (c * top / peak).lerp(Vector3.ONE * top, 1.0 - 1.0 / (.15 * (peak - top) + 1.0))
	var rgb := A * (c / .6)
	var aces := (B * Vector3(fit(rgb.x), fit(rgb.y), fit(rgb.z))).clamp(Vector3.ZERO, Vector3.ONE)
	return painted.lerp(aces, .32 * smoothstep(.76, 1.85, peak))
static func texture() -> ImageTexture3D:
	var b: PackedByteArray = (load("res://world/grade.res") as Pack).data.rgba; var layers: Array[Image] = []; var n := N * N * 4
	for z in N: layers.append(Image.create_from_data(N, N, false, Image.FORMAT_RGBA8, b.slice(z * n, z * n + n)))
	var t := ImageTexture3D.new(); t.create(Image.FORMAT_RGBA8, N, N, N, false, layers); return t
## Ink-blue shadows, open midtones and cream highlights. Work in display space
## so lifting the black point does not flatten the whole night scene.
static func pastel(linear: Vector3) -> Color:
	var display := Color(linear.x, linear.y, linear.z).linear_to_srgb()
	var rgb := Vector3(display.r, display.g, display.b)
	var value := rgb.dot(Vector3(.2126, .7152, .0722))
	var shadow := 1.0 - smoothstep(.12, .62, value)
	var highlight := smoothstep(.52, 1.0, value)
	var tone := rgb.lerp(Vector3.ONE * value, .12)
	tone += Vector3(.058, .069, .126) * shadow
	tone += Vector3(.095, .102, .092) * (4.0 * value * (1.0 - value))
	tone -= Vector3(.003, .028, .056) * highlight
	tone = tone.clamp(Vector3.ZERO, Vector3.ONE)
	return Color(tone.x, tone.y, tone.z)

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
			h = (Vector3.ONE * l).lerp(h, lerpf(.84, 1.02, smoothstep(.015, .3, l))).max(Vector3.ZERO)
			im.set_pixel(x, y, pastel(shoulder(h)))
		out.append_array(im.get_data())
	return out
