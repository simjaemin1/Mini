#!/bin/bash
# T1633 큐: 두 칸(A · B)이 각자 차례로 — 동시 최대 2. 제품 코드 0.
D=/home/user/Mini/계측/T1633_2026-12-05/도구; LOG=$D/prog.log; mkdir -p $D/runs; rm -f $D/done
say() { echo "$(date -u +%FT%TZ) $*" >> $LOG; }
job() { local tag=$1 arm=$2 seed=$3 extra=$4; say "START $tag"; bash $D/job.sh $arm $seed 730 $tag $extra; say "END $tag rc=$?"; }
laneA() { job ONP_42 ON 42; job N1_42 OFF 42 T1203_CREW_ROSTER=1; job N2_7 OFF 7 T537_SHORTCUT=1; job N2_1020 OFF 1020 T537_SHORTCUT=1; }
laneB() { job ONP_7 ON 7; job N2_42 OFF 42 T537_SHORTCUT=1; job N1_7 OFF 7 T1203_CREW_ROSTER=1; job N1_1020 OFF 1020 T1203_CREW_ROSTER=1; }
laneA & a=$!; laneB & b=$!; wait $a $b
say "ALL DONE"; touch $D/done
