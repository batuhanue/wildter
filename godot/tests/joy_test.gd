extends Node
## A controller from its buttons to what the game does, the marks on things, and both maps against the picture itself:
## what lies to the right has to be drawn to the right.
## godot --headless --path godot res://tests/joy_test.tscn
var bad := 0; var n := 0; var g: Game; var hud: Hud; var joy: Joy
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func show_(k := 6) -> void: for i in k: await get_tree().process_frame
func button(b: int, yes: bool) -> void: var e := InputEventJoypadButton.new(); e.button_index = b as JoyButton; e.pressed = yes; Input.parse_input_event(e); await show_(2); await wait(2)
func tap(b: int) -> void: await button(b, true); await button(b, false)
func axis(a: int, v: float) -> void: var e := InputEventJoypadMotion.new(); e.axis = a as JoyAxis; e.axis_value = v; Input.parse_input_event(e); await show_(2); await wait(2)
func find(main: Node, t: Variant) -> Node:
	for o in main.find_children("*", "", true, false): if is_instance_of(o, t): return o
	return null

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); var main: Node3D = load("res://main.tscn").instantiate(); add_child(main); g = main.game; hud = main.hud; await wait(5)
	joy = find(main, Joy); var menu: Menu = find(main, Menu); var chart: BigMap = find(main, BigMap)
	# The first screen: something is chosen at once, and A starts the game.
	await axis(JOY_AXIS_LEFT_Y, .1); await tap(JOY_BUTTON_DPAD_DOWN); await show_(4); var f := get_viewport().gui_get_focus_owner(); check("menüde seçim var", joy.on and f is Button and menu.is_ancestor_of(f)); for b in menu.find_children("*", "Button", true, false): if b.text == "Oyuna başla": b.grab_focus()
	await tap(JOY_BUTTON_A); await show_(4); check("A oyunu başlatır", not menu.visible and not g.frozen); check("prolog araçsız başlar", Prologue.on(g) and g.cinema.on and not g.near_truck())
	g.cinema.skip(); g.cinema.clock = 1; g.cinema.skip(); await wait(60); g.camp.hangar.own("wildter"); g.story.start("camligol"); g.leave_walk(); g.reset(Vector3(NAN, 0, 0)); g.go_home(); await wait(20) # past the prologue (prologue_test.gd)
	# --- Driving ---
	if g.walker: g.leave_walk(); await wait(5)
	check("dokunma düğmeleri çekilir", not hud.pads.gas.visible and not hud.wheel.visible and hud.gate.visible); g.phase = "RUNNING"; g.truck.handbrake = false
	await axis(JOY_AXIS_TRIGGER_RIGHT, .8); await wait(20); check("RT gaz %.2f" % g.truck.throttle, g.truck.throttle > .5 and g.truck.throttle < .95); await axis(JOY_AXIS_TRIGGER_RIGHT, 0); await wait(20); check("RT bırakılır", g.truck.throttle < .05)
	await axis(JOY_AXIS_TRIGGER_LEFT, 1); check("LT fren", g.truck.brake_in > .9); await axis(JOY_AXIS_TRIGGER_LEFT, 0); check("LT bırakılır", g.truck.brake_in < .05)
	await axis(JOY_AXIS_LEFT_X, 1); check("çubuk sağa", g.wheel < -.9); await axis(JOY_AXIS_LEFT_X, -1); check("çubuk sola", g.wheel > .9); await axis(JOY_AXIS_LEFT_X, .05); check("ölü bölge", is_nan(g.wheel))
	for q in [[JOY_BUTTON_DPAD_UP, "2H"], [JOY_BUTTON_DPAD_DOWN, "4H"], [JOY_BUTTON_DPAD_RIGHT, "reverse"], [JOY_BUTTON_DPAD_LEFT, "4H"], [JOY_BUTTON_DPAD_DOWN, "4L"], [JOY_BUTTON_DPAD_RIGHT, "reverse"], [JOY_BUTTON_DPAD_UP, "4H"]]: await tap(q[0]); check("kol %s: %s" % [q[1], g.lever()], g.lever() == q[1])
	await tap(JOY_BUTTON_DPAD_RIGHT); await axis(JOY_AXIS_TRIGGER_RIGHT, 1); await wait(20); check("R'de RT geri gider", g.truck.throttle < -.5); await axis(JOY_AXIS_TRIGGER_RIGHT, 0); await tap(JOY_BUTTON_DPAD_UP)
	await tap(JOY_BUTTON_B); check("B el freni", g.truck.handbrake); await tap(JOY_BUTTON_LEFT_SHOULDER); check("LB kilit", g.truck.box.lock_rear); await tap(JOY_BUTTON_LEFT_SHOULDER); await tap(JOY_BUTTON_LEFT_SHOULDER)
	var lamp := g.lamps_on(); await tap(JOY_BUTTON_LEFT_STICK); check("L3 far", g.lamps_on() != lamp); var mode := g.mode; await tap(JOY_BUTTON_BACK); check("View kamera", g.mode != mode); g.mode = 0
	# --- Both maps against the picture ---
	await wait(60)
	for turn: float in [0.0, 1.3, PI, -1.9]:
		for afoot in [false, true]:
			g.leave_walk(); g.reset(Vector3(-40, 0, 330), turn); await wait(20)
			if afoot: g.stand(g.truck.global_position + Vector3(3, 1, 0), turn); g.yaw = turn; await wait(10)
			else: g.yaw = 0
			for i in 40: await get_tree().process_frame
			var fwd := -g.cam.global_basis.z; fwd.y = 0; fwd = fwd.normalized(); var side := fwd.cross(Vector3.UP); var p := g.focus
			for s in [-1, 1]:
				var q: Vector3 = p + fwd * 60 + side * 40 * s; q.y = p.y; g.mark = q; hud.marked = Vector3.INF; await show_(3)
				var there := g.cam.unproject_position(q).x - hud.size.x * .5; var c := hud.marks.size * Vector2(.5, .58); check("küçük harita %.1f %s %d: ekranda %.0f, haritada %s" % [turn, afoot, s, there, hud.marks.pin], signf(there) == signf(hud.marks.pin.x) and hud.marks.pin.y < 0)
				chart.open(); chart.settle(); var m := chart.on_screen(Vector2(q.x, q.z)) - chart.on_screen(Vector2(p.x, p.z)); check("büyük harita %.1f %s %d: %s" % [turn, afoot, s, m], signf(there) == signf(m.x) and m.y < 0); chart.close(); await show_(2)
	g.mark = Vector3.INF; g.leave_walk(); g.reset(Vector3(g.HOME.truck[0], 0, g.HOME.truck[1]), g.HOME.truck[2]); await wait(30)
	# A line that starts beside the player, never behind for the sake of a point of the road.
	var worst := 1.0; var net := Route.net()
	for i in range(0, net.p.size() - 1, 97):
		if not net.links[i]: continue
		var a := net.p[i].lerp(net.p[net.links[i][0]], .45); var way := net.route(Vector3(a.x, 0, a.y), Vector3(103, 0, 40)); if way.points.size() < 6: continue
		var u: Vector2 = way.points[2] - way.points[1]; var v: Vector2 = way.points[1] - way.points[0]; if u.length() > .5 and v.length() > 1.5: worst = minf(worst, u.normalized().dot(v.normalized()))
	print("yolun en keskin başlangıcı ", worst); check("yol geri dönerek başlamaz %.2f" % worst, worst > -.5)
	# --- Big map with the controller ---
	await button(JOY_BUTTON_BACK, true); await get_tree().create_timer(.7).timeout; await button(JOY_BUTTON_BACK, false); check("View basılı: harita", chart.visible); chart.settle(); var at := chart.at; var up := chart.on_screen(at); await axis(JOY_AXIS_LEFT_X, 1); await get_tree().create_timer(.3).timeout; await axis(JOY_AXIS_LEFT_X, 0)
	check("harita sağa kayar", chart.on_screen(at).x < up.x - 20); await tap(JOY_BUTTON_A); check("A işaret koyar", g.mark != Vector3.INF); await tap(JOY_BUTTON_X); check("X işareti kaldırır", g.mark == Vector3.INF); await tap(JOY_BUTTON_B); check("B kapatır", not chart.visible)
	# --- On foot ---
	g.truck.handbrake = true; await wait(30); await tap(JOY_BUTTON_Y); await wait(5); check("Y iner", g.walker != null); check("düğme yazısı", hud.prompts.keys)
	var from := g.place(); await axis(JOY_AXIS_LEFT_Y, -1); await wait(50); await axis(JOY_AXIS_LEFT_Y, 0); check("çubuk yürütür %.1f" % from.distance_to(g.place()), from.distance_to(g.place()) > .6)
	var yaw := g.yaw; await axis(JOY_AXIS_RIGHT_X, 1); await get_tree().create_timer(.3).timeout; await axis(JOY_AXIS_RIGHT_X, 0); check("sağ çubuk sağa bakar", angle_difference(yaw, g.yaw) < -.1)
	await axis(JOY_AXIS_LEFT_Y, -1); await tap(JOY_BUTTON_LEFT_STICK); check("L3 koşar", g.sprint); await axis(JOY_AXIS_LEFT_Y, 0); await show_(4); check("durunca biter", not g.sprint)
	g.camp.bag.add("wood", 2); await tap(JOY_BUTTON_RIGHT_SHOULDER); await show_(4); check("RB çanta", hud.story.strip.visible); var sel := hud.story.sel; await tap(JOY_BUTTON_DPAD_RIGHT); check("çantada gezinir", hud.story.sel != sel or hud.story.ids.size() < 2); await tap(JOY_BUTTON_B); check("B çantayı kapatır", not hud.story.strip.visible)
	await tap(JOY_BUTTON_DPAD_UP); check("görev listesi", hud.story.list.visible); await tap(JOY_BUTTON_B); check("liste kapanır", not hud.story.list.visible)
	# Marks on the things themselves: a stick two steps away has its icon, looked at it has its words, a finger on them takes it.
	var c := g.camp; c.bag.clear(); c.hand = {}; g.leave_walk(); g.stand(Vector3(g.HOME.x, World.height(g.HOME.x, g.HOME.z) + .1, g.HOME.z), 0); await wait(10); var me := g.place(); c.finds = c.finds.filter(func(q: Dictionary) -> bool: return Vector2(q.x - me.x, q.z - me.z).length() > 7); c._find("metal", me.x + .2, me.z + 3.6, 0); g.yaw = 0; g.pitch = -.3; await wait(26); await show_(30)
	check("uzaktaki borunun ikonu %s" % [g.about.map(func(m: Dictionary) -> String: return m.kind)], hud.prompts.marks.any(func(m: Dictionary) -> bool: return m.kind == "find" and not m.main)); check("en çok altı ikon", hud.prompts.marks.filter(func(m: Dictionary) -> bool: return m.want > 0).size() <= Prompts.MOST)
	var it: Dictionary = c.finds[-1]; it.x = me.x; it.z = me.z + 1.5; it.y = World.height(it.x, it.z); g.pitch = -.7; await wait(26); await show_(40); check("bakınca eylemi açılır %s" % [hud.prompts.rows], g.aim.get("kind", "") == "find" and hud.prompts.rows.has("act"))
	if hud.prompts.rows.has("act"):
		var p: Vector2 = (hud.prompts.rows.act as Rect2).get_center(); for yes in [true, false]: var e := InputEventScreenTouch.new(); e.position = p; e.pressed = yes; Input.parse_input_event(e.xformed_by(get_viewport().get_final_transform())); await show_(2); await wait(2)
		check("nesneye dokununca alınır", c.bag.count("metal") == 1)
	check("dokununca dokunma düğmeleri döner", not joy.on and hud.knob.visible)
	print("joy_test: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
