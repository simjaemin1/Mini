#!/bin/bash
# 일꾼 재시작(12-06 ~01:3xZ)으로 죽은 시드 1020 두 판을 처음부터 다시 — 동시 2.
D=/home/user/Mini/계측/T1633_2026-12-05/도구; LOG=$D/prog.log; rm -f $D/done
say() { echo "$(date -u +%FT%TZ) $*" >> $LOG; }
job() { local tag=$1 arm=$2 seed=$3 extra=$4; say "START $tag (재시도)"; bash $D/job.sh $arm $seed 730 $tag $extra; say "END $tag rc=$?"; }
job N2_1020 OFF 1020 T537_SHORTCUT=1 & a=$!; job N1_1020 OFF 1020 T1203_CREW_ROSTER=1 & b=$!; wait $a $b
say "ALL DONE"; touch $D/done
