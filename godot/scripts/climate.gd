class_name Climate
## The weather of a place (docs/gameplay/KAMPCILIK.md, K5). Weather tells what the sky does over the whole land;
## this tells what that means where one stands: mist pools in hollows and over still water, what falls on the snow
## is snow, the cold shows one's breath, and what the rain wets a fire dries. Every answer is a pure function of
## the place and the hour: nothing is drawn for it, and only how wet the player is gets saved.
const RING := [40.0, 90.0, 160.0]; const DEEP := 12.0; const SHORE := 110.0; const SINK := 14.0 ## how far about a place is asked; a hollow this deep is a full one; mist reaches this far from a lake; the mist never lies further under one's feet than this
const WIND := Vector2(.872, .49) ## where the wind goes: the land has one prevailing wind (air.gdshaderinc)
const SOAK := 100.0; const FIRE := 28.0; const CAB := 55.0; const SUN := 110.0; const SHADE := 240.0 ## seconds: the hardest rain wets through; a fire, a cab, the open day and a roof dry
const DAMP := .25; const WET := .65 ## a thing is damp from here, wet from here
const COLD := 9.0; const SNOW := 7.0; const SOGGY := 4.0 ## breath shows under this many degrees; the snow line is this much colder, and wet clothes feel this much colder
const SEATS := ["camp_chair", "camp_rug", "hammock"] ## gear one sits or lies on

## The ground one stands on: water counts a little above its face (day.gd).
static func ground(x: float, z: float) -> float: return World.height(x, z) + (1.5 if World.kind(x, z) == 6 else 0.0)
static func _about(x: float, z: float) -> PackedFloat32Array:
	var out := PackedFloat32Array()
	for r: float in RING: for i in 8: var a := i * TAU / 8 + r; out.append(ground(x + cos(a) * r, z + sin(a) * r))
	return out
## How deep a place lies under the land about it, 0 (a slope, a ridge) to 1 (a bowl DEEP metres down).
static func hollow(x: float, z: float) -> float:
	var s := 0.0; var all := _about(x, z)
	for h in all: s += h
	return clampf((s / all.size() - ground(x, z)) / DEEP, 0, 1)
## Where the cold air about a place comes to rest: the mean of the lowest ground near it, never above the place itself.
static func pool(x: float, z: float) -> float:
	var all := Array(_about(x, z)); all.sort(); var s := 0.0
	for i in 6: s += all[i]
	return minf(ground(x, z), s / 6)
## How near still water lies: 1 on a lake or the marsh, 0 from SHORE metres off. A river runs and holds no mist.
static func lake(x: float, z: float) -> float:
	var best := 0.0
	for l in World.t.lakes: # a pond holds its mist close, a lake sends it far
		var to := Vector2(x - l.x, z - l.z); var n := maxf(1e-6, Vector2(to.x / l.rx, to.y / l.rz).length()); best = maxf(best, 1 - to.length() * (1 - 1 / n) / minf(SHORE, 2.5 * minf(l.rx, l.rz)))
	return clampf(best, 0, 1)
## How much more mist a place holds than open land: twice as much in a deep hollow, and more by a lake.
static func mist(x: float, z: float) -> float: return 1 + .9 * hollow(x, z) + .7 * lake(x, z)
## How much of the day's mist is the kind that lies on the ground (dawn, dusk, night, rain) and not the thin haze of noon.
static func lying(m: float) -> float: return clampf((m - .0035) / .005, 0, 1)
## The floor of the mist seen from a place: under one's feet at noon, down in the low ground when mist lies.
static func floor_of(x: float, z: float, m: float) -> float: var g := ground(x, z); return lerpf(g, maxf(pool(x, z), g - SINK), lying(m))
## How much of what falls here is snow: the share of snow on the ground about, 0 to 1.
static func snow(x: float, z: float) -> float:
	var n := 2.0 * float(World.kind(x, z) == 8)
	for r: float in [25.0, 60.0]: for i in 8: var a := i * TAU / 8; n += float(World.kind(x + cos(a) * r, z + sin(a) * r) == 8)
	return smoothstep(.15, .7, n / 18)
## Dew: how much the still, clear hour before and after sunrise wets what stands in the open, 0 to 1.
static func dew(hours: float, cloud: float) -> float: return exp(-pow((hours - 5.9) / 1.1, 2)) * (1 - cloud)
## Degrees in the open air (thermal.ts): the valley's day and night, colder in the rain, on the snow and in wet clothes.
static func air(state: Dictionary, rain := 0.0, chill := 0.0) -> float: return 1 + state.daylight * 16 + state.get("twilight", 0.0) * 2 - 8 * rain - chill
static func chill(snowy: float, wet: float) -> float: return SNOW * snowy + SOGGY * wet
## How well one's breath shows in air this cold, 0 to 1.
static func breath(degrees: float) -> float: return clampf((COLD - degrees) / 6, 0, 1)
## How wet something is a moment later, 0 to 1. `rain`: what falls on it (0 under a roof), `snowy`: how much of that is
## snow, which wets a quarter as fast; `fire`: a fire burns beside it; `cab`: shut in a cab; `roof`: under cover; `dewy`: Climate.dew.
static func soak(wet: float, dt: float, rain: float, snowy: float, fire: bool, cab: bool, roof: bool, daylight: float, dewy := 0.0) -> float:
	if fire: return maxf(0, wet - dt / FIRE)
	if cab: return maxf(0, wet - dt / CAB)
	if rain > .05 and not roof: return minf(1, wet + dt * rain * (1 - .75 * snowy) / SOAK)
	if dewy > .3 and not roof and wet < .4: return minf(.4, wet + dt * dewy / (SOAK * 3)) # dew dampens, it never soaks
	return maxf(0, wet - dt / (SHADE if roof or rain > .05 else lerpf(SHADE, SUN, daylight)))
static func level(wet: float) -> int: return 2 if wet >= WET else 1 if wet >= DAMP else 0
static func word(wet: float) -> String: return ["", " · nemli", " · ıslak"][level(wet)]
## How many more of the night's motes glow by still water on a clear night off the snow: the fireflies' own ground, 0 to 1.
static func fireflies(watery: float, cloud: float, snowy: float) -> float: return watery * (1 - cloud) * (1 - snowy)
