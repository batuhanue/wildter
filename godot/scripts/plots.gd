class_name Plots
## Land for sale and the cabin built on it (land.ts): the plot, then 18 wood and 6 metal, then the builder's fee.
const FEE := 600; const WOOD := 18; const METAL := 6; const STAGE := 20.0; const DONE := 4; const REACH := 6.0
const STAGES := ["Boş arsa", "Kazıklar", "Döşeme", "Duvarlar", "Çatı"]
var list: Array[Dictionary] = []; var purse: Freight; var grown: Array[Dictionary] = [] ## finished since the game last looked

func _init(f: Freight) -> void:
	purse = f
	for p in (load("res://world/plots.res") as Pack).data.plots: list.append({id = p.id, name = p.name, x = p.x, y = p.y, z = p.z, yaw = p.yaw, size = p.size, price = int(p.price), look = p, owned = false, wood = 0, metal = 0, stage = 0, progress = 0.0})

## Builders work while the player is away.
func step(dt: float) -> void:
	for p in list:
		if p.stage == 0 or p.stage >= DONE: continue
		p.progress += dt / STAGE
		if p.progress >= 1: p.progress = 0; p.stage += 1; if p.stage >= DONE: grown.append(p)

func need(p: Dictionary) -> Vector2i: return Vector2i(WOOD - p.wood, METAL - p.metal)
## What to call it, what the main button does, and its picture.
func offer(p: Dictionary, bag: Bag) -> Array:
	if not p.owned: return ["%s · %s" % [p.name, Freight.lira(p.price)], "Satın al", "coin"]
	if p.stage >= DONE: return [p.name, "Uyu", "home"]
	if p.stage: return ["%s · %s %%%d" % [p.name, STAGES[p.stage], roundi((p.stage - 1 + p.progress) / 3 * 100)], "", "home"]
	if need(p) != Vector2i.ZERO: return ["Odun %d/%d · Metal %d/%d" % [p.wood, WOOD, p.metal, METAL], "Bırak" if bag.count("wood") and need(p).x or bag.count("metal") and need(p).y else "", "wood"]
	return ["Usta ücreti · " + Freight.lira(FEE), "İnşa et", "home"]

func use(p: Dictionary, bag: Bag) -> String:
	if not p.owned:
		if purse.money < p.price: return "Paran yetmiyor · " + Freight.lira(p.price)
		purse.money -= p.price; p.owned = true; return "%s senin · ev için %d odun, %d metal getir" % [p.name, WOOD, METAL]
	if p.stage: return ""
	var n := need(p)
	if n != Vector2i.ZERO:
		var w := bag.remove("wood", mini(n.x, bag.count("wood"))); var m := bag.remove("metal", mini(n.y, bag.count("metal"))); p.wood += w; p.metal += m; n = need(p)
		return "Çantada malzeme yok" if w + m == 0 else "Malzeme tamam" if n == Vector2i.ZERO else "Kalan %d odun, %d metal" % [n.x, n.y]
	if purse.money < FEE: return "Paran yetmiyor · " + Freight.lira(FEE)
	purse.money -= FEE; p.stage = 1; p.progress = 0.0; return "Usta işe başladı"

func snapshot() -> Array: return list.filter(func(p: Dictionary) -> bool: return p.owned).map(func(p: Dictionary) -> Array: return [p.id, p.wood, p.metal, p.stage, p.progress])
func restore(d: Variant) -> void:
	if not d is Array: return
	for e in d:
		if not e is Array or e.size() != 5 or not e.slice(1).all(Things.number): continue
		var found := list.filter(func(q: Dictionary) -> bool: return q.id == e[0]); if found.is_empty(): continue
		var p: Dictionary = found[0]; p.owned = true; p.wood = clampi(int(e[1]), 0, WOOD); p.metal = clampi(int(e[2]), 0, METAL); p.stage = clampi(int(e[3]), 0, DONE); p.progress = clampf(e[4], 0, .999); if p.stage >= DONE: grown.append(p)
