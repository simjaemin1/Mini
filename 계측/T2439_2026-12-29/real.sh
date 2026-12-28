#!/bin/bash
# T2439 — 봄 새 세계 존 하나만 실제 시계로(손님 · 브라우저 0) · 판틀 T2425 와 같은 env · 하루의 0.227 에 뜸. bash real.sh <새 폴더> <분>
set -eu; O=${1:?새 폴더}; M=${2:?분}; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); mkdir "$O"; cd "$ROOT"   # 폴더가 이미 있으면 멈춘다
EP=$(node -e 'const C=require("./server/zone-config");console.log(Math.round(Date.now()-0.227*C.WORLD.dayLengthMs))'); set +e
env T2439_LOG="$O" T2439_SITE="$O/site.jsonl" E2E_WORLD_EPOCH=$EP NODE_OPTIONS="-r $ROOT/scripts/lib-epoch-pin.js -r $D/doorlog.js -r $D/sitelog.js" ZONE_ID=hanbando PORT=3920 DB_PATH="$O/z.db" CENTRAL_URL=http://localhost:1 ENABLE_VILLAGES=1 ENABLE_BANDITS=0 ENABLE_WILDLIFE=0 VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 timeout $((M*60)) node server/zone.js > "$O/zone.log" 2>&1
echo "EXIT $?" > "$O/done"
