#!/bin/bash
# [T2472] 저장 세계(또는 none = 새 세계)를 가상 시계(하루 24분 · 손님 0)로 이어 돌려 마감마다 사본을 뜬다 — bash snap.sh <이름> <세계 db | none> <시작 날> <마감 번호들 1,2> <포트>
set -u; N=$1 W=$2 D=$3 K=$4 P=$5; ROOT=$(cd "$(dirname "$0")/../.." && pwd); O=${OUT:-/home/user/w/snap}/$N; rm -rf "$O"; mkdir -p "$O"; [ "$W" = none ] || cp "$W" "$O/z.db"; cd "$ROOT"
EP=$(node -e 'const C=require("./server/zone-config");console.log(1767225600000-Math.round((+process.argv[1]+0.4)*C.WORLD.dayLengthMs))' "$D")
env T745_VCLOCK=1 T745_V0=1767225600000 T577_SEED=1020 E2E_WORLD_EPOCH=$EP T2472_SNAP="$O" T2472_DAYS=$K NODE_OPTIONS="-r $ROOT/scripts/t745-vclock.js -r $ROOT/scripts/lib-epoch-pin.js -r $ROOT/계측/T2472_2026-12-30/snap-hook.js" \
  T2019_DIST_CACHE=/tmp/durango-dist-cache T696_WAL=0 ZONE_ID=hanbando PORT=$P DB_PATH="$O/z.db" CENTRAL_URL=http://localhost:1 ENABLE_VILLAGES=1 ENABLE_BANDITS=0 ENABLE_WILDLIFE=0 VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 timeout 7000 node server/zone.js > "$O/zone.log" 2>&1
rm -f "$O"/z.db*; echo "$N 끝 $(date -u +%T)"
