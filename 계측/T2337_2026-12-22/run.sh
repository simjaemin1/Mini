#!/bin/bash
# T2337 판 — 쓰는 법: bash run.sh <이름> <제품 나무 뿌리> <hand0 0|1> [guests] — 그 나무의 server · public 으로 돈다(판틀은 이 폴더 것)
set -u
NAME=$1; ROOT=$2; H=$3; G=${4:-임업1,어촌1,광산4}; D=$(cd "$(dirname "$0")" && pwd); TD="$ROOT/계측/T2337_2026-12-22"
[ "$TD" = "$D" ] || { mkdir -p "$TD"; cp "$D"/guest37.js "$D"/loup.py "$D"/villages.json "$TD"/; }
OUT=/home/user/t2337/run-$NAME; mkdir -p "$OUT" /home/user/t2337w; cd "$ROOT"
unshare -n bash -c "python3 $TD/loup.py && node $TD/guest37.js --day 100 --base ${BASE:-/home/user/t2337w/base.db} --guests $G --cap ${CAP:-60} --hand0 $H --tag t2337$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
