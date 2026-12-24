class_name Prompts extends Control
## What can be done, written on the things themselves: a small icon on everything within reach of a few steps, and on
## the one the eye is on the icon grows and its actions slide out beside it. A finger on them does it.
const FAR := 5.5; const MOST := 6
var game: Game; var marks: Array[Dictionary] = []; var rows := {} ## act, alt, enter -> where a finger finds them
var quiet := true; var keys := false ## a controller is in use: its letters stand before the words
const INKS := {A = Color("8fd06a"), B = Color("e8705f"), X = Color("6fb3e8"), Y = Color("f0c04b")}
static func letter(on: CanvasItem, p: Vector2, s: String, a := 1.0) -> void: on.draw_circle(p, 12.5, Color(.05, .07, .05, .75 * a), true, -1, true); Ui.write(on, p, s, 17, Color(INKS[s], a))

## A spring in one line: [value, speed].
static func spring(s: Array, to: float, dt: float, stiff := 420.0, damp := 22.0) -> void:
	for i in 2: s[1] += ((to - s[0]) * stiff - s[1] * damp) * dt * .5; s[0] += s[1] * dt * .5

## Takes the list of the moment; what is known already keeps moving, what is gone jumps off.
func feed(list: Array[Dictionary]) -> void:
	for m in marks: m.want = 0.0
	for n in list:
		var old: Dictionary = {}
		for m: Dictionary in marks: if m.kind == n.kind and (m.at as Vector3).distance_squared_to(n.at) < .16: old = m; break
		if old.is_empty(): old = {k = [0.0, 0.0], f = [0.0, 0.0], x = [0.0, 0.0], hit = 0.0, wait = marks.size() * .03, main = false, e = "", alt = "", title = ""}; marks.append(old)
		old.merge(n, true); old.want = 1.0

func _process(dt: float) -> void: Lap.start(); _frame(dt); Lap.mark("nesne ikonları")
func _frame(dt: float) -> void:
	if marks.is_empty(): if not quiet: quiet = true; rows.clear(); queue_redraw()
	if marks.is_empty(): return
	quiet = false; dt = minf(dt, .04)
	for m in marks:
		if m.wait > 0: m.wait -= dt; continue
		spring(m.k, m.want, dt, 340, 19); var on: bool = m.main and m.want > 0; spring(m.f, float(on), dt, 380, 23); spring(m.x, float(on and m.f[0] > .55), dt, 380, 23); m.hit = maxf(0, m.hit - dt * 3.2)
	marks = marks.filter(func(m: Dictionary) -> bool: return m.want > 0 or m.k[0] > .04)
	queue_redraw()

## The finger or the button did it.
func struck(what: String) -> void:
	for m in marks: if m.main and (what == "enter") == (m.kind == "door"): m.hit = 1.0; m.side = what == "alt"
func hit(p: Vector2) -> String:
	for n in rows: if (rows[n] as Rect2).has_point(p): return n
	return ""

func _draw() -> void:
	rows.clear(); var cam := game.cam; if not cam: return
	for m in marks:
		var k: float = m.k[0]; if k < .03: continue
		var f := maxf(0, m.f[0]); var p := Vector2(size.x * .5, size.y * .7)
		if not cam.is_position_behind(m.at): p = cam.unproject_position(m.at)
		elif not m.main: continue
		if m.main: p = p.clamp(Vector2(240, 130), Vector2(size.x - 470, size.y - 130)) # in sight however close it is
		var gone: bool = m.want == 0; var d := cam.global_position.distance_to(m.at); var a := clampf(k, 0, 1) * clampf((FAR + .6 - d) / 1.6, 0, 1) if not m.main else clampf(k, 0, 1); if gone: p.y -= 26 * (1 - k)
		var bump := 1 + .45 * sin(PI * m.hit) if m.hit > 0 else 1.0; var s := (24 + 14 * f) * (k if not gone else 2 - k) * (bump if not m.get("side", false) else 1.0)
		var tone := Ui.INK.lerp(Ui.AMBER, maxf(clampf(f, 0, 1) * .0, m.hit)); draw_texture_rect(Ui.icon(m.icon, 64, 2.1, "#fff", true), Rect2(p - Vector2(s, s) * .5, Vector2(s, s)), false, Color(tone, a * (.8 + .2 * minf(1, f))))
		if f < .03 or gone: continue
		var x := p.x + 28; var say: String = m.e if m.e else m.title; var slide := 18 * (1 - f)
		if keys and m.e: letter(self, Vector2(x + 12 - slide, p.y), "Y" if m.kind == "door" else "X", minf(1, f)); x += 32
		var w := StoryHud.left(self, Vector2(x - slide, p.y), say, 22, Color(Ui.INK if m.e else Ui.FADED, minf(1, f)).lerp(Ui.AMBER, 0.0 if m.get("side", false) else m.hit), -1, 6)
		if m.e: rows["enter" if m.kind == "door" else "act"] = Rect2(p.x - 32, p.y - 27, w + 76, 54)
		if m.e and m.title.contains(" · "): StoryHud.left(self, Vector2(x - slide, p.y - 27), m.title, 17, Color(Ui.FADED, .7 * minf(1, f)), -1, 5)
		var g := maxf(0, m.x[0])
		if m.alt and g > .03:
			var y := p.y + 44; var z := 28 * g * (bump if m.get("side", false) else 1.0); var c := Color(Ui.INK, minf(1, g)).lerp(Ui.AMBER, m.hit if m.get("side", false) else 0.0)
			draw_texture_rect(Ui.icon(m.alt_icon, 64, 2.1, "#fff", true), Rect2(Vector2(p.x, y) - Vector2(z, z) * .5, Vector2(z, z)), false, c); if keys: letter(self, Vector2(x - 20 - 18 * (1 - g), y), "B", minf(1, g))
			w = StoryHud.left(self, Vector2(x - 18 * (1 - g), y), m.alt, 20, c, -1, 6); rows["alt"] = Rect2(p.x - 32, y - 17, w + 76, 48)
