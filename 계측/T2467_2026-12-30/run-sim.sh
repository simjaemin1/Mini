#!/bin/bash
# T2467 온 마을 셈 — bash run-sim.sh <지도 폴더(summer · autumn · winter.json)> 앞=<옛 70-lobby.js> 뒤=<새 70-lobby.js>   (세 철 나란히 · 약 20초)
D=$(cd "$(dirname "$0")" && pwd); M=$1; shift; T=$(mktemp -d)
for s in summer:여름 autumn:가을 winter:겨울; do node "$D/sim67.js" "$M/${s%%:*}.json" "${s##*:}" "$@" > "$T/${s%%:*}" 2>&1 & done; wait
cat "$T/summer" "$T/autumn" "$T/winter"
