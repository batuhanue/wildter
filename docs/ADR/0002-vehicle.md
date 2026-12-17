# ADR 0002 · Araç simülasyonu 0.1A

17 Aralık 2026

## Şasi ve aktarma

Mevcut Rapier 0.19.3 CCD gövdesi korunur. Kutu collider bileşenleri şasi 1.300 kg, kabin 200 kg ve iki tampon 25'er kg. Üst yük seçilince 120 kg collider eklenir. Rapier atalet ve kütle merkezini yeniden hesaplar. Toplam uzunluk 4,04 m, tekerlerden genişlik 1,92 m, dingil açıklığı 2,50 m, iz 1,62 m, yarıçap 0,43 m. Kaput şasi üzerindeki geçici görseldir. Gizli doğrultma kuvveti yoktur.

Simülasyon profili src/simulation/core.ts (v2) ve src/simulation/drive.ts (v1) ile sürümlenir. Beş ileri oran, geri oran, basitleştirilmiş devir hesabı, parçalı doğrusal tork eğrisi ve 4,1 son dişli kullanılır. 2H arka aksa, 4H ve 4L dört tekere eşit tork talebi gönderir. 4L çarpanı 2,35. Karşı yön tuşu 0,45 m/s üstünde fren uygular. Fren kuvveti sabit adımla çarpılarak darbe sınırına dönüşür. Direksiyon Ackermann geometrisi ve hız sınırı kullanır. Debriyaj, ABS, diferansiyel kilidi ve bağımsız el freni uygulanmadı.

## Temas ve kayma

Her tekerin önceki fizik adımındaki temas noktası, ilgili zeminin grip ve direnç değerini belirler. Vites ve kuvvet sınırları bu örnekle hesaplanır. Mevcut adımda raycast boşa çıkarsa Rapier kuvvet aktaramaz. Yeni temasın motor tepkisinde bir adım gecikme olabilir. Boyuna kuvvet tahmini normal yük ve grip ile sınırlıdır. Yanal sürtünme Rapier kontrolcüsüne bırakılır. Hızla ölçeklenen yuvarlanma direnci noktada uygulanır. Kuvvet ve tork her adımda temizlenir.

Tekerin dönme hızı, temas noktasındaki bağıl hız ve iletilemeyen torkla tahmin edilir. Boyuna kaymada payda en az 1,5 m/s, yanal kaymada bağıl hız açısı kullanılır. Bu değerler ölçüm tahminidir. Tek ışın lastik genişliğini ve dik basamakların ön yüzünü taramaz. Tek taraflı dik basamak denemelerinde gövdenin takılması gözlendi. Sonraki değerlendirmede çoklu ray ve hacim taraması aynı pistte maliyet ve temas sürekliliğiyle karşılaştırılabilir. Bu sürümde fizik motoru değiştirilmedi.

## Deney düzeni

Doğal vadinin kuzeydoğusundaki pistler aynı üçgen ağdan üretilir. Yan eğimde araç kayabildiği için devrilme deneyi ayrı bir platformda sağ desteğin kesilmesine dayanır. Bu deney standart dönüşte devrilme eşiği ölçmez. Motor kuvveti dışında yapay devrilme darbesi yoktur.

Geliştirici paneli açıkken son 1.800 fizik adımı dairesel bellekte saklanır. Düzen değişimi kaydı temizler, seçilen piste taşır. JSON içindeki input.tick komuttan önceki indekstir, vehicle.tick adım sonrasındaki sayıdır. Çizim ölçümleri son tamamlanan kısa pencereye aittir. Tam deterministik test için başlangıç ve 90 boş adım dahil tests/vehicle.test.mjs düzeni kullanılmalıdır. Kısmi sürüş kaydı bir dünya kaydı değildir.
