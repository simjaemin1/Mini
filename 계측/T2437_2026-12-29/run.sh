#!/bin/bash
# T2437 — 60분 한 손님 · 판틀 guest94(T2431 = T2403 guest88 의 뒤 사본 · 광석 갈래 `:ore` 와 branch-page.js 는 T2403 그대로) · 뒤 = 켬 기본 · 앞 = 같은 코드에 T2437_PICK_WEAR=0
# 쓰는 법: [T2437_PICK_WEAR=0] G=광산4:ore CAP=60 bash run.sh <이름> <세계 db> <날>
set -u
CAP=${CAP:-60}; G=${G:-광산4:ore}; NAME=$1; BASE=$2; DAY=$3; shift 3; ROOT=$(cd "$(dirname "$0")/../.." && pwd)
OUT=/home/user/t2437/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $ROOT/계측/T2403_2026-12-26/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/계측/T2431_2026-12-28/guest94.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2437$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"; wait
