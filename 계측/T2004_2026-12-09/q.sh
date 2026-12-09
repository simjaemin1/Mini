#!/bin/bash
# 남은 판(결과에 rc= 없는 것)을 둘씩
cd /tmp/t2004
for j in "canon 1020" "on 1020" "canon 7" "on 7" "canon 42" "on 42" "fake 1020" "fake 7" "fake 42"; do
  set -- $j; grep -q '^rc=' /tmp/t2004/$1-$2.txt 2>/dev/null || echo "$1 $2"
done | xargs -P 2 -L 1 /tmp/t2004/run.sh
echo ALLDONE > /tmp/t2004/q.done
