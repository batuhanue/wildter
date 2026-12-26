class_name Cars
## The fifty other vehicles as numbers: how each one is built and drives (data/cars.json, written by tools/godot/art/cars/fleet.mjs).
## The Wildter is not in the list: it is what every constant of the game stands for.
const FIRST := "wildter"
static var all: Dictionary = {}

static func table() -> Dictionary:
	if all.is_empty():
		var d: Variant = JSON.parse_string(FileAccess.get_file_as_string("res://data/cars.json"))
		if d is Dictionary: all = d
	return all
static func has(id: String) -> bool: return id == FIRST or table().has(id)
static func of(id: String) -> Dictionary: return table().get(id, {})
static func title(id: String) -> String: var c := of(id); return "%s %s" % [c.brand, c.name] if c else "Wildter"
