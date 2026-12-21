#!/bin/bash
# lane.sh <a|b> — runs jobs-<l>.txt one by one inside a private net namespace; resumable via results-<l>.tsv
L=$1; S=/home/user/sweep; cd /home/user/Mini
while read -r f; do
  n=$(basename "$f" .js)
  grep -q "^$n	" $S/results-$L.tsv 2>/dev/null && continue
  t0=$(date +%s)
  unshare -n bash -c "python3 /tmp/loup.py >/dev/null && LIB_PORT_DIR=/tmp/lp-$L TIMEOUT_SEC=1500 bash scripts/run-regress.sh $f" > $S/$n.log 2>&1
  rc=$?
  printf "%s\t%s\t%s\n" "$n" "$rc" "$(( $(date +%s)-t0 ))" >> $S/results-$L.tsv
done < $S/jobs-$L.txt
touch $S/done-$L
