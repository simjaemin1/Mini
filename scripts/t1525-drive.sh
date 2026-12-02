#!/bin/bash
# T1525 판 몰이(다시 시작해도 이어 돔) — 과제 2 실제 서버 꼴 → 과제 3 npc-walk 10판 → 과제 4 전수 -j 4(하네스마다 .out 표시)
R=/home/user/Mini; D=/tmp/t1525/drv; mkdir -p $D; cd $R
now() { date -u +%FT%T; }
if [ ! -f $D/real.done ]; then
  echo "$(now) real 시작" >> $D/drive.log
  rm -rf /tmp/t1525/real; mkdir -p /tmp/t1525/real; pkill -f "server/(zone|central).js"; sleep 3
  ( while true; do sleep 900; node scripts/t1525-analyze.js /tmp/t1525/real 1000 > $D/real-partial.md 2>&1; node scripts/t1525-analyze.js /tmp/t1525/real/rig 1000 >/dev/null 2>&1; date -u +%T > $D/real-partial.at; done ) &
  PL=$!
  T1525_OUT=/tmp/t1525/real/z T1503_MODE=boot T1503_NOALIGN=1 T1503_SECS=7200 T1503_BOTS=8 T1503_RIGOUT=/tmp/t1525/real/rig VILLAGE_DAY_MS=1440000 \
    timeout --kill-after=60 8100 node scripts/t1525-rig.js > /tmp/t1525/real/run.log 2>&1
  rc=$?; kill $PL; pkill -f "server/(zone|central).js"; echo "$(now) real 끝 rc=$rc" >> $D/drive.log; touch $D/real.done
fi
for i in 1 2 3 4 5 6 7 8 9 10; do [ -f $D/W$i.done ] && continue
  rm -rf /tmp/t1525-W$i; mkdir -p /tmp/t1525-W$i; echo "$(now) W$i 시작" >> $D/drive.log
  TMPDIR=/tmp/t1525-W$i RUN_REGRESS_KEEP=$D/keep-W$i bash scripts/run-regress.sh -j 1 test-tick-slicer.js e2e-fishing.js e2e-handoff-proto.js e2e-npc-walk.js > $D/W$i.log 2>&1
  echo "$(now) W$i 끝 rc=$?" >> $D/drive.log; rm -rf /tmp/t1525-W$i; touch $D/W$i.done; done
for c in 0 1 2 3; do [ -f $D/J$c.done ] && continue
  L=""; for f in $(cat /tmp/t1525/sh$c); do [ -f $D/keep-J/$f.out ] || L="$L $f"; done
  mkdir -p /tmp/t1525-J$c; echo "$(now) J$c 시작 · 남은 $(echo $L | wc -w)" >> $D/drive.log; T0=$(date +%s)
  [ -n "$L" ] && TMPDIR=/tmp/t1525-J$c RUN_REGRESS_KEEP=$D/keep-J bash scripts/run-regress.sh -j 4 $L > $D/J$c.$(date +%s).log 2>&1
  echo "$(now) J$c 끝 rc=$? 벽 $(( $(date +%s) - T0 ))초" >> $D/drive.log; rm -rf /tmp/t1525-J$c; touch $D/J$c.done; done
touch $D/all.done; echo "$(now) 다 끝남" >> $D/drive.log
