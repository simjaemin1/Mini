#!/bin/bash
# T2355 손님 판 — T2346 판틀(guest46 = T2337 guest37 의 배탈 · 짐 적기 + 사람 꼴 낚시 손) 그대로 · OFF=1 이면 옛 배탈 규칙(T2355_FRESH_NO_TOXIN=0)
# 쓰는 법: CAP=<분> G=<마을,…> [OFF=1] bash run.sh <이름> <세계 db | none> <날>
set -u
NAME=$1; BASE=$2; DAY=$3; ROOT=$(cd "$(dirname "$0")/../.." && pwd); T=$ROOT/계측/T2346_2026-12-23
OUT=/home/user/t2355/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
[ "${OFF:-0}" = 1 ] && export T2355_FRESH_NO_TOXIN=0
unshare -n bash -c "python3 $T/loup.py && node $T/guest46.js --day $DAY --base $BASE --guests ${G:-임업1,어촌1,광산4} --cap ${CAP:-60} --tag t2355$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
