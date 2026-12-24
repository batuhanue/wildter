extends Node
## Nothing the game does now and then may cost a frame. A walk from the hills to the camp, each part timed:
## in 2.5 the search for an idle boat went over every tree within 45 m, 30 to 50 ms, every 0.7 seconds.
## Limits are far above what the parts take here, and far below what they took: they catch the kind, not the pace.
const PATH := [[-243, -698], [-228, -629], [-174, -465], [-149, -372], [-214, -319]]
const LIMIT := {pose = 9.0, nearby = 5.0, target = 5.0, guide = 5.0}
var checks := 0; var bad := 0
func ok(what: bool, name_: String) -> void: checks += 1; if not what: bad += 1; printerr("HATA: ", name_)

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); var main: Node3D = load("res://main.tscn").instantiate(); add_child(main); var g: Game = main.game
	for i in 5: await get_tree().process_frame
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	await get_tree().physics_frame
	g.leave_walk(); g.stand(Vector3(-283, World.height(-283, -802) + .1, -802), 0); main.set_process(false)
	var took := {}
	var time := func(k: String, c: Callable) -> void: var a := Time.get_ticks_usec(); c.call(); (took.get_or_add(k, []) as Array).append((Time.get_ticks_usec() - a) / 1000.0)
	var at := 0; var n := 0
	while n < 900:
		await get_tree().process_frame; n += 1; var p := g.place(); var d := Vector2(PATH[at][0] - p.x, PATH[at][1] - p.z); if d.length() < 5 and at < PATH.size() - 1: at += 1
		if n > 700: g.stick = Vector2.ZERO
		else: g.yaw = atan2(d.x, d.y); g.stick = Vector2(0, -1); g.sprint = true
		time.call("pose", g.pose.bind(1 / 60.0))
		if n % 12 == 0: time.call("nearby", g.camp.nearby.bind(g.eye_next, g.yaw, g.pitch))
		if n % 6 == 0: time.call("target", g.camp.target.bind(g.eye_next, g.yaw, g.pitch))
		if n % 30 == 0: time.call("guide", Guide.find.bind(g))
	# The three longest are the machine's own hiccups; a fault of the game's comes back far more often than that.
	for k in took:
		var l: Array = took[k]; l = l.slice(mini(20, l.size() / 5)); var sum := 0.0; for v in l: sum += v
		var count := l.size(); l.sort(); print("%s: ortalama %.2f ms, %%99 %.2f, en uzun %.2f (%d kez)" % [k, sum / count, l[int(count * .99)], l[-1], count])
		ok(l[maxi(0, count - 4)] < LIMIT[k], "%s kareyi uzatıyor: %.1f ms" % [k, l[maxi(0, count - 4)]])
	# Searches for one kind find just what a search over everything finds.
	var t := g.camp.things
	for q in [Vector2(-283, -802), Vector2(99, 43), Vector2(-149, -372)]:
		var all := t.near(q.x, q.y, 60)
		for of in ["boat", "tree", "bough", "stone", "seat"]:
			var a := all.filter(func(s: Dictionary) -> bool: return Things.kind(s) == of and not s.get("loose", false)); var b := t.near(q.x, q.y, 60, [of]); ok(a.size() == b.size() and a.all(func(s: Dictionary) -> bool: return s in b), "%s araması" % of)
	print("%d kontrol, %d hata" % [checks, bad]); get_tree().quit(1 if bad else 0)
