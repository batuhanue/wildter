class_name Day extends Node3D
## Sun, moon, fog, sky and exposure. Numbers from time.ts, view.ts and sky.ts.
var low := 0.0 ## 1 in the golden hours, when lamps are lit already
var speed := 1.2
## What the light is made of: at noon, and in the golden hours.
static var P := {
	fog = [0xd6d4de, 0xffcd9f],
	up = [0xf2f5ff, 0xffe0cf],
	down = [0xdab9a0, 0xdfab82],
	sun = [0xffebc6, 0xffce88],
	mid = [0x79c4db, 0x8fcfc6],
	zenith = [0x4a94c0, 0x63aebd],
	power = [1.58, 1.55], force = [4.35, 5.25], shine = [.32, .48], thick = .0009}
var minutes := 9.0 * 60.0
var day := 1; var shift := 0 ## camping together (K8) the sky is that of whoever opened the camp: so many days from one's own
var sun := DirectionalLight3D.new()
var env := Environment.new()
var dome := MeshInstance3D.new()
var sky := ShaderMaterial.new()
var sea: ShaderMaterial
var vista: Array[ShaderMaterial] = []
var peaks := [] ## the far mountains in sixteen directions: [node, middle, radius]
var state := {}
static var gain := 1.0
static var held := -1.0 ## a picture for comparison holds the wind still
var weather := Vector4.ZERO; var hold: Variant = null; var pale := Color(.6, .7, .8) ## Weather.at now; a Vector4 that holds the sky still (tests, pictures); the haze's own colour
var asked := 0
var clouds: Array[MeshInstance3D] = [] ## far mountains and clouds
var aloft := 0.0 ## on the big map: how thick its air is. The hour then stays in the day and the light comes over the eye's shoulder.
var doze := 99.0 ## seconds since waking began: eyes that were shut take the morning in slowly
const ROUSE := 6.0
var mist := 0.0; var shade := 0.0; var base := NAN ## ground mist: strength, floor; how dark the clouds' shade is
var place := Vector2.INF; var thick := 1.0; var pooled := 0.0; var held_thick := 1.0; var snowy := 0.0; var dewy := 0.0; var watery := 0.0 ## the weather of the place (climate.gd): asked where the eye last stood; how much more mist it holds, where its cold air rests, how much of what falls is snow, the dew

## The gust of air.gdshaderinc on the processor, for the sound of it.
static func wind(x: float, z: float, t: float) -> float:
	var a := x * .872 + z * .49; var c := z * .872 - x * .49
	var g := clampf((.46 + .34 * sin(a * .082 - t * .78 + 1.9 * sin(c * .034 + t * .06)) + .2 * sin(a * .19 - t * 1.4 + c * .12)) * (.74 + .34 * sin(a * .012 - t * .17 + c * .009)), 0, 1)
	return g * g * (3 - 2 * g)

## Mist through the day: thick at dawn, some at dusk and in the night, a breath of it at noon.
static func mist_at(hours: float, night: float, rain := 0.0) -> float:
	return .0023 + .007 * exp(-pow((hours - 6.3) / 1.9, 2)) + .005 * exp(-pow((hours - 20) / 1.7, 2)) + .005 * night + .0024 * rain

## Direct golden-hour light fades out smoothly as the sun approaches the horizon or climbs.
static func golden_hour_at(elevation: float, cloud_cover: float) -> float:
	return smoothstep(.005, .065, elevation) * (1.0 - smoothstep(.12, .29, elevation)) * (1.0 - clampf(cloud_cover, 0.0, 1.0))

func lin(hex: int) -> Color: return Color.hex((hex << 8) | 255).srgb_to_linear()
func v3(c: Color) -> Vector3: return Vector3(c.r, c.g, c.b)

func _ready() -> void:
	env.background_mode = Environment.BG_COLOR
	env.ambient_light_source = Environment.AMBIENT_SOURCE_DISABLED
	env.reflected_light_source = Environment.REFLECTION_SOURCE_DISABLED
	env.tonemap_mode = Environment.TONE_MAPPER_ACES
	env.tonemap_white = 1000.0
	env.adjustment_enabled = true
	env.adjustment_color_correction = Grade.texture()
	var we := WorldEnvironment.new(); we.environment = env; add_child(we)
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_ORTHOGONAL
	sun.directional_shadow_max_distance = Quality.current().shade
	sun.directional_shadow_fade_start = .9
	sun.directional_shadow_pancake_size = 20.0
	sun.shadow_bias = .03; sun.shadow_normal_bias = .6; sun.shadow_blur = 1.6
	add_child(sun)
	var s := SphereMesh.new(); s.radius = 420.0; s.height = 840.0; s.radial_segments = 32; s.rings = 20
	sky.shader = load("res://shaders/sky.gdshader"); sky.set_shader_parameter("uNoise", World.maps.noise)
	dome.mesh = s; dome.material_override = sky; dome.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF
	dome.custom_aabb = AABB(Vector3.ONE * -1e5, Vector3.ONE * 2e5); dome.sorting_offset = -1e4
	add_child(dome)
	for g in (load("res://world/scene.res") as Pack).data.vista:
		if g.name == "clouds": continue # the sky paints its own
		var o := MeshInstance3D.new(); var m := ShaderMaterial.new(); m.shader = load("res://shaders/vista.gdshader"); m.set_shader_parameter("cloud", g.name == "clouds")
		o.mesh = g.mesh; o.material_override = m; o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.custom_aabb = dome.custom_aabb; add_child(o); vista.append(m); clouds.append(o)
		if g.name != "clouds": var b: AABB = g.mesh.get_aabb(); peaks.append([o, b.get_center(), b.size.length() * .5])
	tick(0.0, Vector3.ZERO)

static func since() -> float: return held if held >= 0 else Time.get_ticks_msec() / 1000.0
## Seconds for wind, water and mist, the same everywhere in one frame's shaders and on the CPU.
static func clock() -> float: return fmod(since(), 20000 * PI) # every wave of the wind and the drift of the clouds stand where they began then (AIR_TURN)

## How much of the light the eye takes just after sleep: .55 at first, all of it ROUSE seconds later.
func rouse() -> float: return 1.0 if doze >= ROUSE else lerpf(.55, 1.0, smoothstep(0.0, 1.0, doze / ROUSE))
func wake() -> void: doze = 0.0
func calc(at := minutes) -> Dictionary:
	# North is +z and east is -x, as on the map. A midsummer sun of the Alps: up in the north-east, over the south at
	# noon no higher than half way up, down in the north-west; so the light is long and warm for most of the day.
	var h := at / 60.0; var a := (h - 6.0) / 24.0 * TAU; var s := sin(a); var c := cos(a)
	# Longer summer days. Ease the arc at noon and midnight so the moon still reaches its zenith.
	s += .315 * c * c
	var d := Vector3(-c * .86, .95 * s - .3 * s * absf(s), 1.05 - 1.72 * s).rotated(Vector3.UP, -.46 * c).normalized(); var e := d.y
	var light := smoothstep(-.08, .13, e)
	return {hours = h, sun = d, moon = -d, elevation = e, daylight = light, twilight = smoothstep(-.18, .0, e) * (1.0 - smoothstep(.02, .17, e)), gold = smoothstep(-.10, .06, e) * lerpf(1.0, .1, smoothstep(.34, .70, e)), night = 1.0 - light}

func tick(dt: float, eye: Vector3) -> void:
	minutes += dt * speed; doze += dt
	if minutes >= 1440.0: minutes -= 1440.0; day += 1
	var c := calc(clampf(minutes, 480, 1044) if aloft else minutes); state = c; var q := Quality.current()
	if hold != null: weather = hold
	elif asked <= 0 or dt > 1: asked = 6; weather = Weather.at(day + shift, minutes)
	asked -= 1; var grey := 0.0 if aloft else weather.x
	# Two suns share the day: the clear one of noon and the golden one either side of it (`gold`); dusk is redder still.
	var gold: float = c.gold * (1 - .85 * grey); low = smoothstep(.60, .78, c.gold)
	var golden_hour := 0.0 if aloft else golden_hour_at(c.elevation, grey)
	var fog := lin(0x5b4f9a).lerp(lin(P.fog[0]).lerp(lin(P.fog[1]), gold), c.daylight).lerp(lin(0xd587a1), c.twilight * .75)
	var up: Color = lin(0x9ea2f2).lerp(lin(P.up[0]).lerp(lin(P.up[1]), gold), c.daylight).lerp(lin(0xa396b4), c.twilight * .5)
	var down: Color = lin(0x7d6aa6).lerp(lin(P.down[0]).lerp(lin(P.down[1]), gold), c.daylight)
	var power: float = lerpf(1.12, lerpf(P.power[0], P.power[1], gold), c.daylight) + c.twilight * .15
	# Keep the warm light directional and preserve colour in shaded materials.
	fog = fog.lerp(lin(0xffc87e), .43 * golden_hour)
	up = up.lerp(lin(0xf4e2dc), .64 * golden_hour)
	down = down.lerp(lin(0xe5b39f), .62 * golden_hour)
	power *= 1.0 + .14 * golden_hour
	# A closed sky takes most of the sun and spreads what is left; the picture opens up a little for it.
	if grey: fog = fog.lerp(lin(0x45456d).lerp(lin(0x96a2aa), c.daylight), .72 * grey); up = up.lerp(lin(0xc2ccd2), .6 * grey * c.daylight); power *= 1 + .06 * grey * c.daylight
	pale = fog
	var dir: Vector3; var col: Color; var force: float
	if c.elevation >= -.02:
		dir = Vector3(c.sun.x, maxf(.08, c.sun.y), c.sun.z).normalized()
		col = lin(P.sun[0]).lerp(lin(P.sun[1]), gold).lerp(lin(0xff8a4a), c.twilight * .7); force = lerpf(.45, lerpf(P.force[0], P.force[1], gold), c.daylight)
		col = col.lerp(lin(0xffcc84), .52 * golden_hour)
		force *= 1.0 + .12 * golden_hour
	else:
		dir = Vector3(c.moon.x, maxf(.14, c.moon.y), c.moon.z).normalized()
		col = lin(0x9fb2ff); force = 1.75 * clampf((c.moon.y + .1) / .4, 0.0, 1.0) + .2
	if aloft: col = col.lerp(lin(0xfff8ea), .55)
	force *= 1 - .78 * grey
	# By day the sun carries the picture: what it does not reach stays clearly darker. A closed sky has no such contrast.
	power *= lerpf(1.0, 1.35, c.daylight * grey)
	# The phone renderer keeps 10 bits a channel. Night light would fall below its smallest step,
	# so it is stored up to 2.5 times brighter and the exposure takes that back.
	gain = 1.0 + 1.5 * c.night; power *= gain; force *= gain
	var from := dir
	if aloft: from = Vector3(.35 * signf(dir.x if dir.x else 1.0) if absf(dir.x) < .35 else dir.x, maxf(dir.y, .62), -maxf(.32, absf(dir.z) * .7)).normalized()
	sun.basis = Basis.looking_at(-from, Vector3.UP)
	sun.light_color = col.linear_to_srgb(); sun.light_energy = force / PI
	# The colour table (grade.gd) expects the curve's input 1 / .6 times over; Godot multiplies by 1.8.
	env.tonemap_exposure = lerpf(1.08, 1.0, c.daylight) / .6 / 1.8 / gain * (1.16 if aloft else 1.0) * (1 + .08 * grey * c.daylight) * rouse()
	fog = Color(fog.r * gain, fog.g * gain, fog.b * gain); env.background_color = Color.hex(0x2f362bff) if aloft else fog.linear_to_srgb()
	var rs := RenderingServer
	rs.global_shader_parameter_set("w_eye", eye); rs.global_shader_parameter_set("w_time", clock())
	rs.global_shader_parameter_set("w_fog", v3(fog)); rs.global_shader_parameter_set("w_fog_density", aloft if aloft else q.fog + gold * P.thick * c.daylight + c.twilight * .0008 + c.night * .0016 + .0014 * weather.y)
	# Mist, the clouds' shade and the glow of the haze towards the sun (air.ts). Dew makes the ground a little darker and
	# smoother about sunrise (w_rain below); the tyres' grip asks Weather.ground, not this.
	var up_: bool = c.elevation >= -.14; # the afterglow stands where the sun went down
	var to: Vector3 = Vector3(c.sun.x, maxf(.05, c.sun.y), c.sun.z).normalized() if up_ and c.elevation < -.02 else dir; mist = 0.0 if aloft else mist_at(c.hours, c.night, weather.y); shade = .36 * c.daylight * (1 - grey); var land := Climate.ground(eye.x, eye.z)
	# Mist lies where the cold air comes to rest: thicker in a hollow and by still water, and seen from a ridge it is
	# down in the low ground. The thin haze of noon stays as it was. The place is asked again only when the eye has moved.
	var here := Vector2(eye.x, eye.z)
	if not aloft and (place == Vector2.INF or place.distance_squared_to(here) > 36):
		var far := place == Vector2.INF or place.distance_squared_to(here) > 3600; place = here; thick = Climate.mist(eye.x, eye.z); pooled = Climate.pool(eye.x, eye.z); snowy = Climate.snow(eye.x, eye.z); watery = Climate.lake(eye.x, eye.z)
		if far: held_thick = thick # set down somewhere else: the mist of that place at once
	var lying := Climate.lying(mist); held_thick += (thick - held_thick) * (1 - exp(-maxf(dt, 0.0) * .25)); land = lerpf(land, maxf(pooled, land - Climate.SINK), lying); mist *= lerpf(1.0, held_thick, lying); dewy = Climate.dew(c.hours, weather.x)
	if not aloft: base = land if is_nan(base) or absf(land - base) > 60 else base + (land - base) * (1 - exp(-maxf(dt, 0.0) * .25))
	rs.global_shader_parameter_set("w_mist", Vector4(mist, base, 9, clock())); rs.global_shader_parameter_set("w_sunny", Vector4(to.x, to.y, to.z, shade))
	var shine: Color = (col if c.elevation >= -.02 else lin(0xff7a3c) if up_ else lin(0x88a8dc)).linear_to_srgb() * (lerpf(P.shine[0], P.shine[1], gold) * c.daylight + .5 * c.twilight if up_ else .1) * (1 - .8 * grey); var haze := Color(fog.r / gain, fog.g / gain, fog.b / gain)
	shine *= 1.0 + .12 * golden_hour
	var lit: Color = haze.linear_to_srgb() + shine * (0.0 if aloft else 1.0); lit.a = 1; rs.global_shader_parameter_set("w_glow", (v3(lit.srgb_to_linear()) - v3(haze)) * gain)
	rs.global_shader_parameter_set("w_hemi_sky", v3(up) * power); rs.global_shader_parameter_set("w_hemi_ground", v3(down) * power)
	rs.global_shader_parameter_set("w_night", c.night); rs.global_shader_parameter_set("w_gain", gain)
	var h: float = c.hours; rs.global_shader_parameter_set("w_homes", Vector2(maxf(.1, .9 - h * .55) if h < 4.5 else .1 + (h - 4.5) * .2 if h < 7 else .9 if h > 20 else .78, maxf(smoothstep(.12, .50, c.night), golden_hour * .25) * 1.05))
	dome.position = eye
	var mid: Color = lin(0x362f88).lerp(lin(P.mid[0]).lerp(lin(P.mid[1]), gold), c.daylight).lerp(lin(0xae74a5), c.twilight * .75).lerp(pale, .75 * grey) # the colour the water mirrors greys with the sky
	rs.global_shader_parameter_set("w_rain", maxf(weather.z, .12 * dewy)); rs.global_shader_parameter_set("w_sky", Vector4(mid.r * gain, mid.g * gain, mid.b * gain, weather.y)); sky.set_shader_parameter("uCloud", grey)
	for p in [["uSunDir", c.sun], ["uMoonDir", c.moon], ["uNight", c.night], ["uGold", gold], ["uHorizon", v3(fog) / gain], ["uMid", v3(mid)],
		["uZenith", v3(lin(0x181d62).lerp(lin(P.zenith[0]).lerp(lin(P.zenith[1]), gold), c.daylight).lerp(lin(0x64478a), c.twilight * .75))], ["uSunColor", v3(lin(0xffe6b3).lerp(lin(0xffcd85), gold).lerp(lin(0xff8754), c.twilight))]]: sky.set_shader_parameter(p[0], p[1])
	for m in vista:
		m.set_shader_parameter("uSun", dir); m.set_shader_parameter("uLight", v3(col) * force / PI); m.set_shader_parameter("uSky", v3(up) * power / PI * 1.1)
		if m.get_shader_parameter("cloud"): m.set_shader_parameter("drift", since() * .00035); m.set_shader_parameter("shut", grey)
	if sea:
		sea.set_shader_parameter("uSky", v3(mid) * gain * (4.2 if aloft else 1.0)); sea.set_shader_parameter("uHorizon", v3(fog)); sea.set_shader_parameter("uSunDir", dir)
		sea.set_shader_parameter("uGlint", v3(col) * (1.0 + .40 * golden_hour) * (0.0 if aloft else 1.0) * (1.6 * c.daylight if c.elevation >= -.02 else .35) * (1 - .9 * grey) * gain)

## The mountains lie beyond the far plane, so the engine cannot tell which are in view: only the directions looked at are drawn.
func face(cam: Camera3D) -> void:
	if not dome.visible: return
	var v := tan(deg_to_rad(cam.fov * .5)); var h := v * cam.get_viewport().get_visible_rect().size.aspect(); var wide := atan(sqrt(v * v + h * h)) + .05; var way := -cam.global_basis.z
	for p in peaks: var to: Vector3 = p[1] - cam.global_position; var d := to.length(); p[0].visible = d <= p[2] or way.angle_to(to) < wide + asin(p[2] / d)
