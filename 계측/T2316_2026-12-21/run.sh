#!/bin/bash
# T2316 판 — 팔 하나(a = ② 만 · b = ① + ②) · 제 그물 이름공간(기본 포트) · guest12 그대로 · 세계 = 날 319(켠 겨울)
# 쓰는 법: bash run.sh a|b <세계 db>
set -u
ARM=$1; BASE=$2; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd)
OUT=/home/user/t2316/run-$ARM; mkdir -p "$OUT"
EXTRA=""; [ "$ARM" = b ] && EXTRA="T2316_WINTER_TWIG=1"
cd "$ROOT"
unshare -n bash -c "python3 $D/loup.py && env T2261_BERRY_SEASON=1 $EXTRA node $D/guest12.js --day 319 --base $BASE --guests 임업1,어촌1,광산4 --cap 60 --tag t2316$ARM --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
