# Vehicle C • Deneysel lastik modeli

17 Aralık 2026 · Koordinasyon v1 G4, Vehicle Physics Code Review v1 §§4, 6, 8 C, Terrain Interaction Roadmap v1 §§5, 8–9 ve ADR 0002. Referans [Vehicle B 992b0eb](https://github.com/batuhanue/wildter/tree/992b0eb3f479d75cd1f1b34a1cac06454024392e). [Ölçümler ve karşılaştırma özetleri](../../reports/vehicle-c.json).

**Karar** — Deneysel mod karşılaştırma için kullanılabilir. Varsayılan legacy-raycast korunuyor. Karma yüzeyde yüksek yön sapması ve çamurda uzayan fren mesafeleri nedeniyle varsayılan modele geçiş önerilmedi.

## Kullanım

T ile fizik panelini açıp Lastik listesinden Standart · Rapier veya Deneysel · Vehicle C seçin. Aynı pist, nem, aktarma ve yükle karşılaştırın. Seçimi değiştirmeden önce JSON kaydını indirin. Değişim aracı sıfırlar ve kayıt geçmişini temizler. Standart mod şema 2 ile uyumlu kalır. Deneysel şema 3, teker başına patch nesnesini içerir. fx/fy ortalama kuvvet (N), ix/iy darbe (N·s), capX/capY kuvvet sınırı, peak en yüksek elips kullanımı, omega açısal hız (rad/s), angle adım boyunca açısal yer değiştirme (rad), slipAngle radyandır. slipAngleDeg derece olarak kalır. brakeNm tekerde kullanılan fren torku büyüklüğüdür.

## Tek kuvvet kaynağı

Deneysel seçimde Rapier ışınları, yaylar ve gövde çözümü çalışır. Motor ve fren komutları, lastik sürtünmesi ile yanal sertlik sıfırlanır. Standart yuvarlanma kuvveti ve tahmini teker dönüşü dalı atlanır. Her adımda Rapier'in iki lastik darbesi ve iki komutunun sıfır kaldığı doğrulanır. Dört tekerin çözümü aynı gövde hızlarından hesaplanır. Temas düzlemindeki darbeler gövdeye temas noktasından birer kez uygulanır. Dinamik zemin için ters darbe de kodlanmıştır. Hareketli cisimle momentum dengesi ayrı sınanmadı.

60 Hz fizik adımı sekiz lastik alt adımına ayrılır. Teker ataleti 2,8 kg·m², düşük hız düzenleme eşiği 1,5 m/s ve açısal hız üst sınırı 165 rad/s. Motor torku, temasın tepki torku, yatak direnci ve fren bütçesi açısal momentumu günceller. Fren bütçesi dönüş yönünü tek başına ters çeviremez. Havada teker dönebilir, zemin darbesi üretilmez. Temas yeniden geldiğinde güncel yük ve yüzey okunur.

Her alt adımda boyuna sınır 0,45 × tutuş × normal yük, yanal sınır 0,42 × tutuş × normal yüktür. Boyuna kuvvet ve yuvarlanma direnci birlikte, yanal kuvvetle aynı elips içinde sınırlandırılır. Taşıt kütlesinin dörtte biriyle yapılan yerel hız yaklaşımı tam gövde atalet çözümünün yerine geçmez. Motor devri hâlâ şasi hızına bağlıdır. Diferansiyel, debriyaj, ABS, deformasyon ve çoklu temas ışını eklenmedi.

## Kabul ve sınırlar

Tek tekerde 378 pasif enerji ve elips kombinasyonu, ileri/geri simetri, kaymasız yuvarlanma, boştaki teker, fren kilidi, yük ve tutuş tepkisi sınandı. Sabit 3.800 N yükte 2.736 N boyuna kuvvet, 10 m/s yanal hız eklendiğinde 256,42 N oldu. Aynı durumda yanal kuvvet −2.541,20 N. Sayısal tolerans 1e−9.

19 pist ve komut dizisi × kuru/ıslak × iki model ile 76 ayrı iz üretildi. Her iz aynı 60 Hz sabit fizik adımında 30/60/120 Hz zamanlayıcılarla çalıştırıldı. Toplam 228 koşunun kendi modeli içindeki özetleri eşleşti. Standart modun 38 özeti ayrıca Vehicle B kaynak sürümüyle eşleşti. Zamanlayıcı değerleri ekran FPS ölçümü değildir. Sayısal eşitlik aynı ortam ve girişler içindir.

Fren başlangıcında gövdeye test hızı ve tekerlere buna uygun dönüş hızı atandı. Net ilerleme, yatay hız ilk kez 0,1 m/s altına düştüğünde kaydedildi. İlk denemede deneysel 80 km/sa ıslak çamur koşusu şeridin dışına çıktı. Bu sonuç dışlandı. Son testte Z = −60 m geçildiğinde araç aynı düz şeritte 68 m geri yerleştirildi. Hız ve teker durumu korundu, konum aktarımı ölçümden düşüldü. Her temasın malzemesi kontrol edildi. Standart moddaki kilit adayı ile deneysel moddaki sıfıra yakın teker hızı farklı tanımlar kullanır.

| Şerit | km/sa | Standart kuru m | Deneysel kuru m | Standart ıslak m | Deneysel ıslak m |
|---|---:|---:|---:|---:|---:|
| Asfalt | 25 | 2,33 | 2,39 | 2,52 | 2,55 |
| Asfalt | 50 | 8,64 | 9,27 | 9,89 | 9,96 |
| Asfalt | 80 | 22,25 | 22,12 | 22,75 | 22,82 |
| Çakıl | 25 | 2,88 | 2,96 | 3,67 | 3,78 |
| Çakıl | 50 | 11,08 | 11,38 | 13,94 | 14,63 |
| Çakıl | 80 | 27,04 | 28,81 | 33,32 | 36,34 |
| Çamur | 25 | 6,42 | 9,23 | 8,48 | 13,60 |
| Çamur | 50 | 20,62 | 34,54 | 28,43 | 49,22 |
| Çamur | 80 | 47,34 | 82,06 | 66,77 | 114,34 |

## Bulgular ve açık riskler

- T01 kuru asfaltta 0–30 km/sa standart 2,07 s ve deneysel 2,17 s. 0–60 km/sa sırasıyla 4,55 s ve 4,75 s.
- T03 ve T04 için CI sabit direksiyon ile slalom kayıtlarını içerir. Ek yerel deneyde 45 m hedef yarıçaplı yay ve ani şerit değişimi iki nem × iki model × iki tekrarla çalıştırıldı. Aynı model ve senaryo tekrarı birebir eşleşti. Islak yayda en yüksek radyal sapma 0,122 ve 0,123 m. Islak ani manevrada tepe yatış 0,41° ve 3,76°. Bütün yay boyunca zorlanmış bir sabit yarıçap yoktur. Ölçüm hedef yörüngeye göre yapılır.
- T05 tek teker basamağında iki yönde ve iki nemde askı ile temas kaydı alındı. Tek ışının geometrik kısıtları sürüyor.
- T06 25 km/sa ıslak asfalt–çamur karma freninde tepe yön sapması 5,14° → 59,34°. Düşük tutuşla yüksek tutuşun birlikte bulunduğu koşulda kontrol kaybı riski önemli. Deneysel modun teker kilidi ve eşzamanlı yanal kuvvet tepkisi ayrıca incelenmeli. Otomatik yön düzeltmesi eklenmedi.
- T07 5° eğime eşdeğer yerçekimi, %32 gaz, üç saniye ve ıslak çamur. Standart 2H / 4H / 4L mesafeleri 0,106 / 1,046 / 2,516 m. Deneysel 0,122 / 1,009 / 3,181 m.

Yerel donanım kontrolü Intel Arc 130V, 1920 × 1080, WebGL 2, Chrome 159, Three r180 ve Rapier 0.19.3 ile yapıldı. Çevrimdışı G1 asfalt ileri–geri probunda güncel sürüş modülü ve ıslak profil kullanıldı. HUD kapalı. Her model için tek 30 saniyelik koşuda 1.800 fizik adımı, üç yön değişimi ve sıfır kayıp süre ölçüldü. Her iki koşuda yaklaşık 60 FPS ve kare p95/p99 16,80/16,90 ms. Fizik p95 0,70 → 0,80 ms. 16,67 ms hedefi karşılanmadı. İki kısa koşu kalıcı performans farkı göstermez. C için 20 dakikalık gerçek zamanlı sürüş, mobil ölçüm, oyuncu değerlendirmesi ve gerçek araç kalibrasyonu yapılmadı.

## Tekrar

Node 24, Chrome ve geçmişi içeren temiz klon gerekir. Standart regresyonlar ve T1, T2, Vehicle B tekrarları .github/workflows/vehicle-c.yml içinde bulunur. Yerel ek yörünge deneyi path.mjs komutuyla çalışır.

```sh
npm ci
npm run build
npm test
mkdir .vehicle-c-base
git archive 992b0eb3f479d75cd1f1b34a1cac06454024392e src | tar -x -C .vehicle-c-base
node tests/vehicle-c/rig.mjs
node tests/vehicle-c/compare.mjs
node tests/vehicle-c/path.mjs
node tests/vehicle-c/browser.mjs
```

[Karşılaştırma ve mod geçişleri](https://github.com/batuhanue/wildter/actions/runs/50144874303) · [76 ham iz](https://github.com/batuhanue/wildter/actions/runs/50144874303/artifacts/17156193901)
