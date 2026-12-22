#!/bin/bash
# T2336 60분 짝 — T2333 run.sh 꼴 · 열매 철 두 손잡이 켬(이 가지엔 아직 기본 켬이 아니다)
# 쓰는 법: bash run.sh <이름> <세계 db> <날> [guest36 인자 …]
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd)
OUT=/home/user/t2336/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
unshare -n bash -c "python3 $D/loup.py && T2261_BERRY_SEASON=1 T2316_WINTER_TWIG=1 node $D/guest36.js --day $DAY --base $BASE --guests 임업1,어촌1,광산4 --cap $CAP --tag t2336$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
