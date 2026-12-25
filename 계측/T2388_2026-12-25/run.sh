#!/bin/bash
# T2388 갈래 판 — T2385 run.sh 사본(판 폴더 · 판틀 이름만 다름) · 손님 = G="어촌1:ore,광산4:give"
# 쓰는 법: CAP=<분> bash run.sh <이름> <세계 db | none> <날> [guest88 인자 …]
set -u
ENVS="-u T2261_BERRY_SEASON -u T2316_WINTER_TWIG"; [ "${OFF:-0}" = 1 ] && ENVS="T2261_BERRY_SEASON=0 T2316_WINTER_TWIG=0"
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd)
G=${G:-임업1,어촌1,광산4}; OUT=/home/user/t2388/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
unshare -n bash -c "python3 $D/loup.py && env ${ENVS} node $D/guest88.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2388$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
