#!/bin/bash
# T1609 무거운 확인 차례(코너 2차가 끝난 뒤 · 2 CPU 상자라 계측과 안 겹치게) — 단계마다 /tmp/t1609-chain/<단계>.done
#   A 기준선 끔·켬(나란히 · 교역로 캐시 따로 — 같은 캐시를 둘이 쓰던 B1 에서 끔 판이 390날께 종료 1 로 죽었다)
#   B 옛 코드 빨강(옛 ref = 20b998e56 — T1609 켬 기본 직전) · C test-guest-rejoin 20판(+T1579 가지 합친 버림 가지)
#   D 만진 하네스 가운데 CI 밖 142(다 CI 밖 51 · 라 7 · 표 없음 84) -j 2 — CI 안 222 는 가지 CI 가 돈다
set -u
export DISPLAY=:99
C=/tmp/t1609-chain; mkdir -p $C
W=/tmp/wt-t1553; RJ=/tmp/wt-t1609-rj
echo "start $(date -u +%FT%T) head=$(git -C $W rev-parse --short=9 HEAD)" > $C/start

# A
cd $W
rm -rf /tmp/t1609-rc-off /tmp/t1609-rc-on; cp -r /tmp/durango-route-cache /tmp/t1609-rc-off; cp -r /tmp/durango-route-cache /tmp/t1609-rc-on
( s=$(date +%s); T1529_WELCOME_BOX=0 node scripts/server-baseline-check.js 계측/서버기준선_2026-11-18.json --vclock --plan 1020:400 --route-cache /tmp/t1609-rc-off > $C/A-off.log 2>&1; echo "EXIT $? SEC $(( $(date +%s)-s ))" >> $C/A-off.log ) &
( s=$(date +%s); node scripts/server-baseline-check.js 계측/서버기준선_2026-11-18.json --vclock --plan 1020:400 --route-cache /tmp/t1609-rc-on > $C/A-on.log 2>&1; echo "EXIT $? SEC $(( $(date +%s)-s ))" >> $C/A-on.log ) &
wait; touch $C/A.done

# B
cd $W; s=$(date +%s)
bash scripts/pm-old-code-red.sh 20b998e56 test-t1553-welcome-box.js test-t1582-lack-order.js test-t1529-road-drop.js test-t1163-welcome-sig.js e2e-t1163-welcome-sig.js > $C/B-oldred.log 2>&1
echo "EXIT $? SEC $(( $(date +%s)-s ))" >> $C/B-oldred.log; touch $C/B.done

# C
cd $RJ; : > $C/C-sum.txt
for i in $(seq 1 20); do
  s=$(date +%s); node scripts/test-guest-rejoin.js > $C/C-rj-$i.log 2>&1; rc=$?
  echo "$i rc=$rc ✗=$(grep -c '✗' $C/C-rj-$i.log) $(( $(date +%s)-s ))s $(grep -m1 -oE '[0-9]+건 중 PASS [0-9]+ · FAIL [0-9]+' $C/C-rj-$i.log)" >> $C/C-sum.txt
done
touch $C/C.done

# D
cd $W; s=$(date +%s)
bash scripts/run-regress.sh -j 2 $(cat /tmp/t1609-notci.txt) > $C/D-local.log 2>&1
echo "EXIT $? SEC $(( $(date +%s)-s ))" >> $C/D-local.log; touch $C/D.done
echo "end $(date -u +%FT%T)" >> $C/start
