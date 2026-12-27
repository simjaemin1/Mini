#!/bin/bash
# T2418 — 손님 60분(홀로). 판틀 guest90 = guest89 + "1걸음"을 옆 칸 한가운데로 · 아래는 T2415 글 그대로
# T2415 — 겨울 임업1 60분(홀로). 판틀 guest89 = T2403 guest88 + 두 고침(사라진 단추를 30초 안 기다림 · 60초 넘게 안 무는 찌는 거두고 다시 던짐)
# 쓰는 법: [G=임업1] CAP=60 bash run.sh <이름> <세계 db | none> <날>   (겨울 = 319 · 세계 = worlds/first30/winter.db.gz 를 푼 것)
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); RIG=$ROOT/계측/T2403_2026-12-26
G=${G:-임업1}; OUT=/home/user/t2418/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $RIG/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $D/guest90.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2418$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"; wait
