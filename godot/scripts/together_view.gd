class_name TogetherView extends Node3D
## The others as one sees them (K8): each friend's own car, and the friend on foot as a plain figure. No lamp is
## added for them: the number of lights in the valley never changes. A car's model is read off the main thread.
const COAT := Color("8a9a6b"); const DARK := Color("424958"); const SKIN := Color("d4cabe"); const CAP := Color("c9a24a")
var game: Game; var shown := {}; var cloth: Material ## uid -> {car, fig, limbs, shins, want, ready, spin, stride, tail, was}

func look(dt: float, eye: Vector3) -> void:
	var t: Together = game.together
	for u: String in shown.keys():
		if t.mates.has(u) and not t.mates[u].b.is_empty(): continue
		shown[u].car.queue_free(); shown[u].fig.queue_free(); shown.erase(u)
	for m: Dictionary in t.near():
		if not shown.has(m.uid): shown[m.uid] = _make()
		var n: Dictionary = shown[m.uid]; var s := t.pose(m); var tv: TruckView = n.car; _car(n, m.car); tv.visible = n.ready
		if n.ready:
			tv.global_transform = s.at; n.spin = fmod(n.spin + s.speed * dt / maxf(.2, tv.tale.tyre[2]), TAU); n.tail = move_toward(n.tail, 1.0 if s.flags & Together.TRUNK else 0.0, dt * 1.6); tv.camp = move_toward(tv.camp, 1.0 if s.flags & Together.ROOF else 0.0, dt / 1.7)
			var hubs := []; for i in 4: hubs.append(Transform3D(Basis(Vector3.UP, s.steer if i < 2 else 0.0) * Basis(Vector3.RIGHT, n.spin), tv.data.rig["hub%d" % i].at))
			tv.pose(eye, hubs, false, 0.0, smoothstep(0, 1, n.tail) * 1.75, s.steer)
			tv.lights(game.day.state.night if s.flags & Together.LAMPS else 0.0, s.flags & Together.RUNS != 0) # the glass of its lamps glows; no light is added
		var f: Node3D = n.fig; f.visible = s.flags & Together.FOOT != 0; if not f.visible: continue
		var sat: bool = s.flags & Together.SAT != 0; var lain: bool = s.flags & Together.LAIN != 0; var step: float = n.was.distance_to(s.foot) if n.was != Vector3.INF else 0.0; n.was = s.foot; n.stride += step * 5
		# Seated or lying, the place told is the eye's: the hips come to the seat under it, the head to the pillow.
		var way := Vector3(sin(s.yaw), 0, cos(s.yaw)); var knee := 0.0
		if lain: f.position = s.foot + way * 1.66 - Vector3(0, .24, 0)
		elif sat: f.position = s.foot - Vector3(0, 1.5, 0); knee = clampf((s.foot.y - .86 - World.height(s.foot.x, s.foot.z)) / .3, 0, 1) * 1.45 # on the ground the legs lie out straight
		else: f.position = s.foot
		f.rotation = Vector3(-PI / 2 if lain else 0.0, s.yaw, 0)
		var swing := sin(n.stride) * .38 if step > .002 and not sat and not lain else 0.0; var ease := minf(1, dt * 15)
		for j in 4: var l: Node3D = n.limbs[j]; l.rotation.x = lerpf(l.rotation.x, (-1.45 if j < 2 else -.5) if sat else swing if j in [0, 3] else -swing, ease)
		for k: Node3D in n.shins: k.rotation.x = lerpf(k.rotation.x, knee, ease)

func _make() -> Dictionary:
	var tv := TruckView.new(); tv.beams = false; tv.visible = false; add_child(tv)
	if cloth == null: cloth = game.scenery.plain()
	var fig := Node3D.new(); var limbs := []; var shins := []; add_child(fig)
	_part(fig, Vector3.ZERO, [[Vector3(.43, .65, .29), Vector3(0, 1.12, 0), COAT], [Vector3(.41, .10, .30), Vector3(0, .90, 0), DARK], [Vector3(.27, .31, .26), Vector3(0, 1.61, 0), SKIN], [Vector3(.31, .13, .31), Vector3(0, 1.77, 0), CAP], [Vector3(.29, .04, .19), Vector3(0, 1.71, .16), CAP]])
	for side in [-1, 1]: # a leg bends at the knee, so that one can sit on a chair
		var thigh := _part(fig, Vector3(side * .115, .84, 0), [[Vector3(.18, .40, .21), Vector3(0, -.19, 0), DARK]]); limbs.append(thigh)
		shins.append(_part(thigh, Vector3(0, -.38, 0), [[Vector3(.17, .36, .20), Vector3(0, -.17, 0), DARK], [Vector3(.19, .13, .31), Vector3(0, -.395, .04), COAT]]))
	for side in [-1, 1]: limbs.append(_part(fig, Vector3(side * .29, 1.4, 0), [[Vector3(.14, .52, .19), Vector3(0, -.22, 0), COAT], [Vector3(.13, .12, .16), Vector3(0, -.53, 0), SKIN]]))
	return {car = tv, fig = fig, limbs = limbs, shins = shins, want = "", ready = false, spin = 0.0, stride = 0.0, tail = 0.0, was = Vector3.INF}
func _part(to: Node3D, pivot: Vector3, boxes: Array) -> Node3D:
	var st := SurfaceTool.new(); st.begin(Mesh.PRIMITIVE_TRIANGLES); for b: Array in boxes: TradeView._box(st, b[0], b[1], b[2])
	var p := MeshInstance3D.new(); p.mesh = st.commit(); p.material_override = cloth; p.position = pivot; to.add_child(p); return p
## The friend's car as it is named: asked for once, worn when it has been read.
func _car(n: Dictionary, id: String) -> void:
	var file := TruckView.file(id)
	if n.want != id: n.want = id; n.ready = false; ResourceLoader.load_threaded_request(file)
	if not n.ready and ResourceLoader.load_threaded_get_status(file) == ResourceLoader.THREAD_LOAD_LOADED: n.car.wear(id, ResourceLoader.load_threaded_get(file)); n.ready = true
