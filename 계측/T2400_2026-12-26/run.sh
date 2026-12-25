#!/bin/bash
# T2400 — 기본 판틀 = 앞 판(T2392)이 쓴 T2390 guest88 그대로(걸음 빠르기가 같아야 분을 견준다). GD=T2394_2026-12-25 이면 무거운 짐에 느려지는 T2394 판틀(여름1 이 그것) · 판 폴더만 다름. 제품은 이 스크립트가 든 저장소의 것
# 쓰는 법: CAP=<분> bash run.sh <이름> <세계 db | none> <날> [guest88 인자 …]
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd)
G=${G:-임업1,어촌1,광산4}; OUT=/home/user/t2400/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
unshare -n bash -c "python3 $D/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/계측/${GD:-T2390_2026-12-25}/guest88.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2400$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
