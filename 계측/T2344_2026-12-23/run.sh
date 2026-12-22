#!/bin/bash
# T2344 앞(끔 = 종전) ↔ 뒤(기본 1500) — 4배 느린 화면 · 왕복 0 · 100 · 쓰는 법: bash run.sh <세계 db> [던짐 수]
set -u
D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); cd "$ROOT"
for arm in 앞:0 뒤:1500; do
  O=/home/user/t2344/probe-${arm%%:*}; mkdir -p "$O"
  unshare -n bash -c "python3 $D/loup.py && T2344_MISS_PRESS_MS=${arm##*:} node $D/biteprobe.js --base $1 --day 319 --cfg 4:0,4:100 --n ${2:-20} --out $O" > "$O/stdout.log" 2>&1
  echo "EXIT $?" >> "$O/stdout.log"
done
