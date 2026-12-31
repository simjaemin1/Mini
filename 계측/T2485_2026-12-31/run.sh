#!/bin/bash
# [T2485] bash run.sh <이름> — 켠 겨울(날 319) 손님 열다섯: 열둘이 5초마다 하나씩(㉮) · 노는 중 셋이 하나씩(㉯) · 그 뒤 날이 바뀜(㉰).  결과 /home/user/t2485/<이름>
#   T85_AT 손님마다 들어오는 초 · T85_WANT 띄울 때 하루의 어디(0 ~ 1) · T80_SEC 재는 초 · CAP 손님 판 분
set -u; NAME=$1; D=$(cd "$(dirname "$0")" && pwd); ROOT=$(cd "$D/../.." && pwd); RIG=$ROOT/계측/T2403_2026-12-26; OUT=/home/user/t2485/$NAME; BASE=${BASE:-/home/user/w/winter.db}; DAY=${DAY:-319}
rm -rf "$OUT"; mkdir -p "$OUT" /home/user/t2312w; cd "$ROOT"; [ "$(stat -c %s "$BASE")" -gt 1000000 ] || { echo 빈세계; exit 1; }
export T85_AT=${T85_AT:-0,5,10,15,20,25,30,35,40,45,50,55,80,95,110} T85_WANT=${T85_WANT:-0.5988} T80_SEC=${T80_SEC:-345} CAP=${CAP:-6}
G=${G:-어촌1,임업1,광산4,농촌22,광산1,어촌11,농촌4,임업2,광산3,농촌15,어촌13,농촌10,어촌1,농촌22,광산4}
R=$ROOT/계측/T2477_2026-12-31; export T80_OUT=$OUT T77_OUT=$OUT/z.jsonl T77_STAGE=${ST:-lnsq} NODE_OPTIONS="-r $R/zone77.js -r $D/zone85.js"; echo "$NAME $T85_AT $T85_WANT $(git rev-parse --short HEAD) $(date -u +%FT%T)" > $OUT/what.txt
unshare -n bash -c "python3 $RIG/loup.py; NODE_OPTIONS= taskset -c ${CPUS:-1-3} node $R/probe77.js $OUT/in.json & P=\$!; taskset -c ${CPUS:-1-3} node $D/guest85.js --day $DAY --base $BASE --guests $G --cap $CAP --tag t2485 --outdir $OUT; X=\$?; kill \$P; exit \$X" > "$OUT/stdout.log" 2>&1; echo "EXIT $?" > $OUT/done; rm -f /home/user/t2312w/*t2485*
