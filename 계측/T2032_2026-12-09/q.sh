#!/bin/bash
# 남은 판(결과에 rc= 없는 것)을 둘씩 — 인자: "팔 시드" 줄들
for j in "$@"; do set -- $j; grep -q '^rc=' /tmp/t2032/$1-$2.txt 2>/dev/null || echo "$1 $2"; done | xargs -P 2 -L 1 /tmp/t2032/run.sh
echo ALLDONE >> /tmp/t2032/q.done
