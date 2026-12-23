extends Node
## The motor saw: the same engine and the same cuts as the web game's for the same hand; the shop, the tank, a tree and a
## log cut with the button held as a player does, and what is drawn and heard of it.
## godot --headless --path godot --fixed-fps 60 res://tests/saw_test.tscn
var bad := 0; var n := 0; var g: Game; var c: Camp; var said := ""
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
const TRACE := [[0.456817068,0.303333333,0.035134152,0,0,0.001598333,-6.391073948],[0.928230261,0,0.479289708,0,0,0.015298333,63.378078666],[0.269278599,1,0,2,0,0.028998333,-34.146767338],[0.891415745,0,0.368213962,2,0,0.042698333,57.929530282],[0.262856144,1,0.908265513,3,0,0.056398333,-35.097290623],[0.890996738,0,0.260586779,4,0,0.070098333,57.867517161],[0.262783647,1,0.793158609,5,0,0.083798333,-35.108020292],[0.890992008,0,0.148344997,6,0,0.097498333,57.866817146],[0.262782828,1,0.678157402,0,0,0.111198333,-35.10814141],[0.080191228,0,0,1,0.416666667,0.116356667,-62.131698312],[0.248315113,1,0.585800198,1,0,0.124848333,-37.249363308],[0.080139597,0,0.875371433,1,0.383333333,0.12959,-62.139339683],[0.253441646,1,0.293118632,0,0,0.138498333,-36.490636442],[0.080294422,0,0.467289179,0,0.466666667,0.144281667,-62.116425585],[0.34215907,1,0.707141155,0,0,0.152148333,-23.3604576],[0.08239225,0,0.022218293,0,0.7,0.160848333,-61.80594706],[0.630419383,0,0.022218293,0,0,0.165798333,19.302068688],[0.275110521,1,0.69809276,0,0,0.179498333,-33.283642936],[0.08053507,0,0.911217858,0,0.533333333,0.186115,-62.080809577],[0.375022853,0.970666667,0.101188531,0,0,0.193148333,-18.496617792],[0.944792724,0,0.208302209,0,0,0.206848333,65.829323127],[0.511794247,0,0.208302209,0,0,0.21284,1.745548576],[0.305540966,0,0.208302209,0,0,0.21404,-28.77993702],[0.268236803,0,0.208302209,0,0,0.21524,-34.300953167]]
## Presses until the engine labours, lets go until it sings again.
func hand(w: Saw) -> bool: return w.rev > .46 or w.bite < .4 if w.down else w.rev > .62 or w.rev < .3
## Cuts at the site until the work is over; how long it took.
func cut(most := 40.0) -> float:
	var t := 0.0
	while c.work and t < most:
		if hand(c.work): g.held.hold = 1.0
		else: g.held.erase("hold")
		await wait(1); t += 1 / 60.0
	g.held.clear(); return t
func face(p: Vector3) -> void: var d := p - g.walker.eye(); g.yaw = atan2(d.x, d.z); g.pitch = atan2(d.y, Vector2(d.x, d.z).length())

func _ready() -> void:
	var tree := {id = "fir", x = 0.0, y = 0.0, z = 0.0, yaw = 0.0, w = 3.0, h = 14.0, d = 3.0}; var log_ := {id = "fallen_log", x = 0.0, y = 0.0, z = 0.0, yaw = 0.0, w = 2.6, h = .5, d = .5}; var s := Saw.new(tree, 5)
	for i in 60 * 24:
		var sec := i / 60.0; s.tired = sec > 14; s.down = floori(sec * 2.5) % 5 < 3 if sec < 8 else sec < 16 or sec > 17 and sec < 20; s.step(1 / 60.0)
		if s.done >= s.need or i == 720: s.next(tree if i < 720 else log_)
		if i % 60 == 59:
			var now := [s.rev, s.bite, s.deep, s.done, s.stuck, s.burnt, s.needle()]; var off := 0.0; for k in 7: off = maxf(off, absf(now[k] - TRACE[i / 60][k]))
			check("web ile aynı motor %d: %s" % [i / 60, off], off < 1e-6)
	for i in 46: var a := SawView.link(i / 46.0); check("bakla kılavuzda %d" % i, absf(a.origin.y) <= SawView.HIGH / 2 and a.origin.x > -.1 and a.origin.x < SawView.LONG)
	var main: Node3D = load("res://main.tscn").instantiate(); add_child(main); g = main.game; c = g.camp; g.said.connect(func(t: String, _s: float) -> void: said = t); await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	# Bought once, with its own fuel beside it.
	g.freight.money = 1100; c.bag.slots.fill(null); check("alındı", g.freight.buy("saw", c.bag, c.trunk).contains("alındı")); check("bir tane yeter", g.freight.buy("saw", c.bag, c.trunk).contains("zaten var")); g.freight.buy("mix", c.bag, c.trunk); check("para %d" % g.freight.money, g.freight.money == 1100 - 950 - 35 and c.bag.count("mix") == 1)
	var best := {}; var near := INF; var home := g.place()
	for q in c.things.all("tree"):
		if q.id != "fir" or q.h < 9 or q.h > 15 or c.things.near(q.x, q.z, 4.5).size() > 1: continue
		var d := Vector2(q.x - home.x, q.z - home.z).length(); var up := absf(World.height(q.x, q.z - 2.2) - World.height(q.x, q.z + 2.2))
		if d > 25 and d < near and up < .5: near = d; best = q
	check("uygun ağaç", not best.is_empty()); g.leave_walk(); g.stand(Vector3(best.x, World.height(best.x, best.z - 1.7), best.z - 1.7), 0); await wait(40); face(Vector3(best.x, best.y + 1.2, best.z)); await wait(8)
	check("ağaç hedefte %s" % [g.aim], g.aim.get("kind") == "chop" and g.aim.e == "Kes"); g.act(); check("testereyle", c.work is Saw); await wait(75); await get_tree().process_frame
	var v: SawView = g.works.saw; var off := Vector2(g.place().x - best.x, g.place().z - best.z).length()
	check("bir adım yaklaştı %.2f" % off, off < Saw.REACH.fell + .3); check("testere ve zincir çiziliyor", v.body != null and v.body.visible and v.chain.visible and v.chain.multimesh.instance_count == 46); check("motor sesi", v.engine.playing); check("balta görünmüyor", not g.works.axe.visible)
	var bar: Vector3 = v.body.global_transform * Vector3(.2, 0, SawView.SIDE); check("kılavuz gövdenin yanında %.2f" % Vector2(bar.x - best.x, bar.z - best.z).length(), Vector2(bar.x - best.x, bar.z - best.z).length() < 1 and absf(bar.y - best.y - 1.22) < .06)
	var took := await cut(); check("ağaç %.1f sn'de kesildi" % took, took < 12 and c.falls.size() == 1); await wait(5); await get_tree().process_frame; check("iş bitince gizli", not v.body.visible and not v.chain.visible)
	check("depo azaldı %.3f" % c.tank, c.tank < .97 and c.tank > .7); await wait(150); check("yerde gövde", c.things.near(best.x, best.z, 16).any(func(q: Dictionary) -> bool: return Things.kind(q) == "bough"))
	# The tank runs dry in the middle of a log: the bottle goes in, then the axe has to do.
	var p := g.place(); var l := Things.piece("fallen_log", p.x, World.height(p.x, p.z - 1.6), p.z - 1.6, 0.0, Vector3(2.6, .5, .5)); c.things.put(l); c.tank = .01; c.use({kind = "chop", site = l}); check("kütük", c.work is Saw and c.work.job == "split")
	var wood := c.bag.count("wood"); await cut(60); check("kütük odun oldu, depo doldu %.2f" % c.tank, c.bag.count("wood") > wood and c.tank > .8 and c.bag.count("mix") == 0)
	c.tank = 0; var m := Things.piece("fallen_log", p.x, World.height(p.x, p.z - 1.6), p.z - 1.6, 0.0, Vector3(1.3, .5, .5)); c.things.put(m); check("yakıt bitti", c.use({kind = "chop", site = m}).contains("yakıtı bitti") and c.work == null)
	c.bag.slots[0] = null; c.bag.add("axe"); c.use({kind = "chop", site = m}); check("baltayla", c.work != null and not c.work is Saw); c.work = null
	c.tank = .42; var kept := c.snapshot(); check("kayıt depoyu tutuyor", is_equal_approx(kept.tank, .42))
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
