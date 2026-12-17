# Vehicle B • Araç telemetrisi ve sürüm karşılaştırması

17 Aralık 2026 · Koordinasyon v1 G4, Vehicle Physics Code Review v1 §§3–4, 6, 8 B ve ADR 0002. T2 referansı [2268af7](https://github.com/batuhanue/wildter/tree/2268af7b88770bba45e23e3861b22f886b7b65fa). [Makine verisi](../../reports/vehicle-b.json).

[Kabul koşusu](https://github.com/batuhanue/wildter/actions/runs/50142346918) · [Sürüş kayıtları](https://github.com/batuhanue/wildter/actions/runs/50142346918/artifacts/17157373245)

## Oyunda kullanım

T ile fizik panelini açın. Araç dinamikleri seçeneği ek satırları gösterir. Panel açıkken fizik adımları kaydedilir. Ek satırları gizlemek kaydı durdurmaz. JSON düğmesi son 1.800 örneği zaman sırasıyla indirir. Kesintisiz kayıtta bu 30 saniyedir. Panel kapalıyken aradaki adımlar kayda girmez. Pist, aktarma, T1/T2 veya üst yük değişiminde yeni kayıt başlar.

## JSON şeması 2

| Alan | Kaynak ve anlam |
|---|---|
| input.tick / vehicle.tick | n numaralı komut, n + 1 durumunu üretir. Sayaçların başlangıcı farklı olabileceği için oyun saati ile fizik adımını ayrı izleyin. |
| steeringInput / filteredSteeringRad | Temizlenmiş direksiyon girdisi ve mevcut hız filtresi sonrası direksiyon açısı. |
| yawRateRadS / lateralG / longitudinalG | Rapier açısal hızının gövde Y bileşeni ve doğrusal hız farkının gövde X/Z bileşenleri. İvme 9,81 m/s² ile ölçeklenir. Yerel +X sola, +Z ileriye bakar. |
| assist | Geri yön kilidi etkinliği. Ayrı çekiş veya direksiyon yardımcısı yok. Bunların ek kuvvet ve düzeltme değerleri sıfır. |
| engineTorqueNm / requestedN / force | Motor eğrisinden hesaplanan tork, teker talebi ve sınırlandırılmış motor komutu. Yere iletilen net kuvvet olarak yorumlanmamalı. |
| brakeInput / brakeImpulseNs | Fren girdisi ve kontrolcüye gönderilen teker fren darbesi sınırı. |
| forwardImpulseNs / sideImpulseNs | Rapier kontrolcüsünün bildirdiği boyuna ve yanal darbeler. N·s birimindedir. |
| normalLoadN / terrain.normal | Kontrolcü süspansiyon kuvveti ve temas yüzeyinin dünya koordinatlarındaki normali. |
| loads | Aks ve taraf toplamları. Öne ve sola yük değişimi, kütle merkezi ile aks geometrisine dayalı statik paydan sapmadır. Eğim ve tek taraflı temas da bu değeri etkiler. |
| compressionSpeedMps | Ardışık temaslardaki yay boyu değişimi. Sıkışmada pozitif, açılmada negatif. |
| controllerAngleRad / controllerOmegaRadS | Rapier ışınlı teker açısı ve ardışık açılardan hesaplanan hız. |
| longitudinalMps / lateralMps | Önceki temas noktasında, hareketli zeminin hızı çıkarılmış teker doğrultusundaki ve yanındaki hız. |
| omega / slipRatioEstimate / slipAngleDeg | Mevcut teker modeli açısal hız tahmini, normalize kayma ve düşük hız tabanlı kayma açısı. Fiziksel lastik sensörü yok. |
| lockCandidate | Fren komutunda 1,5 m/s üstünde tahmini teker çevre hızı boyuna hızın %10 altındaysa işaretlenir. Kontrolcüde doğrulanmış kilitlenme veya ABS ölçümü değildir. |

Havada yeni temas alanları null olur. İlk temas adımında türevler ve kayma boş kalır. Süspansiyon ve temas sonrası darbeler güncel kontrolcü adımından gelir. Kuvvet sınırlarında T2'nin önceki teması kullanılır. Eski JSON alanları uyumluluk için korundu. Temas noktasını okurken contact koşulunu denetleyin.

## Karşılaştırma

19 senaryo × kuru/ıslak × 30/60/120 Hz giriş zamanlaması. Fizik 60 Hz. Her durumun gövde kayıtları, şasi açısal hızı, devir, vites ve teker temas, uzunluk, yük, açı, kuvvet, fren, kayma, açısal hız ve tutuş verileri SHA-256 özetiyle T2'ye karşı kontrol edildi. Bu eşitlik aynı CI ortamı ve sabit komut dizileri için geçerlidir. Her 60 Hz koşusunun ayrıntılı adımları sıkıştırılmış JSON dosyasında tutulur.

T01 kuru asfaltta 0–30 km/sa 2,067 s ve 0–60 km/sa 4,55 s. Islakta 0–60 km/sa 4,567 s. Hızlanma eşiği süreleri yalnız launch kayıtlarında anlamlıdır.

T02 için 90 hazırlık adımından sonra şasiye başlangıç hızı atandı. Yatay hız 0,1 m/s altına ilk düştüğünde Z farkı kaydedildi. Teker tahminleri başlangıç hızına zorlanmadı. Her fren koşusunda bir adım kilit adayı görüldü. Başlangıçtaki hız ataması bu işareti etkileyebilir.

| Yüzey | Başlangıç km/sa | Kuru m | Islak m |
|---|---:|---:|---:|
| Asfalt | 25 | 2,333 | 2,523 |
| Asfalt | 50 | 8,637 | 9,890 |
| Asfalt | 80 | 22,250 | 22,748 |
| Çakıl | 25 | 2,882 | 3,666 |
| Çakıl | 50 | 11,077 | 13,939 |
| Çakıl | 80 | 27,039 | 33,324 |
| Çamur | 25 | 6,416 | 8,479 |
| Çamur | 50 | 20,621 | 28,426 |
| Çamur | 80 | 47,344 | 66,767 |

T03–T04 için sabit direksiyon ve slalom kullanıldı. Sabit yarıçap garantisi yok. Islak dönüşte yanal ivme tepe değeri 0,298 g, slalomda 0,427 g. T05 sağ ve sol basamakta ıslak durumda tepe mutlak yay hızı yaklaşık 3,30 m/s. T06 karma zeminde fren ve T07 5° eşdeğer yerçekimi yüküyle çamur kalkışında 2H, 4H ve 4L kaydedildi. T08 üç zamanlamanın simülasyon karşılaştırmasıdır. Test gerçek ekran yenileme hızını ayarlamaz. Lastik kuvvet modeli, sürüş yardımı ve süspansiyon çözümü değiştirilmedi.

## Donanım ve sınırlar

Intel Arc 130V, Chrome 159, WebGL 2, Three r180, Rapier 0.19.3, 1920 × 1080, seed 84. G1 ıslak asfalt rotası, üç kamera, HUD kapalı. Yerel çevrimdışı prob T1 görüntüleme yolunu ve güncel B simülasyon dosyalarını kullandı. Kamera başına ayrı sonuç çıkarılmadı. Kayıt açık denemesi 1.800 öğelik halka belleğe teker verilerini kopyalar. Panel metni ve dosya indirme süresi bu ölçüme dahil değildir.

| 30 s | Ortalama FPS | Kare p95 / p99 ms | Fizik p95 ms | GPU p95 ms |
|---|---:|---:|---:|---:|
| Kopyalama kapalı | 56,33 | 18,20 / 18,40 | 0,60 | 3,95 |
| Kopyalama açık | 56,39 | 18,20 / 18,40 | 0,60 | 3,89 |

Her koşu 1.800 adım ve 249,91 m. Kayıp adım yok. Her iki ölçümde de B sayaçları aktiftir. Bu iki kısa koşuyla B öncesine göre maliyet çıkarılamaz. Kare süresi hedefi 16,67 ms karşılanmadı. B sürümünde 20 dakikalık gerçek zamanlı test, mobil, termal ölçüm ve kör oyuncu testi yapılmadı.

## Tekrar

Node 24, Chrome ve tam Git geçmişiyle temiz bir kopyada aşağıdaki komutlar çalıştırılır. Eski T1 ve T2 sınamaları dahil iş akışı .github/workflows/vehicle-b.yml içindedir.

```sh
npm ci
npm run build
npm test
npm run soak
npm run ui -- --benchmark
mkdir .vehicle-base
git archive 2268af7b88770bba45e23e3861b22f886b7b65fa src | tar -x -C .vehicle-base
node tests/vehicle-b/compare.mjs
node tests/vehicle-b/browser.mjs
```
