#!/bin/bash
# T2403 — 여름 광산4 광석 갈래 60분(홀로). 판틀 = T2394 guest88 사본(갈래 여는 때만 넓힘 · 무거우면 느리게 걷는다 — 이 카드가 넘은 짐을 허락하므로). 뒤 = 켬 기본 · 앞 = 같은 코드에 T2403_DIG_CAP=0
# 쓰는 법: [T2403_DIG_CAP=0] CAP=60 bash run.sh <이름> <세계 db> <날>
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=${ROOT:-$(cd "$D/../.." && pwd)}
G=${G:-광산4:ore}; OUT=/home/user/t2403/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
unshare -n bash -c "python3 $D/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/계측/T2403_2026-12-26/guest88.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2403$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
