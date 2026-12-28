class_name Joy extends Node
## A game controller, laid out like the web game's where it can be. It holds the same buttons a finger holds, so both
## go through one path. Touching the screen brings the touch controls back.
##   driving: RT gas, LT brake, left stick steers, the cross moves the lever in its gate, B handbrake, X winch, A reels
##   in (or rescues, or starts the engine), LB/RB gears by hand or lock and camera, L3 lights, R3 near camera, Y out
##   on foot: left stick walks, L3 runs, X the action (RT too), B the second one, A jumps, LB torch, RB bag, Y gets in
##   both: right stick looks, View changes the camera and opens the map when held, up on foot shows the tasks, Menu
const DEAD := .16; const LONG := .45
var game: Game; var hud: Hud; var menu: Menu; var sheet: Sheet; var chart: BigMap; var book: Catalogue
var on := false; var axes := {}; var down := {}; var view := -1.0; var pulled := false; var step := 0.0; var steering := false

static func curve(v: float, dead := DEAD) -> float: return 0.0 if absf(v) < dead else signf(v) * (absf(v) - dead) / (1 - dead)
func stick(a: int) -> Vector2:
	var v := Vector2(axes.get(a, 0.0), axes.get(a + 1, 0.0)); var l := v.length(); return Vector2.ZERO if l < DEAD else v / l * minf(1, (l - DEAD) / (.96 - DEAD))
func trigger(a: int) -> float: return clampf(curve(axes.get(a, 0.0), .05), 0, 1)
func _ready() -> void:
	var ok := InputEventJoypadButton.new(); ok.button_index = JOY_BUTTON_A; ok.device = -1; InputMap.action_add_event("ui_accept", ok) # the engine has no button for it
	Input.joy_connection_changed.connect(_plugged)
func _plugged(_i: int, there: bool) -> void:
	if there: game.say("Kontrolcü bağlandı", 2.4)
	else: _drop(); _use(false); game.say("Kontrolcü ayrıldı", 2.4)
func _notification(what: int) -> void: if what in [NOTIFICATION_APPLICATION_FOCUS_OUT, NOTIFICATION_APPLICATION_PAUSED]: _drop()

func _use(yes: bool) -> void:
	if yes == on: return
	on = yes; hud.pad_on = yes; hud.prompts.keys = yes; chart.cross = yes; hud.let_go(); hud.show_set()
	if not yes: get_viewport().gui_release_focus()
func _drop() -> void:
	axes.clear(); down.clear(); view = -1; for k in hud.fingers.keys(): if k >= 900: hud.fingers.erase(k)
	hud._holds(); game.stick = Vector2.ZERO; if steering: steering = false; game.wheel = NAN
func _window() -> Control: return menu if menu.visible else sheet if sheet.visible else book if book and book.visible and book.pic.visible else chart if chart.visible else null

func _input(e: InputEvent) -> void:
	if Bot.on: return
	if e is InputEventScreenTouch and e.pressed: _use(false)
	elif e is InputEventJoypadMotion:
		axes[e.axis] = e.axis_value; if absf(e.axis_value) > .3: _use(true)
	elif e is InputEventJoypadButton:
		if e.pressed: _use(true)
		if e.pressed == down.has(e.button_index): return
		if e.pressed: down[e.button_index] = true
		else: down.erase(e.button_index)
		var w := _window()
		if w:
			if e.pressed and _in_window(w, e.button_index): get_viewport().set_input_as_handled()
		elif hud.visible: _button(e.button_index, e.pressed); get_viewport().set_input_as_handled()

func _in_window(w: Control, b: int) -> bool:
	if b == JOY_BUTTON_B or b == JOY_BUTTON_START and w == menu:
		if w == menu:
			if menu.page != "main": menu.back_key()
		elif w == sheet: sheet.close()
		elif w == book: book.close()
		else: chart.close()
		return true
	if w == book:
		match b:
			JOY_BUTTON_A, JOY_BUTTON_X: book.take()
			JOY_BUTTON_Y: book._open_at(Catalogue.CONTENTS)
			JOY_BUTTON_DPAD_UP, JOY_BUTTON_DPAD_DOWN: book.other()
			JOY_BUTTON_DPAD_RIGHT, JOY_BUTTON_RIGHT_SHOULDER: book._go(1)
			JOY_BUTTON_DPAD_LEFT, JOY_BUTTON_LEFT_SHOULDER: book._go(-1)
		return true
	if w == chart:
		match b:
			JOY_BUTTON_A: chart._tap(chart.size * .5)
			JOY_BUTTON_X: chart._mark(Vector3.INF)
			JOY_BUTTON_Y: chart.goal_turn = 0.0; chart._stir()
			JOY_BUTTON_BACK: chart.close()
		return true
	return false

## Holds a button of the touch screen, or lets it go as a finger would.
func _hold(b: int, pad: String, yes: bool) -> void:
	if yes: hud.fingers[900 + b] = pad
	else: hud.fingers.erase(900 + b)
	hud._holds()
func _tap(pad: String) -> void: hud.pads[pad].ring = 0; hud.pads[pad].z[1] -= 6; hud.pads[pad].set_process(true); hud.prompts.struck(pad)

func _button(b: int, yes: bool) -> void:
	var s := hud.story
	if s.strip.visible:
		if yes: match b:
			JOY_BUTTON_DPAD_LEFT: s.pick(-1)
			JOY_BUTTON_DPAD_RIGHT: s.pick(1)
			JOY_BUTTON_A, JOY_BUTTON_X: if s.sel < s.ids.size(): s.use(s.ids[s.sel])
			JOY_BUTTON_B, JOY_BUTTON_RIGHT_SHOULDER: s.show_strip(false)
		return
	if s.list.visible: if yes: s.show_list(false)
	if s.list.visible: return
	match b:
		JOY_BUTTON_START: if yes: hud.menu.emit()
		JOY_BUTTON_BACK:
			if yes: view = 0
			elif view >= 0: view = -1; game.press("cam")
		_: if game.walker: _foot(b, yes)
		else: _drive(b, yes)

func _foot(b: int, yes: bool) -> void:
	var c := game.camp
	match b:
		JOY_BUTTON_X: _act(b, yes)
		JOY_BUTTON_A:
			if c.den:
				if yes: _tap("jump"); game.press("seat")
			elif c.work or c.line: _act(b, yes)
			else: _hold(b, "jump", yes)
		JOY_BUTTON_B: if yes: _tap("alt"); game.press("alt")
		JOY_BUTTON_Y: if yes: _tap("enter"); game.press("seat")
		JOY_BUTTON_LEFT_STICK: if yes: game.press("run")
		JOY_BUTTON_LEFT_SHOULDER: if yes: _tap("torch"); game.press("torch")
		JOY_BUTTON_RIGHT_SHOULDER: if yes: _tap("bag"); hud.story.show_strip(true)
		JOY_BUTTON_DPAD_UP: if yes: _tap("quests"); hud.story.show_list(true)

## The action: the axe strikes, the rod is held for as long as the button, the rest happens on the press.
func _act(b: int, yes: bool) -> void:
	if game.camp.line: _hold(b, "rod", yes); return
	if yes: _tap("act"); game.press("act")
	_hold(b, "act", yes)

func _drive(b: int, yes: bool) -> void:
	var hauling := game.winch.attached()
	match b:
		JOY_BUTTON_A:
			if hauling or not yes: _hold(b, "reel", yes)
			elif game.plight(): game.press("rescue")
			elif game.phase == "OFF": game.press("ignition")
		JOY_BUTTON_X:
			if hauling and game.truck.linear_velocity.length() < 9 and yes: _hold(b, "pay", true)
			elif not yes: _hold(b, "pay", false)
			else: _tap("hook"); game.press("winch")
		JOY_BUTTON_B:
			if hauling:
				if yes: game.press("winch")
			elif yes:
				if not game.truck.handbrake and absf(game.truck.speed) > 2.2:
					hud.ebrake_hold = true; _hold(b, "park", true)
				else:
					hud.ebrake_hold = false; game.press("park")
			elif hud.fingers.get(900 + b, "") == "park":
				_hold(b, "park", false); hud.ebrake_hold = false
		JOY_BUTTON_Y: if yes: game.press("seat")
		JOY_BUTTON_LEFT_STICK: if yes: game.press("lights")
		JOY_BUTTON_RIGHT_STICK: if yes: game.press("close")
		JOY_BUTTON_LEFT_SHOULDER: if yes: game.press("lock" if game.truck.box.auto and game.truck.box.locks else "" if game.truck.box.auto else "down")
		JOY_BUTTON_RIGHT_SHOULDER: if yes: game.press("cam" if game.truck.box.auto else "up")
		_: if yes and STEP.has(b): var to := next(game.lever(), STEP[b]); if to: game.press(to)

const STEP := {JOY_BUTTON_DPAD_UP: "up", JOY_BUTTON_DPAD_DOWN: "down", JOY_BUTTON_DPAD_LEFT: "left", JOY_BUTTON_DPAD_RIGHT: "right"}
## The cross moves the lever as the gate is drawn: R lies to the right of 4H and below the bend.
static func next(at: String, way: String) -> String:
	var to: String = ({up = "2H", down = "4L", right = "reverse"} if at == Gate.MID else {down = Gate.MID} if at == "2H" else {up = Gate.MID, right = "reverse"} if at == "4L" else {up = Gate.MID, left = Gate.MID}).get(way, "")
	return to if Gate.AT.has(to) and to != at else ""

func _process(dt: float) -> void:
	if not on or Bot.on: return
	dt = minf(dt, .05); var w := _window(); var l := stick(JOY_AXIS_LEFT_X); var r := stick(JOY_AXIS_RIGHT_X); var rt := trigger(JOY_AXIS_TRIGGER_RIGHT); var lt := trigger(JOY_AXIS_TRIGGER_LEFT)
	if w:
		if w == chart: chart.glide(l * dt, r.x * dt, (rt - lt) * dt)
		elif not get_viewport().gui_get_focus_owner() or not get_viewport().gui_get_focus_owner().is_visible_in_tree(): _focus(w)
		return
	if not hud.visible: return
	if view >= 0:
		view += dt; if view > LONG: view = -1; hud.chart.emit(); return
	if r: game.look(r * r.length() * dt * 620, .0045)
	if hud.story.strip.visible or hud.story.list.visible:
		game.stick = Vector2.ZERO; step -= dt
		if hud.story.strip.visible and absf(l.x) > .5 and step <= 0: hud.story.pick(int(signf(l.x))); step = .22
		elif hud.story.list.visible and absf(l.y) > .5 and step <= 0: hud.story.lead(int(signf(l.y))); step = .28
		elif l.length() < .3: step = 0
		return
	if game.walker:
		game.stick = l; if l.length() < .1 and game.sprint: game.press("run") # it stops with the stick
		if (rt > .5) != pulled: pulled = rt > .5; _act(20, pulled)
		return
	for t in [["gas", rt, 21], ["brake", lt, 22]]:
		var had: bool = hud.fingers.has(900 + int(t[2]))
		if t[1] > 0: hud.pads[t[0]].level = t[1]; hud.fingers[900 + int(t[2])] = t[0]
		elif had: hud.fingers.erase(900 + int(t[2]))
		if t[1] > 0 or had: hud._holds()
	var x := curve(axes.get(JOY_AXIS_LEFT_X, 0.0)); if x: steering = true; game.wheel = -signf(x) * pow(absf(x), 1.5) * minf(1, float(Prefs.read("sense")))
	elif steering: steering = false; game.wheel = NAN

## The first thing of a window that can be chosen.
func _focus(w: Control) -> void:
	for c in w.find_children("*", "Control", true, false): if (c is BaseButton or c is Slider) and c.is_visible_in_tree() and c.focus_mode == Control.FOCUS_ALL and not (c is BaseButton and c.disabled): c.grab_focus(); return
