#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2020_2026-12-09; export DISPLAY=:99 LIB_PORT_HOLD_MS=7200000
while [ ! -f $D/jobs.alldone ]; do sleep 15; done
P=$D/PROGRESS.md
cr() { # name arm extra...
  n=$1; a=$2; shift 2
  [ -s $D/corner/out/$n.json ] || node $D/corner/t1582-corner.js --engine chrome --arm $a --seed /home/user/t1643/empty.db --out $D/corner/out/$n.json --settle 40 --pre 0 "$@" > $D/corner/out/$n.log 2>&1
  echo "corner $n $(date -u +%T)" >> $D/corner/done.txt
}
mkdir -p $D/corner/out
for r in 1 2; do for a in off on; do cr c_${a}_r$r $a; done; done
for a in off on; do cr cfast_${a}_r1 $a --kbps 0; done
echo "[chain2] corner 6 done $(date -u +%H:%M)" >> $P
touch $D/chain2.done
