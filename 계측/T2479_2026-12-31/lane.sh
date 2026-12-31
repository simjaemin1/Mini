#!/bin/bash
# lane.sh <lane> <queue…> — 줄 파일을 차례로 비운다 · stop 파일이면 지금 판만 끝내고 멈춤
L=$1; shift; S=/home/user/sweep
for q in "$@"; do while :; do
  [ -e $S/stop ] && break 2
  f=$(flock $S/lock bash -c "while read -r f; do [ -e $S/claim/\$f ] || { echo $L > $S/claim/\$f; echo \$f; break; }; done < $q")
  [ -n "$f" ] || break
  t0=$(date +%s); bash $S/one.sh $L $f $S/log/${f%.js}.log; rc=$?
  (cd /home/user/w$L; git checkout -q -- . 2>/dev/null)
  printf "%s\t%s\t%s\t%s\t%s\n" "$f" "$rc" "$(( $(date +%s)-t0 ))" "$(cut -d' ' -f1 /proc/loadavg)" "$(grep -E '[0-9]+ ?/ ?[0-9]+|PASS|통과|결과' $S/log/${f%.js}.log | tail -1 | cut -c1-110)" >> $S/results.tsv
done; done; touch $S/done-$L
