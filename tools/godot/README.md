# Godot sürümü için aktarım

Dünya, modeller ve dokular web oyununun kendi kodundan üretilir. `godot/world` ve `godot/textures` depoda durmaz.

Geliştirme sunucusu 5199 portunda açıkken, depo kökünden sırayla:

1. `node tools/godot/maps.mjs` (1 metrelik zemin ve ot haritaları)
2. `node tools/godot/bake.mjs` (dünya, modeller, araç)
   ve `node tools/godot/life.mjs` (telsiz mırıltısı, kopan misina ve iş bitti sesi; ötekilerin yerini `tools/godot/sounds` aldı)
   ve `node tools/godot/cabins.mjs`, ardından `godot --headless --path godot --script res://tools/cabins.gd -- "$PWD/.cache/godot-bake"` (arsalar ve kulübenin yapım aşamaları)
   ve `node tools/godot/art/apply.mjs` (Godot'un sanat geçişi: kendi modellerim, köy eşyası, yol kenarları; özgün pişirmeyi `world.base.json` olarak saklar)
   ve `node tools/godot/stage.mjs` (katalog, hangar ve patlayan lastik sesleri)
   ve `mkdir -p godot/world/voices && cp tools/godot/voices/*.res godot/world/voices/` (elli aracın ve Wildter'ın motor sesleri; yeniden üretmek için `tools/engine-sim/build.sh`, `node art/cars/voices.mjs`, `python sounds/engine.py`, `voices.gd`, sonra çıkan dosyalar `tools/godot/voices` içine)
3. `node tools/godot/textures.mjs` (dokular ve içe aktarma ayarları), `node tools/godot/ui.mjs` (simgeler ve harita resmi)
4. `godot --headless --path godot --import`
5. `godot --headless --path godot --script res://tools/cook.gd -- "$PWD/.cache/godot-bake"`
   and `godot --headless --path godot --script res://tools/sound.gd` (kayıtlar ve `tools/godot/sounds/nature.res` tek pakete, `world/audio.res`)
   ve `godot --headless --path godot --script res://tools/grade.gd` (renk tablosu)
   ve `godot --headless --path godot --script res://tools/stand.gd -- "$PWD/.cache/godot-bake"` (zemine işlenmiş gök payı ve duvar dibi)

Çevre sesleri (adım, teker, su, hava, odun, hayvan, takım) `tools/godot/sounds/nature.res` içinde hazır durur; her pişirmede yeniden üretilmez.
Değiştirmek için `tools/godot/sounds/make.py` (earshot ister, komutları dosyanın başında), sonra `godot --headless --path godot --script res://tools/nature.gd`, sonra `sound.gd`.

Model önizleme: `node tools/godot/art/preview.mjs out.png wares.ts:churns yard.ts:silo --cols=2`.

## Arayüz, sınama ve APK

- `node tools/godot/ui.mjs`: simgeler, direksiyon ve harita resmi.
- `node tools/godot/trace.mjs trace.json`, sonra `godot --headless --path godot --script res://tests/dynamics_test.gd -- trace.json`:
  aktarma ve lastik hesabı web ile satır satır karşılaştırılır.
- `sh tools/godot/apk.sh`: imzalı `godot/build/wildter.apk`. Gölgelendiricileri de önceden derlemek için ekran gerekir:
  `GODOT_ARGS="--rendering-method mobile" xvfb-run -a sh tools/godot/apk.sh`.
- `node tools/godot/airshaders.mjs`: rüzgâr, pus, yağmur ve mercek lekelerini web GLSL kaynağından üretir. Polen, yaprak ve ışık huzmeleri doğrudan Godot tarafında düzenlenir.
- `godot --headless --path godot --fixed-fps 60 res://tests/kick_test.tscn`: kameranın asfaltta, arazide ve inişte ne kadar sarsıldığını yazar.
- Oyundaki "Ölçüm" satırı kare hızını, GPU/CPU süresini ve ısıyı yazar; 10 saniyede bir satır kaydeder, menüden kopyalanır.
- `godot --headless --path godot res://tests/hud_test.tscn` puts a finger on every control and checks the game's answer.

## Süresiz test modu

Ayarlar → Oyun → Test modu → Başlat. Durdur ve rapor düğmesi JSON'u kaydeder.
Görevler, kurtarma müdahaleleri, rapor alanları ve doğrulama komutları: [Test modu](../../docs/TEST-MODE.md).
