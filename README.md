# Wild Terrain · Physics Lab 0.1A

300 × 300 metrelik çevrimdışı test vadisi. Geçici kutular, silindirler ve düz renkler ölçek ile çarpışmaları değerlendirmek için kullanılır. Oyun tek araçla başlar.

## G1 ölçüm araçları

Oyun kodundan ayrı bir test sayfası, fizik kayıtları ve kaynak varlık envanteri bulunur. [Ortak ölçüm raporu](docs/performance/BASELINE.md) · [Araç ve dünya yetkisi](docs/performance/AUTHORITY.md) · [Meshy kaynakları](docs/performance/ASSETS.md)

Kurulumdan sonra Chrome ile `npm run g1` üç 15 saniyelik WebGL 2 koşusu başlatır. `npm run g1 -- --long` tek 20 dakikalık gerçek zamanlı sürüştür. `npm run g1 -- --cpu` Canvas kontrolünü, `npm run g1 -- --software` yazılımsal WebGL'e izin verilen tanılama yolunu çalıştırır. Gerçek adaptörü raporun adapter alanından kontrol edin. HTML ile JSON çıktıları test-results/g1 altındadır. npm run soak ayrı, hızlandırılmış fizik testidir.

GitHub Actions'taki Wildter-G1 arşivi yalnız test sayfasını içerir. ZIP'i açıp Wildter-G1.html dosyasını Chrome'da başlatın. Test penceresini ön planda sabit tutun. Kayıtları cihazdan dışarı göndermeden JSON olarak indirebilirsiniz.

## Çalıştırma

Node.js 24 önerilir. Alt sınır 22.18. Masaüstü Chrome ve klavye hedeflenir.

```sh
npm ci
npm run dev
```

Vite’ın gösterdiği yerel adresi açın. Üretim sürümünü denemek için aşağıdaki komutları çalıştırın.

```sh
npm run build
npm test
npm run soak
npm run ui -- --benchmark
npx vite preview
```

UI testi kurulu Google Chrome kullanır. Test sonuçları test-results dizinine yazılır. GitHub Actions çalışmasının **physics-lab** arşivinde dist ve test-results bulunur. Arşivi açıp üst dizininde `python -m http.server 8000 --bind 127.0.0.1 -d dist` çalıştırarak http://127.0.0.1:8000 adresine gidin. Dosya çift tıklamayla açılmaz.

| Tuş | İşlev |
| --- | --- |
| W / S veya ↑ / ↓ | Gaz, yön değiştirirken fren ve geri |
| A / D veya ← / → | Direksiyon |
| Space | Fren |
| C | Takip, kabin ve uzak kamera |
| M | Mini harita |
| R | Boş başlangıç noktasına kurtarma |
| T | Fizik ve görüntüleme ölçümleri |

**Pist seçmek için T tuşuna basın.** Vadi listesinden 15 düzenden birini seçin. Seçim, aktarma değişimi ve yük değişimi aracı pist başına alır. R mevcut deneyi yeniden başlatır. İlk dört pistin kenarlarında 10 metre aralıklı çizgiler bulunur. Son çizgi 50 metredir.

- Asfalt, çakıl, toprak ve çamurda hızlanma ile frenlemeyi karşılaştırın.
- 10°, 20° ve 30° rampalarda 4H ve 4L deneyin. 2H yalnız arka aksı sürer.
- Sol ve sağ teker engellerinde yay boylarını, yanal eğimde gövde yatışını izleyin. 120 kg seçeneği gerçek kütle ekler.
- Hendek, kaya, duvar ve kutu fizik denemeleridir. Devrilme platformunda sağ tekerlerin desteği kesilir. Yüklü durumda düz gazla deneyin.
- Panel açıkken JSON düğmesi en son 1.800 fizik adımına kadar komutları ve araç durumlarını dışa aktarır. D1–D5 otomatiktir. Devir ve kayma tahminidir.

Pencere odağını kaybettiğinde oyun durur. WebGL 2 açılamazsa CPU görünümü aynı Rapier simülasyonunu çizer. CPU görünümünde arazi daha seyrek örneklenir.

## Motor sesi

Ses kapalı başlar, Ses aç düğmesiyle yüklenir. Motor sesleri Engine Simulator ile her devir aralığı için ayrı üretilmiştir. Yeniden üretme ve lisans: [tools/engine-sim](tools/engine-sim/README.md).

[İlerleme](PROGRESS.md) · [Kabul kanıtları](docs/VEHICLE-ACCEPTANCE.md) · [Mimari kararlar](docs/ADR/0002-vehicle.md)

Sunucu, kalıcı kayıt, yaya karakteri ve kamp bu aşamanın dışında. Vercel için çıktı dizini dist. Bu aşamada ortam değişkeni veya Neon bağlantısı gerekmez.
