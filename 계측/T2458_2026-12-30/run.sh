#!/bin/bash
# T2458 — T2455 run.sh 와 같은 꼴 · 판틀만 guest96(= T2445 guest95 + 오래 기다리는 찌를 안 거둠) · 어부와 같은 규칙 손잡이만 다름 · 상자에 하나씩
# SAME=all = 같은 규칙 + everywhere.js(마을 150칸 밖 물에도 가장 가까운 마을의 규칙)
# 쓰는 법: SAME=all|1|0 G=어촌1 CAP=60 bash run.sh <이름> <세계 db | none> <날>
set -u
CAP=${CAP:-60}; SAME=${SAME:-0}; NAME=$1; BASE=$2; DAY=$3; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); RIG=$ROOT/계측/T2403_2026-12-26; LW=$ROOT/계측/T2409_2026-12-26
OUT=/home/user/t2458/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
[ "$SAME" != 0 ] && export T2152_FISH_SAME_RULE=1 || unset T2152_FISH_SAME_RULE
[ "$SAME" = all ] && export NODE_OPTIONS="${NODE_OPTIONS:-} -r $D/everywhere.js"
echo "SAME=$SAME G=$G head=$(git rev-parse HEAD)" > "$OUT/what.txt"
node "$LW/lotwatch.js" /home/user/t2312w/z-t2458$NAME.db "$OUT/lot.jsonl" "$OUT/done" &
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $RIG/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/계측/T2458_2026-12-30/guest96.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2458$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
wait
