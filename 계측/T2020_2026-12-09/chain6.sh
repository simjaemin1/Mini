#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2020_2026-12-09; P=$D/PROGRESS.md; export DISPLAY=:99 LIB_PORT_HOLD_MS=7200000
mkdir -p $D/lo10
for n in 1 2 3 4 5 6 7 8 9 10; do
  f=$D/lo10/run$(printf %02d $n).txt
  node scripts/test-t1582-lack-order.js > $f 2>&1; echo "rc=$?" >> $f
  echo "[chain6] lack-order $n 끝 $(date -u +%H:%M) $(grep -a -c '✗' $f)빨강 $(tail -1 $f)" >> $P
done
touch $D/lo10.done
