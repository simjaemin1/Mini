#!/bin/bash
cd /tmp/wt-t1553
S=/tmp/t1553-data/w1123.db; R=/tmp/t1553-data/res; T=계측/T1553_2026-12-03
export DISPLAY=:99
for cfg in "webkit off" "webkit on" "chrome off" "chrome on"; do
  set -- $cfg
  s=$(date +%s)
  node $T/t1553-live.js --engine $1 --arm $2 --seed $S --out $R/live-$1-$2.json --shots /tmp/t1553-shots --runs 2 --walk 300 > $R/live-$1-$2.log 2>&1
  echo "live $1 $2 $(( $(date +%s)-s ))s" >> $R/times.txt
  pkill -f "server/zone.js" ; pkill -f "server/central.js"; sleep 3
done
for cfg in "chrome off" "chrome on" "webkit off" "webkit on"; do
  set -- $cfg
  s=$(date +%s)
  node $T/t1553-mem.js --engine $1 --arm $2 --seed $S --out $R/mem-$1-$2.json > $R/mem-$1-$2.log 2>&1
  echo "mem $1 $2 $(( $(date +%s)-s ))s" >> $R/times.txt
  pkill -f "server/zone.js" ; pkill -f "server/central.js"; sleep 3
done
echo ALLDONE >> $R/times.txt
