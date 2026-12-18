#!/bin/bash
# (T2277 덧 · 제품 무변) 같은 세계(live-d100b)를 끄지 않고 게임 20날을 그냥 흘린 판 — 가상 시계(T745) · 켬 나무 · 존 혼자(central 없음)
# 쓰는 법: run20.sh <출력 폴더> [날 수=20]
set -u
OUT=$1; N=${2:-20}; ROOT=/home/user/ron
mkdir -p $OUT; rm -f $OUT/z.db*
cp /home/user/t2156/live/ck/w.db $OUT/z.db
cd $ROOT
PORT=$(node -e "console.log(require('./scripts/lib-port').port(43110))")
env PORT=$PORT ZONE_ID=hanbando DB_PATH=$OUT/z.db CENTRAL_URL=http://localhost:1 ENABLED_ZONES=hanbando \
  ENABLE_VILLAGES=1 VILLAGE_DAY_MS=1440000 VILLAGE_NPC_CAP=Infinity T1565_FIRE_FUEL=1 \
  T315_MAPBEDS=1 T627_TRIP_DAY=1 T941_BATTLE_DAY=1 T1013_BAND_DAY=1 T990_ECON_DAY=1 T640_BOOT_SLICE=0 T2019_DIST_CACHE=/tmp/durango-dist-cache \
  T745_VCLOCK=1 T577_SEED=1 T745_V0=$(date +%s%3N) \
  NODE_OPTIONS="--max-old-space-size=6000 --require $ROOT/scripts/t745-vclock.js" \
  node server/zone.js > $OUT/zone.log 2>&1 &
ZP=$!
echo "zone pid $ZP" > $OUT/run.log
T0=$(date +%s)
while kill -0 $ZP 2>/dev/null; do
  D=$(grep -a -o "마을 econ day [0-9]*" $OUT/zone.log | tail -1 | grep -o "[0-9]*$")
  echo "$(( $(date +%s) - T0 ))s day ${D:-?}" >> $OUT/run.log
  if [ -n "$D" ] && [ "$D" -ge $((100 + N)) ]; then sleep 20; break; fi
  sleep 30
done
kill -9 $ZP 2>/dev/null; echo "done $(( $(date +%s) - T0 ))s" >> $OUT/run.log
