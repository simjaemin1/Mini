#!/bin/bash
# T1632 판 한 개: runc.sh TAG [SEED] [DAYS]   TAG = (a|b)(40|60|80|120|none)  a=아홉 다 켬 · b=밭+시계 넷만
# 큰 파일은 $S(저장소 밖) · 작은 것은 $PAN(저장소).
# ★몸 상한 none: 러너(t1331-run) env 가 VILLAGE_NPC_CAP 을 아예 안 두면 t577-server-run.js:135 KID_CAP 이 LIFE_CREW(=2)를 채운다 — 무제한이 아니다.
#   무제한 = 러너 env 에 'Infinity' → kidEnv(t577-server-run.js:165 · T864)가 아이 env 에서 그 칸을 *지운다*(villages.js:215 는 글자를 못 본다).
#   그래서 none 만 러너에 Infinity 를 둔다. 아이 존이 실제로 본 값은 probe 가 <tag>.t1632.vil.json 의 capEnvSeenByZone 에 적는다(null = 무제한).
TAG=$1; SEED=${2:-1020}; DAYS=${3:-200}
R=/home/user/Mini
HERE=$R/계측/T1632_2026-12-05
S=${S:-/tmp/claude-0/-home-user-Mini/b6380702-943a-51e2-9935-6cef2859bf87/scratchpad/t1632}
PAN=${PAN:-$HERE/판}
mkdir -p $S $PAN
[[ $TAG =~ ^([ab])(1|40|60|80|120|none)$ ]] || { echo "모르는 판 $TAG" >&2; exit 2; }
SET=${BASH_REMATCH[1]}; CAP=${BASH_REMATCH[2]}
CLK="T1243_FARM_ON T1316_BODY_CLOCK T1316_SUBSTEP T1326_HUNT_CLOCK T1351_MINE_CLOCK"
HUNT="T1195_HUNT_REAL T1331_BEAST_BODY T1393_HUNT_CHASE T1432_NPC_DEATH"
if [ $SET = a ]; then ON="$CLK $HUNT"; else ON="$CLK"; fi
FW="T1331_BEAST_SCALE=5000"
for k in $ON; do FW="$FW,$k=1"; done
export VILLAGE_CARAVAN_MAX=60
if [ $CAP = none ]; then export VILLAGE_NPC_CAP=Infinity; else export VILLAGE_NPC_CAP=$CAP; fi
PROBES="--require $HERE/대본/farm-probe.js --require $R/scripts/t1495-why-probe.js"
echo "[$TAG] runner-env VILLAGE_NPC_CAP=$VILLAGE_NPC_CAP VILLAGE_CARAVAN_MAX=60 --env $FW" > $S/$TAG.envline
cd $R && env T1632_OUT=$S/$TAG.t1632 T1632_WIN=${T1632_WIN:-30} T1632_LAST=$((DAYS-1)) T1495_PROBE_OUT=$S/$TAG.why.jsonl NODE_OPTIONS="--max-old-space-size=3072 $PROBES" node scripts/t1331-run.js $S $TAG hanbando $SEED $DAYS --env "$FW" > $S/$TAG.out 2>&1
gzip -f $S/$TAG.why.jsonl 2>/dev/null
cp $S/$TAG.done $PAN/$TAG.done 2>/dev/null
cp $S/$TAG.envline $PAN/$TAG.envline
node $HERE/대본/sum.js $TAG $S $PAN >> $S/$TAG.out 2>&1
