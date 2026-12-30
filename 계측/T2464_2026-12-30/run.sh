#!/bin/bash
# T2464 — T2458 run.sh 와 같은 꼴(판틀 guest96) · MIX=1 이면 새 손잡이 T2464_FISH_MIX=1 + 큰 물고기 창 a · 상자에 하나씩
# 되돌려 견줄 판은 MIX=0(손잡이 둘 다 없음)
# 쓰는 법: MIX=1|0 G=어촌1 CAP=60 bash run.sh <이름> <세계 db | none> <날>
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); RIG=$ROOT/계측/T2403_2026-12-26; LW=$ROOT/계측/T2409_2026-12-26
OUT=/home/user/t2464/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
unset T2152_FISH_SAME_RULE T2464_FISH_MIX T609_BIG_WINDOW; [ "${MIX:-0}" = 1 ] && export T2464_FISH_MIX=1 T609_BIG_WINDOW=a
echo "MIX=${MIX:-0} G=$G head=$(git rev-parse HEAD)" > "$OUT/what.txt"
node "$LW/lotwatch.js" /home/user/t2312w/z-t2464$NAME.db "$OUT/lot.jsonl" "$OUT/done" &
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $RIG/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/계측/T2458_2026-12-30/guest96.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2464$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
wait
