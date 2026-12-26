#!/bin/bash
# T2405 — T2403 판틀(= T2394 guest88 · 갈래 없는 손님은 같은 걸음) 그대로 · 제품 = 지금 main · 홀로
# 쓰는 법: G=광산4,어촌1,광산5 CAP=60 bash run.sh <이름> <세계 db | none> <날>
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=${ROOT:-$(cd "$D/../.." && pwd)}; RIG=$ROOT/계측/T2403_2026-12-26
G=${G:-광산4,어촌1,광산5}; OUT=/home/user/t2405/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
unshare -n bash -c "python3 $RIG/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $RIG/guest88.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2405$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
cp /home/user/t2312w/z-t2405$NAME.db "$OUT/after.db" 2>/dev/null
