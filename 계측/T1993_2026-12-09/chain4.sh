#!/bin/bash
cd /home/user/Mini-wb; D=계측/T1993_2026-12-09; export DISPLAY=:99 LIB_PORT_HOLD_MS=7200000
while [ ! -f $D/chain3.done ]; do sleep 20; done
for w in in out; do node $D/t1993-addendum.js --where $w --outdir $D/addendum > $D/addendum_$w.log 2>&1; echo "addendum $w $(date -u +%T)" >> $D/PROGRESS.md; done
touch $D/chain4.done
