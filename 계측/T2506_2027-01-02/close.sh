#!/bin/bash
# [T2506] 저장 세계(none = 새 세계)를 가상 시계로 이어 돌려 거둬진 부탁을 센다 — bash close.sh <이름> <세계 db | none> <시작 날> <마감 수> <포트>   (OUT= 낼 폴더 · 이름은 판마다 새로)
set -u; N=$1 W=$2 D=$3 K=$4 P=$5; ROOT=$(cd "$(dirname "$0")/../.." && pwd); O=${OUT:-/home/user/w/close}; mkdir -p "$O"; [ ! -e "$O/$N.jsonl" ] || { echo "$N 이 이미 있음"; exit 1; }; [ "$W" = none ] || cp "$W" "$O/$N.db"; cd "$ROOT"
EP=$(node -e 'const C=require("./server/zone-config");console.log(1767225600000-Math.round((+process.argv[1]+0.4)*C.WORLD.dayLengthMs))' "$D")
env T745_VCLOCK=1 T745_V0=1767225600000 T577_SEED=1020 E2E_WORLD_EPOCH=$EP T2506_OUT="$O/$N.jsonl" T2506_DAYS=$K NODE_OPTIONS="-r $ROOT/scripts/t745-vclock.js -r $ROOT/scripts/lib-epoch-pin.js -r $ROOT/계측/T2506_2027-01-02/close-hook.js" \
  T2019_DIST_CACHE=/tmp/durango-dist-cache T696_WAL=0 ZONE_ID=hanbando PORT=$P DB_PATH="$O/$N.db" CENTRAL_URL=http://localhost:1 ENABLE_VILLAGES=1 ENABLE_BANDITS=0 ENABLE_WILDLIFE=0 VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 timeout 7000 node server/zone.js > "$O/$N.log" 2>&1
echo "$N 끝 $(date -u +%T)" | tee "$O/$N.done"
