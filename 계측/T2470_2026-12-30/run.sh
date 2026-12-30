#!/bin/bash
# T2470 — T2464 run.sh 와 같은 꼴 · 판틀 guest98(guest97 + 찌를 60초에 안 거둠) · 새 기본이 켬이라 MIX=1 은 아무것도 안 주고 MIX=0 은 되돌림 둘을 준다 · 상자에 하나씩
# 쓰는 법: MIX=1|0 G=어촌1 CAP=60 bash run.sh <이름> <세계 db | none> <날>
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); RIG=$ROOT/계측/T2403_2026-12-26; LW=$ROOT/계측/T2409_2026-12-26
OUT=/home/user/t2470/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
[ "$BASE" = none ] || [ "$(stat -c %s "$BASE")" -gt 1000000 ] || { echo "세계 파일이 비었음"; exit 1; }
unset T2152_FISH_SAME_RULE T2464_FISH_MIX T609_BIG_WINDOW; [ "${MIX:-1}" = 0 ] && export T2464_FISH_MIX=0 T609_BIG_WINDOW=0
echo "MIX=${MIX:-1} G=$G base=$BASE day=$DAY head=$(git rev-parse HEAD) $(date -u +%FT%R)" > "$OUT/what.txt"
node "$LW/lotwatch.js" /home/user/t2312w/z-t2470$NAME.db "$OUT/lot.jsonl" "$OUT/done" &
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $RIG/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $D/guest98.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2470$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
wait
