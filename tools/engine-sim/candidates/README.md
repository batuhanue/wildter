# Motor adayları (demo)

Üç Engine Simulator motoru, aynı 29 saniyelik senaryoyla tek parça kayıt olarak üretilir:
marş, rölanti, iki gaz patlatma, yük altında tam gaz tırmanış, motor freni, rölanti, stop.

- ../v8.mr (seçilen, oyunun motoru): Chevrolet 454 V8 (idle_throttle_plate_position 0.991 → 0.9935, rölanti ~670 d/d)
- cand_v6.mr: 60° V6 (atg-video-2/04, rölanti ~710 d/d)
- cand_i6.mr: BMW M52B28 sıralı 6 (idle_throttle_plate_position 0.994 → 0.9952, rölanti ~780 d/d)

```sh
bash tools/engine-sim/build.sh
cp tools/engine-sim/candidates/cand_*.mr .cache/engine-sim/exporter/assets/   # V8 build.sh ile wildter_v8.mr olarak kopyalanır
node tools/engine-sim/candidates/timeline.mjs 670 4800 > tl_v8.txt
cd .cache/engine-sim/exporter && ./build/wildter-engine-export --script assets/cand_v8.mr \
  --mode timeline --timeline ../../../tl_v8.txt --trace trace_v8.json --gain .004 --out raw_v8.wav
```

Zaman çizelgesi satırı: `t gaz ateşleme marş dinoDevri dinoNm`. Dino devri 0 ise motor serbesttir
(kendi rölantisinde döner); gaz ve dino devri anahtarlar arasında doğrusal kayar.
