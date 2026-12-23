class_name Ui
## One look for every screen: dark olive glass, a thin cream line, amber for what is on.
const INK := Color("f3ecd6")
const FADED := Color("f3ecd6b0")
const EDGE := Color("efe6cb9c")
const AMBER := Color("f0a93b")
const GLASS := Color("20251ab0")
const DARK := Color("1b1f16")
const CHIP := Color("4b5340d8")
const GREEN := Color("bcd488")
static var font_: FontFile
static var icons := {}

static func font() -> Font:
	if not font_: font_ = load("res://ui/noto-sans-600.woff2"); font_.fallbacks = [load("res://ui/noto-sans-600-ext.woff2")]
	return font_

## With a rim it can lie straight on the picture: a dark edge like the one round the writing, in the same texture.
static func icon(name: String, px: int, width := 1.9, color := "#fff", rim := false) -> Texture2D:
	var key := "%s/%d/%s/%s/%s" % [name, px, width, color, rim]
	if not icons.has(key):
		var i := Image.new(); i.load_svg_from_string("<svg xmlns='http://www.w3.org/2000/svg' viewBox='-1 -1 26 26' width='%d' height='%d' fill='none' stroke='%s' stroke-width='%f' stroke-linecap='round' stroke-linejoin='round'>%s</svg>" % [px, px, color, width, ("<g stroke='#12160e' stroke-opacity='.62' stroke-width='%f'>%s</g>" % [width + 2.4, Icons.PATHS[name].replace("stroke-width=\".8\"", "stroke-width=\"3.2\"")] if rim else "") + Icons.PATHS[name]])
		i.fix_alpha_edges(); i.generate_mipmaps(); icons[key] = ImageTexture.create_from_image(i)
	return icons[key]

static func box(fill := GLASS, radius := 14, edge := EDGE, line := 2) -> StyleBoxFlat:
	var s := StyleBoxFlat.new(); s.bg_color = fill; s.set_corner_radius_all(radius); s.border_color = edge; s.set_border_width_all(line); s.anti_aliasing_size = .8; return s

## Darkness without an edge, for figures that lie straight on the picture.
static var soft_: StyleBoxTexture
static func soft() -> StyleBoxTexture:
	if not soft_:
		var g := Gradient.new(); g.offsets = PackedFloat32Array([0, .55, 1]); g.colors = PackedColorArray([Color(.03, .05, .04, .62), Color(.03, .05, .04, .34), Color(.03, .05, .04, 0)]); var t := GradientTexture2D.new(); t.gradient = g; t.width = 128; t.height = 128; t.fill = GradientTexture2D.FILL_RADIAL; t.fill_from = Vector2(.5, .5); t.fill_to = Vector2(.5, 0)
		soft_ = StyleBoxTexture.new(); soft_.texture = t; soft_.set_expand_margin_all(34)
	return soft_

## Text centred on a point.
static func write(on: CanvasItem, at: Vector2, s: String, px: int, color := INK, halo := 0) -> void:
	var f := font(); var p := Vector2(at.x - f.get_string_size(s, HORIZONTAL_ALIGNMENT_LEFT, -1, px).x * .5, at.y + (f.get_ascent(px) - f.get_descent(px)) * .5)
	if halo: on.draw_string_outline(f, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, px, halo, Color(0, 0, 0, .45))
	on.draw_string(f, p, s, HORIZONTAL_ALIGNMENT_LEFT, -1, px, color)

static func label(s: String, px: int, color := INK) -> Label:
	var l := Label.new(); l.text = s; l.add_theme_font_override("font", font()); l.add_theme_font_size_override("font_size", px); l.add_theme_color_override("font_color", color); l.vertical_alignment = VERTICAL_ALIGNMENT_CENTER; return l

## A button: `on` fills it with amber.
static func button(s: String, act: Callable, on := false, art := "", px := 24, least := Vector2(142, 58), quiet := false) -> Button:
	var b := Button.new(); b.text = s; b.custom_minimum_size = least; b.add_theme_font_override("font", font()); b.add_theme_font_size_override("font_size", px); b.focus_mode = Control.FOCUS_ALL
	var ink := DARK if on else INK
	for c in ["font_color", "font_focus_color", "font_hover_color", "font_pressed_color", "font_hover_pressed_color", "font_disabled_color"]: b.add_theme_color_override(c, ink)
	var face := box(AMBER if on else GLASS if quiet else CHIP, 12, EDGE, 2 if quiet and not on else 0); face.content_margin_left = 20; face.content_margin_right = 20
	var down := face.duplicate(); down.bg_color = face.bg_color.lightened(.14)
	for k in ["normal", "hover", "disabled"]: b.add_theme_stylebox_override(k, face)
	b.add_theme_stylebox_override("pressed", down); b.add_theme_stylebox_override("hover_pressed", down)
	var ring := box(Color.TRANSPARENT, 12, INK, 2); b.add_theme_stylebox_override("focus", ring)
	if art: b.icon = icon(art, int(px * 1.25), 2.1, "#1b1f16" if on else "#f3ecd6"); b.add_theme_constant_override("h_separation", 10)
	b.button_down.connect(func() -> void: b.pivot_offset = b.size * .5; b.create_tween().tween_property(b, "scale", Vector2(.93, .93), .06))
	b.button_up.connect(func() -> void: b.create_tween().tween_property(b, "scale", Vector2.ONE, .32).from(Vector2(.93, .93)).set_trans(Tween.TRANS_BACK).set_ease(Tween.EASE_OUT))
	b.pressed.connect(act); return b

static func slider(value: float, low: float, high: float, step: float, moved: Callable, wide := 520.0) -> HSlider:
	var h := HSlider.new(); h.min_value = low; h.max_value = high; h.step = step; h.value = value; h.custom_minimum_size = Vector2(wide, 58); h.size_flags_vertical = Control.SIZE_SHRINK_CENTER
	var bar := box(CHIP, 6, EDGE, 0); bar.content_margin_top = 5; bar.content_margin_bottom = 5; var full := bar.duplicate(); full.bg_color = AMBER
	h.add_theme_stylebox_override("slider", bar); h.add_theme_stylebox_override("grabber_area", full); h.add_theme_stylebox_override("grabber_area_highlight", full)
	var k := Image.new(); k.load_svg_from_string("<svg xmlns='http://www.w3.org/2000/svg' width='34' height='34'><circle cx='17' cy='17' r='15' fill='#f9efd8'/></svg>"); var t := ImageTexture.create_from_image(k)
	for n in ["grabber", "grabber_highlight", "grabber_disabled"]: h.add_theme_icon_override(n, t)
	h.value_changed.connect(moved); return h
