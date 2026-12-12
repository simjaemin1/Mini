#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2020_2026-12-09; G=$D/gates; P=$D/PROGRESS.md; export DISPLAY=:99 LIB_PORT_HOLD_MS=7200000
mkdir -p $D/lo10
( bash scripts/run-regress.sh -j 1 $(node scripts/ci-class.js --long) > $G/G4_long.txt 2>&1; echo "exit $?" >> $G/G4_long.txt; echo "[chain5] long 끝 $(date -u +%H:%M)" >> $P; touch $D/long.done ) &
for n in 1 2 3 4 5 6 7 8 9 10; do
  node scripts/test-t1582-lack-order.js > $D/lo10/run$(printf %02d $n).txt 2>&1; echo "rc=$?" >> $D/lo10/run$(printf %02d $n).txt
  echo "[chain5] lack-order $n 끝 $(date -u +%H:%M) $(tail -1 $D/lo10/run$(printf %02d $n).txt)" >> $P
done
touch $D/lo10.done
wait
touch $D/chain5.done
