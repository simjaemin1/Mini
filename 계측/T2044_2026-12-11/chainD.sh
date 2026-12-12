#!/bin/bash
cd /home/user/Mini-wb; D=계측/T2044_2026-12-11; G=$D/gates; export LIB_PORT_HOLD_MS=7200000 DISPLAY=:99
if [ ! -f $D/ocr.done ]; then TIMEOUT_SEC=1800 OUT=$G/ocr.txt bash scripts/pm-old-code-red.sh e66e30f65 test-t2044-welcome-once.js > $G/ocr_stdout.txt 2>&1; touch $D/ocr.done; echo "[chainD] ocr 끝 $(date -u +%H:%M)" >> $D/PROGRESS.md; fi
if [ ! -f $D/ci2.done ]; then node scripts/ci-class.js --measure --server --runs 1 --cap 1200 --only test-t2044-welcome-once.js > $G/ci_measure2.txt 2>&1; node scripts/ci-class.js --write-yml --shards 6 --srv-shards 3 > $G/ci_yml2.txt 2>&1; node scripts/test-ci-list.js > $G/ci_list2.txt 2>&1; echo "exit $?" >> $G/ci_list2.txt; touch $D/ci2.done; echo "[chainD] ci2 끝 $(date -u +%H:%M)" >> $D/PROGRESS.md; fi
touch $D/chainD.done
