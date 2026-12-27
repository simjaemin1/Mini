#!/bin/bash
# T2423 — 60분 홀로 한 손님. 판틀 guest91(T2422) 그대로 · 앞 = 같은 코드에 T2423_ALL_VEIN=0
# 쓰는 법: [T2423_ALL_VEIN=0] G=어촌1 CAP=60 bash run.sh <이름> <가을 db> 240
set -u
CAP=${CAP:-60}; G=${G:-어촌1}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=${CODE:-$(cd "$D/../.." && pwd)}
OUT=/home/user/t2423/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
node "$D/../../계측/T2409_2026-12-26/lotwatch.js" /home/user/t2312w/z-t2423$NAME.db "$OUT/lot.jsonl" "$OUT/done" &
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $ROOT/계측/T2403_2026-12-26/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/계측/T2422_2026-12-27/guest91.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2423$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"; wait
