#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2020_2026-12-09; G=$D/gates; P=$D/PROGRESS.md; export DISPLAY=:99 LIB_PORT_HOLD_MS=7200000
while [ ! -f $D/chain3.done ]; do sleep 15; done
PROBE_N=15 PROBE_OUT=$D/probe2 node $D/lack-probe2.js > $D/probe2.log 2>&1; echo "[chain4] probe2 끝 $(date -u +%H:%M)" >> $P
bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --srv) > $G/G3_srv.txt 2>&1; echo "exit $?" >> $G/G3_srv.txt; echo "[chain4] srv 끝 $(date -u +%H:%M)" >> $P
touch $D/chain4.done
