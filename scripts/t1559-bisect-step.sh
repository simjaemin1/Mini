#!/usr/bin/env bash
# git bisect run 용 한 걸음: 작업 트리(워크트리)에서 하네스 하나를 혼자 돌려 0(초록) / 1(빨강) / 125(못 잼)
H="$1"; LOG="${T1559_WORK:-/tmp/t1559}/log/bis_${H}.log"
[ -f "scripts/$H.js" ] || exit 125
[ -e node_modules ] || ln -s /home/user/Mini/node_modules node_modules
bash scripts/run-regress.sh -j 1 "$H.js" > "$LOG" 2>&1; rc=$?
grep -aq "✗" "$LOG" && exit 1
[ $rc -eq 0 ] && exit 0
exit 125
