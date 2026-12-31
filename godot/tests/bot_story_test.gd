extends Node
## Long functional journey. Use an isolated/restored test user directory.
## Stops after the story book; this is not a phone performance result.
var main: Node; var bot: Bot; var began := 0
func _ready() -> void:
	Bot.on = true; Bot.again = true
	main = load("res://main.tscn").instantiate(); add_child(main)
	for n in main.find_children("*", "", true, false):
		if n is Bot: bot = n
	Engine.max_fps = 0; began = Time.get_ticks_msec()
func _process(_dt: float) -> void:
	if not bot or not bot.active: return
	if bot.stage == "dolaşım":
		set_process(false); await bot.stop()
		var done: int = main.game.story.done.size()
		print("BOT_STORY_COMPLETED ", done, " / 29; ", JSON.stringify(bot.last_report.ozet))
		get_tree().quit(0 if done == 29 else 1)
	elif Time.get_ticks_msec() - began > 1800000:
		set_process(false); await bot.stop(); print("BOT_STORY_TIME_LIMIT ", JSON.stringify(bot.last_report.ozet)); get_tree().quit(2)
