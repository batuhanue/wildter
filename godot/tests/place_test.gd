extends Node3D
## What stands in the valley after the art pass: every placed thing has a model, nothing new stands on a road or in a lake,
## several shapes of one kind still answer as that kind, and the screen is asked for twice the frame rate.
const NEW := ["trough", "hay_rack", "bee_house", "milk_stand", "stone_blocks", "derrick", "tree_bench"]
const WARES := ["churns", "skeps", "sacks", "net_rack", "rubble", "millstone", "planks", "fruit_crates", "sledge", "wool"]
var bad := 0; var n := 0
func check(what: String, ok: bool) -> void: n += 1; bad += int(not ok); if not ok: print("HATA ", what)

func _ready() -> void:
	var models: Dictionary = (load("res://world/models.res") as Pack).data; var by := {}
	for s in World.t.sites: by[s.id] = s; check("modeli var: " + s.id, models.has(s.id) and not models[s.id].is_empty())
	check("her tür bir kez yazılı", by.size() == World.t.sites.size())
	for id in NEW + WARES: check("yerleşmiş: " + id, by.has(id) and by[id].buffer.size() >= 16)
	for id in NEW + WARES + ["stone_wall", "log_pile", "picnic_table", "shed", "cairn"]:
		var b: PackedFloat32Array = by[id].buffer
		for i in b.size() / 16:
			var p := Vector3(b[i * 16 + 3], b[i * 16 + 7], b[i * 16 + 11]); var g := World.height(p.x, p.z)
			check("yere oturur: %s %.0f, %.0f (%.2f)" % [id, p.x, p.z, p.y - g], absf(p.y - g) < (1.2 if id == "hay_rack" else .8))
			if id in NEW + WARES: check("göle girmez: %s %.0f, %.0f" % [id, p.x, p.z], World.kind(p.x, p.z) != 6)
	for r in World.t.roads:
		for id in NEW + WARES:
			var b: PackedFloat32Array = by[id].buffer
			for i in b.size() / 16: for k in range(0, r.x.size()):
				if Vector2(r.x[k] - b[i * 16 + 3], r.z[k] - b[i * 16 + 11]).length() < r.width * .5 + .5: check("yolda durmaz: %s, %s" % [id, r.id], false)
	for id in ["mossy_rock_2", "mossy_rock_3", "tree_stump_2", "fallen_log_2"]: check("türü bilinir: " + id, Things.KINDS.get(id, "") == Things.KINDS[id.left(-2)] and Things.KINDS[id] != "")
	for m in [[60, 120.0, 120], [60, 60.0, 60], [120, 120.0, 120], [30, 60.0, 60], [0, 120.0, 0]]: check("ekran hızı %d / %d" % [m[0], m[1]], Pace.wish(m[0], m[1]) == m[2])
	print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
