#!/bin/bash
# T2462 — T2448 run.sh 와 같은 판(같은 세 마을 함께 · 홀로 · 집터 문 장부) · 판틀 RIGJS(기본 guest97 = 화면에 그려진 칸을 따름 · 옛 판틀 짝은 RIGJS=../T2445_2026-12-29/guest95.js)
# 쓰는 법: CAP=60 bash run.sh <이름> <세계 db | none> <날>   (봄 none 0 · 여름 100 · 가을 240 · 겨울 319)
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=${CODE:-$(cd "$D/../.." && pwd)}; RIG=$ROOT/계측/T2403_2026-12-26; LW=$ROOT/계측/T2409_2026-12-26
G=${G:-임업1,어촌1,광산4}; OUT=/home/user/t2462/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
[ "$BASE" = none ] || [ "$(stat -c %s "$BASE")" -gt 1000000 ] || { echo "세계 파일이 비었음"; exit 1; }
echo "rig=${RIGJS:-guest97.js} G=$G CAP=$CAP base=$BASE day=$DAY head=$(git rev-parse HEAD) $(date -u +%FT%R)" > "$OUT/what.txt"
node "$LW/lotwatch.js" /home/user/t2312w/z-t2462$NAME.db "$OUT/lot.jsonl" "$OUT/done" & 
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $RIG/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $D/${RIGJS:-guest97.js} --day $DAY --base $BASE --guests $G --cap $CAP --tag t2462$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
node -e "const D=require('better-sqlite3');for(const [a,b] of [['z','after'],['c','central']]){const d=new D('/home/user/t2312w/'+a+'-t2462$NAME.db');d.pragma('wal_checkpoint(TRUNCATE)');d.close();require('fs').copyFileSync('/home/user/t2312w/'+a+'-t2462$NAME.db','$OUT/'+b+'.db')}" 
wait
