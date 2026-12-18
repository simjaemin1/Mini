#!/usr/bin/env bash
# T1889 판틀 = T1682 run82.sh 그대로 + 두 가지만 다름: ① CAP 인자(빈 값 = VILLAGE_NPC_CAP 을 env 에 안 줌 → 마을당 몸 1) ② 시드 인자.
# 쓰기: run89.sh <out> <팔> <날> <시드> <CAP|""> <ROOT> [더할 K=V ...]
#   몸 1  : run89.sh 계측/T1889_2026-12-09/r400 c1 400 1020 "" /home/user/fdr T1683_HAND_HOURS=1 T1690_OBS=1
#   시드 7: run89.sh 계측/T1889_2026-12-09/s7 h7 400 7 Infinity /home/user/fdr T1683_HAND_HOURS=1
set -u
export NODE_PATH=/home/user/Mini/node_modules
OUT=$1; ARM=$2; DAYS=$3; SEED=$4; CAP=$5; ROOT=$6; shift 6
T=/tmp/t89tmp-$ARM-$$; rm -rf "$T"; mkdir -p "$T" "$OUT"
FW="T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1"
FW="$FW,T1560_CLEAR_WHEN=1,T1606_CLEAR_SMOOTH=1,T1297_BIRTH_FOOD=1,T1306_BIRTH_GRADE=1"
for kv in "$@"; do FW="$FW,$kv"; done   # T1690_OBS=1 도 T1690 판처럼 --env 로
OBSENV="T1655_OBS=$OUT T1539_OBS=$OUT T1547_OBS=$OUT T1606_OBS=$OUT T1539_ARM=$ARM T1655_SAVE_EVERY=100 T1655_LIGHT=1 T1679_OBS=1 T1682_OBS=1"
NO="--max-old-space-size=6144 --require $ROOT/scripts/lib-t1655-obs.js"
CAPENV=""; [ -n "$CAP" ] && CAPENV="VILLAGE_NPC_CAP=$CAP"
t0=$(date +%s)
( cd "$ROOT" && env -u VILLAGE_NPC_CAP VILLAGE_CARAVAN_MAX=60 $CAPENV TMPDIR="$T" $OBSENV NODE_OPTIONS="$NO" \
  node scripts/t1331-run.js "$OUT/$ARM.d" $ARM hanbando $SEED $DAYS --env "$FW" > "$OUT/$ARM.out" 2>&1 )
echo "$? $(( $(date +%s) - t0 ))" > "$OUT/$ARM.done"
rm -rf "$T"
