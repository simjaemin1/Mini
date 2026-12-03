#!/bin/bash
# T1582 코너 판 — "엔진 팔" 쌍을 차례로(한 판씩). 쓰는 법: 돌린-코너.sh "chrome off" "chrome on" ...
cd /tmp/wt-t1553
S=/tmp/t1553-data/w1123.db; R=/tmp/t1582-res; T=계측/T1582_2026-12-03; mkdir -p $R
export DISPLAY=:99
stop() { pkill -f "wt-t1553/server/zone.js"; pkill -f "wt-t1553/server/central.js"; sleep 3; }
for cfg in "$@"; do
  set -- $cfg; s=$(date +%s)
  node $T/t1582-corner.js --engine $1 --arm $2 --seed $S --out $R/corner-$1-$2.json --settle 40 --pre 0 > $R/corner-$1-$2.log 2>&1
  echo "corner $1 $2 $(( $(date +%s)-s ))s" >> $R/times-corner.txt; stop
done
echo ALLDONE >> $R/times-corner.txt
