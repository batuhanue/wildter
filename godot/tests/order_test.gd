extends Node3D
## Triangles put in a better order (tools/order.gd) are the same triangles: corners, turn and colours to the last bit,
## and of two that could lie equally deep the same one is still drawn later.
const Order := preload("res://tools/order.gd")
var bad := 0; var n := 0
func check(what: String, ok: bool) -> void: n += 1; bad += int(not ok); if not ok: print("HATA ", what)
func faces(a: Array) -> Array:
	var l := []; var idx: PackedInt32Array = a[Mesh.ARRAY_INDEX]
	for t in idx.size() / 3: l.append(range(3).map(func(c: int) -> Array: var v := idx[t * 3 + c]; return [a[Mesh.ARRAY_VERTEX][v], a[Mesh.ARRAY_NORMAL][v], a[Mesh.ARRAY_COLOR][v]]))
	return l
func _ready() -> void:
	# Leaves thrown about: fans that share corners, cross and lie on one another, every corner written out three times.
	var rng := RandomNumberGenerator.new(); rng.seed = 5; var a := []; a.resize(Mesh.ARRAY_MAX); var pos := PackedVector3Array(); var nor := PackedVector3Array(); var col := PackedColorArray()
	for f in 40:
		var mid := Vector3(rng.randf(), rng.randf(), rng.randf()) * 2; var up := Vector3(rng.randf() - .5, 1, rng.randf() - .5).normalized(); var x := up.cross(Vector3.RIGHT).normalized(); var y := up.cross(x); var c := Color(rng.randf(), rng.randf(), rng.randf())
		for k in 8: for p: Vector3 in [mid, mid + x.rotated(up, k * PI / 4), mid + x.rotated(up, (k + 1) * PI / 4) + up * .1 * (k % 3)]: pos.append(p); nor.append(up); col.append(c)
	var idx := PackedInt32Array(); var mix := range(pos.size() / 3); for i in range(mix.size() - 1, 0, -1): var j := rng.randi_range(0, i); var t: int = mix[i]; mix[i] = mix[j]; mix[j] = t
	for t: int in mix: idx.append_array([t * 3, t * 3 + 1, t * 3 + 2])
	a[Mesh.ARRAY_VERTEX] = pos; a[Mesh.ARRAY_NORMAL] = nor; a[Mesh.ARRAY_COLOR] = col; a[Mesh.ARRAY_INDEX] = idx
	var was := faces(a); var before := Order.turns(idx, pos.size()); var pairs := Order.piles(idx, pos) + Order.folds(idx, pos); Order.tidy(a); var now := faces(a); var after := Order.turns(a[Mesh.ARRAY_INDEX], a[Mesh.ARRAY_VERTEX].size())
	var at := {}; for i in now.size(): at[now[i]] = i
	check("aynı üçgenler", now.size() == was.size() and at.size() == was.size() and was.all(func(f: Array) -> bool: return at.has(f)))
	check("sıraya bağlı çift var: %d" % pairs.size(), pairs.size() > 100); check("örtüşenlerin sırası aynı", pairs.all(func(p: Vector2i) -> bool: return at[was[p.x]] < at[was[p.y]]))
	check("daha az köşe işi: %d → %d" % [before, after], after < before * .9); check("aynı köşe bir kez: %d" % a[Mesh.ARRAY_VERTEX].size(), a[Mesh.ARRAY_VERTEX].size() < pos.size() * .7)
	var models: Dictionary = (load("res://world/models.res") as Pack).data; var out := 0
	for id in ["spruce", "birch", "heather"]:
		var b: Array = models[id][0].mesh.surface_get_arrays(0); var ix: PackedInt32Array = b[Mesh.ARRAY_INDEX]; var r := Order.turns(ix, b[Mesh.ARRAY_VERTEX].size()) * 3.0 / ix.size()
		var apart := {}; for i in b[Mesh.ARRAY_VERTEX].size(): apart[[b[Mesh.ARRAY_VERTEX][i], b[Mesh.ARRAY_NORMAL][i], b[Mesh.ARRAY_COLOR][i] if b[Mesh.ARRAY_COLOR] else null, b[Mesh.ARRAY_TEX_UV][i] if b[Mesh.ARRAY_TEX_UV] else null]] = 1
		var least := apart.size() * 3.0 / ix.size(); out += int(r < 2.7 or r < least * 1.02) # loose leaves (heather) share no corner: each one once is the least there is
		print("%s: üçgen başına %.2f köşe, en az %.2f" % [id, r, least])
	check("oyundaki bitkiler sıralı", out == 3); print("%d kontrol, %d hata" % [n, bad]); get_tree().quit(1 if bad else 0)
