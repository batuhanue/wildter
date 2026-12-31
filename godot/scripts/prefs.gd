class_name Prefs
## Everything the player sets, in user://settings.cfg.
const FILE := "user://settings.cfg"
const DEFAULTS := {steer = "wheel", sense = 1.0, pedal = 1.0, size = 1.0, spots = {}, day_speed = 1.2, volume = .8, volume_engine = 1.0, volume_world = 1.0, shake = 1.0, cam_far = 1.0, cam_high = 1.0, cam_wide = 1.0, meter = false, report = false, demo = false}
static var file: ConfigFile

static func _open() -> ConfigFile:
	if not file: file = ConfigFile.new(); file.load(FILE)
	return file
static func read(key: String, section := "play") -> Variant: return _open().get_value(section, key, DEFAULTS.get(key, false))
static func write(key: String, value: Variant, section := "play") -> void: _open().set_value(section, key, value); file.save(FILE)
