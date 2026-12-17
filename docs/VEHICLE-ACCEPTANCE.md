# Physics Lab 0.1A · Araç testleri

17 Aralık 2026 · [Ölçülen fizik sürümü 08b605e](https://github.com/batuhanue/wildter/commit/08b605e8ac9e0ffd196c75a3cc99645d478c2884) · [GitHub Actions #12](https://github.com/batuhanue/wildter/actions/runs/50007690665)

**V01–V08 PASS.** Rapier 0.19.3, 60 Hz, seed 84. Denemeler aksi belirtilmedikçe 4H, boş araç ve 90 boş başlangıç adımı kullanır. Sayılar bu prototipe aittir.

| Test | Sonuç |
| --- | --- |
| V01 | Düz asfalt, tam gaz. 0–30 km/sa üç tekrarın her birinde 2,067 s. Fark 0 adım. |
| V02 | Tam fren. Asfalt 25,178 km/sa başlangıçtan 2,353 m ve 0,717 s. Çamur 25,016 km/sa başlangıçtan 6,400 m ve 2,033 s. Üçer tekrarda yüzey içi mesafe farkı 0 m. Başlangıç 25 km/sa eşiğinin ilk aşıldığı adım, bitiş 0,36 km/sa altı. |
| V03 | 30 ve 60 FPS tekrarında aynı 240 komut. Eksen başına 1 mm sınırı kayan nokta yuvarlaması için, bir fizik adımındaki olağan hareketin çok altında. F02 ayrıca 300 komutla geçti. |
| V04 | Tek teker engelinde iki yönde en yüksek ön yay boyu farkı 0,228 m, yatış 8,88°, ön teker yük farkı yaklaşık 6.337 N. Chrome CPU görüntüsünde sol ön yay sıkışması ve gövde yatışı gözlendi. |
| V05 | Arka tekerler platformdayken 15 adım boyunca iki ön teker boşta, ön çekiş kuvvetleri 0 N. 20 adım sonunda 1,51 km/sa. |
| V06 | Üst yüklü araçta sağ desteği biten platform, gaz 0,80 / 1,00 / 0,73. Mutlak yatış 97,0° / 170,9° / 178,5°. Otomatik kurtarma yok. R ile toparlandı. |
| V07 | Kütle 1.550 → 1.670 kg. Yerel kütle merkezi yüksekliği 0,0994 → 0,1957 m. Eşzamanlı örnekler arasında en büyük yatış farkı virajda 0,068°, yanal rampada 2,448°. Yanal rampada iki tepe açı birbirine çok yakındır. |
| V08 | İleri ve geri geçişte fren önceliği. CCD açık. Duvara 0,38 gazla yaklaşımda en büyük temas derinliği 7,3 mm. F04 35 kg kutu 6,02 m itildi. |
| V09 | Hızlandırılmış simülasyon PASS. 72.000 adım, 1.200 s oyun zamanı, 18,83 s işlem süresi. 123 yön değişimi, 10,70 km boyuna hareket. Çökme ve sıfırlama yok. Fizik p50 0,315 ms, p95 0,390 ms. Sabit 30 FPS girdisinde en fazla iki bekleyen adım, kayıp 0. GC sonrası heap farkı +480.888 bayt. Gerçek zamanlı 20 dakika tarayıcı sürüşü NOT RUN. |

## Kanıt ve sınırlar

Her çalışmanın physics-lab arşivinde dist ve test-results bulunur. replay.json girdileri, fren hız serilerini ve yük farklarını, soak.json bellek örneklerini, drive.json tarayıcıdan alınmış kaydı içerir. V04.jpg tek teker denemesidir. benchmark.json bir dakikalık CPU testi içindir. F00–F08 geriye dönük çalıştırıldı. WebGL 2 SwiftShader, fiziksel GPU ve gerçek dokunmatik cihaz NOT RUN. F09 düğmeleri gizli. [Foundation raporu](ACCEPTANCE.md) önceki sürüme aittir.

İlk denemelerde tampon teması eski test tarafından görülmedi. F04 artık tüm araç collider çiftlerini denetler. Yanal eğimde araç kaydı, dik tek teker rampası şasiye takıldı. V06 bu nedenle desteği biten platformda ölçülür. V07 tepe açıların farklı zamanlarda oluşabileceğini hesaba katarak aynı adımları da karşılaştırır. [Mimari ve fizik sınırları](ADR/0002-vehicle.md).
