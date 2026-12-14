#!/bin/bash
# 남은 판(결과에 rc= 없는 것)을 둘씩 — 인자: "팔 시드" 줄들
for j in "$@"; do set -- $j; grep -q '^rc=' /tmp/t2025/$1-$2.txt 2>/dev/null || echo "$1 $2"; done | xargs -P 2 -L 1 /tmp/t2025/run.sh
echo ALLDONE >> /tmp/t2025/q.done
