#!/bin/bash
# T2508 — T2504 run.sh 글자 그대로 · 폴더 이름만 — T2476 run.sh 와 같은 판(같은 세 마을 함께 · 홀로) · 판틀 = guest99(guest98 + [Shift G] 쉼 10초) · 손잡이는 아무것도 안 줌(제품 기본)
# 쓰는 법: CAP=60 bash run.sh <이름> <세계 db | none> <날>   (봄 none 0 · 여름 100 · 가을 240 · 겨울 319 — 켠 세계는 T2469 capworld.js 사본)
set -u; JS=${JS:-계측/T2502_2027-01-02/guest101.js}
CAP=${CAP:-60}; NAME=$1; BASE=$2; DAY=$3; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); RIG=$ROOT/계측/T2403_2026-12-26; LW=$ROOT/계측/T2409_2026-12-26
G=${G:-임업1,어촌1,광산4}; OUT=/home/user/t2508/run-$NAME; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; rm -f "$OUT/done"
[ "$BASE" = none ] || [ "$(stat -c %s "$BASE")" -gt 1000000 ] || { echo "세계 파일이 비었음"; exit 1; }
unset T2152_FISH_SAME_RULE T2464_FISH_MIX T609_BIG_WINDOW T2469_PAY_CAP
echo "rig=$JS G=$G CAP=$CAP base=$BASE day=$DAY head=$(git rev-parse HEAD) $(date -u +%FT%R)" > "$OUT/what.txt"
node "$LW/lotwatch.js" /home/user/t2312w/z-t2508$NAME.db "$OUT/lot.jsonl" "$OUT/done" &
(while [ ! -f "$OUT/done" ]; do echo "$(date -u +%T) $(cut -d' ' -f1 /proc/loadavg)"; sleep 60; done) > "$OUT/load.txt" &
unshare -n bash -c "python3 $RIG/loup.py && env -u T2261_BERRY_SEASON -u T2316_WINTER_TWIG node $ROOT/$JS --day $DAY --base $BASE --guests $G --cap $CAP --tag t2508$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
node -e "const D=require('better-sqlite3');for(const [a,b] of [['z','after'],['c','central']]){const d=new D('/home/user/t2312w/'+a+'-t2508$NAME.db');d.pragma('wal_checkpoint(TRUNCATE)');d.close();require('fs').copyFileSync('/home/user/t2312w/'+a+'-t2508$NAME.db','$OUT/'+b+'.db')}"
wait
