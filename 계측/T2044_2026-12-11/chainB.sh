#!/bin/bash
# 이어 돌 수 있다: 단계마다 .done 이 있으면 건너뛴다. 다시 띄우려면 `setsid nohup bash 이 파일 &`
cd /home/user/Mini-wb; D=계측/T2044_2026-12-11; G=$D/gates; P=$D/PROGRESS.md; export LIB_PORT_HOLD_MS=7200000 DISPLAY=:99
mkdir -p $D/probe1 $D/probe2 $D/lo10
while [ ! -f $D/harness2.done ]; do sleep 15; done
step() { n=$1; shift; [ -f $D/$n.done ] && return; "$@"; touch $D/$n.done; echo "[chainB] $n 끝 $(date -u +%H:%M)" >> $P; }
core() { bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --core) > $G/G2_core.txt 2>&1; echo "exit $?" >> $G/G2_core.txt; }
srv() { bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --srv) > $G/G3_srv.txt 2>&1; echo "exit $?" >> $G/G3_srv.txt; }
probe1() { PROBE_N=15 PROBE_OUT=$D/probe1 node 계측/T2020_2026-12-09/lack-probe.js > $D/probe1.log 2>&1; }
probe2() { PROBE_N=15 PROBE_OUT=$D/probe2 node 계측/T2020_2026-12-09/lack-probe2.js > $D/probe2.log 2>&1; }
lo() { for n in 1 2 3 4 5 6 7 8 9 10; do f=$D/lo10/run$(printf %02d $n).txt; [ -f $f.ok ] && continue; node scripts/test-t1582-lack-order.js > $f 2>&1; echo "rc=$?" >> $f; touch $f.ok; echo "[chainB] lack-order $n $(date -u +%H:%M) $(tail -2 $f | head -1)" >> $P; done; }
long() { bash scripts/run-regress.sh -j 1 $(node scripts/ci-class.js --long) > $G/G4_long.txt 2>&1; echo "exit $?" >> $G/G4_long.txt; }
ci() { node scripts/ci-class.js --static > $G/ci_static.txt 2>&1; node scripts/ci-class.js --measure --server --runs 1 --only test-t2044-welcome-once.js > $G/ci_measure.txt 2>&1; node scripts/ci-class.js --write-yml --shards 6 --srv-shards 3 > $G/ci_yml.txt 2>&1; node scripts/test-ci-list.js > $G/ci_list.txt 2>&1; echo "exit $?" >> $G/ci_list.txt; }
step ci ci
step probe1 probe1
step probe2 probe2
step core core
step srv srv
step lo10 lo
step long long
touch $D/chainB.done
