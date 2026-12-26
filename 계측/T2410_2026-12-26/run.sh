#!/bin/bash
# T2410 — T2407 run.sh 와 같은 판(T2403 판틀 guest88) · 손님 하나 홀로 · 뒤 = 켬 기본 · 앞 = 같은 코드에 T2410_HOME_VEIN=0
# 쓰는 법: [T2410_HOME_VEIN=0] G=광산5 CAP=60 bash run.sh <이름> <세계 db> <날>
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=${ROOT:-$(cd "$D/../.." && pwd)}; RIG=$ROOT/계측/T2403_2026-12-26
G=${G:-어촌1}; OUT=/home/user/t2410/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
unshare -n bash -c "python3 $RIG/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $RIG/guest88.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2410$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
