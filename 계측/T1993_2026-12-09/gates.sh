#!/bin/bash
# [T1993] 게이트 줄. G2 core(기준선과 나란히) → (기준선 둘 끝나길 기다림) → G3 srv → G4 long → G5 인사·welcome·lack·handoff 하네스. 결과는 gates/ 에 바로 저장.
cd /home/user/Mini-wb; G=계측/T1993_2026-12-09/gates; P=계측/T1993_2026-12-09/PROGRESS.md; mkdir -p $G
s=$1
if [ "$s" = core ]; then
  bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --core) > $G/G2_core.txt 2>&1; echo "exit $?" >> $G/G2_core.txt; echo "G2 core 끝 $(date -u +%H:%M)" >> $P; touch $G/G2.done
else
  while [ ! -f 계측/T1993_2026-12-09/done_base_on ] || [ ! -f 계측/T1993_2026-12-09/done_base_off ]; do sleep 20; done
  bash scripts/run-regress.sh $(node scripts/ci-class.js --srv) > $G/G3_srv.txt 2>&1; echo "exit $?" >> $G/G3_srv.txt; echo "G3 srv 끝 $(date -u +%H:%M)" >> $P; touch $G/G3.done
  bash scripts/run-regress.sh scripts/e2e-t1657-greet-resock.js scripts/test-t1553-welcome-box.js scripts/test-t1582-lack-order.js scripts/e2e-handoff-proto.js > $G/G5_named.txt 2>&1; echo "exit $?" >> $G/G5_named.txt; echo "G5 named 끝 $(date -u +%H:%M)" >> $P; touch $G/G5.done
  bash scripts/run-regress.sh -j 2 $(node scripts/ci-class.js --long) > $G/G4_long.txt 2>&1; echo "exit $?" >> $G/G4_long.txt; echo "G4 long 끝 $(date -u +%H:%M)" >> $P; touch $G/G4.done
fi
