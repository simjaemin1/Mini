#!/bin/bash
# T2411 — T2407 run.sh 와 같은 판(손님 하나씩 홀로) · 판틀 = 이 폴더 guest88(곡식 놓아 두기 `--stash` 만 더함) · 앞 = ROOT 로 옛 main 나무(이 폴더를 그 나무에도 베껴 둘 것)
# 쓰는 법: G=광산4 CAP=60 [ROOT=/home/user/old] bash run.sh <이름> <세계 db> <날> [--stash 25]
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=${ROOT:-$(cd "$D/../.." && pwd)}; RIG=$ROOT/계측/T2411_2026-12-26
G=${G:-광산4}; OUT=/home/user/t2411/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
unshare -n bash -c "python3 $RIG/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $RIG/guest88.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2411$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
