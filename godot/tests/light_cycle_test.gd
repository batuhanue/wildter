extends Node3D

var failures := 0

func check(value: bool, message: String) -> void:
	if not value:
		push_error(message)
		failures += 1

func _ready() -> void:
	var cycle := Day.new()
	add_child(cycle)
	var previous := cycle.calc(1439)
	for i in 1440:
		var now := cycle.calc(i)
		check(absf(now.daylight-previous.daylight)<.04,"discontinuous light at %d" % i)
		check(now.sun.is_normalized() and now.sun.dot(previous.sun)>.999,"discontinuous sun at %d" % i)
		previous = now
	for minute in [330,390,720,930,1110,1160,1320]:
		cycle.minutes = minute
		cycle.asked = 0
		cycle.tick(0, Vector3(100,2,40))
		var c := cycle.state
		var gold := Day.golden_hour_at(c.elevation,cycle.weather.x)
		print(minute," minutes  daylight ",c.daylight,"  gold ",gold)
		check(cycle.sun.light_energy>=0 and cycle.env.tonemap_exposure>0,"invalid exposure")
		if minute==1110: check(gold>.6 and c.daylight>.98,"evening sun")
		if minute==720: check(gold==0 and c.daylight==1,"midday")
		if minute==1320: check(gold==0 and c.night==1,"night")
		check(Day.golden_hour_at(c.elevation,1)==0,"overcast sky")
	print("Light cycle failures ",failures)
	get_tree().quit(int(failures>0))
