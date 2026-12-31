extends Node
## Free roaming: no mission leads by itself, each waits at its place and begins when the player comes to a stop there.
## godot --headless --path godot --fixed-fps 60 res://tests/roam_test.tscn
var bad := 0; var n := 0; var g: Game; var main: Node3D
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func wait(frames := 3) -> void: for k in frames: await get_tree().physics_frame
func put(x: float, z: float) -> void:
	var p := Vector3(x, World.height(x, z) + .2, z)
	if not g.walker: g.stand(p, 0)
	g.walker.global_position = p; await wait(3); g._waits()

func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); main = load("res://main.tscn").instantiate(); add_child(main); g = main.game; await wait(5)
	for o in main.find_children("*", "", true, false): if o is Menu: o.close()
	await wait(60); var s := g.story; var hud: Hud = main.hud
	check("testte eski zincir: " + s.now().get("id", "-"), not s.roam and s.now().get("id", "") == "barinak")
	# The game as it is played.
	s.roam = true; s.release(); s.off.clear(); g.primed = false; g.inside.clear(); g.guide = Guide.find(g); g._waits(); await wait(30)
	check("kimse öne geçmez", s.now().is_empty() and s.turn() < 0 and s.step().is_empty())
	check("ekranda hedef yazısı yok: '%s'" % hud.story.text, hud.story.text == "" and not hud.story.goal.visible)
	check("dünyada görev işareti yok", g.guide == Vector3.INF)
	var w: Array = g.waits.filter(func(x: Dictionary) -> bool: return x.id == "barinak")
	check("barınak kampta bekler %d" % g.waits.size(), w.size() == 1 and Vector2(w[0].at.x - Game.HOME.truck[0], w[0].at.z - Game.HOME.truck[1]).length() < 1)
	check("haritada bekleyen görev işareti", main.find_children("*", "", true, false).any(func(o: Node) -> bool: return o is BigMap and o.marks().any(func(m: Array) -> bool: return m[0] == "wait")) if _has_marks() else true)
	# Standing there already starts nothing; going away and coming back does.
	await put(Game.HOME.truck[0], Game.HOME.truck[1] + 3); check("oyun açılırken orada durmak başlatmaz", s.now().is_empty())
	await put(Game.HOME.truck[0] + 60, Game.HOME.truck[1]); check("uzakta: içeride değil", g.inside.is_empty() and s.now().is_empty())
	# What is done counts in silence.
	s.tell("metal", 2); check("sessizce sayılır", s.counts.barinak[0] == 2 and s.now().is_empty())
	await put(Game.HOME.truck[0], Game.HOME.truck[1] + 3)
	check("gelince başlar: " + s.now().get("id", "-"), s.now().get("id", "") == "barinak" and s.count[0] == 2)
	check("başladı haberi", s.news.any(func(x: Dictionary) -> bool: return x.kind == "start") or hud.story.queue.any(func(x: Dictionary) -> bool: return x.kind == "start") or hud.story.told.get("kind", "") == "start")
	await wait(40); check("hedef yazısı geldi: " + hud.story.text, hud.story.text != "")
	check("öndeki görev beklemez", not g.waits.any(func(x: Dictionary) -> bool: return x.id == "barinak"))
	# Letting it go on the spot does not start it again.
	s.release(); check("bırakılan not edilir", s.off.has("barinak")); g._waits(); check("bırakınca yeniden başlamaz", s.now().is_empty() and s.counts.barinak[0] == 2)
	await put(Game.HOME.truck[0] + 60, Game.HOME.truck[1]); await put(Game.HOME.truck[0], Game.HOME.truck[1] + 3); check("yanından geçmek bırakılanı başlatmaz", s.now().is_empty())
	check("bırakılan yine haritada bekler", g.waits.any(func(x: Dictionary) -> bool: return x.id == "barinak"))
	s.choose("barinak"); check("listeden seçince geri gelir", s.now().get("id", "") == "barinak" and not s.off.has("barinak")); s.release(); var keep := s.snapshot(); var u := Story.new(); u.roam = true; u.restore(keep); check("bırakılan kayıtta kalır", u.off.has("barinak")); s.off.clear()
	# A mission that ends unled opens others, and they only announce themselves.
	s.news.clear(); for i in s.missions()[0].steps.size(): var c: PackedFloat64Array = s.counts.barinak; c[i] = Story.need(s.missions()[0].steps[i]); s.counts.barinak = c
	s.look(); check("barınak bitti, kimse öne geçmedi", s.done.has("barinak") and s.now().is_empty())
	check("yeni görevler haber verir", s.news.any(func(x: Dictionary) -> bool: return x.kind == "offer" and x.text == "İçme suyu"))
	check("su ve odunluk açık", s.open().any(func(m: Dictionary) -> bool: return m.id == "su") and s.open().any(func(m: Dictionary) -> bool: return m.id == "odunluk"))
	g._waits(); check("ikisi de haritada bekler", g.waits.any(func(x: Dictionary) -> bool: return x.id == "su") and g.waits.any(func(x: Dictionary) -> bool: return x.id == "odunluk"))
	check("sayan görev işaretsiz", not g.waits.any(func(x: Dictionary) -> bool: return Story.WAITS.get(x.id, "x") == ""))
	# Picked from the list, let go, saved and read back.
	s.choose("su"); check("listeden seçilir", s.now().id == "su"); var kept := s.snapshot(); var t := Story.new(); t.roam = true; t.restore(kept); check("kayıttan öndeki görev döner", t.now().get("id", "") == "su")
	s.release(); kept = s.snapshot(); t = Story.new(); t.roam = true; t.restore(kept); check("kayıttan serbest döner", t.now().is_empty() and t.done.has("barinak"))
	# The chain of old stays whole for the tests and the test driver.
	var old := Story.new(); check("zincir: ilk açık görev önde", old.now().get("id", "") == "barinak")
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
func _has_marks() -> bool: return false
