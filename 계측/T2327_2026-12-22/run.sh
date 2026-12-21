#!/bin/bash
# T2327 판 — T2325 run.sh 그대로(제 그물 이름공간 · 기본 포트 · guest22) · 켬/끔 갈래만 더함
# 쓰는 법: bash run.sh <이름> <세계 db> <날> <나무 뿌리> [on|off]   (앞 = /home/user/old = main 84345e3f4 · 뒤 = 이 레포)
set -u
NAME=$1; BASE=$2; DAY=$3; ROOT=$4; SW=${5:-on}; D=$(cd "$(dirname "$0")" && pwd)
OUT=/home/user/t2327/run-$NAME; mkdir -p "$OUT" /home/user/t2312w
ENVS="T2261_BERRY_SEASON=1 T2316_WINTER_TWIG=1"; [ "$SW" = off ] && ENVS=""
cd "$ROOT"
unshare -n bash -c "python3 $D/loup.py && env $ENVS node $ROOT/계측/T2327_2026-12-22/guest27.js --day $DAY --base $BASE --guests 임업1,어촌1,광산4 --cap 60 --tag t2327$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
