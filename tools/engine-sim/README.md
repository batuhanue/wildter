# Engine Simulator ses bankası

Oyundaki motor sesleri [Engine Simulator](https://github.com/Engine-Simulator/engine-sim-community-edition) ile üretilir. Kod, [engine-sim-sound-exporter](https://github.com/Talhasarac/engine-sim-sound-exporter) çatalının a548360 sürümünden derlenir. Motor betiği atg-video-2/03_2jz.mr, yani sıralı altı silindir "2JZ [I6]" motorudur.

```sh
bash tools/engine-sim/build.sh
node tools/engine-sim/render.mjs
```

build.sh kaynağı .cache/engine-sim altına indirir, Linux yamalarını uygular ve clang ile yalnız dışa aktarıcıyı derler. Masaüstü uygulaması, ses kartı ve Discord bağımlılığı yoktur. render.mjs, export.cpp aracını paralel çalıştırır.

- 13 devir noktası, 850–6000 d/d. Her noktada yüksüz (gaz 0, motor freni) ve yüklü (tam gaz) iki döngü. Devir dinamometre ile sabitlenir. Her döngü tam sayıda 720° çevrimden oluşur ve uçları birbirine bağlanır.
- Olaylar: marş (ateşleme kapalı), çalışma (marş → rölanti), başarısız marş ve stop. Rölanti, tork sınırlı dinamometreyle 850 d/d'de tutulur.
- Ses seviyesi K ağırlıklı ölçülür. Hedef eğri yüklüde −18 → −9 dB, yüksüzde −27 → −19 dB. Tepe −1 dBFS altındadır.
- Çıktılar public/audio/engine, src/client/engine.json ve reports/engine-audio.json dosyalarıdır. tools/audio-release.mjs her derlemede boyut, SHA-256, WAV başlığı ve döngü uzunluğunu doğrular.

Oyunda iki komşu devir noktası ve iki yük katmanı eşit güçle karıştırılır. Çalma hızı gerçek devir / nokta devridir. Komşu noktalar arasındaki oran yaklaşık 1,18'dir.

## Lisans

Engine Simulator: Copyright 2022 AngeTheGreat (Ange Yaghi), MIT lisansı. linux.patch ve linux-scs.patch bu kodun Linux/clang derlemesi için değişiklikleridir. Lisans metni, build.sh'nin indirdiği kaynağın LICENSE dosyasındadır.
