#!/bin/bash
# [T2491] 네 철 온 마을 셈: run91.sh <지도 폴더> <나갈 폴더> 이름=<70-lobby.js>[@문턱] …  — 넷을 나란히(SEASONS 로 철 고르기 · STEP=n 이면 마을 n 개 가운데 하나만)
D=$(cd "$(dirname "$0")" && pwd); export D M=$1 O=$2 STEP=${STEP:-1}; shift 2; mkdir -p "$O"
for s in ${SEASONS:-winter:겨울 autumn:가을 spring:봄 summer:여름}; do for i in 0 1 2 3; do echo "$s:$i"; done; done |
  xargs -P4 -I{} bash -c 'IFS=: read f k i <<< "{}"; PART=$i/$((4*STEP)) OUT="$O/$f-$i.jsonl" node "$D/sim91.js" "$M/$f.json" "$k" "$@"' _ "$@"
