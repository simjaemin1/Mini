#!/bin/bash
# [T1993] 두 번째 합침(origin/main 6bfb8d0b2) 위 게이트 — 기준선(road.json) 둘 나란히 + core → srv → 이름 하네스 → long
cd /home/user/Mini-wb; D=계측/T1993_2026-12-09; G=$D/gates2; P=$D/PROGRESS.md
bs() { env "${@:3}" T577_PORT_BASE=$2 node scripts/server-baseline-check.js 계측/서버기준선_2026-12-09_road.json --vclock --plan 1020:400 > $D/base2_$1.txt 2>&1; echo "rc=$?" >> $D/base2_$1.txt; touch $D/done2_base_$1; }
bs on 41000 X=1 &
bs off 42000 T1529_WELCOME_BOX=0 &
bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --core) > $G/G2_core.txt 2>&1; echo "exit $?" >> $G/G2_core.txt; echo "[2차] core 끝 $(date -u +%H:%M)" >> $P
wait
bash scripts/run-regress.sh $(node scripts/ci-class.js --srv) > $G/G3_srv.txt 2>&1; echo "exit $?" >> $G/G3_srv.txt; echo "[2차] srv 끝 $(date -u +%H:%M)" >> $P
bash scripts/run-regress.sh scripts/e2e-t1657-greet-resock.js scripts/test-t1553-welcome-box.js scripts/test-t1582-lack-order.js scripts/e2e-handoff-proto.js > $G/G5_named.txt 2>&1; echo "exit $?" >> $G/G5_named.txt; echo "[2차] named 끝 $(date -u +%H:%M)" >> $P
bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --long) > $G/G4_long.txt 2>&1; echo "exit $?" >> $G/G4_long.txt; echo "[2차] long 끝 $(date -u +%H:%M)" >> $P
touch $D/chain5.done
