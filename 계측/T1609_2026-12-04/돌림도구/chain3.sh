#!/bin/bash
# T1609 chain3 — 상자 리셋(2026-12-04 ~14:37 UTC)으로 chain 의 D(142 가운데 44 돎)와 chain2(A2)가 죽은 뒤 이어서. 단계마다 /tmp/t1609-chain/<단계>.done
#   A2 끔 기준선 혼자(나란히 판 OOM 의심 가르기 · 30초마다 가장 큰 node RSS) → D2 나머지 98(-j 2)
#   → R 빨강(D · D2 — e2e-handoff-proto 는 고쳐서 따로 · H-handoff.log)을 가지에서 혼자 다시 → 그래도 빨강이면 가지가 합친 main(5de9535f1 = /tmp/wt-main)에서 혼자
set -u
export DISPLAY=:99
pgrep Xvfb >/dev/null || (setsid Xvfb :99 -screen 0 1280x800x24 >/dev/null 2>&1 &)
C=/tmp/t1609-chain; W=/tmp/wt-t1553; M=/tmp/wt-main
echo "chain3 start $(date -u +%FT%T) head=$(git -C $W rev-parse --short=9 HEAD) main=$(git -C $M rev-parse --short=9 HEAD)" >> $C/start
# A2
cd $W
rm -rf /tmp/t1609-rc-off2; cp -r /tmp/durango-route-cache /tmp/t1609-rc-off2
( while [ ! -e $C/A2.done ]; do echo "$(date -u +%T) $(ps -o rss= -C node | sort -n | tail -1)" >> $C/A2-rss.txt; sleep 30; done ) &
s=$(date +%s)
T1529_WELCOME_BOX=0 node scripts/server-baseline-check.js 계측/서버기준선_2026-11-18.json --vclock --plan 1020:400 --route-cache /tmp/t1609-rc-off2 > $C/A2-off-alone.log 2>&1
echo "EXIT $? SEC $(( $(date +%s)-s ))" >> $C/A2-off-alone.log; touch $C/A2.done
# D2
cd $W; s=$(date +%s)
bash scripts/run-regress.sh -j 2 $(cat /tmp/t1609-D-rest.txt) > $C/D2-local.log 2>&1
echo "EXIT $? SEC $(( $(date +%s)-s ))" >> $C/D2-local.log; touch $C/D2.done
# R
reds=$(awk '/^##### /{n=$2} /✗ RC=/{print n}' $C/D-local.log $C/D2-local.log | sort -u | grep -vx 'e2e-handoff-proto.js')
echo "$reds" > $C/R-list.txt; : > $C/R-sum.txt
pass() { grep -m1 -oE '[0-9]+건 중 PASS [0-9]+ · FAIL [0-9]+|[0-9]+ PASS / [0-9]+ FAIL' "$1"; }
for h in $reds; do
  cd $W; s=$(date +%s); bash scripts/run-regress.sh $h > $C/R-$h.log 2>&1; rc=$?
  echo "branch $h rc=$rc $(( $(date +%s)-s ))s $(grep -m1 -oE '실패 [0-9]+' $C/R-$h.log) $(pass $C/R-$h.log)" >> $C/R-sum.txt
  if [ $rc -ne 0 ] || ! grep -q '실패 0' $C/R-$h.log; then
    cd $M; s=$(date +%s); bash scripts/run-regress.sh $h > $C/M-$h.log 2>&1; rc2=$?
    echo "main5de $h rc=$rc2 $(( $(date +%s)-s ))s $(grep -m1 -oE '실패 [0-9]+' $C/M-$h.log) $(pass $C/M-$h.log)" >> $C/R-sum.txt
  fi
done
touch $C/R.done
echo "chain3 end $(date -u +%FT%T)" >> $C/start
