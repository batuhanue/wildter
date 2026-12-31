extends RefCounted
## Nehirköy. Keep completed work independent of the current truck and its cargo.
const LIMIT_KG := 2400.0
const PLANS := ["repair", "light", "forest"]
const PAY := {"repair": 600, "light": 450, "forest": 250}
const BONUS := {"repair": 100, "light": 50, "forest": 0}
var plan := ""
var built := false
var crates := 0
var passed_fork := false
var bridge := {}
var market := {}
var mill := {}
var site := {}
var fork := {}
var closed_node := -1

func _init() -> void:
	for b in World.t.bridges:
		if b.road == "nk-kopru": bridge = b
	for s in World.t.shops:
		if s.id == "shop-nehirköy": market = s
	for d in World.t.depots:
		if d.id == "depot-nehirkoy": mill = d
	if bridge:
		var approach: Vector2 = Vector2(bridge.x, bridge.z) - Vector2(sin(bridge.yaw), cos(bridge.yaw)) * (bridge.length * .5 + 6.0)
		site = stop("nk-site", "Köprü şantiyesi", approach, 7.0)
		fork = stop("nk-fork", "Batı yolu · viraj", Vector2(209, -474), 22.0)
		closed_node = Route.net().nearest(Vector2(bridge.x, bridge.z))

func stop(id: String, title: String, at: Vector2, radius: float) -> Dictionary:
	return {id = id, name = title, x = at.x, y = World.height(at.x, at.y), z = at.y, radius = radius}

func available() -> bool:
	return not bridge.is_empty() and not market.is_empty() and not mill.is_empty()

func complete() -> bool:
	return crates == 4

func blocked(mass: float) -> bool:
	return plan != "" and (not built or (plan == "light" and mass > LIMIT_KG))

func needs_timber() -> bool:
	return not built and plan in ["repair", "light"]

func count() -> int:
	return 2 if plan == "light" else 4

func snapshot() -> Dictionary:
	return {plan = plan, built = built, crates = crates, fork = passed_fork}

func restore(data: Variant) -> void:
	plan = ""
	built = false
	crates = 0
	passed_fork = false
	if not available() or not data is Dictionary or not data.get("plan") in PLANS: return
	plan = data.plan
	built = plan != "forest" and data.get("built") == true
	if needs_timber(): return
	var n: Variant = data.get("crates")
	if Things.number(n) and (n == 4 or (plan == "light" and n == 2)): crates = int(n)
	passed_fork = plan == "forest" and not complete() and data.get("fork") == true
