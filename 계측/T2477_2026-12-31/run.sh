#!/bin/bash
# T2477 — bash run.sh <이름> <세계 db | none> <날> <단계 글자> <마을,마을,…>   (CAP=분 · 기본 4)
set -u; NAME=$1 BASE=$2 DAY=$3 ST=$4 G=$5; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); RIG=$ROOT/계측/T2403_2026-12-26; OUT=/home/user/t2477/$NAME; rm -rf "$OUT"; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"
[ "$BASE" = none ] || [ "$(stat -c %s "$BASE")" -gt 1000000 ] || { echo 빈세계; exit 1; }
export T77_OUT=$OUT/z.jsonl T77_STAGE=$ST NODE_OPTIONS="-r $D/zone77.js"; echo "$* $(git rev-parse --short HEAD) $(date -u +%FT%T)" > $OUT/what.txt
unshare -n bash -c "python3 $RIG/loup.py; NODE_OPTIONS= taskset -c ${CPUS:-1-3} node $D/probe77.js $OUT/in.json & P=\$!; taskset -c ${CPUS:-1-3} node $D/guest77.js --day $DAY --base $BASE --guests $G --cap ${CAP:-4} --tag t2477 --outdir $OUT; R=\$?; kill \$P; exit \$R" > "$OUT/stdout.log" 2>&1; echo "EXIT $?" > $OUT/done; rm -f /home/user/t2312w/*t2477*
