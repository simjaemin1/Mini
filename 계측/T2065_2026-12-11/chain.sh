#!/bin/bash
# T2065 게이트 사슬 · 단계마다 .done 으로 건너뜀 · 다시: setsid nohup bash 계측/T2065_2026-12-11/chain.sh &
cd /home/user/Mini-wb; D=계측/T2065_2026-12-11; G=$D/gates; P=$D/PROGRESS.md; export LIB_PORT_HOLD_MS=7200000 DISPLAY=:99
step() { n=$1; shift; [ -f $D/$n.done ] && return; echo "[chain] $n 시작 $(date -u +%H:%M)" >> $P; "$@"; touch $D/$n.done; echo "[chain] $n 끝 $(date -u +%H:%M)" >> $P; }
base() { B=계측/서버기준선_2026-12-09_bandit.json
  ( T577_PORT_BASE=41000 node scripts/server-baseline-check.js $B --vclock --plan 1020:400 > $G/base_unset.txt 2>&1; echo "rc=$?" >> $G/base_unset.txt ) &
  ( T1529_WELCOME_BOX=0 T577_PORT_BASE=43000 node scripts/server-baseline-check.js $B --vclock --plan 1020:400 > $G/base_off.txt 2>&1; echo "rc=$?" >> $G/base_off.txt ) &
  wait; }
core() { bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --core) > $G/core.txt 2>&1; echo "exit $?" >> $G/core.txt; }
srv() { bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --srv) > $G/srv.txt 2>&1; echo "exit $?" >> $G/srv.txt; }
named() { for h in test-t1529-road-drop.js test-t1553-welcome-box.js e2e-handoff-proto.js e2e-t1163-welcome-sig.js test-t1163-welcome-sig.js test-t2044-welcome-once.js; do node scripts/$h > $G/n_$h.txt 2>&1; echo "rc=$?" >> $G/n_$h.txt; echo "[chain] $h rc=$(tail -1 $G/n_$h.txt) $(date -u +%H:%M)" >> $P; done; }
probe() { PROBE_N=15 PROBE_OUT=$D/probe1 node 계측/T2020_2026-12-09/lack-probe.js > $D/probe1.log 2>&1; PROBE_N=15 PROBE_OUT=$D/probe2 node 계측/T2020_2026-12-09/lack-probe2.js > $D/probe2.log 2>&1; }
lo() { for n in 1 2 3 4 5 6 7 8 9 10; do f=$D/lo10/run$(printf %02d $n).txt; [ -f $f.ok ] && continue; node scripts/test-t1582-lack-order.js > $f 2>&1; echo "rc=$?" >> $f; touch $f.ok; done; }
slow() { pgrep Xvfb >/dev/null || (Xvfb :99 -screen 0 1600x900x24 >/dev/null 2>&1 &); for a in "s_on_1031|--date 10/31 --run 1" "s_off_1031|--date 10/31 --wb 0 --run 1"; do n=${a%%|*}; [ -s $D/runs/$n.jsonl ] && continue; node 계측/T1993_2026-12-09/t1947-run.js ${a#*|} --jsonl $D/runs/$n.jsonl >> $D/runs.log 2>&1; done; }
long() { bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --long) > $G/long.txt 2>&1; echo "exit $?" >> $G/long.txt; }
touched() { node scripts/touched-harness.js origin/main --run > $G/touched.txt 2>&1; echo "exit $?" >> $G/touched.txt; }
step base base
step core core
step srv srv
step named named
step probe probe
step lo lo
step slow slow
step long long
step touched touched
touch $D/chain.done; echo "[chain] 다 끝 $(date -u +%H:%M)" >> $P
