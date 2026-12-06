#!/usr/bin/env bash
# T1682 판틀 — T1632 A(t1331-run · 몸 무제한 · 밭 묶음 · 시드 1020) + 개간을 값으로(T1560 · T1606) + 출생 먹을 것 문(T1297 · T1306).
#   그 밖은 T1679 판(run79.sh) 그대로. 판이 읽은 손잡이 값은 관찰기가 판 로그(<팔>.d/<팔>.log)와 t1682-<팔>-1020.knobs.json 에 찍는다.
# 쓰기: run82.sh <out> <팔> <날> [obs|plain] [ROOT] [더할 K=V ...]
#   ㉠ run82.sh <out> a 400 obs        ㉡ run82.sh <out> b 400 obs /home/user/Mini T1374_NO_BYGRAIN=1
#   plain = 관찰기 없음(고치기 전 ↔ 뒤 cmp 용) · ROOT = 돌릴 트리(옛 코드 트리를 주면 고치기 전 판)
set -u
export NODE_PATH=/tmp/t1636nm/node_modules
OUT=$1; ARM=$2; DAYS=$3; MODE=${4:-obs}; ROOT=${5:-/home/user/Mini}; shift 5 2>/dev/null || shift $#
T=/tmp/t82tmp-$ARM-$$; rm -rf "$T"; mkdir -p "$T" "$OUT"
FW="T1331_BEAST_SCALE=5000,T1243_FARM_ON=1,T1316_BODY_CLOCK=1,T1316_SUBSTEP=1,T1326_HUNT_CLOCK=1,T1351_MINE_CLOCK=1,T1195_HUNT_REAL=1,T1331_BEAST_BODY=1,T1393_HUNT_CHASE=1,T1432_NPC_DEATH=1"
FW="$FW,T1560_CLEAR_WHEN=1,T1606_CLEAR_SMOOTH=1,T1297_BIRTH_FOOD=1,T1306_BIRTH_GRADE=1"
for kv in "$@"; do FW="$FW,$kv"; done
if [ "$MODE" = obs ]; then
  OBSENV="T1655_OBS=$OUT T1539_OBS=$OUT T1547_OBS=$OUT T1606_OBS=$OUT T1539_ARM=$ARM T1655_SAVE_EVERY=100 T1655_LIGHT=1 T1679_OBS=1 T1682_OBS=1"
  NO="--max-old-space-size=6144 --require $ROOT/scripts/lib-t1655-obs.js"
else OBSENV=""; NO="--max-old-space-size=6144"; fi
t0=$(date +%s)
( cd "$ROOT" && env VILLAGE_CARAVAN_MAX=60 VILLAGE_NPC_CAP=Infinity TMPDIR="$T" $OBSENV NODE_OPTIONS="$NO" \
  node scripts/t1331-run.js "$OUT/$ARM.d" $ARM hanbando 1020 $DAYS --env "$FW" > "$OUT/$ARM.out" 2>&1 )
echo "$? $(( $(date +%s) - t0 ))" > "$OUT/$ARM.done"
rm -rf "$T"
