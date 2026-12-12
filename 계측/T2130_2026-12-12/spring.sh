#!/bin/bash
# spring.sh <이름> [K=V …] — 새 세계 날 0 → 45(로컬 꼴 T577_BODY · 가상 시계 · 한 마디) · 상한 110분
n=$1; shift; D=/home/user/t2130/$n; rm -rf $D; mkdir -p /home/user/t2130
cd /tmp/t1974/flip
env "$@" T577_BODY=1 LIVE_OUT=/home/user/t2130/$n.live.jsonl NODE_OPTIONS="--require /tmp/t2119/obs30.cjs" setsid node scripts/t1308-long-run.js 45 1020 --dir $D --tag $n --cuts 45 > /home/user/t2130/$n.runner.log 2>&1 &
RP=$!; t0=$(date +%s)
while kill -0 $RP 2>/dev/null; do sleep 30; [ $(( $(date +%s)-t0 )) -ge 6600 ] && { echo "상한" >> /home/user/t2130/$n.runner.log; break; }; done
kill -9 -- -$RP 2>/dev/null; echo "끝 $(( $(date +%s)-t0 ))초" >> /home/user/t2130/$n.runner.log
