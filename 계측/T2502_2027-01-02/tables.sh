#!/bin/bash
# T2502 — 보고의 표를 한 번에 뽑음: bash tables.sh <나온 표 파일> · 앞 = T2493 새 판틀(guest100), 새 = guest101, 옛판틀 = 지금 제품 + guest100
cd "$(dirname "$0")"; P=/mnt/project-files/T2493; N=/mnt/project-files/T2502; A=()
add(){ A+=("$1"); }
add 봄:앞=$P/run-spring; add 봄:새=$N/run-spring; add 가을:앞=$P/run-autumn,$P/run-autumn2; add 가을:옛판틀=$N/run-autumnold; add 가을:새=$N/run-autumn,$N/run-autumn2; add 겨울:앞=$P/run-winter,$P/run-winter2
[ -f $N/run-winterold/run.json ] && add 겨울:옛판틀=$N/run-winterold
add 겨울:새=$N/run-winter,$N/run-winter2
[ -f $N/run-winter3/run.json ] && add 겨울:새셋=$N/run-winter3
add 여름:앞=$P/run-summer; add 여름:새=$N/run-summer
node tab102.js "${A[@]}" > "$1"
