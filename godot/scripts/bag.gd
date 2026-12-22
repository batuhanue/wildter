class_name Bag
## Slots of stacked items (inventory.ts): the backpack and the trunk.
const ITEMS := {matches = ["Kibrit", 1, "match"], wood = ["Odun", 6, "wood"], metal = ["Metal", 6, "metal"], bottle = ["Boş matara", 3, "bottle"], water = ["Su", 3, "water"], fruit = ["Elma", 6, "food"], fish = ["Balık", 4, "fish"], cookedFish = ["Pişmiş balık", 4, "eat"],
	rod = ["Olta", 1, "rod"], axe = ["Balta", 1, "axe"], flashlight = ["Fener", 1, "torch"], battery = ["Pil", 6, "battery"], chair = ["Sandalye", 1, "chair"], lantern = ["Gaz lambası", 1, "lantern"]}
var slots := []
func _init(n: int) -> void: slots.resize(n)
func clear() -> void: slots.fill(null)
func count(id: String) -> int:
	var n := 0
	for s in slots: if s and s[0] == id: n += s[1]
	return n
func room(id: String) -> int:
	var n := 0
	for s in slots: n += ITEMS[id][1] if not s else ITEMS[id][1] - s[1] if s[0] == id else 0
	return n
func add(id: String, n := 1) -> int:
	var left := n
	for pass_ in 2: for i in slots.size():
		if left <= 0: return n
		if pass_ == 0 and slots[i] and slots[i][0] == id: var k := mini(left, ITEMS[id][1] - slots[i][1]); slots[i][1] += k; left -= k
		elif pass_ == 1 and not slots[i]: var k := mini(left, ITEMS[id][1]); slots[i] = [id, k]; left -= k
	return n - left
func remove(id: String, n := 1) -> int:
	var left := n
	for i in range(slots.size() - 1, -1, -1):
		if left <= 0: break
		if not slots[i] or slots[i][0] != id: continue
		var k := mini(left, slots[i][1]); slots[i][1] -= k; left -= k
		if slots[i][1] <= 0: slots[i] = null
	return n - left
func move(i: int, to: Bag) -> int:
	if not slots[i]: return 0
	var id: String = slots[i][0]; var n := to.add(id, slots[i][1]); slots[i][1] -= n
	if slots[i][1] <= 0: slots[i] = null
	return n
func save() -> Array: return slots.map(func(s: Variant) -> Array: return s.duplicate() if s else [])
func restore(d: Variant) -> void:
	if not d is Array: return
	clear()
	for s in d.slice(0, slots.size()): if s is Array and s.size() == 2 and ITEMS.has(s[0]) and Things.number(s[1]) and s[1] > 0: add(s[0], mini(int(s[1]), ITEMS[s[0]][1]))
