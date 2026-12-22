#!/bin/bash
# T2333 판 — T2330 run.sh 꼴(판틀 guest27 무변) · 손잡이를 안 줌 = 켬 기본 그대로
# 쓰는 법: bash run.sh <이름> <세계 db> <날> [env …]
set -u
CAP=${CAP:-60}; export CAP; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd)
OUT=/home/user/t2333/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
unshare -n bash -c "python3 $D/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG $* node $D/guest27.js --day $DAY --base $BASE --guests 임업1,어촌1,광산4 --cap ${CAP:-60} --tag t2333$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
