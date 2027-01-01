# Wildter

Tarayıcıda çalışan 4x4 arazi, kamp ve yaşam oyunu. three.js 0.180 (`WebGLRenderer`), Rapier, Vite, TypeScript.

- Kullanıcıyla her zaman Türkçe konuş.
- En önemli hedef performans: sıradan bir dizüstünde fan bağırtmadan akıcı çalışmalı. Her görsel
  eklemenin çizim çağrısı, üçgen ve piksel maliyetini ölç, önce/sonra sayısını yaz.
- Görsel kalite ve çözünürlükten asla taviz verilmez. Hiçbir ayar çözünürlüğü ya da kaliteyi kendiliğinden
  düşürmez; hız, görüntüyü değiştirmeyen yerlerden kazanılır (çizim çağrısı, görünmeyeni çizmemek, işlemci yükü).
- Oyunda insan karakter (NPC) yok. Nesneler gerçekte nerede olursa orada durur, rastgele dizilmez.
- Oyunda aşk, sevgi, romantik ilişki hiçbir koşulda yer almaz (hikâye, konuşma, görev, rastlantı).
- Arayüz sade kalır. Işık sayısı oyun sırasında değişmez, çünkü değişince tüm gölgelendiriciler
  yeniden derlenir.
- Araç fiziğinin tek kaynağı `src/simulation/dynamics.mjs`.
- Kontrol: `npx tsc --noEmit -p .`, `npm test`, `npx vite build`.
- Yöntem ve referans kaynaklar: `docs/REFERENCES.md`. Zemin, ot, su, ağaç, model paketleme veya
  araç fiziği işinden önce oku.

For any game-development task, load the `router` skill first and follow the skill it points to.
Beceriler three.js r187'yi anlatır; bu proje 0.180 kullanır, API'yi `node_modules/three` içinden doğrula.
