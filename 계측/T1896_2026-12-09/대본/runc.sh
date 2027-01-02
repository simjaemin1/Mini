#!/bin/bash
# T1896 판 한 개: runc.sh anone [SEED] [DAYS] — T1699 판틀 그대로 + T1896 원정 탐침(읽기만)
# T1662 runc.sh 판틀 그대로(시드 1020 · T1331_BEAST_SCALE=5000 · VILLAGE_CARAVAN_MAX=60 · VILLAGE_NPC_CAP=Infinity) + T1699 장부 탐침(읽기만).
TAG=$1; SEED=${2:-1020}; DAYS=${3:-130}
R=/home/user/Mini
HERE=$R/계측/T1896_2026-12-09
H99=$R/계측/T1699_2026-12-08
S=${S:-/tmp/claude-0/-home-user-Mini/b6380702-943a-51e2-9935-6cef2859bf87/scratchpad/t1896}
PAN=${PAN:-$HERE/판}
mkdir -p $S $PAN
CLK="T1243_FARM_ON T1316_BODY_CLOCK T1316_SUBSTEP T1326_HUNT_CLOCK T1351_MINE_CLOCK"
HUNT="T1195_HUNT_REAL T1331_BEAST_BODY T1393_HUNT_CHASE T1432_NPC_DEATH"
case $TAG in onone) ON="";; anone) ON="$CLK $HUNT";; *) echo "모르는 판 $TAG" >&2; exit 2;; esac
FW="T1331_BEAST_SCALE=5000"
for k in $ON; do FW="$FW,$k=1"; done
export VILLAGE_CARAVAN_MAX=60 VILLAGE_NPC_CAP=Infinity
PROBES="--require $R/계측/T1632_2026-12-05/대본/farm-probe.js --require $R/계측/T1662_2026-12-06/대본/hunt-probe.js --require $R/scripts/t1495-why-probe.js --require $H99/대본/ledger-probe.js --require $HERE/대본/trip-probe.js"
echo "[$TAG] runner-env VILLAGE_NPC_CAP=$VILLAGE_NPC_CAP VILLAGE_CARAVAN_MAX=60 --env $FW" > $S/$TAG.envline
cd $R && env T1632_OUT=$S/$TAG.t1632 T1632_WIN=30 T1632_LAST=$((DAYS-1)) T1662_OUT=$S/$TAG.t1662 T1662_WIN=10 T1662_LAST=$((DAYS-1)) T1495_PROBE_OUT=$S/$TAG.why.jsonl T1699_OUT=$S/$TAG.t1699 T1896_OUT=$S/$TAG.t1896 T1699_WIN=10 T1699_LAST=$((DAYS-1)) NODE_OPTIONS="--max-old-space-size=3072 $PROBES" node scripts/t1331-run.js $S $TAG hanbando $SEED $DAYS --env "$FW" > $S/$TAG.out 2>&1
rm -f $S/$TAG.why.jsonl
touch $S/$TAG.end
