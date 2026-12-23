class_name CampView extends Node3D
## What the hands do, on screen (campView.ts, handView.ts): flames, lit lanterns, what is carried, the axe and its
## chips, falling trees, firewood on the roof and the chair in the trunk. One pooled light serves whatever burns nearest.
const FLAMES := 4
var game: Game; var kick := 0.0; var tongues: Array[MeshInstance3D] = []; var glass: Array[MeshInstance3D] = []; var held := Node3D.new(); var shown := {}
var axe: Node3D; var stack := MultiMeshInstance3D.new(); var chair: Node3D; var trees := {}; var lift := 0.0; var sway := 0.0; var turn := 0.0; var smoke := 0.0; var strokes := 0; var fallen := 0; var steam := 0.0; var torch := SpotLight3D.new(); var pot: Node3D

func _ready() -> void:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 2:
		var d := Vector3(cos(i * PI / 2 + .5), 0, sin(i * PI / 2 + .5)) * .46
		for v in [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]: st.set_uv(Vector2(v[0] * .5 + .5, v[1])); st.add_vertex(d * v[0] + Vector3(0, v[1] * 1.05, 0))
	var card := st.commit(); var grain: Texture2D = World.maps.noise; var bead := CylinderMesh.new(); bead.top_radius = .047; bead.bottom_radius = .062; bead.height = .13; bead.radial_segments = 7; bead.rings = 0
	for i in FLAMES:
		var f := MeshInstance3D.new(); f.mesh = card; var m := ShaderMaterial.new(); m.shader = load("res://shaders/flame.gdshader"); m.set_shader_parameter("grain", grain); m.set_shader_parameter("seed", i * .37); f.material_override = m; tongues.append(f)
		var g := MeshInstance3D.new(); g.mesh = bead; g.material_override = m.duplicate(); var hot := StandardMaterial3D.new(); hot.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; hot.albedo_color = Color("ffd48a"); g.material_override = hot; glass.append(g)
	for o in tongues + glass: o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.visible = false; add_child(o)
	add_child(held); torch.light_color = Color("fff3d6"); torch.spot_range = 34; torch.spot_angle = 24; torch.spot_attenuation = 1.1; torch.spot_angle_attenuation = .7; torch.visible = false; add_child(torch)

func _late() -> void: # the scenery is ready only after the game
	axe = game.scenery.loose("axe"); axe.visible = false; add_child(axe); chair = game.scenery.loose("camp_chair"); chair.visible = false; add_child(chair); pot = game.tools._one("pot"); var p: Array = game.scenery.shapes.firewood[0]
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = p[0]; mm.instance_count = Camp.ROOF.max
	for i in mm.instance_count: var c := i % 4; var r := i / 4; mm.set_instance_transform(i, Transform3D(Basis.from_euler(Vector3(i * 1.3, (i * 3 % 5 - 2) * .018, 0)), Vector3((i * 7 % 5 - 2) * .012, 1.335 + r * .118, .115 + c * .128 + (r % 2) * .012))); mm.set_instance_custom_data(i, Color.WHITE)
	stack.multimesh = mm; stack.material_override = p[1]; stack.visible = false; stack.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; game.view.add_child(stack)

## Haft angle over a stroke: raised, back over the shoulder, down into the wood, held, drawn back.
static func stroke(t: float) -> float:
	if t < .28: return .4 - .65 * smoothstep(0, .28, t)
	if t < Camp.SWING.hit: return -.25 + 1.8 * pow((t - .28) / (Camp.SWING.hit - .28), 2.2)
	return 1.55 if t < .58 else 1.55 - 1.15 * smoothstep(.58, Camp.SWING.time, t)
static func lean(t: float) -> float: return minf(1, pow(t / (Camp.SWING.fall * .86), 2.7))

func update(dt: float) -> void:
	if not axe: if game.scenery.shapes.is_empty(): return 
	if not axe: _late()
	var c := game.camp; var cam := game.cam; var eye := cam.global_position; var w := game.walker; var view := cam.global_transform; var now := Time.get_ticks_msec() / 1000.0
	# Fires and lanterns, the nearest four of each; the closest light source takes the pooled light.
	var lit := c.fires.filter(func(f: Dictionary) -> bool: return f.lit and Vector2(f.x - eye.x, f.z - eye.z).length_squared() < 14400); if lit.size() > 1: lit.sort_custom(func(a: Dictionary, b: Dictionary) -> bool: return Vector2(a.x - eye.x, a.z - eye.z).length_squared() < Vector2(b.x - eye.x, b.z - eye.z).length_squared())
	var light := Vector3.INF; var power := 0.0; var best := 60.0
	for i in FLAMES:
		var on := i < lit.size(); tongues[i].visible = on
		if not on: continue
		var f: Dictionary = lit[i]; var k := clampf(f.fuel / 90, .55, 1); tongues[i].position = Vector3(f.x, f.y + .12, f.z); tongues[i].scale = Vector3(k, k * (.72 if f.site.id == "camp_fire" else 1.1), k); var d := eye.distance_to(tongues[i].position)
		if d < best: best = d; light = tongues[i].position + Vector3(0, 1.05, 0); power = (8.5 + 1.1 * sin(now * 11) + .8 * sin(now * 17.3)) * k
	if lit:
		var d := eye.distance_to(tongues[0].position); game.sound.fire = clampf(1.2 - d / 11, 0, 1) * .6; smoke += dt * 5
		while smoke > 1: smoke -= 1; game.fx._puff(1, tongues[0].position + Vector3(0, .75, 0), Vector3.UP, Vector3.ZERO, dt, [.75, .62, .09, .16, .32, 3.4, .22])
	else: game.sound.fire = 0
	# The pot on two stones of the ring, steaming before it boils.
	var over := c.fires.filter(func(f: Dictionary) -> bool: return f.has("pot")); pot.visible = over.size() > 0
	if over:
		var f: Dictionary = over[0]; var hot := clampf((f.pot / Camp.WATER.boil - .45) / .55, 0, 1); var b := Basis(Vector3.UP, f.site.yaw); pot.transform = Transform3D(b * Basis(Vector3.BACK, sin(now * 31) * .008 if hot >= 1 and f.lit else 0.0), Vector3(f.x, f.y, f.z) + b * Vector3(.36, .3, .34)); steam += dt * 4 * hot
		while steam > 1: steam -= 1; game.fx._puff(1, pot.position + Vector3(0, .24, 0), Vector3.UP, Vector3.ZERO, dt, [.4, .8, .05, .08, .14, 1.5, .3])
	var lamps := c.things.placed.filter(func(s: Dictionary) -> bool: return s.id == "oil_lantern" and s.lit); for s in c.things.live.values(): if s.lit and s.id == "oil_lantern" and not c.things.taken.has(s.key): lamps.append(s)
	var hand := c.hand if w else {}; kick *= exp(-dt * 11); turn = game.yaw if not w else turn; sway += (clampf(angle_difference(turn, game.yaw) * 2.2, -.12, .12) - sway) * (1 - exp(-dt * 9)); turn = game.yaw
	for i in FLAMES:
		glass[i].visible = i < lamps.size()
		if i < lamps.size(): var p := Vector3(lamps[i].x, lamps[i].y + lamps[i].h * .45, lamps[i].z); glass[i].position = p; if eye.distance_to(p) < best: best = eye.distance_to(p); light = p + Vector3(0, .15, 0); power = 5 + sin(now * 9) * .2
	# In the hands.
	if hand != shown:
		shown = hand; lift = 0; for o in held.get_children(): o.queue_free()
		if hand and hand.id != "jerrycan": held.add_child(game.scenery.loose(hand.id, hand.tint)) # the can is fuel_view.gd's
	held.visible = not hand.is_empty(); lift = minf(1, lift + dt * 3.4); var up := 1 - pow(1 - lift, 3); var g := game.gait
	if hand:
		var stone := Things.kind(hand) == "stone"; var size := Vector3(hand.w, hand.h, hand.d)
		if stone and Things.kg(hand) >= Things.LIFT.hand: # too heavy to carry: it rolls along in front of the feet
			var r: float = .75 + maxf(hand.w, hand.d) / 2; var x := eye.x + sin(game.yaw) * r; var z := eye.z + cos(game.yaw) * r; held.transform = Transform3D(Basis.from_euler(Vector3(sin(g.x * 40) * .05, hand.yaw, sin(g.y * 30) * .05)) * Basis.from_scale(size), Vector3(x, World.height(x, z) - hand.h * .08, z))
		else:
			var lamp: bool = hand.id == "oil_lantern"; var full: bool = hand.id == "pot"; var p := Vector3(-sway * .3, -.47, -.52) if full else Vector3(.36, -.42, -.74) if lamp else Vector3(0, -.3 - hand.h * .5, -.72 - hand.d * .45) if stone else Vector3(.02, -.98, -1); p.x -= sway * .35 + g.x * 1.2; p.y += g.y * .9 - (1 - up) * .5
			var e := Vector3(.05 + g.y * .8, 0, sway * .5 + g.x * 1.5) if full else Vector3(g.y * 1.6, .35, sway * 1.5 + g.x * 3) if lamp else Vector3(.25, hand.yaw, sway * .4) if stone else Vector3(.15, PI + .12, sway * .4)
			held.transform = view * Transform3D(Basis.from_euler(e) * Basis.from_scale(size), p)
			if lamp and hand.lit: light = view * (p + Vector3(0, .25, -.05)); power = 5 + sin(now * 9) * .2; glass[0].visible = true; glass[0].global_position = view * (p + Vector3(0, hand.h * .45, 0))
	game.fx.warm = lit.size() > 0 and light != Vector3.INF and power > 5.5
	game.fx.borrow = light; game.fx.power = power
	torch.visible = w != null and c.torch_on; if torch.visible: torch.global_transform = view.translated_local(Vector3(.22, -.25, 0)); torch.light_energy = 9 / PI * Day.gain * clampf(.35 + c.charge / 40, 0, 1)
	stack.visible = c.roof > 0; stack.multimesh.visible_instance_count = c.roof
	chair.visible = game.tail > .03 and c.trunk.count("chair") > 0; if chair.visible: chair.global_transform = game.view.global_transform * Transform3D(Basis(Vector3.UP, -1.2) * Basis.from_scale(Vector3(.5, .62, .34)), Vector3(.5, .12, -1.42))
	# The axe, its chips and trees on their way down.
	axe.visible = w != null and not c.work.is_empty()
	if axe.visible:
		var tree := Things.kind(c.work.site) == "tree"; var a := stroke(c.swing); var down := maxf(0, (a + .25) / 1.8); var rise := 1.0 if c.work.hits else minf(1, c.swing / .2)
		axe.transform = view * Transform3D(Basis(Vector3.BACK, -.95 if tree else -.12) * Basis(Vector3.RIGHT, -a), Vector3((.34 if tree else .27) - down * .17, -.27 - down * .1 - (1 - rise) * .6, -.72)) * Transform3D(Basis(Vector3.UP, Vector3.BACK, Vector3.RIGHT), Vector3.ZERO)
	for s in c.struck:
		kick = -.02; game.sound.shot("chop%d" % (randi() % 3), 1.1, randf_range(.95, 1.05), "Bed"); var to := Vector3(game.place().x - s[0].x, 0, game.place().z - s[0].z).normalized()
		game.fx.leaves(s[0] + to * .25, [0xc79a63, 0xb07f4b, 0x8a6340], to * 7, .42); if s[1]: game.fx.leaves(s[0] + Vector3(0, 3, 0), [0x5d6f3c, 0x7b8a4a], Vector3.ZERO, 1.6)
	c.struck.clear()
	for f in c.falls:
		var s: Dictionary = f.site
		if not trees.has(s.key): var n := game.scenery.loose(s.id, s.tint); add_child(n); trees[s.key] = [n, f]; game.sound.shot("timber", 1.2, 1.0, "Bed"); for o in n.get_children(): o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		var k := lean(f.t); trees[s.key][0].transform = Transform3D(Basis(Vector3(f.dz, 0, -f.dx), k * 1.5) * Basis(Vector3.UP, s.yaw) * Basis.from_scale(Vector3(s.w, s.h, s.d)), Vector3(s.x, s.y + .25 * k, s.z))
	for k in trees.keys(): if not c.falls.has(trees[k][1]): trees[k][0].queue_free(); trees.erase(k)
