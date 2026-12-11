#!/bin/bash
# 앞 넷은 둘씩 · 그 뒤 510날 혼자
for j in "cs 1020" "cs 7" "cr 42" "cw 42"; do set -- $j; grep -q '^rc=' /tmp/t2039/$1-$2.txt 2>/dev/null || echo "$j"; done | xargs -P 2 -L 1 /tmp/t2039/run.sh
echo ALLDONE >> /tmp/t2039/q.done
