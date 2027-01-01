class_name LeisureView extends Control
## How free time looks (K7): the round of the binoculars, the frame of the camera, the lines that join a constellation
## while the eye rests on it, and its stars themselves: one batch of cards in the sky, drawn on clear nights only.
const FAR := 380.0
var game: Game; var stars := MultiMeshInstance3D.new(); var sky := ShaderMaterial.new(); var mask := ColorRect.new(); var lens := ShaderMaterial.new()
var dirs := {} ## constellation -> its stars as directions
var was := ""; var star := ""; var drawn := 0.0; var named := 0.0; var flash := 0.0; var taken := 0.0; var busy := false; var pop := 0.0; var known := ""

func _ready() -> void:
	set_anchors_and_offsets_preset(PRESET_FULL_RECT); mouse_filter = MOUSE_FILTER_IGNORE
	lens.shader = load("res://shaders/binoculars.gdshader"); mask.material = lens; mask.set_anchors_and_offsets_preset(PRESET_FULL_RECT); mask.mouse_filter = MOUSE_FILTER_IGNORE; mask.visible = false; mask.show_behind_parent = true; add_child(mask)
	var q := QuadMesh.new(); q.size = Vector2.ONE; var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_colors = true; mm.mesh = q; var n := 0
	for c: Dictionary in Leisure.SKY: n += c.stars.size()
	mm.instance_count = n; var i := 0
	for c: Dictionary in Leisure.SKY:
		var l := Leisure.stars_of(c); dirs[c.id] = l
		for j in l.size():
			var b: float = c.stars[j][2]; var tint := Color(1, .9, .76).lerp(Color(.78, .88, 1), fmod(i * .37, 1)) * (.55 + .45 * b)
			mm.set_instance_transform(i, Transform3D(Basis.from_scale(Vector3.ONE * (8.0 + 7.0 * b)), l[j] * FAR)); mm.set_instance_color(i, Color(tint.r, tint.g, tint.b, fmod(i * .618, 1))); i += 1
	sky.shader = load("res://shaders/starcard.gdshader"); stars.multimesh = mm; stars.material_override = sky; stars.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	stars.custom_aabb = AABB(Vector3.ONE * -1e5, Vector3.ONE * 2e5); stars.visible = false; game.day.add_child(stars)

func _process(dt: float) -> void:
	var l := game.leisure; var g := game.raised; var show := 0.0 if game.day.aloft else Leisure.clear(game.day.state.night, game.day.weather)
	stars.visible = show > .01
	if stars.visible: stars.position = game.cam.global_position; sky.set_shader_parameter("show", show)
	if l.tool: was = l.tool
	mask.visible = g > .001 and was == "glass"
	if mask.visible: lens.set_shader_parameter("open", g); lens.set_shader_parameter("aspect", size.x / maxf(1.0, size.y))
	if game.snapped != taken: taken = game.snapped; flash = 1.0
	flash = maxf(0, flash - dt * 3.0); pop = maxf(0, pop - dt * 1.6)
	var r := game.reading
	if r: # (an `else` after a one-line `if` inside this line would belong to that inner one)
		star = r.of.id; drawn = r.t if not r.known else move_toward(drawn, 1.0, dt * 2.5); named = move_toward(named, 1.0 if r.known else 0.0, dt * 3.0)
		if r.new: pop = 1.0
	else: named = move_toward(named, 0.0, dt * 2.5); drawn = move_toward(drawn, 0.0, dt * 1.8)
	var s := game.seeing; if s and s.new: pop = 1.0
	var now := g > 0 or drawn > 0 or flash > 0 or pop > 0
	if now or busy: queue_redraw()
	busy = now

## What the camera takes: a picture three to two, in the middle of the screen. The same on the screen and in the file.
static func frame(s: Vector2, e := 1.0) -> Rect2: var f := Vector2(minf(s.x * .8, s.y * 1.02), s.y * .68) * (1.1 - .1 * e); return Rect2(s * .5 - f * .5, f)
func _line(a: Vector2, b: Vector2, t: float, c: Color) -> void: if t > 0: draw_line(a, a.lerp(b, minf(1, t)), c, 1.6, true)
func _draw() -> void:
	var g := game.raised; var e := g * g * (3 - 2 * g); var mid := size * .5; var s := game.seeing
	if g > 0 and was == "glass":
		var r := size.y * .44
		draw_arc(mid, 6, 0, TAU, 24, Color(Ui.INK, .55 * e), 1.4, true)
		for k in 4: var d := Vector2.RIGHT.rotated(k * PI / 2); draw_line(mid + d * 16, mid + d * (26 + 6 * (1 - e)), Color(Ui.INK, .45 * e), 1.4, true)
		if s:
			draw_arc(mid, 12, -PI / 2, -PI / 2 + TAU * s.t, 40, Color(Ui.AMBER, e), 2.6, true)
			var up := 10 * pop * pop
			Ui.write(self, mid + Vector2(0, r * .56 - up), s.name, 26, Color(Ui.AMBER if s.known else Ui.INK, e), 5); Ui.write(self, mid + Vector2(0, r * .56 + 30 - up), "%d m" % roundi(s.far), 19, Color(StoryHud.NOTE, e), 4)
		Ui.write(self, mid + Vector2(0, -r + 30), "8×", 17, Color(Ui.INK, .5 * e), 3)
	elif g > 0 and was == "camera":
		var fr := frame(size, e); var f := fr.size; var o := fr.position; var dim := Color(0, 0, 0, .34 * e)
		draw_rect(Rect2(0, 0, size.x, o.y), dim); draw_rect(Rect2(0, o.y + f.y, size.x, size.y - o.y - f.y), dim); draw_rect(Rect2(0, o.y, o.x, f.y), dim); draw_rect(Rect2(o.x + f.x, o.y, size.x - o.x - f.x, f.y), dim)
		var c := Color(Ui.INK, .9 * e); var n := 38.0
		for k in 4:
			var p := o + Vector2(f.x * (k % 2), f.y * (k / 2)); var sx := 1.0 if k % 2 == 0 else -1.0; var sy := 1.0 if k < 2 else -1.0
			draw_line(p, p + Vector2(n * sx, 0), c, 3, true); draw_line(p, p + Vector2(0, n * sy), c, 3, true)
		draw_line(mid - Vector2(9, 0), mid + Vector2(9, 0), Color(Ui.INK, .5 * e), 1.4, true); draw_line(mid - Vector2(0, 9), mid + Vector2(0, 9), Color(Ui.INK, .5 * e), 1.4, true)
		var none := Color(0, 0, 0, 0); var shade := Color(0, 0, 0, .42 * e) # the writing stays legible over snow, cloud and flowers
		draw_polygon(PackedVector2Array([o + Vector2(0, f.y - 58), o + Vector2(f.x, f.y - 58), o + f, o + Vector2(0, f.y)]), PackedColorArray([none, none, shade, shade]))
		draw_polygon(PackedVector2Array([o, o + Vector2(f.x, 0), o + Vector2(f.x, 52), o + Vector2(0, 52)]), PackedColorArray([shade, shade, none, none]))
		var at := game.place(); Ui.write(self, Vector2(mid.x, o.y + f.y - 24), "%s · Gün %d · %s" % [Leisure.where(at.x, at.z), game.day.day, Leisure.hour(game.day.minutes)], 19, Color(Ui.INK, .85 * e), 4)
		if s: Ui.write(self, Vector2(mid.x, o.y + 26), s.name, 22, Color(Ui.AMBER if s.known else Ui.INK, e), 4)
		Ui.write(self, Vector2(o.x + f.x - 46, o.y + 24), "%d/%d" % [game.leisure.photos.size(), Leisure.KEPT], 17, Color(Ui.INK, .6 * e), 3)
	if drawn > 0 and dirs.has(star):
		var c: Dictionary = Leisure.SKY.filter(func(q: Dictionary) -> bool: return q.id == star)[0]; var cam := game.cam; var pts := []; var ok := true; var low := Vector2(0, -1e9)
		for d: Vector3 in dirs[star]:
			var w := cam.global_position + d * 300.0; if cam.is_position_behind(w): ok = false; break
			var p := cam.unproject_position(w); pts.append(p); if p.y > low.y: low = p
		if ok:
			var n: int = c.lines.size(); var ink := Color(Ui.INK, .5 + .3 * named)
			for k in n: var a: Array = c.lines[k]; _line(pts[a[0]], pts[a[1]], drawn * n - k, ink)
			for p: Vector2 in pts: draw_arc(p, 5.5 + 5 * pop, 0, TAU, 20, Color(Ui.AMBER, (.25 + .5 * named) * minf(1, drawn * 3)), 1.3, true)
			var mid_ := Vector2.ZERO; for p: Vector2 in pts: mid_ += p / pts.size()
			if named > 0: Ui.write(self, Vector2(mid_.x, low.y + 34 - 8 * (1 - named)), c.name, 25, Color(Ui.AMBER, named), 5); Ui.write(self, Vector2(mid_.x, low.y + 62 - 8 * (1 - named)), c.line, 17, Color(Ui.INK, .8 * named), 4)
	if flash > 0: draw_rect(Rect2(Vector2.ZERO, size), Color(1, 1, 1, .7 * flash * flash))
