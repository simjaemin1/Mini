#!/bin/bash
# [T2461] T2422 lotmap.sh + 교역로를 쉬지 않고 팜
# [T2422] 저장 세계 하나를 띄워 빈터 칸 지도를 뜬다 — bash lotmap.sh <세계 db> <나갈 json>
D=$(cd "$(dirname "$0")" && pwd); W=$(mktemp -d); cp "$1" "$W/z.db"; cd "$D/../.."
PORT=${PORT:-3990}; PORT=$((PORT+2)) ENABLED_ZONES=hanbando DB_PATH=$W/c.db PUBLIC_HOST=localhost node server/central.js > $W/c.log 2>&1 & C=$!
LOTMAP_OUT="$2" PORT=${PORT:-3990} ZONE_ID=hanbando DB_PATH=$W/z.db CENTRAL_URL=http://localhost:$((${PORT:-3990}+2)) ENABLE_BANDITS=0 ENABLE_WILDLIFE=0 E2E_GIVE=1 VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 VILLAGE_ROUTE_WARM_GAP_MS=0 VILLAGE_ROUTE_WARM_IDLE_MS=0 timeout 500 node -r "$D/${HOOK:-lotmap-hook.js}" server/zone.js > $W/z.log 2>&1
grep "@@\|Error\|error" $W/z.log | tail -${TAIL:-4}; kill $C; rm -rf "$W"
