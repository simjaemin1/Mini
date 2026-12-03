#!/bin/bash
while ! grep -q ALLDONE /tmp/t1553-data/res/times.txt 2>/dev/null; do sleep 20; done
cd /tmp/wt-t1553; S=/tmp/t1553-data/w1123.db; R=/tmp/t1553-data/res; T=계측/T1553_2026-12-03; export DISPLAY=:99
for arm in off on; do
  node $T/t1553-walldiag.js $arm $S $R/walldiag-$arm.json > $R/walldiag-$arm.log 2>&1
  pkill -f "server/zone.js" ; pkill -f "server/central.js"; sleep 3
done
echo DIAGDONE >> $R/times.txt
