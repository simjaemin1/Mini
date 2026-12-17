#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2044_2026-12-11; export LIB_PORT_HOLD_MS=7200000
( T577_PORT_BASE=41000 node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_dry.json --vclock --plan 1020:400 > $D/base_on.txt 2>&1; echo "rc=$?" >> $D/base_on.txt; touch $D/done_base_on ) &
node scripts/test-t2044-welcome-once.js > $D/harness1.txt 2>&1; echo "rc=$?" >> $D/harness1.txt
echo "[chainA] harness 끝 $(date -u +%H:%M) $(tail -2 $D/harness1.txt | head -1)" >> $D/PROGRESS.md
touch $D/harness1.done
wait; touch $D/chainA.done
