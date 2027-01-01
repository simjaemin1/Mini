#!/bin/bash
# [T2496] 먼 길 둘레 지도 뜨기: route.sh <세계 db> <long.json> <나갈 json> — 기록은 <나갈 json>.log
D=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); cp "$1" "$W/z.db"; cd "$D/../.."; PORT=${PORT:-3990}
PORT=$((PORT+2)) ENABLED_ZONES=hanbando DB_PATH=$W/c.db PUBLIC_HOST=localhost node server/central.js > $W/c.log 2>&1 & C=$!
LONG=$2 LOTMAP_OUT=$3 PORT=$PORT ZONE_ID=hanbando DB_PATH=$W/z.db CENTRAL_URL=http://localhost:$((PORT+2)) ENABLE_BANDITS=0 ENABLE_WILDLIFE=0 E2E_GIVE=1 VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 timeout ${LIM:-500} node -r "$D/route-hook.js" server/zone.js > $3.log 2>&1
kill $C; rm -rf "$W"
