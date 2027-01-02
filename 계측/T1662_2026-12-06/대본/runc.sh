#!/bin/bash
# T1662 판 한 개: runc.sh TAG [SEED] [DAYS]   TAG = onone(손잡이 0 · 끔) | anone(T1632 a — 아홉 다 켬)   둘 다 몸 상한 없음(러너 env VILLAGE_NPC_CAP=Infinity)
# T1632 runc.sh 와 같은 판틀(시드 · 날 · T1331_BEAST_SCALE=5000 · VILLAGE_CARAVAN_MAX=60). 탐침 = T1632 farm-probe(30날 창 · 같은 칸) + T1662 hunt-probe(10날 창) + t1495-why.
TAG=$1; SEED=${2:-1020}; DAYS=${3:-200}
R=/home/user/Mini
HERE=$R/계측/T1662_2026-12-06
S=${S:-/tmp/claude-0/-home-user-Mini/b6380702-943a-51e2-9935-6cef2859bf87/scratchpad/t1662}
PAN=${PAN:-$HERE/판}
mkdir -p $S $PAN
CLK="T1243_FARM_ON T1316_BODY_CLOCK T1316_SUBSTEP T1326_HUNT_CLOCK T1351_MINE_CLOCK"
HUNT="T1195_HUNT_REAL T1331_BEAST_BODY T1393_HUNT_CHASE T1432_NPC_DEATH"
case $TAG in onone) ON="";; anone) ON="$CLK $HUNT";; *) echo "모르는 판 $TAG" >&2; exit 2;; esac
FW="T1331_BEAST_SCALE=5000"
for k in $ON; do FW="$FW,$k=1"; done
export VILLAGE_CARAVAN_MAX=60 VILLAGE_NPC_CAP=Infinity
PROBES="--require $R/계측/T1632_2026-12-05/대본/farm-probe.js --require $HERE/대본/hunt-probe.js --require $R/scripts/t1495-why-probe.js"
echo "[$TAG] runner-env VILLAGE_NPC_CAP=$VILLAGE_NPC_CAP VILLAGE_CARAVAN_MAX=60 --env $FW" > $S/$TAG.envline
cd $R && env T1632_OUT=$S/$TAG.t1632 T1632_WIN=30 T1632_LAST=$((DAYS-1)) T1662_OUT=$S/$TAG.t1662 T1662_WIN=${T1662_WIN:-10} T1662_LAST=$((DAYS-1)) T1495_PROBE_OUT=$S/$TAG.why.jsonl NODE_OPTIONS="--max-old-space-size=3072 $PROBES" node scripts/t1331-run.js $S $TAG hanbando $SEED $DAYS --env "$FW" > $S/$TAG.out 2>&1
gzip -f $S/$TAG.why.jsonl 2>/dev/null
cp $S/$TAG.envline $PAN/$TAG.envline
for x in t1662.win.jsonl t1662.vwin.jsonl t1662.d0.json t1662.first.json t1632.win.jsonl t1632.vil.json; do [ -f $S/$TAG.$x ] && cp $S/$TAG.$x $PAN/; done
[ -f $S/$TAG.t1662.vwin.jsonl ] && gzip -f $PAN/$TAG.t1662.vwin.jsonl
tail -3 $S/$TAG.out > $PAN/$TAG.tail
touch $S/$TAG.end
