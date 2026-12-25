#!/bin/bash
# T2400 — T2394 판틀(guest88) 그대로 · 판 폴더만 다름. 제품은 이 스크립트가 든 저장소의 것
# 쓰는 법: CAP=<분> bash run.sh <이름> <세계 db | none> <날> [guest88 인자 …]
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd)
G=${G:-임업1,어촌1,광산4}; OUT=/home/user/t2400/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
unshare -n bash -c "python3 $D/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/계측/T2394_2026-12-25/guest88.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2400$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
