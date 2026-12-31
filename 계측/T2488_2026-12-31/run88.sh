#!/bin/bash
# [T2488] bash run88.sh <지도 폴더(map-철.json.gz)> <나갈 폴더> 앞=<옛 70-lobby.js> 뒤=<새 70-lobby.js>   — 온 마을 네 철(조각 넷씩 · THIN=3 이면 손님 셋에 하나)
D=$(cd "$(dirname "$0")" && pwd); M=$1; O=$2; shift 2; mkdir -p "$O"; export NOHEAD=1
node -e "console.log(require('$D/tab88.js').head)"
for s in ${SEASONS:-spring:봄 summer:여름 autumn:가을 winter:겨울}; do e=${s%%:*}; [ -f "$O/$e.json" ] || gzip -dc "$M/map-$e.json.gz" > "$O/$e.json"
  for i in 0 1 2 3; do PART=$i/4 OUT="$O/$e-$i.jsonl" node "$D/sim88.js" "$O/$e.json" "${s##*:}" "$@" & done; wait; node "$D/tab88.js" "${s##*:}" "$O/$e"-[0-3].jsonl; done
