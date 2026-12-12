#!/bin/bash
# T1609 A2 — 끔 기준선을 혼자 다시(chain 의 D 가 끝난 뒤). A(끔 · 켬 나란히)에서 끔 판이 두 번 다 말없이 죽었다(B1 날 390 · A 날 374 —
#   존 로그에 오류 줄 0 · 러너 종료 1 · 두 판 다 힙 상한 6,144 MB · 상자 8 GB) → 나란히 판의 메모리 넘침(OOM)을 의심. 혼자 돌려 가른다.
#   판 동안 node 프로세스 가운데 가장 큰 RSS 를 30초마다 적는다(A2-rss.txt).
C=/tmp/t1609-chain
while [ ! -e $C/D.done ]; do sleep 60; done
cd /tmp/wt-t1553
rm -rf /tmp/t1609-rc-off2; cp -r /tmp/durango-route-cache /tmp/t1609-rc-off2
( while [ ! -e $C/A2.done ]; do echo "$(date -u +%T) $(ps -o rss= -C node | sort -n | tail -1)" >> $C/A2-rss.txt; sleep 30; done ) &
s=$(date +%s)
T1529_WELCOME_BOX=0 node scripts/server-baseline-check.js 계측/서버기준선_2026-11-18.json --vclock --plan 1020:400 --route-cache /tmp/t1609-rc-off2 > $C/A2-off-alone.log 2>&1
echo "EXIT $? SEC $(( $(date +%s)-s ))" >> $C/A2-off-alone.log
touch $C/A2.done
