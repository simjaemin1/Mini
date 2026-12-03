#!/bin/bash
# 코너 판 — 엔진 × 팔(한 판 = 옮김 셋). 첫 판(chrome on)은 따로 돌렸다. 한 판씩.
cd /tmp/wt-t1553
S=/tmp/t1553-data/w1123.db; R=/tmp/t1553-data/res; T=계측/T1553_2026-12-03
export DISPLAY=:99
stop() { pkill -f "wt-t1553/server/zone.js"; pkill -f "wt-t1553/server/central.js"; sleep 3; }
for cfg in "chrome off" "webkit off" "webkit on"; do
  set -- $cfg; s=$(date +%s)
  node $T/t1553-corner.js --engine $1 --arm $2 --seed $S --out $R/corner-$1-$2.json --settle 40 --pre 0 > $R/corner-$1-$2.log 2>&1
  echo "corner $1 $2 $(( $(date +%s)-s ))s" >> $R/times-corner.txt; stop
done
echo ALLDONE >> $R/times-corner.txt
