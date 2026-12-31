#!/bin/bash
# T2482 — 겨울 광산4 손님이 멎었던 물가(626.5, 1086.5)에서 15분 다시. 쓰는 법: bash run.sh <이름> <세계 db> [제품 폴더]   (앞 판 = origin/main 을 받은 worktree)
set -u
NAME=$1; BASE=$2; D=$(cd "$(dirname "$0")" && pwd); ROOT=${3:-$(cd "$D/../.." && pwd)}; OUT=/home/user/t2482/run-$NAME; mkdir -p "$OUT" /home/user/t2312w "$ROOT/계측/T2482_2026-12-31"; rm -f "$OUT/done"
[ "$D/guest99.js" -ef "$ROOT/계측/T2482_2026-12-31/guest99.js" ] || cp "$D/guest99.js" "$ROOT/계측/T2482_2026-12-31/"
cd "$ROOT"; unset T2152_FISH_SAME_RULE T2464_FISH_MIX T609_BIG_WINDOW T2469_PAY_CAP T2482_DAY_FLOOR
echo "head=$(git rev-parse HEAD) base=$BASE $(date -u +%FT%R)" > "$OUT/what.txt"
unshare -n bash -c "python3 $ROOT/계측/T2403_2026-12-26/loup.py && node $ROOT/계측/T2482_2026-12-31/guest99.js --day 320 --want 0.053 --base $BASE --guests 광산4 --plant 626.5,1086.5 --cap ${CAP:-15} --tag t2482$NAME --outdir $OUT" > "$OUT/stdout.log" 2>&1
echo "EXIT $?" > "$OUT/done"
