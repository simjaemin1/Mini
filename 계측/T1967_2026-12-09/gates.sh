#!/bin/bash
# [T1967] 게이트 줄(고정 포트 — 한 번에 하나): c 가 끝나길 기다린 뒤 J3(srv) → J4(long) → J5(표준 출력) → J6(맨 끝 화면 셋)
cd /home/user/Mini-prod
G=계측/T1967_2026-12-09/gates
while pgrep -f "t1967-run.js" >/dev/null; do sleep 5; done
bash scripts/run-regress.sh $(node scripts/ci-class.js --srv) > $G/J3_srv.txt 2>&1; echo "exit $?" >> $G/J3_srv.txt; echo "J3 끝 $(date -u +%H:%M)" >> 계측/T1967_2026-12-09/PROGRESS.md
bash scripts/run-regress.sh $(node scripts/ci-class.js --long) > $G/J4_long.txt 2>&1; echo "exit $?" >> $G/J4_long.txt; echo "J4 끝 $(date -u +%H:%M)" >> 계측/T1967_2026-12-09/PROGRESS.md
(cd 계측/T1967_2026-12-09 && node j5-stdout.js > gates/J5.log 2>&1); echo "J5 끝 $(date -u +%H:%M)" >> 계측/T1967_2026-12-09/PROGRESS.md
touch $G/gates.done
