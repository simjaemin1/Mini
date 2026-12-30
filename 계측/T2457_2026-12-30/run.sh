#!/bin/bash
# T2457 — T2455 run.sh 와 같은 판틀(guest93) · 한 손님 · 제품만 새것
# 쓰는 법: G=임업1 CAP=60 bash run.sh <이름> <세계 db | none> <날>   (CODE = 돌릴 제품 나무 — 판이 도는 동안 고치지 않는 worktree)
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; D=$(cd "$(dirname "$0")" && pwd); ROOT=${CODE:-$(cd "$D/../.." && pwd)}; RIG=$ROOT/계측/T2403_2026-12-26; LW=$ROOT/계측/T2409_2026-12-26
OUT=/home/user/t2457/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
echo "G=$G head=$(git rev-parse HEAD)" > "$OUT/what.txt"
node "$LW/lotwatch.js" /home/user/t2312w/z-t2457$NAME.db "$OUT/lot.jsonl" "$OUT/done" &
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $RIG/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/계측/T2429_2026-12-28/guest93.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2457$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
wait
