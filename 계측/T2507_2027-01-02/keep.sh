#!/bin/bash
# [T2507] 세계를 가상 시계로 띄워 첫 마감들을 적는다 — [T2507_PRIME_KEEP=0] [STOP=1] bash keep.sh <이름> <세계 db> <시작 날> <마감 수> <포트>   (OUT= 낼 폴더)
#   시작은 그날 0.4 때. STOP=1 은 마지막 마감 다음 날 0.4 때 곱게 꺼서 <이름>.db 를 남긴다 → 그 DB 를 <시작 날 + 마감 수>로 이어 띄우면 안 끈 판과 시각이 이어진다.
set -u; N=$1 W=$2 D=$3 K=$4 P=$5; ROOT=$(cd "$(dirname "$0")/../.." && pwd); O=${OUT:-/home/user/w/keep}; mkdir -p "$O"; [ ! -e "$O/$N.jsonl" ] || { echo "$N 이 이미 있음"; exit 1; }; [ -s "$W" ] || { echo "세계 없음 $W"; exit 1; }; cp "$W" "$O/$N.db"; cd "$ROOT"
EP=$(node -e 'const C=require("./server/zone-config");console.log(1767225600000-Math.round((+process.argv[1]+0.4)*C.WORLD.dayLengthMs))' "$D")
env T745_VCLOCK=1 T745_V0=1767225600000 T577_SEED=1020 E2E_WORLD_EPOCH=$EP T2507_OUT="$O/$N.jsonl" T2507_DAYS=$K T2507_STOP=${STOP:-} NODE_OPTIONS="-r $ROOT/scripts/t745-vclock.js -r $ROOT/scripts/lib-epoch-pin.js -r $ROOT/계측/T2507_2027-01-02/keep-hook.js" \
  T2019_DIST_CACHE=/tmp/durango-dist-cache T696_WAL=0 ZONE_ID=hanbando PORT=$P DB_PATH="$O/$N.db" CENTRAL_URL=http://localhost:1 ENABLE_VILLAGES=1 ENABLE_BANDITS=0 ENABLE_WILDLIFE=0 VILLAGE_DAY_MS=1440000 T1517_WAR_SNAP=0 timeout 7000 node server/zone.js > "$O/$N.log" 2>&1
echo "$N 끝 $(date -u +%T)" | tee "$O/$N.done"
