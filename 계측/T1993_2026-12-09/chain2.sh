#!/bin/bash
cd /home/user/Mini-wb; D=계측/T1993_2026-12-09; export DISPLAY=:99 LIB_PORT_HOLD_MS=7200000
while [ ! -f $D/chain.done ]; do sleep 20; done
bash $D/runjobs.sh jobs2.txt
for r in 1 2; do for a in off on; do [ -s $D/corner/out/c_${a}_r$r.json ] || node $D/corner/t1582-corner.js --engine chrome --arm $a --seed /home/user/t1643/empty.db --out $D/corner/out/c_${a}_r$r.json --settle 40 --pre 0 > $D/corner/out/c_${a}_r$r.log 2>&1; echo "corner $a r$r $(date -u +%T)" >> $D/corner/done.txt; done; done
node $D/j5-stdout.js > $D/gates/G6_j5.log 2>&1; echo "J5 $(date -u +%T)" >> $D/corner/done.txt
touch $D/chain2.done
