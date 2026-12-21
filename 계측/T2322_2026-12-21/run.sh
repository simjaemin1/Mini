#!/bin/bash
# T2322 판 — 제 그물 이름공간(기본 포트) · guest22(T2317 guest12 + 칸 물음 지연 재기)
# 쓰는 법: bash run.sh <이름> <세계 db> <날> <켬 on|off> [나무 뿌리(기본 이 레포)]
#   on = T2261_BERRY_SEASON=1 T2316_WINTER_TWIG=1(켠 겨울 · T2320 판 그대로) · off = 손잡이 미설정
set -u
NAME=$1; BASE=$2; DAY=$3; ARM=$4; D=$(cd "$(dirname "$0")" && pwd); ROOT=${5:-$(cd "$D/../.." && pwd)}
OUT=/home/user/t2322/run-$NAME; mkdir -p "$OUT" /home/user/t2312w
ENVS=""; [ "$ARM" = on ] && ENVS="T2261_BERRY_SEASON=1 T2316_WINTER_TWIG=1"
cd "$ROOT"
unshare -n bash -c "python3 $D/loup.py && env $ENVS node $ROOT/계측/T2322_2026-12-21/guest22.js --day $DAY --base $BASE --guests 임업1,어촌1,광산4 --cap 60 --tag t2322$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
