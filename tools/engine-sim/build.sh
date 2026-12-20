#!/usr/bin/env bash
# Builds the Wildter offline engine renderer on Linux.
# Engine Simulator core (MIT, AngeTheGreat) via the engine-sim-sound-exporter fork.
# Needs git, cmake, ninja, clang, flex, bison and libboost-filesystem-dev.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
work="${ENGINE_SIM_WORK:-$here/../../.cache/engine-sim}"
fork=https://github.com/Talhasarac/engine-sim-sound-exporter
commit=a548360a33c6ddcc28265ac08b71b8a5f514ed3c
gtest=609281088cfefc76f9d0ce82e1ff6c30cc3591e5
mkdir -p "$work"
src="$work/exporter"
if [ ! -d "$src/.git" ]; then
  git clone --quiet "$fork" "$src"
  git -C "$src" checkout --quiet "$commit"
  git -C "$src" submodule update --init --recursive --depth 1 \
    dependencies/submodules/piranha \
    dependencies/submodules/simple-2d-constraint-solver \
    dependencies/submodules/csv-io
  git -C "$src" apply "$here/linux.patch"
  git -C "$src/dependencies/submodules/simple-2d-constraint-solver" apply "$here/linux-scs.patch"
fi
if [ ! -d "$work/googletest/.git" ]; then
  git clone --quiet https://github.com/google/googletest "$work/googletest"
  git -C "$work/googletest" checkout --quiet "$gtest"
fi
cp "$here/i6.mr" "$src/assets/wildter_i6.mr"
cp "$here/v8.mr" "$src/assets/wildter_v8.mr"
# The stock 454 idles near 930 rpm; a slightly more closed idle plate settles it at ~670.
sed -i 's/idle_throttle_plate_position: 0\.991$/idle_throttle_plate_position: 0.9935/' "$src/assets/engines/chevrolet/chev_truck_454.mr"
CC=clang CXX=clang++ cmake -S "$src" -B "$src/build" -G Ninja \
  -DBUILD_APP=OFF -DDISCORD_ENABLED=OFF -DCMAKE_BUILD_TYPE=Release \
  -DCMAKE_POLICY_VERSION_MINIMUM=3.5 \
  -DFETCHCONTENT_SOURCE_DIR_GOOGLETEST="$work/googletest" \
  -DWILDTER_EXPORT_SOURCE="$here/export.cpp" \
  "-DCMAKE_CXX_FLAGS=-D__forceinline=inline -D__int64=long\ long -O2 -Wno-everything -include cstring -include cmath -include math.h -include cstdlib" >/dev/null
cmake --build "$src/build" --target wildter-engine-export
echo "$src"
