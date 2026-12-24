class_name Lap
## Which part of the game took how long since the last picture, by name, so the report can say why a frame was late
## (report.gd). A part calls `mark` when it is through: it took whatever has passed since the mark before it, or since `start`.
## Costs nothing while nobody reads it.
static var on := false
static var at := 0
static var frame := {} ## name -> microseconds, in the scripts of a frame
static var step := {} ## the same in the physics steps

static func start() -> void: if on: at = Time.get_ticks_usec()
static func mark(what: String) -> void:
	if not on: return
	var t := Time.get_ticks_usec(); var d := step if Engine.is_in_physics_frame() else frame; d[what] = d.get(what, 0) + t - at; at = t
static func clear() -> void: frame.clear(); step.clear()

## The dearest parts, longest first: [[name, ms]].
static func most(d: Dictionary, n := 3) -> Array:
	var l := d.keys().map(func(k: String) -> Array: return [k, d[k] / 1000.0]); l.sort_custom(func(a: Array, b: Array) -> bool: return a[1] > b[1]); return l.slice(0, n)
