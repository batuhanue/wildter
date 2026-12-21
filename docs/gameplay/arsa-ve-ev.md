# Arsa ve ahşap kulübe

Kazanılan para ve yoldan toplanan odun/metal artık bir yere gidiyor: satılık bir arsa alıp
üstüne kendi kulübeni yaptırabilirsin.

## Arsalar

- Vadide 8 satılık arsa var (`src/simulation/land.ts`, `surveyPlots`). Yerleri sabit tohumla
  seçilir; her oyuncu aynı arsaları görür.
- Arsa kuru, düz çayırda, bir yola 10–45 m mesafede; ağaçlardan, binalardan, sudan ve çamurdan
  uzak; arsalar birbirinden en az 260 m uzakta.
- Fiyat 400–1300 ₺ arası: köye yakın arsalar pahalı, uzaktakiler ucuz.
- Satılık arsada köşe kazıkları, kırmızı şerit ve sarı tabela olur. Senin olunca tabela yeşile döner.
- Haritada satılık arsalar sarı ₺ ile gösterilir; en yakındaki her zaman kenarda görünür.
  Sahip olduğun arsalar yeşil işaretlidir (bitmiş ev, ev simgesiyle). İş panosunda (J) tüm
  arsalar mesafe, yön ve durumla listelenir.

## Kulübe: üç ayrı maliyet

| Kalem | Miktar |
|---|---|
| Arsa | arsaya göre 400–1300 ₺ |
| Usta ücreti | 600 ₺ |
| Malzeme | 18 odun + 6 metal parça |

Akış (yaya, arsaya bakarak **E**):

1. **Satın al:** para kasadan düşer.
2. **Malzeme bırak:** çantadaki odun ve metal arsa stoğuna geçer; çanta küçük olduğu için
   birkaç sefer gerekir. Bırakılan malzeme arsada yığın olarak görünür.
3. **Ustaya öde:** malzeme tamamsa 600 ₺ ödenir, inşaat başlar.
4. Usta aşama aşama çalışır (her aşama 20 sn oyun süresi): kazıklar → döşeme → kütük
   duvarlar ve çatı. Oyuncu bu sırada başka işe gidebilir.

## Göçebe dostu

- Ev lüks değil: kazıklar üstünde tek odalı kütük kulübe, sundurma, soba borusu.
- Kazıklar her biri kendi zeminine göre kesilir; arazi düzleştirilmez, eğimli arsada da durur.
- Bitmiş kulübede **E** ile uyunur; soba sayesinde sıcaklık tam dolar. Çadır ve kamp ateşi
  aynen çalışmaya devam eder: ev bir zorunluluk değil, dönülecek bir yer.
- Bitmiş kulübe katıdır (araç ve yaya içinden geçemez).

## Kayıt

Sahip olunan arsalar kayda `land` alanıyla yazılır (sahiplik, stok, aşama, ilerleme) ve
hesaba da yüklenir. Bozuk ya da tanınmayan kayıt girdisi yok sayılır.
