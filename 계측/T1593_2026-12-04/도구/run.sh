#!/bin/bash
# T1593 큐: 730날 × {OFF,ON} × {1020,7,42} 는 같은 시드 쌍을 동시에(2칸) · 400날 서버 기준선 후보는 따로 한 칸(처음부터) = 동시 최대 3
D=/home/user/Mini/계측/T1593_2026-12-04/도구; ROOT=/home/user/Mini; SCR=/tmp/claude-0/s/439122188908/scratchpad/t1593
LOG=$D/prog.log; mkdir -p $D/runs $SCR; rm -f $D/done
say() { echo "$(date -u +%FT%TZ) $*" >> $LOG; }
job() { local arm=$1 seed=$2; say "START ${arm}_${seed}"; bash $D/job.sh $arm $seed 730; say "END ${arm}_${seed} rc=$?"; }
base() {
  say "START BASE_1020_400"; cd $ROOT; mkdir -p $SCR/base; rm -rf $D/runs/BASE_1020; mkdir -p $D/runs/BASE_1020
  T1440_ROAD_RULE=1 T1466_ROAD_FAST=1 T1492_ROAD_SLICE=1 T1423_NO_BUILD=1 TMPDIR=$SCR/base \
    node scripts/server-baseline-check.js --make 계측/서버기준선_후보_T1593_2026-12-04.json --days 400 --seeds 1020 --vclock --par 1 > $D/runs/BASE_1020/run.log 2>&1
  say "END BASE_1020_400 rc=$?"
}
base &
for s in 1020 7 42; do
  job OFF $s & a=$!; job ON $s & b=$!; wait $a $b
done
wait
say "ALL DONE"; touch $D/done
