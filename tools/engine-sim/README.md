# Engine Simulator ses bankası

Oyundaki motor sesleri [Engine Simulator](https://github.com/Engine-Simulator/engine-sim-community-edition) ile üretilir. Kod, [engine-sim-sound-exporter](https://github.com/Talhasarac/engine-sim-sound-exporter) çatalının a548360 sürümünden derlenir. Motor, Chevrolet 454 (7,4 L V8 kamyon) betiğidir (v8.mr). build.sh rölanti kelebeğini 0,991 → 0,9935 yapar; motor ~670 d/d'de kendi rölantisine oturur.

```sh
bash tools/engine-sim/build.sh
node tools/engine-sim/render.mjs
```

build.sh kaynağı .cache/engine-sim altına indirir, Linux yamalarını uygular ve clang ile yalnız dışa aktarıcıyı derler. Masaüstü uygulaması, ses kartı ve Discord bağımlılığı yoktur. render.mjs, export.cpp aracını paralel çalıştırır.

- 13 devir noktası, oyunun 850–6000 d/d aralığında. V8 bu noktaları 670–5000 d/d'de doğrusal eşlenmiş devirde kaydeder (sim_rpm). Her noktada yüksüz (gaz 0, motor freni) ve yüklü (tam gaz) iki döngü. Devir dinamometre ile sabitlenir. Her döngü tam sayıda 720° çevrimden oluşur ve uçları birbirine bağlanır.
- Olaylar: çalışma (solenoid → marş → ateşleme → rölanti, tek kayıt), başarısız marş ve stop. Simülatörün marş evresi düz bir cızırtı olduğundan marş, starter.mjs ile motorun kendi rölanti kaydındaki ateşleme darbelerinden, krank hızında ve kompresyon ritmiyle üretilir; ilk duyulur ateşlemede simülatöre geçilir. Olayların rölantisi rölanti döngüsünün seviyesine eşitlenir.
- Geri vites uğultusu oyunda üretilir (17 dişli ara dişli, motor devriyle).
- Ses seviyesi K ağırlıklı ölçülür. Hedef eğri yüklüde −18 → −9 dB, yüksüzde −27 → −19 dB. Tepe −1 dBFS altındadır.
- Çıktılar public/audio/engine, src/client/engine.json ve reports/engine-audio.json dosyalarıdır. tools/audio-release.mjs her derlemede boyut, SHA-256, WAV başlığı ve döngü uzunluğunu doğrular.

Oyunda iki komşu devir noktası ve iki yük katmanı eşit güçle karıştırılır. Çalma hızı gerçek devir / nokta devridir. Komşu noktalar arasındaki oran yaklaşık 1,18'dir.

## Lisans

Engine Simulator: Copyright 2022 AngeTheGreat (Ange Yaghi), MIT lisansı. linux.patch ve linux-scs.patch bu kodun Linux/clang derlemesi için değişiklikleridir. Lisans metni, build.sh'nin indirdiği kaynağın LICENSE dosyasındadır.

Godot sürümü `--dry 1` seçeneğini kullanır: kayıt odası, hava gürültüsü ve titreme kapalıdır, yalnız egzozdaki basınç çıkar. Her aracın kendi motor tanımı `tools/godot/art/cars/voices.mjs` içinde `godot/data/cars.json` sayılarından yazılır; sesi `tools/godot/sounds/engine.py` kurar.
