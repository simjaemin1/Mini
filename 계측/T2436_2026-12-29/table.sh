#!/bin/bash
# [T2436] 할 일 1 의 표를 다시 뜬다(판 0) — 자리 → 판 끝 세계에서 나무 걸음 → 표.  bash table.sh <나갈 md>
D=$(cd "$(dirname "$0")" && pwd); P=/mnt/project-files; W=${W:-/tmp/t2436tab}; mkdir -p $W
R=(봄=T2425/run-spring 여름=T2425/run-summer 가을=T2425/run-autumn 겨울=T2425/run-winter 가을광산3=T2429/가을-광산3-뒤 봄임업1뒤=T2429/봄-임업1-뒤 봄임업1짝켬=T2429/봄-임업1-짝-켬 봄임업1짝끔=T2429/봄-임업1-짝-끔)
A=(); for r in "${R[@]}"; do A+=("${r%%=*}=$P/${r#*=}/run.json"); done
node $D/table.js --spots $W/spots.json "${A[@]}" > /dev/null
n=0; for r in "${R[@]}"; do k=${r%%=*}; f=$P/${r#*=}/after.db; one() { if [ -f $f ]; then cp $f $W/$k.db; else gzip -dc $f.gz > $W/$k.db; fi
  PORT=$1 SPOTS=$W/spots.json KEY=$k HOOK=../T2436_2026-12-29/tree-hook.js bash $D/../T2422_2026-12-27/lotmap.sh $W/$k.db $W/tree-$k.json; rm -f $W/$k.db; }
  [ -s $W/tree-$k.json ] || one $((3950 + n * 10)) & n=$((n + 1)); [ $((n % 3)) = 0 ] && wait; done; wait
node -e "const o={};for(const f of require('fs').readdirSync('$W'))if(/^tree-/.test(f))Object.assign(o,JSON.parse(require('fs').readFileSync('$W/'+f)));require('fs').writeFileSync('$W/tree.json',JSON.stringify(o))"
node $D/table.js -v --tree $W/tree.json "${A[@]}" > "$1"
