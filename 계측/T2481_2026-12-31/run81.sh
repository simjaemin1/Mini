#!/bin/bash
# [T2481] 여름 · 가을 나란히(땅과 물이 네 철에 같아 봄 · 겨울은 가을과 한 자도 안 다름 — 첫 판에서 네 철 다 돌려 봄) — bash run81.sh <지도 폴더> <나갈 폴더> 앞=<옛 70-lobby.js> 뒤=<새 70-lobby.js>   (코어 넷 · 약 1분)
D=$(cd "$(dirname "$0")" && pwd); M=$1; O=$2; shift 2; mkdir -p "$O"
for s in ${SEASONS:-summer:여름 autumn:가을}; do for i in 0 1; do PART=$i/2 OUT="$O/${s%%:*}-$i.jsonl" node "$D/sim81.js" "$M/${s%%:*}.json" "${s##*:}" "$@" & done; done; wait
for s in ${SEASONS:-summer:여름 autumn:가을}; do node "$D/tab81.js" "${s##*:}" "$O/${s%%:*}"-*.jsonl; done
