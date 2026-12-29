#!/bin/bash
# T2449 — T2447 run.sh 그대로(이름만) · 카드대로 guest93 · 홀로 한 손님
# 쓰는 법: G=광산3 CAP=60 bash run.sh <이름> <세계 db | none> <날>   (봄 none 0 · 여름 100 · 가을 240 · 겨울 319)
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=${CODE:-$(cd "$D/../.." && pwd)}; RIG=$ROOT/계측/T2403_2026-12-26; LW=$ROOT/계측/T2409_2026-12-26
G=${G:-광산3}; OUT=/home/user/t2449/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
node "$LW/lotwatch.js" /home/user/t2312w/z-t2449$NAME.db "$OUT/lot.jsonl" "$OUT/done" & 
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $RIG/loup.py && NODE_OPTIONS='${PLANT:+-r $D/plant.js}' PLANT_LOG='${PLANT:+$OUT/plant.jsonl}' env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/계측/T2429_2026-12-28/guest93.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2449$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
node -e "const D=require('better-sqlite3');for(const [a,b] of [['z','after'],['c','central']]){const d=new D('/home/user/t2312w/'+a+'-t2449$NAME.db');d.pragma('wal_checkpoint(TRUNCATE)');d.close();require('fs').copyFileSync('/home/user/t2312w/'+a+'-t2449$NAME.db','$OUT/'+b+'.db')}" 
wait
