#!/bin/bash
# T2446 — T2429 run.sh 그대로(홀로 한 손님 · 집터 문 장부) · 판틀 guest96(guest93 + 든 물고기 묶음 적기) · CODE = 다른 제품 폴더
# 쓰는 법: [T2404_FISH_LOT=0] [HOT_DAYS=100] G=임업1 CAP=60 bash run.sh <이름> <세계 db | none> <날>   (봄 새 세계 none 0 · 저장 세계는 제 날을 씀 — --day 로 철이 안 옮겨짐 · HOT_DAYS = 상하는 빠르기만 그만큼 뒤 철로)
set -u
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; shift 3; D=$(cd "$(dirname "$0")" && pwd); ROOT=${CODE:-$(cd "$D/../.." && pwd)}; RIG=$ROOT/계측/T2403_2026-12-26; LW=$ROOT/계측/T2409_2026-12-26
G=${G:-광산3}; OUT=/home/user/t2446/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
node "$LW/lotwatch.js" /home/user/t2312w/z-t2446$NAME.db "$OUT/lot.jsonl" "$OUT/done" & 
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $RIG/loup.py && NODE_OPTIONS='${HOT_DAYS:+-r $ROOT/계측/T2446_2026-12-29/hot.js}' env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/계측/T2446_2026-12-29/guest96.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2446$NAME --outdir $OUT $*" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
node -e "const D=require('better-sqlite3');for(const [a,b] of [['z','after'],['c','central']]){const d=new D('/home/user/t2312w/'+a+'-t2446$NAME.db');d.pragma('wal_checkpoint(TRUNCATE)');d.close();require('fs').copyFileSync('/home/user/t2312w/'+a+'-t2446$NAME.db','$OUT/'+b+'.db')}" 
wait
