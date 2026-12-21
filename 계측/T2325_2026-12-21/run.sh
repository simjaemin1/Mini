#!/bin/bash
# T2325 판 — T2322 run.sh 그대로(제 그물 이름공간 · 기본 포트 · guest22 · 켠 겨울) · 나무 뿌리만 고름
# 쓰는 법: bash run.sh <이름> <세계 db> <날> <나무 뿌리>   (앞 = /home/user/old = 0860de496 · 뒤 = 이 레포)
set -u
NAME=$1; BASE=$2; DAY=$3; ROOT=$4; D=$(cd "$(dirname "$0")" && pwd)
OUT=/home/user/t2325/run-$NAME; mkdir -p "$OUT" /home/user/t2312w
cd "$ROOT"
unshare -n bash -c "python3 $D/loup.py && env T2261_BERRY_SEASON=1 T2316_WINTER_TWIG=1 node $ROOT/계측/T2322_2026-12-21/guest22.js --day $DAY --base $BASE --guests 임업1,어촌1,광산4 --cap 60 --tag t2325$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
