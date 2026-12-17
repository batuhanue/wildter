# Wild Terrain · 17 Aralık 2026

**Foundation 0.0 PASS** · paket 0.0.2 · doğrulanan oyun kodu [60cb94f](https://github.com/batuhanue/wildter/commit/60cb94f2c805fab08272c16c25429983932785ad).

- Başlangıç kaynağı 100bc04. Sabit saat, giriş, varlık kayıtları, dünya ve Rapier simülasyonu ayrıldı. Geçici modeller collider verisinden bağımsız.
- F00–F05 ve F07 geçti. F02 konum farkı 0 m, F04 kutu hareketi 7,481 m. F06 WebGL 2 yazılımsal ve CPU doğrulandı. Fiziksel GPU ile F09 gerçek mobil testi yapılmadı.
- F08 CPU 800 × 600 durgun araç ölçümü 60,02 s, 3.604 tick ve sıfır kayıp. [Rapor ve sınırlamalar](docs/ACCEPTANCE.md).
- Tekrar için Node 24 ve Chrome ile `npm ci && npm run build && npm test && npm run ui -- --benchmark`.
- Vercel yayını, Neon, sunucu, karakter, kamp ve final sanat çalışması uygulanmadı.
- **Duraklatıldı.** 02_PHYSICS_LAB_0.1_A_VEHICLE.md için ayrı kullanıcı onayı bekleniyor.
