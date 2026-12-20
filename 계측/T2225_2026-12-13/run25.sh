#!/usr/bin/env bash
# T2225 판틀 — T1747 run47.sh 그대로 · 팔 off 는 밭 세계 묶음(T1243_FARM_ON · 개간 T1560 · T1606 · 밭 일 시간 T1683 · 썩음 걷기 T1742)만 뺌 · 몸 무제한 · 몸 시계 · 사냥 실물 · 출생 문은 두 팔 같음
# 쓰기: run47.sh <폴더> <팔> <날> [끊는 날 쉼표]   · 다시 부르면(progress.json 있음) --resume
#   같은 마디가 판 자체로 두 번 죽으면 멈춘다(카드 끊는 규칙) — tries 는 progress.json 에.
set -u
OUT=$1; ARM=$2; DAYS=$3; CUTS=${4:-}
ROOT=${ROOT:-/home/user/Mini}; mkdir -p "$OUT/obs" "$OUT/tmp"
export NODE_PATH=/tmp/t1636nm/node_modules TMPDIR="$OUT/tmp"
if [ -f "$OUT/run/progress.json" ]; then
  cd "$ROOT" && exec node scripts/t1308-long-run.js --resume "$OUT/run"
fi
FW="T1331_BEAST_SCALE=5000 T1243_FARM_ON=1 T1316_BODY_CLOCK=1 T1316_SUBSTEP=1 T1326_HUNT_CLOCK=1 T1351_MINE_CLOCK=1 T1195_HUNT_REAL=1 T1331_BEAST_BODY=1 T1393_HUNT_CHASE=1 T1432_NPC_DEATH=1"
FW="$FW T1560_CLEAR_WHEN=1 T1606_CLEAR_SMOOTH=1 T1297_BIRTH_FOOD=1 T1306_BIRTH_GRADE=1 T1683_HAND_HOURS=1 T1690_OBS=1 T1742_CROP_ROT=1"
if [ "$ARM" = off ]; then FW=$(echo "$FW" | sed -E 's/ ?(T1243_FARM_ON|T1560_CLEAR_WHEN|T1606_CLEAR_SMOOTH|T1683_HAND_HOURS|T1742_CROP_ROT)=1//g'); fi
echo "ARM=$ARM FW=$FW" >&2
OBS="T1655_OBS=$OUT/obs T1539_OBS=$OUT/obs T1547_OBS=$OUT/obs T1606_OBS=$OUT/obs T1539_ARM=$ARM T1655_SAVE_EVERY=100 T1655_LIGHT=1 T1679_OBS=1 T1682_OBS=1 T1747_SEGOUT=1 T1331_PROBE_OUT=$OUT/obs/$ARM.probe.jsonl"
NO="--max-old-space-size=6144 --require $ROOT/scripts/lib-t1655-obs.js --require $ROOT/scripts/t1331-ledger-probe.js ${XNO:-}"
C="--every $DAYS"; [ -n "$CUTS" ] && C="--cuts $CUTS"
cd "$ROOT" && exec env VILLAGE_CARAVAN_MAX=60 VILLAGE_NPC_CAP=Infinity T400_BUILD_ACT=0 T745_VCLOCK=1 $FW $OBS NODE_OPTIONS="$NO" \
  node scripts/t1308-long-run.js $DAYS 1020 --dir "$OUT/run" --tag $ARM $C
