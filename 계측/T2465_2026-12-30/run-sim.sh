#!/bin/bash
# T2465 온 마을 셈 — bash run-sim.sh <m-철.json> <나갈 앞머리> 이름=<70-lobby.js> …   (조각 넷을 나란히 · 자리 셋에 하나)
D=$(cd "$(dirname "$0")" && pwd); M=$1; O=$2; shift 2
for i in 0 1 2 3; do JSON_OUT=$O-$i.json node "$D/sim65.js" -v --part $i/4 --thin ${THIN:-3} "$M" "$@" > "$O-$i.log" 2>&1 & done; wait
node "$D/tab65.js" "$O"-[0-3].json
