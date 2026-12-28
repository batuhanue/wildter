extends Node
## "Yeni oyun": asked twice, the valley is built again, the old save is kept beside the new one and the prologue begins.
## godot --headless --path godot --fixed-fps 60 res://tests/anew_test.tscn
var bad := 0; var n := 0
func check(what: String, ok: bool) -> void:
	n += 1
	if not ok: bad += 1; printerr("HATA: ", what)
func menu() -> Menu: return get_tree().current_scene.find_children("*", "", true, false).filter(func(o: Node) -> bool: return o is Menu)[0]
func wait(k: int) -> void: for i in k: await get_tree().process_frame
func _ready() -> void:
	Prefs.file = ConfigFile.new(); DirAccess.remove_absolute(SaveGame.FILE); DirAccess.remove_absolute(SaveGame.FILE + ".old"); await wait(1)
	get_tree().current_scene = null; get_tree().change_scene_to_file("res://main.tscn"); await wait(12); var g: Game = get_tree().current_scene.game; check("ilk açılış", g.fresh)
	menu().close(); g.camp.bag.add("wood", 3); await wait(4); menu().open(); check("kayıt var", FileAccess.file_exists(SaveGame.FILE) and not g.fresh)
	menu()._again(); await wait(4); check("önce sorar", menu().sure and get_tree().current_scene.game == g); menu().go("settings"); check("vazgeçilir", not menu().sure); menu().go("main"); menu()._again(); menu()._again(); await wait(20)
	g = get_tree().current_scene.game; check("yeni vadi", g.camp.bag.count("wood") == 0 and g.camp.hangar.owned.is_empty() and Prologue.on(g) and g.cinema.on); check("eskisi durur", FileAccess.file_exists(SaveGame.FILE + ".old"))
	print("yeni oyun: %d kontrol, %d hata" % [n, bad]); DirAccess.remove_absolute(SaveGame.FILE); DirAccess.remove_absolute(SaveGame.FILE + ".old"); get_tree().quit(1 if bad else 0)
