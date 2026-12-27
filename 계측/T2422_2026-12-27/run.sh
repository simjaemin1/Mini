#!/bin/bash
# T2422 — 여름 60분 홀로 한 손님(어촌12). 판틀 guest91 = T2418 guest90 + 「n걸음 옮기십시오」 · 빈터 문 장부 lotwatch(T2409)
# 쓰는 법: [G=어촌12] [CAP=60] [CODE=<옛 나무>] bash run.sh <이름> <세계 db | none> <날>   (여름 = 100 · 길 표를 채운 사본 summer_r)
set -u
CAP=${CAP:-60}; G=${G:-어촌12}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=${CODE:-$(cd "$D/../.." && pwd)}
OUT=/home/user/t2422/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
node "$D/../../계측/T2409_2026-12-26/lotwatch.js" /home/user/t2312w/z-t2422$NAME.db "$OUT/lot.jsonl" "$OUT/done" &
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $ROOT/계측/T2403_2026-12-26/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/계측/T2422_2026-12-27/guest91.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2422$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"; wait
