class_name Needs
## Hunger, thirst, hygiene and energy on the game clock (needs.ts): 100 is full.
const LOW := 15.0
var hunger := 100.0; var thirst := 100.0; var hygiene := 100.0; var energy := 100.0
var warmth := 100.0 ## body heat (thermal.ts): cold air drains it on foot, the cab and mild days restore it
var wet := 0.0; var soaked := false ## how wet one's clothes are, 0 to 1 (climate.gd): rain soaks, a fire dries; whether one has been wet through since last dry
var resting := false
var last := -1.0

func step(day: Day, running := false, dirty := 0.0) -> void:
	var now := (day.day - 1) * 1440.0 + day.minutes
	if last < 0 or now < last or now - last > 720: last = now; return
	var h := (now - last) / 60; last = now
	hunger = maxf(0, hunger - 100 * h / 30); thirst = maxf(0, thirst - 100 * h / 16 * (1.6 if running else 1.0))
	hygiene = maxf(0, hygiene - 100 * h / 40 * (1 + (.5 if running else 0.0) + dirty)); var starving := hunger <= 0 or thirst <= 0
	energy = minf(100, energy + h * 6.25) if resting else maxf(0, energy - 100 * h / 22 * ((1.8 if running else 1.0) + float(starving)))

## `chill`: how much colder the place and one's wet clothes make the open air (Climate.chill).
func heat(dt: float, day: Day, inside: bool, engine: bool, fire := false, rain := 0.0, chill := 0.0) -> void:
	var air: float = Climate.air(day.state, 0.0 if inside else rain, 0.0 if inside else chill); var d := 1.6
	if inside: d = 6.5 if engine else 1.8 if warmth < 85 else 0.0
	elif fire: d = 7.0
	elif air < 12: d = -(12 - air) * .24
	warmth = clampf(warmth + d * dt, 0, 100)

func weak() -> bool: return hunger < LOW or thirst < LOW or energy < LOW or warmth < LOW
