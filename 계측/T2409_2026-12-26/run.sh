#!/bin/bash
# T2409 — T2405 run.sh 와 같은 판(T2403 판틀 guest88 = 짐 무게로 느려지는 최신 판틀 · 갈래 없음) · T2392 와 같은 세 마을 함께 · 홀로 · 곁에서 집터 문 장부를 적음(lotwatch.js)
# 쓰는 법: CAP=60 bash run.sh <이름> <세계 db | none> <날>   (봄 none 0 · 여름 100 · 가을 240 · 겨울 319)
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); RIG=$ROOT/계측/T2403_2026-12-26
G=${G:-임업1,어촌1,광산4}; OUT=/home/user/t2409/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
node "$D/lotwatch.js" /home/user/t2312w/z-t2409$NAME.db "$OUT/lot.jsonl" "$OUT/done" & 
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $RIG/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $RIG/guest88.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2409$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
node -e "const D=require('better-sqlite3');for(const [a,b] of [['z','after'],['c','central']]){const d=new D('/home/user/t2312w/'+a+'-t2409$NAME.db');d.pragma('wal_checkpoint(TRUNCATE)');d.close();require('fs').copyFileSync('/home/user/t2312w/'+a+'-t2409$NAME.db','$OUT/'+b+'.db')}" 
wait
