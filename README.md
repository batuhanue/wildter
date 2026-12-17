# Wild Terrain · Foundation 0.0

300 × 300 metrelik çevrimdışı test vadisi. Geçici kutular, silindirler ve düz renkler ölçek ile çarpışmaları değerlendirmek için kullanılır. Oyun tek araçla başlar.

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
npm run ui -- --benchmark
npx vite preview
```

UI testi kurulu Google Chrome kullanır. Test sonuçları test-results dizinine yazılır. GitHub Actions çalışmasının **foundation** arşivinde dist ve test-results bulunur. Arşivi açıp üst dizininde `python -m http.server 8000 --bind 127.0.0.1 -d dist` çalıştırarak http://127.0.0.1:8000 adresine gidin. Dosya çift tıklamayla açılmaz.

| Tuş | İşlev |
| --- | --- |
| W / S veya ↑ / ↓ | Gaz, yön değiştirirken fren ve geri |
| A / D veya ← / → | Direksiyon |
| Space | Fren |
| C | Takip, kabin ve uzak kamera |
| M | Mini harita |
| R | Boş başlangıç noktasına kurtarma |
| T | Fizik ve görüntüleme ölçümleri |

Pencere odağını kaybettiğinde oyun durur. WebGL 2 açılamazsa CPU görünümü aynı Rapier simülasyonunu çizer. CPU görünümünde arazi daha seyrek örneklenir.

[İlerleme](PROGRESS.md) · [Kabul kanıtları](docs/ACCEPTANCE.md) · [Mimari kararlar](docs/ADR/0001-foundation.md)

Sunucu, kalıcı kayıt, yaya karakteri ve kamp bu aşamanın dışında. Vercel için çıktı dizini dist. Bu aşamada ortam değişkeni veya Neon bağlantısı gerekmez.
