class_name Saw extends Chop
## The motor saw (saw.ts): the axe's work done with a throttle hand. Held down, the bar is pressed into the wood and the
## engine loses speed; let up, it recovers. The chain cuts best in between, on the painted part of the same arc. Pressed
## until it chokes, it is stuck for a moment. One unit cut is one clean stroke to the rest of the game.
const START := .9; const STUCK := 1.1 ## seconds of pulling the cord, and stuck once it has choked
const PRESS := 2.6; const LIFT := 4.0; const PICK := 1.9 ## a second: how fast the hand presses and lets up, how fast the engine picks up
const CHOKE := .17; const GOOD := [.42, .8]; const DRAG := {fell = .96, split = .93, limb = .62} ## engine speed 0..1: choked below, best between, what full pressure takes from it
const CUT := {fell = 2.3, split = 1.05, limb = 2.4} ## units a second with full pressure at the best speed
const REACH := {fell = 1.25, split = 1.05, limb = 1.1} ## how far from the cut the woodsman stands
const IDLE := .0012; const WORK := .0125 ## share of a tank a second: ticking over, and more at full throttle
var down := false; var rev := 0.0; var bite := 0.0; var deep := 0.0; var stuck := 0.0; var burnt := 0.0 ## the button; engine; pressure; through the unit at hand; seconds; fuel since last asked
var heard: Array[String] = ["cord"]; var _rest := 9.0 ## the hand keeps the throttle open for a moment after letting go

func _init(s: Dictionary, from := 1.0) -> void: super(s, from); _band()
func _band() -> void: at = (GOOD[0] + GOOD[1] - 1) * ARC.reach; wide = (GOOD[1] - GOOD[0]) * 2 * ARC.reach
func next(s: Dictionary) -> void: super(s); time = START; deep = 0; _band()
## The engine speed on the same arc: idle at one end, screaming at the other.
func needle() -> float: return (rev * 2 - 1) * ARC.reach
func running() -> bool: return time >= START
func cutting() -> bool: return running() and stuck <= 0 and bite > .15
## There is no stroke to strike: the button is held.
func hit() -> bool: return false
func step(dt: float) -> Dictionary:
	var was := time; time += dt; stroke = {}
	if not running(): return {}
	if was < START: rev = .3; heard.append("catch")
	var of := "split" if job == "nail" else job
	if stuck > 0: stuck -= dt; bite = 0; rev += (.08 - rev) * (1 - exp(-dt * 9)); burnt += IDLE * dt; return {}
	bite = clampf(bite + (PRESS if down else -LIFT) * dt * (.8 if tired else 1.0), 0, 1); _rest = 0.0 if down else _rest + dt
	var aim: float = 1 - bite * DRAG[of] if _rest < 1.4 else .26
	rev += (aim - rev) * (1 - exp(-dt * (PICK * .9 if aim < rev else PICK * 1.6))); burnt += (IDLE + (WORK if _rest < 1.4 else 0.0)) * dt
	if bite > .6 and rev < CHOKE: stuck = STUCK; streak = 0; heard.append("choke"); return {}
	if bite <= .15 or done >= need: return {}
	var good: bool = rev >= GOOD[0] and rev <= GOOD[1]
	deep += CUT[of] * bite * (1.0 if good else .35 + .65 * maxf(0, rev / GOOD[0] - .3) if rev < GOOD[0] else .6) * dt
	if deep < 1: return {}
	deep = 0; done += 1; streak += 1; return {t = 0.0, clean = true, best = good, landed = true}
