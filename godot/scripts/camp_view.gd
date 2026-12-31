class_name CampView extends Node3D
## What the hands do, on screen (campView.ts, handView.ts): flames, lit lanterns, what is carried, the axe and its
## chips, falling trees, firewood on the roof and the chair in the trunk. One pooled light serves whatever burns nearest.
const FLAMES := 4
const SAY := {cast = ["whip", .8, 1.0], plop = ["plop", .55, 1.0], nibble = ["plop", .16, 1.5], bite = ["gulp", .75, 1.0], hook = ["splash", .8, 1.0], land = ["splash", 1.0, 1.0], run = ["run", .4, 1.0], early = ["plop", .4, 1.0], reel = ["reel", .3, 1.0], snap = ["twang", .8, 1.0], slip = ["plop", .3, .8], gone = ["plop", .3, .8],
	peg = ["peg", .8, 1.0], stone = ["glance", .5, .7], glance = ["glance", .4, 1.0], canvas = ["canvas", .4, 1.0], best = ["crack", .5, 1.1]}
var game: Game; var kick := 0.0; var tongues: Array[MeshInstance3D] = []; var glass: Array[MeshInstance3D] = []; var held := Node3D.new(); var shown := {}; var ring := MeshInstance3D.new(); var refused := false ## the blue flame of the camp stove; the piece in the hand has no room where it is
var axe: Node3D; var stack := MultiMeshInstance3D.new(); var chair: Node3D; var trees := {}; var lift := 0.0; var sway := 0.0; var turn := 0.0; var smoke := 0.0; var strokes := 0; var fallen := 0; var steam := 0.0; var torch := SpotLight3D.new(); var pot: Node3D; var vessels := {}; var wisp := 0.0; var damp := 0.0; var rod := FishView.new(); var rings := WaterRings.new(); var cuts := ChopView.new(); var saw := SawView.new(); ## the ring, the notch and the pieces

func _ready() -> void:
	cuts.game = game; add_child(cuts); saw.game = game; add_child(saw); rod.game = game; rod.rings = rings; rings.game = game; add_child(rings); add_child(rod)
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES)
	for i in 2:
		var d := Vector3(cos(i * PI / 2 + .5), 0, sin(i * PI / 2 + .5)) * .46
		for v in [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]: st.set_uv(Vector2(v[0] * .5 + .5, v[1])); st.add_vertex(d * v[0] + Vector3(0, v[1] * 1.05, 0))
	var card := st.commit(); var grain: Texture2D = World.maps.noise; var bead := CylinderMesh.new(); bead.top_radius = .047; bead.bottom_radius = .062; bead.height = .13; bead.radial_segments = 7; bead.rings = 0
	for i in FLAMES:
		var f := MeshInstance3D.new(); f.mesh = card; var m := ShaderMaterial.new(); m.shader = load("res://shaders/flame.gdshader"); m.set_shader_parameter("grain", grain); m.set_shader_parameter("seed", i * .37); f.material_override = m; tongues.append(f)
		var g := MeshInstance3D.new(); g.mesh = bead; g.material_override = m.duplicate(); var hot := StandardMaterial3D.new(); hot.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; hot.albedo_color = Color("ffd48a"); g.material_override = hot; glass.append(g)
	var jet := CylinderMesh.new(); jet.top_radius = .034; jet.bottom_radius = .052; jet.height = .022; jet.radial_segments = 10; jet.rings = 0; jet.cap_bottom = false; ring.mesh = jet; var blue := StandardMaterial3D.new(); blue.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED; blue.albedo_color = Color("6fb4ff"); ring.material_override = blue; ring.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; ring.visible = false; add_child(ring)
	for o in tongues + glass: o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF; o.visible = false; add_child(o)
	add_child(held); torch.light_color = Color("fff3d6"); torch.spot_range = 34; torch.spot_angle = 24; torch.spot_attenuation = 1.1; torch.spot_angle_attenuation = .7; torch.visible = false; add_child(torch)

func _late() -> void: # the scenery is ready only after the game
	axe = game.scenery.loose("axe"); axe.visible = false; add_child(axe); chair = game.scenery.loose("camp_chair"); chair.visible = false; add_child(chair); pot = game.tools._one("pot"); for id: String in Kitchen.SIZE: if id != "pot": vessels[id] = game.tools._one(id)
	var p: Array = game.scenery.shapes.firewood[0]
	var mm := MultiMesh.new(); mm.transform_format = MultiMesh.TRANSFORM_3D; mm.use_custom_data = true; mm.mesh = p[0]; mm.instance_count = Camp.ROOF.max
	for i in mm.instance_count: var c := i % 4; var r := i / 4; mm.set_instance_transform(i, Transform3D(Basis.from_euler(Vector3(i * 1.3, (i * 3 % 5 - 2) * .018, 0)), Vector3((i * 7 % 5 - 2) * .012, 1.305 + r * .118, -.09 - c * .128 + (r % 2) * .012))); mm.set_instance_custom_data(i, Color.WHITE)
	stack.multimesh = mm; stack.material_override = p[1]; stack.visible = false; stack.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON; game.view.add_child(stack)

## Pieces lying across the forearms, three to a row.
const LAID := {wood = ["firewood", .118, .108], brush = ["pickup_brush", .1, .07], metal = ["pickup_metal", .062, .055]}
func _bundle(h: Dictionary) -> void:
	var l: Array = LAID[h.of]; var one := game.scenery.loose(l[0])
	for i in int(h.n): var o := one if i == 0 else one.duplicate(); var row := i / 3; o.transform = Transform3D(Basis.from_euler(Vector3(i * 1.3 if h.of == "wood" else 0.0, (i * 3 % 5 - 2) * .025, 0)), Vector3((i * 7 % 5 - 2) * .016, row * l[2], (i % 3 - 1 + row * .5) * l[1])); held.add_child(o)

## Haft angle: held ready, a short draw back, down into the wood; a stroke that slides off springs back.
static func stroke(s: Dictionary, time: float) -> float:
	var ready := .1 + sin(time * 2.2) * .02; if not s: return ready
	var t: float = s.t; var q := Chop.SWING
	if t < .08: return ready - .42 * smoothstep(0, .08, t)
	if t < q.hit: return ready - .42 + (1.87 - ready) * pow((t - .08) / (q.hit - .08), 1.7)
	if s.clean: return lerpf(1.45, ready, smoothstep(q.held, q.time, t))
	return 1.45 - smoothstep(q.hit, .36, t) if t < .36 else lerpf(.45, ready, smoothstep(.36, q.time + .3, t))
static func lean(t: float) -> float: return minf(1, pow(t / (Chop.SWING.fall * .86), 2.7))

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
	# Wet gear by a fire steams as it dries (climate.gd): a wisp off one piece at a time.
	var steamy := c.kit.filter(func(t: Dictionary) -> bool: return t.get("steam", false))
	if steamy: damp += dt * minf(3, steamy.size()) * 1.2
	while steamy and damp > 1: damp -= 1; var t: Dictionary = steamy.pick_random(); game.fx._puff(1, Vector3(t.x + randf_range(-.3, .3) * t.w, t.y + t.h * .85, t.z + randf_range(-.3, .3) * t.d), Vector3.UP, Vector3.ZERO, dt, [.3, .92, .07, .07, .17, 1.7, .12])
	# The pot on two stones of the ring, steaming before it boils.
	var over := c.fires.filter(func(f: Dictionary) -> bool: return f.has("pot")); pot.visible = over.size() > 0
	if over:
		var f: Dictionary = over[0]; var hot := clampf((f.pot / Camp.WATER.boil - .45) / .55, 0, 1); var b := Basis(Vector3.UP, f.site.yaw); pot.transform = Transform3D(b * Basis(Vector3.BACK, sin(now * 31) * .008 if hot >= 1 and f.lit else 0.0), Vector3(f.x, f.y, f.z) + b * Vector3(.36, .3, .34)); steam += dt * 4 * hot
		while steam > 1: steam -= 1; game.fx._puff(1, pot.position + Vector3(0, .24, 0), Vector3.UP, Vector3.ZERO, dt, [.4, .8, .05, .08, .14, 1.5, .3])
	# The camp stove: its flame, and the pot on its ring when no fire has it.
	ring.visible = false
	for s in c.kit:
		if s.id != "camp_stove" or not (s.lit or s.has("pot")): continue
		var at := Outfit.world(s, Outfit.BURNER)
		if s.has("pot") and not pot.visible:
			var hot := clampf((s.pot / Camp.WATER.boil - .45) / .55, 0, 1) if s.lit else 0.0; pot.visible = true; pot.transform = Transform3D(Basis(Vector3.UP, s.yaw) * Basis(Vector3.BACK, sin(now * 31) * .008 if hot >= 1 else 0.0), at + Vector3(0, .012, 0)); steam += dt * 4 * hot
			while steam > 1: steam -= 1; game.fx._puff(1, pot.position + Vector3(0, .24, 0), Vector3.UP, Vector3.ZERO, dt, [.4, .8, .05, .08, .14, 1.5, .3])
		if s.lit and (not ring.visible or eye.distance_squared_to(at) < eye.distance_squared_to(ring.position)): ring.visible = true; ring.position = at + Vector3(0, .014, 0); ring.scale = Vector3.ONE * (1 + .07 * sin(now * 23))
	# What brews: its own pot on the ring or on the stones of the fire, steaming more as it nears.
	for v: Node3D in vessels.values(): v.visible = false
	for h: Dictionary in Kitchen.heats(c):
		if not h.has("brew"): continue
		var m: Array = Kitchen.MENU[h.brew.of]; var id: String = Kitchen.POTS[m[1]]; var n: Node3D = pot if id == "pot" else vessels[id]; if n.visible: continue
		var fire := h.has("fuel"); var done := Kitchen.ready(h); var hot := clampf((h.brew.t / m[4] - .3) / .7, 0, 1) if h.lit or done else 0.0; var turn_: float = h.site.yaw if fire else h.yaw
		var at := Vector3(h.x, h.y, h.z) + Basis(Vector3.UP, turn_) * (Vector3(.2, .36, .19) if id in ["grill_grate", "fry_pan"] else Vector3(.36, .3, .34)) if fire else Outfit.world(h, Outfit.BURNER) + Vector3(0, .012, 0)
		n.visible = true; n.transform = Transform3D(Basis(Vector3.UP, turn_ + .5) * Basis(Vector3.BACK, sin(now * 31) * .006 if done and h.lit else 0.0) * Basis.from_scale(Kitchen.SIZE[id]), at); steam += dt * 7 * hot
		while steam > 1: steam -= 1; game.fx._puff(1, at + Vector3(0, Kitchen.SIZE[id].y * (1.0 if id != "pot" else .24) + .03, 0), Vector3.UP, Vector3.ZERO, dt, [.3, .95, .3, .05, .15, 1.7, .08])
	var lamps := c.things.placed.filter(func(s: Dictionary) -> bool: return s.id in ["oil_lantern", "lantern_post"] and s.lit); for s in c.things.live.values(): if s.lit and s.id == "oil_lantern" and not c.things.taken.has(s.key): lamps.append(s)
	var hand := c.hand if w else {}; kick *= exp(-dt * 11); turn = game.yaw if not w else turn; sway += (clampf(angle_difference(turn, game.yaw) * 2.2, -.12, .12) - sway) * (1 - exp(-dt * 9)); turn = game.yaw
	for i in FLAMES:
		glass[i].visible = i < lamps.size()
		if i < lamps.size(): var s: Dictionary = lamps[i]; var arm: float = s.w * .4 if s.id == "lantern_post" else 0.0; var p := Vector3(s.x + cos(s.yaw) * arm, s.y + s.h * (.775 if arm else .45), s.z - sin(s.yaw) * arm); glass[i].position = p; if eye.distance_to(p) < best: best = eye.distance_to(p); light = p + Vector3(0, .15, 0); power = 5 + sin(now * 9) * .2
	# In the hands.
	if hand != shown:
		var more: bool = hand.get("id", "") == "armful" and shown.get("id", "") == "armful"; var same: bool = hand.get("id", "") == shown.get("id", "") and Outfit.KIT.has(hand.get("id", "")) and hand.merged({turn = 0.0}, true) == shown.merged({turn = 0.0}, true); shown = hand.duplicate()
		if not same: # turned in the hand, it is still the same piece
			refused = false; lift = .7 if more else 0.0; for o in held.get_children(): o.queue_free()
			if hand and hand.id == "armful": _bundle(hand)
			elif hand and hand.id != "jerrycan": held.add_child(game.scenery.loose(hand.id, hand.tint)) # the can is fuel_view.gd's
	# The bulb under a camper's roof: for whoever is inside, or when nothing nearer burns.
	if c.cabin_lit and Cars.at.lamp != Vector3.ZERO: var q: Vector3 = game.view.global_transform * Cars.at.lamp; var far := eye.distance_to(q); if c.den.get("id", "") == "berth" or far < best: best = far; light = q; power = 2.2
	held.visible = not hand.is_empty(); lift = minf(1, lift + dt * 3.4); var up := 1 - pow(1 - lift, 3); var g := game.gait
	if hand:
		var arms: bool = hand.id == "armful"; var stone := Things.kind(hand) == "stone"; var size := Vector3(hand.w, hand.h, hand.d)
		if Outfit.KIT.has(hand.id) and hand.id != "oil_lantern": # camp gear waits where it would stand, a hand's breadth off the ground, and reddens where it may not
			var q := Outfit.aim(c, eye, game.yaw, game.pitch); var no: bool = c.setting.get("why", "") != ""; held.transform = Transform3D(Basis(Vector3.UP, q.yaw) * Basis.from_scale(size), Vector3(q.x, q.y + .04 + .012 * sin(now * 3) + (1 - up) * .2, q.z))
			if no != refused: refused = no; for o in held.find_children("*", "MeshInstance3D", true, false): var m: ShaderMaterial = o.material_override; if not o.has_meta("c"): o.set_meta("c", m.get_shader_parameter("color")); m.set_shader_parameter("color", o.get_meta("c") * (Vector3(1.5, .5, .45) if no else Vector3.ONE))
		elif stone and Things.kg(hand) >= Things.LIFT.hand: # too heavy to carry: it rolls along in front of the feet
			var r: float = .75 + maxf(hand.w, hand.d) / 2; var x := eye.x + sin(game.yaw) * r; var z := eye.z + cos(game.yaw) * r; held.transform = Transform3D(Basis.from_euler(Vector3(sin(g.x * 40) * .05, hand.yaw, sin(g.y * 30) * .05)) * Basis.from_scale(size), Vector3(x, World.height(x, z) - hand.h * .08, z))
		elif Kitchen.SERVE.has(hand.id): # a cup rests low at the right and comes up to the mouth for each sip; a plate stays in the lap
			var r := Kitchen.raise(c); var cup: bool = Kitchen.SERVE[hand.id][5]; var p := Vector3(.27 - r * .25, -.34 + r * .15, -.56 + r * .1) if cup else Vector3(.1, -.315 + r * .04, -.6); p.x -= sway * .3 + g.x; p.y += g.y * .8 - (1 - up) * .4
			held.transform = view * Transform3D(Basis.from_euler(Vector3((r * .7 if cup else .32 + r * .1) + g.y * .5, -.6 if cup else .3, sway * .5 + g.x)) * Basis.from_scale(size), p)
			if hand.warm: wisp += dt * (6.0 if cup else 3.5)
			while wisp > 1: wisp -= 1; game.fx._puff(1, view * (p + Vector3(0, hand.h + .015, 0)), Vector3.UP, Vector3.ZERO, dt, [.14, .97, .4, .028, .075, 1.3, .025])
		else:
			var lamp: bool = hand.id == "oil_lantern"; var full: bool = hand.id == "pot"; var p := Vector3(-sway * .3, -.47, -.52) if full else Vector3(.36, -.42, -.74) if lamp else Vector3(0, -.3 - hand.h * .5, -.72 - hand.d * .45) if stone else Vector3(-sway * .2, -.5, -.66) if arms else Vector3(.02, -.98, -1); p.x -= sway * .35 + g.x * 1.2; p.y += g.y * .9 - (1 - up) * .5
			var e := Vector3(.05 + g.y * .8, 0, sway * .5 + g.x * 1.5) if full else Vector3(g.y * 1.6, .35, sway * 1.5 + g.x * 3) if lamp else Vector3(.25, hand.yaw, sway * .4) if stone else Vector3(.12 + g.y * .6, .06, .05 + sway * .4 + g.x) if arms else Vector3(.15, PI + .12, sway * .4)
			held.transform = view * Transform3D(Basis.from_euler(e) * Basis.from_scale(size), p)
			if lamp and hand.lit: light = view * (p + Vector3(0, .25, -.05)); power = 5 + sin(now * 9) * .2; glass[0].visible = true; glass[0].global_position = view * (p + Vector3(0, hand.h * .45, 0))
	game.fx.warm = lit.size() > 0 and light != Vector3.INF and power > 5.5
	game.fx.borrow = light; game.fx.power = power
	torch.visible = w != null and c.torch_on; if torch.visible: torch.global_transform = view.translated_local(Vector3(.22, -.25, 0)); torch.light_energy = 9 / PI * Day.gain * clampf(.35 + c.charge / 40, 0, 1)
	stack.visible = c.roof > 0; stack.position = Cars.at.load + (Vector3(0, -.025, -.62) if Cars.id == Cars.FIRST else Vector3.ZERO); stack.multimesh.visible_instance_count = c.roof
	chair.visible = game.tail > .03 and c.trunk.count("chair") > 0; if chair.visible: chair.global_transform = game.view.global_transform * Transform3D(Basis(Vector3.UP, -1.2) * Basis.from_scale(Vector3(.5, .62, .34)), Cars.at.chair)
	# The axe, its chips and trees on their way down.
	axe.visible = w != null and c.work != null and c.work.job != "nail" and not c.work is Saw
	if axe.visible:
		var job := c.work.job; var hit := c.work.stroke; var a := stroke(hit, c.work.time); var down := maxf(0, (a + .25) / 1.8); var rise := minf(1, c.work.time / .25)
		var slip: float = sin(minf(1, (hit.t - Chop.SWING.hit) / .4) * PI) * .5 if hit and not hit.clean and hit.landed else 0.0
		axe.transform = view * Transform3D(Basis(Vector3.BACK, {fell = -.95, limb = -.4, split = -.12}[job] - slip) * Basis(Vector3.RIGHT, -a), Vector3((.34 if job == "fell" else .27) - down * .17, -.27 - down * .1 - (1 - rise) * .6, -.72)) * Transform3D(Basis(Vector3.UP, Vector3.BACK, Vector3.RIGHT), Vector3.ZERO)
	for s in c.struck:
		if s.job == "nail": # a nail gives no chips, only dust from the board
			kick = -.012 if s.clean else -.006; game.sound.shot("peg" if s.clean else "glance", .8 if s.clean else .55, randf_range(.95, 1.05), "Bed")
			if s.clean: game.fx.leaves(s.at + Vector3(0, .05, 0), [0xc9a676, 0xa98556], Vector3.ZERO, .12)
			continue
		if s.saw: # the engine is heard, the sawdust seen already
			if s.creak: game.sound.shot("creak", .85, randf_range(.95, 1.05), "Bed")
			if s.job != "split": game.fx.leaves(s.at + Vector3(0, 3 if s.job == "fell" else .3, 0), [0x5d6f3c, 0x7b8a4a, 0x4f5e3b], Vector3.ZERO, 1.6 if s.job == "fell" else .7)
			continue
		var say := "best" if s.best else "chop" if s.clean else "glance"; var v := randf_range(.95, 1.05); kick = -.03 if s.best else -.021 if s.clean else -.009; var to := Vector3(game.place().x - s.at.x, 0, game.place().z - s.at.z).normalized()
		game.sound.shot("glance" if say == "glance" else "chop%d" % (randi() % 5), .75 if say == "glance" else 1.25 if s.best else 1.05, v * (.92 if s.best else 1.0), "Bed")
		if s.best: game.sound.shot("crack", .7, v, "Bed")
		if s.creak: game.sound.shot("creak", .85, v, "Bed")
		game.fx.leaves(s.at + to * (.3 if s.job == "fell" else .05), [0xd7b27c, 0xb98a56, 0x8a6340], to * 7, (.62 if s.best else .44) if s.clean else .14)
		if s.clean and s.job == "fell": game.fx.leaves(s.at + Vector3(0, 3, 0), [0x5d6f3c, 0x7b8a4a], Vector3.ZERO, 1.6)
		if s.clean and s.job == "limb": game.fx.leaves(s.at + Vector3(0, .3, 0), [0x4f5e3b, 0x5f6d41], Vector3.ZERO, .7)
	c.struck.clear()
	# The ground shakes: needles, bark and earth along the whole trunk.
	for f in c.landed:
		var s: Dictionary = f.site; kick = -.05 * maxf(.2, 1 - Vector2(eye.x - s.x, eye.z - s.z).length() / 30); Input.vibrate_handheld(90, .7); var leaf: bool = s.id in ["birch", "birch_bent", "oak"]
		for i in 7: var u: float = 1 + i * minf(1.7, s.h * .12); var x: float = s.x + f.dx * u; var z: float = s.z + f.dz * u; game.fx.leaves(Vector3(x, World.height(x, z) + .5, z), [0x6a773f, 0x828a4d, 0x6b5540] if leaf else [0x4f5e3b, 0x5f6d41, 0x6b5540], Vector3(f.dx, 0, f.dz) * 3, 1.7 if i > 3 else 1.1)
	c.landed.clear(); cuts.update(dt); saw.update(dt, cuts.trunk); rod.update(dt); rings.update(dt)
	for s in c.sounds: if SAY.has(s): game.sound.shot(SAY[s][0], SAY[s][1], SAY[s][2] * randf_range(.95, 1.05), "Bed")
	c.sounds.clear()
	for f in c.falls:
		var s: Dictionary = f.site
		if not trees.has(s.key): var n := game.scenery.loose(s.id, s.tint); add_child(n); trees[s.key] = [n, f]; game.sound.shot("timber", 1.2, 1.0, "Bed"); for o in n.get_children(): o.cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_ON
		var k := lean(f.t); trees[s.key][0].transform = Transform3D(Basis(Vector3(f.dz, 0, -f.dx), k * 1.5) * Basis(Vector3.UP, s.yaw) * Basis.from_scale(Vector3(s.w, s.h, s.d)), Vector3(s.x, s.y + .25 * k, s.z))
	for k in trees.keys(): if not c.falls.has(trees[k][1]): trees[k][0].queue_free(); trees.erase(k)
