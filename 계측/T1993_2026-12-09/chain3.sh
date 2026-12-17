#!/bin/bash
cd /home/user/Mini-wb; D=계측/T1993_2026-12-09; G=$D/gates
while [ ! -f $D/chain2.done ]; do sleep 20; done
bash scripts/run-regress.sh e2e-t1657-greet-resock.js test-t1553-welcome-box.js test-t1582-lack-order.js e2e-handoff-proto.js > $G/G5_named.txt 2>&1; echo "exit $?" >> $G/G5_named.txt; echo "G5 named 끝 $(date -u +%H:%M)" >> $D/PROGRESS.md; touch $D/chain3.done
