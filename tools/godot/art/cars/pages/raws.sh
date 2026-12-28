# raws.sh ids... : the passes of each car's drawing, nose towards the fold of the book. From the root of the project.
H=tools/godot/art/cars; mkdir -p "$PAGES/raw"
node -e '
const b=JSON.parse(require("fs").readFileSync(process.argv[1])),c=JSON.parse(require("fs").readFileSync("godot/data/cars.json"));
for(const id of process.argv.slice(2)){const i=b.order.indexOf(id),s=i%2?1:-1,e=c[id].spots.ends,L=(e[0]-e[1])/4.4,k=L*1.06;console.log(id,[s*3.35*k,1.26+.12*(L-1),5.5*k,0,.80+.1*(L-1),0,36].map(v=>v.toFixed(3)).join())}' "$PAGES/book.json" "$@" | (cd $H; xargs -P4 -L1 sh -c 'timeout 110 node see.mjs $PAGES/raw/$0.png $0 shots=$1 rays=5 size=1100x760 cols=1 raw=$PAGES/raw/$0' | wc -l)
