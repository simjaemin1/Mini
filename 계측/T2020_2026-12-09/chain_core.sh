#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2020_2026-12-09; G=$D/gates; P=$D/PROGRESS.md
while [ ! -f $D/done_base_on ] || [ ! -f $D/done_base_off ]; do sleep 20; done
bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --core) > $G/G2_core.txt 2>&1; echo "exit $?" >> $G/G2_core.txt; echo "[core] 끝 $(date -u +%H:%M)" >> $P
touch $D/core.done
