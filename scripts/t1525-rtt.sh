#!/bin/bash
# T1525 과제1 — e2e-rtt 30판 (판마다 /tmp/t1525/rtt/r<N>.done)
R=/home/user/Mini; D=/tmp/t1525/rtt; cd $R
for n in $(seq 1 ${1:-30}); do
  [ -f $D/r$n.done ] && continue
  T0=$(date +%s); echo "$(date -u +%FT%T) r$n 시작" >> $D/drive.log
  T1525_OUT=$D/r$n T1503_EAR=$D/r$n T1503_OUT=$D/r$n.slices NODE_OPTIONS="--require /tmp/t1525/stall-ear.js --require /tmp/t1525/t1503-probe.js" \
    node scripts/e2e-rtt.js > $D/r$n.log 2>&1; rc=$?
  echo "rc=$rc 벽 $(( $(date +%s) - T0 ))초" >> $D/r$n.log
  echo "$(date -u +%FT%T) r$n 끝 rc=$rc" >> $D/drive.log
  pkill -f "server/(zone|central).js" 2>/dev/null; sleep 3
  touch $D/r$n.done
done
touch $D/all.done
