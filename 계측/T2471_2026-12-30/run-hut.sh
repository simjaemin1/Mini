#!/bin/bash
# [T2471] 온 마을 움집 셈 — bash run-hut.sh <지도 json> <앞머리> 이름=<70-lobby.js> …  (넷으로 나눔 · N= 로 바꿈)
D=$(cd "$(dirname "$0")" && pwd); M=$1; O=$2; shift 2; N=${N:-4}; rm -f "$O"-[jw]*.json
for ((i=0;i<N;i++)); do JSON_OUT=$O-j$i.json WHY=$O-w$i.json node "$D/${SIM:-sim71.js}" --part $i/$N --thin ${THIN:-3} "$M" "$@" & done; wait
node -e 'const fs=require("fs");require(process.argv[1])(process.argv.slice(2).map(f=>JSON.parse(fs.readFileSync(f))))' "$D/../T2463_2026-12-30/tab63.js" "$O"-j*.json | tee "$O.txt"
