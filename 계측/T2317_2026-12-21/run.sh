#!/bin/bash
# T2317 판 — 켠 겨울 날 319 · `T2316_WINTER_TWIG=1`(ⓑ) · 제 그물 이름공간(기본 포트) · guest12(T2317 판틀 — 물 길 답 고침)
# 쓰는 법: bash run.sh <이름> <세계 db> [판틀 js(기본 이 폴더 guest12.js)]
set -u
NAME=$1; BASE=$2; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); G=${3:-$D/guest12.js}
OUT=/home/user/t2317/run-$NAME; mkdir -p "$OUT"
cd "$ROOT"
unshare -n bash -c "python3 $D/loup.py && env T2261_BERRY_SEASON=1 T2316_WINTER_TWIG=1 node $G --day 319 --base $BASE --guests 임업1,어촌1,광산4 --cap 60 --tag t2317$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
