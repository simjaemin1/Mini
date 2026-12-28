#!/bin/bash
# T2441 — 저장 세계를 가상 시계(하루 24분 · 몸 켬)로 며칠 이어 돌리며 하루 장부마다 부탁을 적음(제품 0줄 · doorlog 훅).
#   bash saved.sh <이름> <세계.db> <시작 날> <돌릴 날 수> <포트>   — 끔 팔은 T2441_ASK_WARM=0 을 앞에 붙인다. 결과 = /home/user/t2441/<이름>/door-*.jsonl
set -u; N=$1 W=$2 D=$3 K=$4 P=$5; ROOT=$(cd "$(dirname "$0")/../.." && pwd); O=/home/user/t2441/$N; rm -rf "$O"; mkdir -p "$O"; cp "$W" "$O/z.db"; cd "$ROOT"
EP=$(node -e 'const C=require("./server/zone-config");console.log(1767225600000-(+process.argv[1]+0.5)*C.WORLD.dayLengthMs)' "$D")
env T745_VCLOCK=1 T745_V0=1767225600000 T577_SEED=1020 E2E_WORLD_EPOCH=$EP T2439_LOG="$O" NODE_OPTIONS="-r $ROOT/scripts/t745-vclock.js -r $ROOT/scripts/lib-epoch-pin.js -r $ROOT/계측/T2441_2026-12-29/doorlog41.js" \
  T2019_DIST_CACHE=/tmp/durango-dist-cache T696_WAL=0 ZONE_ID=hanbando PORT=$P DB_PATH="$O/z.db" CENTRAL_URL=http://localhost:1 ENABLE_VILLAGES=1 ENABLE_BANDITS=0 ENABLE_WILDLIFE=0 VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 node server/zone.js > "$O/zone.log" 2>&1 &
Z=$!; while kill -0 $Z 2>/dev/null; do sleep 5; n=$(cat "$O"/door-*.jsonl 2>/dev/null | grep -c '"k":"day"'); [ "${n:-0}" -ge "$K" ] && kill -9 $Z; done; rm -f "$O"/z.db*; echo "$N 날 ${n:-0} · $(date -u +%T)"
