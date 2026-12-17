#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2044_2026-12-11; G=$D/gates; export LIB_PORT_HOLD_MS=7200000 DISPLAY=:99
while [ ! -f $D/chainD.done ]; do sleep 20; done
if [ ! -f $D/touched.done ]; then node scripts/touched-harness.js e66e30f65 --run > $G/touched.txt 2>&1; echo "exit $?" >> $G/touched.txt; touch $D/touched.done; echo "[chainE] touched 끝 $(date -u +%H:%M)" >> $D/PROGRESS.md; fi
touch $D/chainE.done
