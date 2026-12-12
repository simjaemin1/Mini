#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2044_2026-12-11; export LIB_PORT_HOLD_MS=7200000
node scripts/test-t2044-welcome-once.js > $D/harness2.txt 2>&1; echo "rc=$?" >> $D/harness2.txt
echo "[chainH] harness 끝 $(date -u +%H:%M) $(tail -2 $D/harness2.txt | head -1)" >> $D/PROGRESS.md
touch $D/harness2.done
