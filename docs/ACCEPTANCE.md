# Foundation 0.0 · Kabul raporu

17 Aralık 2026 · [60cb94f](https://github.com/batuhanue/wildter/commit/60cb94f2c805fab08272c16c25429983932785ad) · [Actions #4](https://github.com/batuhanue/wildter/actions/runs/50004661799) · [Derleme ve kanıt arşivi](https://github.com/batuhanue/wildter/actions/runs/50004661799/artifacts/17092497990)

Temel kapı **PASS**. Zorunlu kontroller F00–F05 ve F07. Ubuntu, Node 24.24.0, Chrome 159.0.8154.58. Chrome etkileşimleri Vite preview üzerinden üretim çıktısına uygulandı.

| Test | Durum | Kanıt |
| --- | --- | --- |
| F00 | PASS | npm ci, tsc --noEmit ve Vite build. JS 2.735,51 kB, gzip 959,68 kB. |
| F01 | PASS | Küre 6 m’den 30. adımda 4,764 m’ye, 120. adımda −0,214 m’ye indi. Son dikey hız −0,018 m/s. Zemin dünya sıfırının altında. |
| F02 | PASS | Seed 84, konfigürasyon 1, 300 kayıtlı adım, 30 ve 60 FPS. Son konum her ikisinde (−1,087664, 0,142116, −44,556793) m. Eksen toleransı 0,001 m. |
| F03 | PASS | İleri +8,359 m/s, fren sonrası −0,041 m/s, geri −8,075 m/s. Dört teker temas etti. |
| F04 | PASS | Test kutusu araç yoluna yerleştirildi. crate-0 handle ile sorgulandı. Temas manifoldunda adımlar boyunca toplam 126 çözücü temas noktası örneği, +Z yönünde 7,481 m yer değiştirme. |
| F05 | PASS | Chrome WebGL 2 ve CPU. Harita gizlendi, M ile açıldı, araç hareketinde işaret değişti. Kamera düğmesi ve C ile kabin ve uzak moda geçildi. W ile ilerleme ve kurtarma sonrası z ≈ −65 m ve Asfalt. |
| F06 | PASS / NOT RUN | WebGL 2 SwiftShader ve zorlanmış CPU geçişi çalıştı. Fiziksel GPU NOT RUN. Varsayılan görüntüde gövde, tekerler, yol, ağaçlar, istasyon ve HUD görüldü. |
| F07 | PASS | Geçersiz değerler, 2 saniyelik kare bütçesi, engelli başlangıç, dünya sınırı, odak kaybı ve geri dönüş, 800 × 600 resize, reload, yapay contextlost olayı, tekrar deneme ve tek canvas. |
| F08 | PASS | Aşağıdaki 60 saniyelik ölçüm ve test-results/benchmark.json. |
| F09 | NOT RUN | Gerçek dokunmatik cihaz yok. Giriş desteği kaynakta saklı, dokunmatik düğmeler gizli. |

## F08 ölçüm koşulları

GitHub Linux çalıştırıcısında AMD EPYC 7763, 4 mantıksal işlemci, 800 × 600 CSS piksel, CPU Canvas 2D, araç duruyor, takip kamerası. 60.020 ms duvar süresi, 3.605 kare, 3.604 fizik adımı, 1–9 aktif gövde, 0 s atılan süre. Örnek aralıklarının toplamında ortalama 60,00 FPS, 3,558 ms/kare çizim çağrısı ve 0,273 ms/fizik adımı ölçüldü. İlk örnek ölçüm başlangıcını kısmen kapsayabilir. Donanımlı GPU zamanı, 1080p sürüş ve uzun oturum performansı ölçülmedi.

## Başlangıç ve farklar

Kaynak depoda ilk incelemede HEAD yoktu. İlk main kaydı d67c936, arşiv kaynakları 100bc04. İç arşivde README, PROGRESS, tasarım belgesi, paket ve kilit dosyası, kaynaklar, derlenmiş HTML, CSS ve JS mevcuttu. Üst paketteki anayasa dağıtım kararları için öncelikli kabul edildi. Eski dist yalnız başlangıç ölçümünde kullanıldı.

Windows Node 24.21.0 ortamında ilk npm ci DNS nedeniyle başarısız oldu. Paketle gelen dist Chrome CPU testinde W ile z ≈ −58,5 m, S ile −74,1 m, R ile −65,0 m, dört temas ve asfalt telemetrisi verdi. Eski sürümün kamera değişimi ve kutu teması için bağımsız sayısal kanıt alınmadı. İlk kodda geri süzülme sırasında D, sınırsız birikim kaybı, bazı ağaçlarda eksik çarpışma ve yeniden başlatmada kaynak sahipliği sorunları belirlendi. GitHub üzerindeki ikinci çalışmada eski Rapier sorgu metodunun tip hatası düzeltildikten sonra özgün paket sürümleriyle tüm zorunlu kontroller yeniden geçti.

## Sınırlar

Görsel yol kenarı üçgen merkezine göre renklenir ve düşük çözünürlükte basamaklıdır. Fizik teker başına yüzeyi koordinatlardan örnekler. Tek ışınlı kamera ve teker sorguları keskin köşelerde sınırlıdır. Göl su simülasyonu içermez. CPU görünümü uzaktaki nesneleri eler. Vite büyük JS paketi uyarısı ve Rapier WASM başlatma uyarısı izlenmelidir. Testler ağ, kayıt, mobil veya sonraki fizik laboratuvarı aşamasının kabulü anlamına gelmez.

Tekrar için [README](../README.md) içindeki komutları kullanın. Kontrol tanımları tests/physics.test.mjs ve tests/browser.cjs içindedir.
