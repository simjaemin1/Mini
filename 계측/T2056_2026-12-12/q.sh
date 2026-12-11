#!/bin/bash
for j in "$@"; do set -- $j; t=$1; [ "${3:-400}" != 400 ] && t=$1$3; grep -q '^rc=' /tmp/t2056/$t-$2.txt 2>/dev/null || echo "$j"; done | xargs -P 2 -L 1 /tmp/t2056/run.sh
echo ALLDONE >> /tmp/t2056/q.done
