#!/bin/bash
# T1588 판 한 개: runc.sh TAG SEED DAYS   (TAG: off all9 no1195 no1243 no1432 no1393 no1331 noclk only1195 only1243 · smoke=all9)
# 큰 파일은 $S(저장소 밖) · 작은 json/done 은 $PAN(저장소). 시험 때는 S · PAN 환경변수로 덮는다.
TAG=$1; SEED=${2:-1020}; DAYS=${3:-200}
R=/home/user/Mini
HERE=$R/계측/T1588_2026-12-04
S=${S:-/tmp/claude-0/s/551284230619/scratchpad/t1588}
PAN=${PAN:-$HERE/판}
mkdir -p $S $PAN
BASE="VILLAGE_NPC_CAP=Infinity,T1331_BEAST_SCALE=5000"
ALL="T1243_FARM_ON T1316_BODY_CLOCK T1316_SUBSTEP T1326_HUNT_CLOCK T1351_MINE_CLOCK T1195_HUNT_REAL T1331_BEAST_BODY T1393_HUNT_CHASE T1432_NPC_DEATH"
case $TAG in
  off) ON="";;
  all9|smoke) ON="$ALL";;
  no1195) ON=${ALL/T1195_HUNT_REAL/};;
  no1243) ON=${ALL/T1243_FARM_ON/};;
  no1432) ON=${ALL/T1432_NPC_DEATH/};;
  no1393) ON=${ALL/T1393_HUNT_CHASE/};;
  no1331) ON=${ALL/T1331_BEAST_BODY/};;
  noclk) ON=${ALL/T1316_BODY_CLOCK/}; ON=${ON/T1316_SUBSTEP/}; ON=${ON/T1326_HUNT_CLOCK/}; ON=${ON/T1351_MINE_CLOCK/};;
  only1195) ON="T1195_HUNT_REAL";;
  only1243) ON="T1243_FARM_ON";;
  base) ON="";;   # 대조: BASE 만(손잡이 0) — VILLAGE_NPC_CAP=Infinity 가 parseInt→NaN→40 으로 읽히는지
  all9nocap) ON="$ALL"; BASE="T1331_BEAST_SCALE=5000";;   # 대조: 아홉 다 켬 · 몸 상한 미설정(=진짜 무제한)
  *) echo "모르는 판 $TAG" >&2; exit 2;;
esac
FW=""; [ "$TAG" = base ] && FW="$BASE"; [ -n "$(echo $ON)" ] && { FW="$BASE"; for k in $ON; do FW="$FW,$k=1"; done; }
export VILLAGE_CARAVAN_MAX=60
PROBES="--require $HERE/대본/farm-probe.js --require $R/scripts/t1495-why-probe.js"
ENVARG=(); [ -n "$FW" ] && ENVARG=(--env "$FW")
echo "[$TAG] env=$FW" > $S/$TAG.envline
cd $R && env T1588_FH_OUT=$S/$TAG.fh.jsonl T1495_PROBE_OUT=$S/$TAG.why.jsonl NODE_OPTIONS="--max-old-space-size=4096 $PROBES" node scripts/t1331-run.js $S $TAG hanbando $SEED $DAYS "${ENVARG[@]}" > $S/$TAG.out 2>&1
gzip -f $S/$TAG.why.jsonl 2>/dev/null
cp $S/$TAG.done $PAN/$TAG.done 2>/dev/null
cp $S/$TAG.envline $PAN/$TAG.envline
node $HERE/대본/sum.js $TAG $S $PAN >> $S/$TAG.out 2>&1
