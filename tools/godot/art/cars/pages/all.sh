# The pages of the catalogue, drawn from the models themselves: three passes of each car (see.mjs), washed and inked,
# set before a valley (alp.py), then printed with the frame and the words of ../book.mjs.
#   PAGES=<empty working folder> FONTS=<folder of @fontsource/roboto-condensed 6.0.0> PY=<python with numpy, cv2> \
#   bash tools/godot/art/cars/pages/all.sh [ids]      from the root of the project; about 40 minutes for all fifty
set -e; H=tools/godot/art/cars/pages; PY=${PY:-python3}; export PAGES FONTS; mkdir -p "$PAGES/out" "$PAGES/illo"; cp $H/frame*.png "$PAGES/"; $PY $H/paper.py
node $H/dump.mjs; I=${*:-$(node -p "require('$PAGES/book.json').order.join(' ')")}
bash $H/raws.sh $I; $PY $H/compose.py $I; node $H/page.mjs $I; [ $# -gt 0 ] || $PY $H/cut.py 08 23 15 07 17 27 01 12 20 25 36
ls "$PAGES"/cut_*.png >/dev/null 2>&1 && node $H/index.mjs; $PY $H/put.py
