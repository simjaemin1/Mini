#!/bin/bash
# S15 재시작 사슬(사용량 한도로 끊긴 뒤) · 단계마다 .done 으로 건너뜀
cd /home/user/Mini-wb; D=계측/T2044_2026-12-11; G=$D/gates; P=$D/PROGRESS.md; export LIB_PORT_HOLD_MS=7200000 DISPLAY=:99
step() { n=$1; shift; [ -f $D/$n.done ] && return; "$@"; touch $D/$n.done; echo "[chainC] $n 끝 $(date -u +%H:%M)" >> $P; }
core2() { bash scripts/run-regress.sh -j 2 $(cat 계측/T2044_2026-12-11/gates/rem_core_list.txt) > $G/G2_core_b.txt 2>&1; echo "exit $?" >> $G/G2_core_b.txt; }
srv() { bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --srv) > $G/G3_srv.txt 2>&1; echo "exit $?" >> $G/G3_srv.txt; }
lo() { for n in 1 2 3 4 5 6 7 8 9 10; do f=$D/lo10/run$(printf %02d $n).txt; [ -f $f.ok ] && continue; node scripts/test-t1582-lack-order.js > $f 2>&1; echo "rc=$?" >> $f; touch $f.ok; echo "[chainC] lack-order $n $(date -u +%H:%M) $(tail -2 $f | head -1)" >> $P; done; }
long() { bash scripts/run-regress.sh -j 1 $(node scripts/ci-class.js --long) > $G/G4_long.txt 2>&1; echo "exit $?" >> $G/G4_long.txt; }
ci2() { node scripts/ci-class.js --measure --server --runs 1 --cap 1200 --only test-t2044-welcome-once.js > $G/ci_measure2.txt 2>&1; node scripts/ci-class.js --write-yml --shards 6 --srv-shards 3 > $G/ci_yml2.txt 2>&1; node scripts/test-ci-list.js > $G/ci_list2.txt 2>&1; echo "exit $?" >> $G/ci_list2.txt; }
step core2 core2
step srv srv
step lo10 lo
step ci2 ci2
step long long
touch $D/chainC.done
