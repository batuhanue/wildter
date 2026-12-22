class_name Grade
## The web game's film look (grade.ts) as a colour table, so it costs no extra pass: the table
## undoes the engine's ACES curve, applies the saturation and warm/cool split, and curves again.
const N := 33
const A := Basis(Vector3(.59719, .07600, .02840), Vector3(.35458, .90834, .13383), Vector3(.04823, .01566, .83777))
const B := Basis(Vector3(1.60475, -.10208, -.00327), Vector3(-.53108, 1.10813, -.07276), Vector3(-.07367, -.00605, 1.07602))
static func fit(v: float) -> float: return (v * (v + .0245786) - .000090537) / (v * (.983729 * v + .4329510) + .238081)
static func unfit(y: float) -> float:
	var a := 1.0 - .983729 * y; var b := .0245786 - .4329510 * y; var c := -.000090537 - .238081 * y
	return (-b + sqrt(maxf(0.0, b * b - 4.0 * a * c))) / (2.0 * maxf(a, 1e-4))
static func lut() -> ImageTexture3D:
	var ia := A.inverse(); var ib := B.inverse(); var white := fit(1.8 * 1000.0); var ex := 1.08 / .6
	var layers: Array[Image] = []
	for z in N:
		var im := Image.create(N, N, false, Image.FORMAT_RGBA8)
		for y in N: for x in N:
			var c := Color(x / (N - 1.0), y / (N - 1.0), z / (N - 1.0)).srgb_to_linear()
			var r := ib * (Vector3(c.r, c.g, c.b) * white)
			var h := ia * Vector3(unfit(clampf(r.x, 0.0, .9999)), unfit(clampf(r.y, 0.0, .9999)), unfit(clampf(r.z, 0.0, .9999))) / ex
			h = h.max(Vector3.ZERO)
			var l := h.dot(Vector3(.2126, .7152, .0722))
			h = (Vector3.ONE * l).lerp(h, 1.12).max(Vector3.ZERO) * Vector3(.96, 1.0, 1.05).lerp(Vector3(1.04, 1.0, .94), clampf(l * 1.6, 0.0, 1.0))
			var o := A * (h * ex); o = (B * Vector3(fit(o.x), fit(o.y), fit(o.z))).clamp(Vector3.ZERO, Vector3.ONE)
			im.set_pixel(x, y, Color(o.x, o.y, o.z).linear_to_srgb())
		layers.append(im)
	var t := ImageTexture3D.new(); t.create(Image.FORMAT_RGBA8, N, N, N, false, layers)
	return t
