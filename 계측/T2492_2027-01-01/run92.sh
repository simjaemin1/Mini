#!/bin/bash
# [T2492] 네 철 온 마을 셈: bash run92.sh <hut92|meal92> <지도 폴더> <나갈 폴더> 앞=<70-lobby.js> 뒤=<70-lobby.js> …   — 조각 넷을 나란히(SEASONS 로 철 · STEP=n 이면 마을 n 개 가운데 하나)
#   지도 = HOOK=../T2445_2026-12-29/map-hook.js bash 계측/T2461_2026-12-30/map.sh <세계 db> <철>.json (네 철 나란히 30초)
D=$(cd "$(dirname "$0")" && pwd); export D J=$1 M=$2 O=$3 STEP=${STEP:-1}; shift 3; mkdir -p "$O"
for s in ${SEASONS:-winter:겨울 autumn:가을 spring:봄 summer:여름}; do for i in 0 1 2 3; do echo "$s:$i"; done; done |
  xargs -P4 -I{} bash -c 'IFS=: read f k i <<< "{}"; PART=$i/$((4*STEP)) OUT="$O/$f-$i.jsonl" node "$D/$J.js" "$M/$f.json" "$k" "$@"' _ "$@"
