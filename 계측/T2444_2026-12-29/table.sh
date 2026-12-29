#!/bin/bash
# [T2444] 네 철 표 한 번에 — bash table.sh <세계 폴더(summer.db · autumn.db · winter.db)> <낼 폴더>  (이 네 존은 가볍다 — 나란히 1분쯤)
D=$(cd "$(dirname "$0")" && pwd); mkdir -p "$2"; O=$(cd "$2" && pwd); P=3990
for s in spring summer autumn winter; do f="$1/$s.db"; [ -f "$f" ] || f=none; HOOK=../T2444_2026-12-29/${HOOK2:-move-hook.js} PORT=$P bash "$D/../T2422_2026-12-27/lotmap.sh" "$f" "$O/$s.json" > "$O/$s.log" 2>&1 & P=$((P+10)); done; wait
grep -h -m1 "@@move\|Error" "$O"/*.log
node "$D/movetab.js" -v 봄="$O/spring.json" 여름="$O/summer.json" 가을="$O/autumn.json" 겨울="$O/winter.json" | tee "$O/표.txt"
