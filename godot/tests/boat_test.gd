extends Node
## The rowing boat: the same strokes as the web game's for the same hand, boarding at the pier, a line in the deep, the
## shore, a boat on the bank pushed off, a save made on the water. And the radio's words about the sky.
## godot --headless --path godot --fixed-fps 60 res://tests/boat_test.tscn
var bad := 0; var n := 0; var g: Game; var c: Camp; var said := ""
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
const RADIO := [[1,370,"14:30 sularında yağmur"],[1,790,"14:30 sularında yağmur"],[1,1210,"yarına kadar yağmur yok"],[2,370,"yarın 03:30 sularında fırtına"],[2,790,"yarın 03:30 sularında fırtına"],[2,1210,"yarın 03:30 sularında fırtına"],[3,370,"yağmur 07:00 gibi diner"],[3,790,"yarın 05:00 sularında hafif yağmur"],[3,1210,"yarın 05:00 sularında hafif yağmur"],[4,370,"yağmur 08:30 gibi diner"],[4,790,"14:30 sularında yağmur"],[4,1210,"yarın 16:00 sularında fırtına"],[5,370,"16:00 sularında fırtına"],[5,790,"16:00 sularında fırtına"],[5,1210,"yarına kadar yağmur yok"],[6,370,"yarın 03:00 sularında fırtına"],[6,790,"yarın 03:00 sularında fırtına"],[6,1210,"yarın 03:00 sularında fırtına"],[7,370,"yarın 04:30 sularında fırtına"],[7,790,"yarın 04:30 sularında fırtına"],[7,1210,"yarın 04:30 sularında fırtına"],[8,370,"yağmur 08:30 gibi diner"],[8,790,"14:00 sularında yağmur"],[8,1210,"yarın 16:00 sularında fırtına"],[9,370,"16:00 sularında fırtına"],[9,790,"16:00 sularında fırtına"],[9,1210,"yarın 17:00 sularında hafif yağmur"]]
const TRACE := [[0.576140283,1.325718542,0.318370235,1.477610357,0.111828234,0.012980458,0.322222222,0.026270295,0.005690216],[1.855124467,4.293832713,0.343909992,1.836241914,0.123308414,0.012019407,0.655555556,0.005490033,-0.012717676],[3.406505925,7.771093807,0.365896316,1.761908459,0.118900999,0.010009399,0.988888889,0.012323437,-0.003315685],[5.131572739,11.5235013,0.384042797,2.372765661,0.110430847,0.008189152,0.322222222,0.029295899,0.011412471],[7.009555979,15.602130785,0.203224217,2.002455585,0.432814044,-0.159393532,0.948238482,0.002129373,0.022960644],[8.008636641,19.912680665,-0.372343306,2.102627918,0.806653721,-0.354599204,0.574254743,0.028448594,0.021140394],[6.927797586,23.711401383,-1.038101154,1.744532761,0.805049388,-0.355584178,0.200271003,0.013694643,0.023328024],[3.9741329,25.836522225,-1.773768482,1.408124145,0.763589044,-0.325868968,0.826287263,0.001527955,0.044479649],[2.748275277,26.497249064,-2.128568773,-0.190424903,0.309592437,-0.080928169,0.159620596,0.004817037,-0.007416148],[4.023798087,27.876736466,-2.147525811,-1.540879228,0.197845767,0.049156367,0.49295393,-0.022038607,-0.000025883],[6.658470789,29.953482372,-2.035601094,-1.76062194,0.305014599,0.059638763,0.826287263,-0.012410435,0.01754864],[9.952885193,32.10415009,-1.894787962,-1.957022454,0.404691158,0.067748997,0.159620596,-0.006210502,0.007853574],[13.067457249,33.830271425,-1.803914227,-1.412670657,0.394400583,0.017190458,0,-0.015235222,-0.01068112],[15.283106869,35.08472506,-1.79305326,-1.068272548,0.340142572,-0.001289089,0,-0.006117433,0.001089273],[17.016588311,36.150002822,-1.798630689,-0.876483614,0.316481823,-0.003050985,0,0.000727852,0.011682284],[18.451747474,37.129297537,-1.803125093,-0.753428686,0.311465973,-0.001327984,0,-0.012665678,-0.005177856]] ## x z yaw v s w phase pitch roll, every two seconds (rowing.ts)
func boats(x: float, z: float, r: float) -> Array: return c.things.near(x, z, r).filter(func(s: Dictionary) -> bool: return Things.kind(s) == "boat")
func steer(forward: float, turn := 0.0) -> void: g.stick = Vector2(turn, -forward)

func _ready() -> void:
	for q in RADIO: check("radyo %d. gün %d: %s" % [q[0], q[1], Weather.forecast(q[0], q[1])], Weather.forecast(q[0], q[1]) == q[2])
	# Eight seconds each of rowing, a turn, backing and drifting on open water that runs a little.
	var b := Rowing.new(0, 0, .3)
	b.level = func(_x: float, _z: float) -> float: return 0.0
	b.bed = func(_x: float, _z: float) -> float: return -3.0
	b.flow = func(_x: float, z: float) -> Vector2: return Vector2(.2, .01 * z)
	for i in TRACE.size():
		var hand: Array = [[1.0, 0.0, false], [1.0, .5, true], [-1.0, -.2, false], [0.0, 0.0, false]][i / 4 % 4]
		for k in 120: b.step(hand[0], hand[1], hand[2], 1 / 60.0)
		var t: Array = TRACE[i]; var now := [b.x, b.z, b.yaw, b.v, b.s, b.w, b.phase, b.pitch, b.roll]; var off := 0.0; for k in 9: off = maxf(off, absf(now[k] - t[k]))
		check("web ile aynı kürek %d: %s" % [i, off], off < 1e-6)
	var main: Node3D = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; g.said.connect(func(t: String, _s: float) -> void: said = t); await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	var site: Dictionary = c.things.all("boat").filter(func(s: Dictionary) -> bool: return absf(s.x - 57.7) < 2 and World.water_level(s.x, s.z) > -1e8)[0]
	g.leave_walk(); g.stand(Vector3(55, -.9, site.z), 0); await wait(90); var f := g.walker.global_position
	check("iskele taşıyor %s" % f.y, absf(f.y - (-1.35 + .42)) < .1 and g.walker.grounded)
	var d := Vector3(site.x, site.y + .6, site.z) - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length()); await wait(8)
	check("kayığa bin %s" % [g.aim], g.aim.get("kind") == "boat" and g.aim.e == "Bin"); g.act(); await wait(10)
	check("kayıkta", g.boat.aboard and g.walker.seat != Vector3.INF and boats(site.x, site.z, 1).is_empty()); await get_tree().process_frame; check("kayık, kürekler ve ıskarmozlar çiziliyor", g.boat.oars.visible and g.boat.oars.multimesh.visible_instance_count >= 2 and g.boat.locks.visible and g.boat.body != null and g.boat.body.get_child_count() > 0); check("iskeleye inilebilir", g.aim.get("e") == "Kayıktan in")
	var h := g.boat.hull; var from := Vector2(h.x, h.z); steer(-1); await wait(240); steer(1); await wait(300); check("yol aldı", from.distance_to(Vector2(h.x, h.z)) > .4 or h.speed() > .5)
	# Out in the middle there is nowhere to step out; a line goes in there.
	h.x = 55; h.z = 46; h.v = 0; h.s = 0; h.w = 0; steer(0); await wait(40); check("ortada inilmez", not g.boat.ashore and g.aim.e == ""); g.toggle_seat(); check("yanaş dedi: " + said, said.contains("yanaş") and g.boat.aboard)
	c.bag.add("rod"); await wait(8); check("olta", g.aim.x == "Olta at"); c.alt(g.aim); check("olta elde", c.line != null and c.line.open > .4); await wait(10); steer(1); await wait(20); steer(1); await wait(4); steer(1); await wait(30); check("kürek oltayı kaldırır", c.line == null); steer(0)
	var kept: Array = c.things.snapshot().placed.filter(func(q: Array) -> bool: return q[0] == "rowboat"); check("kayıt kayığı tutuyor", kept.size() == 1 and Vector2(kept[0][1] - h.x, kept[0][3] - h.z).length() < 1)
	# Row to the shore, and out.
	h.yaw = PI; steer(1)
	for i in 3000:
		await wait(1)
		if i > 300 and g.boat.ashore and h.speed() < .6: break
	steer(0); check("kıyıda %s %s" % [h.x, h.z], g.boat.ashore); check("hiç karaya çıkmadı", h.room(h.x, h.z, h.yaw) > -.02); await wait(8); g.act(); check("indi", not g.boat.hull and g.walker.seat == Vector3.INF); await wait(60)
	check("yerinde duruyor", g.walker.global_position.distance_to(Vector3(h.x, g.walker.global_position.y, h.z)) < 4 and boats(h.x, h.z, 2).size() == 1)
	# The one on the bank slides down to the water and can be boarded.
	var dry: Array = c.things.all("boat").filter(func(s: Dictionary) -> bool: return World.water_level(s.x, s.z) < -1e8 and absf(s.x - 50) < 3)
	if dry:
		var s: Dictionary = dry[0]; g.leave_walk(); g.stand(Vector3(s.x + 2.6, World.height(s.x + 2.6, s.z) + .1, s.z), 0); await wait(20); var say := g.boat.sail(s); var goal := g.boat.to; check("itilebiliyor: " + say, goal != Vector2.INF)
		if say == "Su çok uzak": check("yerinde kaldı", boats(s.x, s.z, 1).size() == 1)
		else:
			for i in 800: if g.boat.hull: await wait(1)
			var now: Array = c.things.placed.filter(func(q: Dictionary) -> bool: return Things.kind(q) == "boat" and Vector2(q.x - goal.x, q.z - goal.y).length() < .1); check("suya indi", now.size() == 1 and World.water_level(now[0].x, now[0].z) > -1e8 and absf(now[0].y - (World.water_level(now[0].x, now[0].z) - Rowing.DRAFT)) < .02)
			if now: g.boat.sail(now[0]); await wait(3); check("bindi", g.boat.aboard); g.leave_walk(); check("araca dönünce kayık suda kalır", not g.boat.hull and boats(now[0].x, now[0].z, 2).size() == 1)
	print("boat: %d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
